-- Final interview announcement controls, independent of document screening.
BEGIN;
CREATE TABLE public.final_announcement_settings (
  id integer PRIMARY KEY CHECK (id = 1),
  released boolean NOT NULL DEFAULT false,
  whatsapp_url text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT valid_final_whatsapp_url CHECK (
    whatsapp_url IS NULL OR whatsapp_url ~ '^https://chat[.]whatsapp[.]com/[A-Za-z0-9]{10,128}/?([?][A-Za-z0-9_=&%.-]+)?$'
  ),
  CONSTRAINT release_requires_whatsapp CHECK (NOT released OR whatsapp_url IS NOT NULL)
);
INSERT INTO public.final_announcement_settings (id) VALUES (1);
ALTER TABLE public.final_announcement_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Superadmin reads final announcement settings"
  ON public.final_announcement_settings FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE id = auth.uid() AND role = 'super-admin'));
CREATE POLICY "Superadmin updates final announcement settings"
  ON public.final_announcement_settings FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE id = auth.uid() AND role = 'super-admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE id = auth.uid() AND role = 'super-admin'));
REVOKE ALL ON public.final_announcement_settings FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.final_announcement_settings TO authenticated;
CREATE TRIGGER final_announcement_settings_updated_at BEFORE UPDATE ON public.final_announcement_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.get_final_announcement_status()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('released', coalesce(
    (SELECT released AND whatsapp_url IS NOT NULL FROM public.final_announcement_settings WHERE id = 1), false));
$$;
REVOKE ALL ON FUNCTION public.get_final_announcement_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_final_announcement_status() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_final_acceptance(p_name text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  result public.final_acceptances;
  settings public.final_announcement_settings;
BEGIN
  SELECT * INTO settings FROM public.final_announcement_settings WHERE id = 1;
  IF NOT FOUND OR NOT settings.released OR settings.whatsapp_url IS NULL THEN
    RETURN jsonb_build_object('result', 'UNRELEASED');
  END IF;
  IF p_name IS NULL OR length(trim(p_name)) < 2 OR length(p_name) > 150 THEN
    RAISE EXCEPTION 'Nama tidak valid';
  END IF;
  SELECT * INTO result FROM public.final_acceptances
    WHERE name_key = public.normalize_final_name(p_name);
  IF NOT FOUND THEN
    IF EXISTS (SELECT 1 FROM public.registrations
      WHERE public.normalize_final_name(full_name) = public.normalize_final_name(p_name)) THEN
      RETURN jsonb_build_object('result', 'REJECTED');
    END IF;
    RETURN jsonb_build_object('result', 'NOT_FOUND');
  END IF;
  RETURN jsonb_build_object('result', 'ACCEPTED', 'name', result.full_name,
    'division', result.division, 'link', settings.whatsapp_url);
END;
$$;
REVOKE ALL ON FUNCTION public.check_final_acceptance(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_final_acceptance(text) TO anon, authenticated;
COMMIT;
