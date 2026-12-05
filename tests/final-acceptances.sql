-- Run ONLY against a disposable local PostgreSQL database.
\set ON_ERROR_STOP on
DO $$ BEGIN CREATE ROLE anon; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE authenticated; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
 SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
GRANT USAGE ON SCHEMA public, auth TO anon, authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
CREATE TABLE public.user_roles (id uuid PRIMARY KEY, role text);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_role ON public.user_roles FOR SELECT TO authenticated USING (id = auth.uid());
GRANT SELECT ON public.user_roles TO authenticated;
INSERT INTO public.user_roles VALUES
('00000000-0000-0000-0000-000000000001', 'super-admin'),
('00000000-0000-0000-0000-000000000002', 'p-level');
CREATE TABLE public.registrations (full_name text NOT NULL);
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
INSERT INTO public.registrations VALUES ('Pendaftar Belum Diterima'), ('Peserta Tes SRE');
CREATE FUNCTION public.update_updated_at_column() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
\ir ../apps/backend/supabase/migrations/20261205000000_final_acceptances.sql
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.final_acceptances) = 37, '37 spreadsheet records';
  ASSERT (SELECT count(DISTINCT division) FROM public.final_acceptances) = 7, '7 divisions';
END $$;
SET ROLE anon;
DO $$
BEGIN
  ASSERT public.check_final_acceptance('  ZAHRA   AURELIA DJANAID  ')->>'result' = 'ACCEPTED', 'case and spaces';
  ASSERT public.check_final_acceptance(U&'\2060Galang Cipta Ramadhan')->>'division' = 'WEBDEV', 'invisible characters';
  ASSERT public.check_final_acceptance('Peserta Tidak Terdaftar')->>'result' = 'NOT_FOUND', 'unknown name';
  ASSERT public.check_final_acceptance('Zahra')->>'result' = 'NOT_FOUND', 'no partial match';
  ASSERT public.check_final_acceptance('pendaftar  belum diterima')->>'result' = 'REJECTED', 'known registrant not accepted';
  ASSERT public.check_final_acceptance('Pendaftar Belum Diterim')->>'result' = 'NOT_FOUND', 'typo is not rejection';
  BEGIN
    PERFORM * FROM public.final_acceptances;
    RAISE EXCEPTION 'anon could list accepted people';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
DO $$
DECLARE affected integer;
BEGIN
  ASSERT (SELECT count(*) FROM public.final_acceptances) = 0, 'p-level cannot list';
  BEGIN
    INSERT INTO public.final_acceptances(full_name,division) VALUES ('Tes Akses Terlarang', 'WEBDEV');
    RAISE EXCEPTION 'p-level could insert';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  UPDATE public.final_acceptances SET division = 'HR';
  GET DIAGNOSTICS affected = ROW_COUNT;
  ASSERT affected = 0, 'p-level cannot update';
END $$;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
DO $$
DECLARE test_id uuid;
BEGIN
  ASSERT (SELECT count(*) FROM public.final_acceptances) = 37, 'superadmin list';
  INSERT INTO public.final_acceptances(full_name,division,study_program,cohort)
    VALUES ('Peserta Tes SRE', 'EDU', 'D4 Sains Data Terapan', 2026) RETURNING id INTO test_id;
  ASSERT public.check_final_acceptance('peserta tes sre')->>'division' = 'EDU', 'create -> public';
  UPDATE public.final_acceptances SET division = 'WEBDEV' WHERE id = test_id;
  ASSERT public.check_final_acceptance('peserta tes sre')->>'division' = 'WEBDEV', 'edit -> public';
  BEGIN
    INSERT INTO public.final_acceptances(full_name,division) VALUES ('  PESERTA   TES SRE ', 'EDU');
    RAISE EXCEPTION 'duplicate accepted';
  EXCEPTION WHEN unique_violation THEN NULL; END;
  DELETE FROM public.final_acceptances WHERE id = test_id;
  ASSERT public.check_final_acceptance('peserta tes sre')->>'result' = 'REJECTED', 'delete -> public';
END $$;
RESET ROLE;
SELECT 'PASS: spreadsheet seed, name lookup, superadmin CRUD, and access controls' AS result;
