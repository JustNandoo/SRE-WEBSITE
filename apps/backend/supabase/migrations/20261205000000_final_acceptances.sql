-- Final interview results, independent of registration/document screening.
BEGIN;
CREATE OR REPLACE FUNCTION public.normalize_final_name(value text)
RETURNS text LANGUAGE sql IMMUTABLE STRICT SET search_path = public AS $$
  SELECT lower(trim(regexp_replace(translate(normalize(value, NFKC),
    U&'\200B\200C\200D\2060\FEFF', ''), '[[:space:]]+', ' ', 'g')));
$$;
CREATE TABLE public.final_acceptances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (length(trim(full_name)) BETWEEN 2 AND 150),
  name_key text GENERATED ALWAYS AS (public.normalize_final_name(full_name)) STORED UNIQUE,
  division text NOT NULL CHECK (length(trim(division)) BETWEEN 1 AND 100),
  study_program text NOT NULL DEFAULT '',
  cohort integer CHECK (cohort BETWEEN 2000 AND 2100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.final_acceptances ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only superadmin manages final acceptances" ON public.final_acceptances
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles WHERE id = auth.uid() AND role = 'super-admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE id = auth.uid() AND role = 'super-admin'));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.final_acceptances TO authenticated;
REVOKE ALL ON public.final_acceptances FROM anon;
CREATE TRIGGER final_acceptances_updated_at BEFORE UPDATE ON public.final_acceptances
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE OR REPLACE FUNCTION public.check_final_acceptance(p_name text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE result public.final_acceptances;
BEGIN
  IF p_name IS NULL OR length(trim(p_name)) < 2 OR length(p_name) > 150 THEN
    RAISE EXCEPTION 'Nama tidak valid';
  END IF;
  SELECT * INTO result FROM public.final_acceptances
    WHERE name_key = public.normalize_final_name(p_name);
  IF NOT FOUND THEN
    IF EXISTS (
      SELECT 1 FROM public.registrations
      WHERE public.normalize_final_name(full_name) = public.normalize_final_name(p_name)
    ) THEN
      RETURN jsonb_build_object('result', 'REJECTED');
    END IF;
    RETURN jsonb_build_object('result', 'NOT_FOUND');
  END IF;
  RETURN jsonb_build_object('result', 'ACCEPTED', 'name', result.full_name, 'division', result.division);
END;
$$;
REVOKE ALL ON FUNCTION public.check_final_acceptance(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_final_acceptance(text) TO anon, authenticated;
-- Source: yangketerimasre.xlsx, Sheet1. Imported once; future edits belong to superadmin.
INSERT INTO public.final_acceptances (full_name, division, study_program, cohort) VALUES
('Zahra Aurelia Djanaid', 'WEBDEV', 'D4 Sains Data Terapan', 2025),
('Serafime Angelica Saktian', 'WEBDEV', 'D4 Sains Data Terapan', 2025),
('Galang Cipta Ramadhan', 'WEBDEV', 'D4 Teknik komputer', 2026),
('Aamira Danish Haq', 'FINANCE', 'D4 Teknik Informatika', 2026),
('HANA FAIZAH AZ-ZAHRA', 'FINANCE', 'D4 Teknologi Game', 2026),
('Rahayu Kusumaning Sekar Langit', 'FINANCE', 'D4 Teknik Informatika IUP', 2026),
('Mutiara Salsabila', 'FINANCE', 'D4 Teknologi Rekayasa Internet', 2026),
('Jasmine Aunatullah Uzhma Fadheelah El Zuhud', 'FINANCE', 'D4 Sains Data Terapan', 2026),
('Nawfal Rayhan Subagyo', 'FINANCE', 'D4 Sains Data Terapan', 2026),
('Iqbal Izza Maulana', 'FINANCE', 'D4 Teknologi Rekayasa Keselamatan (K3)', 2026),
('Sakha Ibadil Kiram', 'PR', 'D4 Bisnis Digital', 2026),
('Alfarrel Satrya Miko Fernanda', 'PR', 'D4 Teknologi Rekayasa Multimedia', 2026),
('Anisa Awaliyah', 'PR', 'D4 Sistem Pembangkitan Energi', 2026),
('Queen Zamzami Glimardi', 'PR', 'D4 Sistem Pembangkit Energi', 2026),
('Caida Nurnaddiah Permadi', 'PR', 'D4 Sains Data Terapan', 2025),
('Shafa Salsabila', 'PR', 'D4 Teknik Telekomunikasi', 2026),
('Rahma Aryani', 'EDU', 'D4 Sistem Pembangkitan Energi', 2025),
('Tanaya Akhira Alicia Mukhsinin', 'EDU', 'D4 Teknik Elektronika', 2025),
('Farida Auliya', 'EDU', 'D4 Teknik Telekomunikasi', 2026),
('Bimawan Adz Dzikri', 'EDU', 'D4 Sistem Pembangkitan Energi', 2026),
('ANNISA KHOIROTU SYA''ADZAH', 'EDU', 'D4 Sistem Pembangkitan Energi', 2026),
('Muzamil Habibi', 'EDU', 'D4 Sistem Pembangkitan Energi', 2026),
('Rara Sea Izatuz Zahra', 'EDU', 'D4 Sains Data Terapan', 2026),
('MOH. KHOLILI AMRI', 'EDU', 'D4 Sistem Pembangkitan Energi', 2026),
('Sarisha Kalyani Dzakiyyah', 'EDU', 'D4 Sistem Pembangkitan Energi', 2026),
('HAFIDZ FERNANDO', 'CM', 'D4 Teknik Telekomunikasi', 2025),
('JIHANUN BAKHITAH', 'CM', 'D4 Teknologi Game', 2026),
('NOVIA DIAN PRATAMA', 'CM', 'D4 Teknik Elektronika', 2026),
('MUHAMMAD RAFFI NAUFAL SHALEH', 'CM', 'D4 Teknologi Rekayasa Multimedia', 2026),
('ZAHARA KEISHA SANDRICA', 'CM', 'D4 Bisnis Digital', 2026),
('ACYHFA LUKMAN', 'TREASURE', 'D4 TEKNOLOGI REKAYASA KESELAMATAN', 2026),
('Niko Saputra', 'GRAPHIC DESIGN', 'D4 Teknologi Rekayasa Multimedia', 2026),
('Meysa Cinta Salsabilah', 'GRAPHIC DESIGN', 'D4 Sistem Pembangkit Energi', 2026),
('ELFREDA HERNANDO DAGNA', 'GRAPHIC DESIGN', 'D4 Teknologi Rekayasa Multimedia', 2026),
('Sayyieda Akmal Muchlis', 'GRAPHIC DESIGN', 'D3 Teknik Informatika', 2025),
('Muhammad Aidil Yudhistira Putra', 'GRAPHIC DESIGN', 'D4 Teknik Elektro Industri', 2025),
('Nareswari Dhite Kusumawardani', 'GRAPHIC DESIGN', 'D3 Teknik Telekomunikasi', 2026);
COMMIT;

