-- Run ONLY in a new disposable PostgreSQL database.
\set ON_ERROR_STOP on
\ir final-acceptances.sql
\ir ../apps/backend/supabase/migrations/20261205000001_final_announcement_settings.sql
SET ROLE anon;
DO $$
BEGIN
  ASSERT public.get_final_announcement_status() = '{"released":false}'::jsonb, 'closed by default';
  ASSERT public.check_final_acceptance('Zahra Aurelia Djanaid') = '{"result":"UNRELEASED"}'::jsonb, 'cannot bypass closed gate';
  ASSERT public.check_final_acceptance('Pendaftar Belum Diterima')->>'result' = 'UNRELEASED', 'rejections hidden too';
  BEGIN
    PERFORM * FROM public.final_announcement_settings;
    RAISE EXCEPTION 'anon can read group link';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
DO $$
DECLARE affected integer;
BEGIN
  ASSERT (SELECT count(*) FROM public.final_announcement_settings) = 0, 'p-level cannot read settings';
  UPDATE public.final_announcement_settings SET released = true;
  GET DIAGNOSTICS affected = ROW_COUNT;
  ASSERT affected = 0, 'p-level cannot release';
END $$;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
DO $$
BEGIN
  BEGIN
    UPDATE public.final_announcement_settings SET released = true WHERE id = 1;
    RAISE EXCEPTION 'release without link allowed';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN
    UPDATE public.final_announcement_settings SET whatsapp_url = 'https://evil.example/group' WHERE id = 1;
    RAISE EXCEPTION 'non WhatsApp URL allowed';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN
    UPDATE public.final_announcement_settings SET whatsapp_url = 'https://chat.whatsapp.com.evil.example/TestInviteCode1234567890' WHERE id = 1;
    RAISE EXCEPTION 'lookalike URL allowed';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN
    UPDATE public.final_announcement_settings SET whatsapp_url = '' WHERE id = 1;
    RAISE EXCEPTION 'blank URL allowed';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
UPDATE public.final_announcement_settings SET whatsapp_url = 'https://chat.whatsapp.com/TestInviteCode1234567890', released = true WHERE id = 1;
RESET ROLE;
SET ROLE anon;
DO $$
BEGIN
  ASSERT public.get_final_announcement_status() = '{"released":true}'::jsonb, 'public status hides link';
  ASSERT public.check_final_acceptance('Zahra Aurelia Djanaid')->>'link' = 'https://chat.whatsapp.com/TestInviteCode1234567890', 'accepted receives group link';
  ASSERT public.check_final_acceptance('Pendaftar Belum Diterima') = '{"result":"REJECTED"}'::jsonb, 'rejected receives no group link';
  ASSERT public.check_final_acceptance('Unknown Person Test') = '{"result":"NOT_FOUND"}'::jsonb, 'unknown receives no group link';
END $$;
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
UPDATE public.final_announcement_settings SET released = false WHERE id = 1;
RESET ROLE;
SET ROLE anon;
DO $$
BEGIN
  ASSERT public.check_final_acceptance('Zahra Aurelia Djanaid') = '{"result":"UNRELEASED"}'::jsonb, 'closing blocks previously accepted names immediately';
END $$;
RESET ROLE;
SELECT 'PASS: release gate, required WhatsApp, role restrictions, and selective group access' AS result;
