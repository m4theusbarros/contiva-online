CREATE FUNCTION public.hosp_reservation_price_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE derived numeric;
BEGIN
 IF auth.uid() IS NULL OR public.org_has_role(NEW.org_id,ARRAY['owner','manager']::public.org_role[]) THEN RETURN NEW; END IF;
 IF TG_OP='INSERT' THEN
  IF NEW.discount<>0 THEN RAISE EXCEPTION 'price_forbidden'; END IF;
  SELECT coalesce((SELECT t.rate FROM public.hosp_rates t WHERE t.room_id=NEW.room_id AND t.org_id=NEW.org_id AND t.starts_on<=NEW.check_in AND t.ends_on>=NEW.check_in ORDER BY t.starts_on DESC, t.id LIMIT 1), r.base_rate) INTO derived FROM public.hosp_rooms r WHERE r.id=NEW.room_id AND r.org_id=NEW.org_id;
  IF derived IS NULL THEN RAISE EXCEPTION 'org_mismatch'; END IF;
  NEW.daily_rate:=derived;
 ELSIF NEW.daily_rate IS DISTINCT FROM OLD.daily_rate OR NEW.discount IS DISTINCT FROM OLD.discount OR NEW.fees<OLD.fees THEN
  RAISE EXCEPTION 'price_forbidden';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.hosp_reservation_price_guard() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER hosp_reservation_price_guard BEFORE INSERT OR UPDATE ON public.hosp_reservations FOR EACH ROW EXECUTE FUNCTION public.hosp_reservation_price_guard();

REVOKE EXECUTE ON FUNCTION public.hosp_guest_link_info(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hosp_guest_link_info(text) TO service_role;