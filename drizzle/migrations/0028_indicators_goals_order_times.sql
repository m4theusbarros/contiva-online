ALTER TABLE public.rest_orders ADD COLUMN preparing_at timestamptz, ADD COLUMN ready_at timestamptz, ADD COLUMN served_at timestamptz;

ALTER TABLE public.rest_orders DISABLE TRIGGER rest_orders_audit;
UPDATE public.rest_orders o SET
  preparing_at = s.preparing_at, ready_at = s.ready_at, served_at = s.served_at
FROM (
  SELECT entity_id,
    min(at) FILTER (WHERE details->>'status'='preparing') AS preparing_at,
    min(at) FILTER (WHERE details->>'status'='ready') AS ready_at,
    min(at) FILTER (WHERE details->>'status'='served') AS served_at
  FROM public.audit_log WHERE entity='rest_orders' AND action='UPDATE' GROUP BY entity_id
) s WHERE s.entity_id = o.id::text AND (s.preparing_at IS NOT NULL OR s.ready_at IS NOT NULL OR s.served_at IS NOT NULL);
ALTER TABLE public.rest_orders ENABLE TRIGGER rest_orders_audit;

CREATE FUNCTION public.rest_order_stamps() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status='preparing' AND NEW.preparing_at IS NULL THEN NEW.preparing_at := now(); END IF;
    IF NEW.status='ready' AND NEW.ready_at IS NULL THEN NEW.ready_at := now(); END IF;
    IF NEW.status='served' AND NEW.served_at IS NULL THEN NEW.served_at := now(); END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER rest_orders_stamps BEFORE UPDATE OF status ON public.rest_orders FOR EACH ROW EXECUTE FUNCTION public.rest_order_stamps();

CREATE TABLE public.rest_settings (
  id uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  org_id uuid PRIMARY KEY REFERENCES public.organizations(id),
  operating_expense_percent numeric NOT NULL DEFAULT 0 CHECK (operating_expense_percent >= 0 AND operating_expense_percent <= 95),
  late_after_minutes integer NOT NULL DEFAULT 30 CHECK (late_after_minutes BETWEEN 1 AND 1440),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.rest_settings TO authenticated;
GRANT ALL ON public.rest_settings TO service_role;
ALTER TABLE public.rest_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY read ON public.rest_settings FOR SELECT TO authenticated USING (public.org_role_of(org_id) IS NOT NULL);
CREATE POLICY insert_manager ON public.rest_settings FOR INSERT TO authenticated WITH CHECK (public.org_has_role(org_id, ARRAY['owner','manager']::public.org_role[]));
CREATE POLICY update_manager ON public.rest_settings FOR UPDATE TO authenticated USING (public.org_has_role(org_id, ARRAY['owner','manager']::public.org_role[])) WITH CHECK (public.org_has_role(org_id, ARRAY['owner','manager']::public.org_role[]));
CREATE POLICY service_entitlement ON public.rest_settings AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.org_has_service_access(org_id) AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = rest_settings.org_id AND o.kind = 'restaurant' AND o.archived_at IS NULL))
  WITH CHECK (public.org_has_service_access(org_id) AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = rest_settings.org_id AND o.kind = 'restaurant' AND o.archived_at IS NULL));
CREATE TRIGGER audit AFTER INSERT OR UPDATE ON public.rest_settings FOR EACH ROW EXECUTE FUNCTION public.hosp_audit();

CREATE TABLE public.biz_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  metric text NOT NULL CHECK (metric IN ('revenue','profit','expenses','orders','ticket','occupancy','adr','revpar')),
  target numeric NOT NULL CHECK (target > 0 AND target < 1000000000),
  period text NOT NULL CHECK (period IN ('monthly','yearly')),
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on >= starts_on)
);
CREATE INDEX biz_goals_org_idx ON public.biz_goals (org_id, starts_on);
GRANT SELECT, INSERT, UPDATE ON public.biz_goals TO authenticated;
GRANT ALL ON public.biz_goals TO service_role;
ALTER TABLE public.biz_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY read ON public.biz_goals FOR SELECT TO authenticated USING (public.org_has_role(org_id, ARRAY['owner','manager','finance','viewer']::public.org_role[]));
CREATE POLICY insert_manager ON public.biz_goals FOR INSERT TO authenticated WITH CHECK (public.org_has_role(org_id, ARRAY['owner','manager']::public.org_role[]) AND created_by = auth.uid());
CREATE POLICY update_manager ON public.biz_goals FOR UPDATE TO authenticated USING (public.org_has_role(org_id, ARRAY['owner','manager']::public.org_role[])) WITH CHECK (public.org_has_role(org_id, ARRAY['owner','manager']::public.org_role[]));
CREATE POLICY service_entitlement ON public.biz_goals AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.org_has_service_access(org_id) AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = biz_goals.org_id AND o.kind IN ('restaurant','hospitality') AND o.archived_at IS NULL))
  WITH CHECK (public.org_has_service_access(org_id) AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = biz_goals.org_id AND o.kind IN ('restaurant','hospitality') AND o.archived_at IS NULL));
CREATE FUNCTION public.biz_goal_guard() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP='UPDATE' AND (NEW.org_id <> OLD.org_id OR NEW.created_by <> OLD.created_by) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = NEW.org_id AND (
      (o.kind = 'restaurant' AND NEW.metric IN ('revenue','profit','expenses','orders','ticket')) OR
      (o.kind = 'hospitality' AND NEW.metric IN ('revenue','profit','expenses','occupancy','adr','revpar')))) THEN RAISE EXCEPTION 'invalid_metric'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard BEFORE INSERT OR UPDATE ON public.biz_goals FOR EACH ROW EXECUTE FUNCTION public.biz_goal_guard();
CREATE TRIGGER audit AFTER INSERT OR UPDATE ON public.biz_goals FOR EACH ROW EXECUTE FUNCTION public.hosp_audit();