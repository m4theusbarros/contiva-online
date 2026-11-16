ALTER TABLE public.hosp_reservations ADD COLUMN check_in_time time NOT NULL DEFAULT '14:00', ADD COLUMN check_out_time time NOT NULL DEFAULT '12:00';
ALTER TABLE public.hosp_reservations DROP CONSTRAINT hosp_no_overlap, DROP CONSTRAINT hosp_reservations_check;
ALTER TABLE public.hosp_reservations ADD CONSTRAINT hosp_stay_positive CHECK(check_out+check_out_time>check_in+check_in_time);
ALTER TABLE public.hosp_reservations ADD CONSTRAINT hosp_no_overlap EXCLUDE USING gist(room_id WITH =,tsrange(check_in+check_in_time,check_out+check_out_time,'[)') WITH &&) WHERE(status<>'cancelled');
CREATE OR REPLACE FUNCTION public.hosp_check_block_overlap() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 PERFORM 1 FROM public.hosp_rooms WHERE id=new.room_id FOR UPDATE;
 IF tg_table_name='hosp_room_blocks' THEN
  IF NOT EXISTS(SELECT 1 FROM public.hosp_rooms WHERE id=new.room_id AND org_id=new.org_id) THEN RAISE EXCEPTION 'cross_org'; END IF;
  IF new.active AND (EXISTS(SELECT 1 FROM public.hosp_reservations WHERE room_id=new.room_id AND status<>'cancelled' AND tsrange(check_in+check_in_time,check_out+check_out_time,'[)') && tsrange(new.starts_on::timestamp,new.ends_on::timestamp,'[)')) OR EXISTS(SELECT 1 FROM public.hosp_room_blocks WHERE room_id=new.room_id AND active AND id<>new.id AND daterange(starts_on,ends_on,'[)') && daterange(new.starts_on,new.ends_on,'[)'))) THEN RAISE EXCEPTION 'room_overlap'; END IF;
 ELSE
  IF new.status<>'cancelled' AND EXISTS(SELECT 1 FROM public.hosp_room_blocks WHERE room_id=new.room_id AND active AND tsrange(starts_on::timestamp,ends_on::timestamp,'[)') && tsrange(new.check_in+new.check_in_time,new.check_out+new.check_out_time,'[)')) THEN RAISE EXCEPTION 'room_blocked'; END IF;
 END IF;RETURN new;END $$;