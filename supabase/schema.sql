-- ============================================================================
-- Sinar Batik - Skema Database Lengkap, RLS, Fungsi Auth PIN, & Data Awal
-- Jalankan file ini satu kali di Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABEL UTAMA
-- ----------------------------------------------------------------------------

-- Profil karyawan (terhubung ke auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  peran TEXT NOT NULL CHECK (peran IN ('admin', 'kasir')),
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  gagal_login_count INTEGER NOT NULL DEFAULT 0,
  terkunci_hingga TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Master kain (tanpa harga modal; harga modal dipisah ke tabel kain_modal)
CREATE TABLE IF NOT EXISTS public.kain (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  bahan TEXT NOT NULL,
  lebar_cm INTEGER NOT NULL CHECK (lebar_cm > 0),
  harga_eceran INTEGER NOT NULL CHECK (harga_eceran >= 0),
  harga_grosir INTEGER NOT NULL CHECK (harga_grosir >= 0),
  grosir_min_meter INTEGER NOT NULL DEFAULT 20 CHECK (grosir_min_meter > 0),
  harga_roll INTEGER NOT NULL CHECK (harga_roll >= 0),
  isi_roll_meter INTEGER NOT NULL CHECK (isi_roll_meter > 0),
  sisa_meter NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (sisa_meter >= 0),
  minimum_meter NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (minimum_meter >= 0),
  rak TEXT NOT NULL,
  hari_tidak_laku INTEGER NOT NULL DEFAULT 0,
  terlaris BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Varian warna dan lot per kain
CREATE TABLE IF NOT EXISTS public.warna_lot (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kain_id UUID NOT NULL REFERENCES public.kain(id) ON DELETE CASCADE,
  nama_warna TEXT NOT NULL,
  hex_warna TEXT NOT NULL,
  kode_lot TEXT NOT NULL,
  sisa_meter NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (sisa_meter >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (kain_id, nama_warna, kode_lot)
);

-- Harga beli / modal per meter (KHUSUS ADMIN - Kasir dilarang membaca)
CREATE TABLE IF NOT EXISTS public.kain_modal (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kain_id UUID NOT NULL UNIQUE REFERENCES public.kain(id) ON DELETE CASCADE,
  modal_per_meter INTEGER NOT NULL CHECK (modal_per_meter >= 0),
  catatan TEXT,
  updated_by UUID REFERENCES public.profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pemasok kain (KHUSUS ADMIN)
CREATE TABLE IF NOT EXISTS public.pemasok (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL UNIQUE,
  kota TEXT NOT NULL,
  estimasi_kirim TEXT NOT NULL,
  syarat_bayar TEXT NOT NULL,
  minimum_order TEXT NOT NULL,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Transaksi penjualan
CREATE TABLE IF NOT EXISTS public.transaksi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nomor_transaksi TEXT NOT NULL UNIQUE,
  kasir_id UUID NOT NULL REFERENCES public.profiles(id),
  total_harga INTEGER NOT NULL CHECK (total_harga >= 0),
  metode_bayar TEXT NOT NULL DEFAULT 'tunai' CHECK (metode_bayar IN ('tunai', 'transfer', 'qris')),
  jumlah_bayar INTEGER NOT NULL DEFAULT 0 CHECK (jumlah_bayar >= 0),
  kembalian INTEGER NOT NULL DEFAULT 0 CHECK (kembalian >= 0),
  status TEXT NOT NULL DEFAULT 'selesai' CHECK (status IN ('selesai', 'void_diajukan', 'dibatalkan')),
  catatan TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Item detail per transaksi
CREATE TABLE IF NOT EXISTS public.transaksi_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaksi_id UUID NOT NULL REFERENCES public.transaksi(id) ON DELETE CASCADE,
  kain_id UUID NOT NULL REFERENCES public.kain(id),
  warna_lot_id UUID REFERENCES public.warna_lot(id),
  jenis_satuan TEXT NOT NULL CHECK (jenis_satuan IN ('eceran', 'grosir', 'roll')),
  jumlah_meter NUMERIC(10, 2) NOT NULL CHECK (jumlah_meter > 0),
  jumlah_roll INTEGER NOT NULL DEFAULT 0 CHECK (jumlah_roll >= 0),
  harga_satuan INTEGER NOT NULL CHECK (harga_satuan >= 0),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0)
);

-- Riwayat keluar/masuk stok (KHUSUS ADMIN untuk baca/laporan)
CREATE TABLE IF NOT EXISTS public.stok_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kain_id UUID NOT NULL REFERENCES public.kain(id) ON DELETE CASCADE,
  warna_lot_id UUID REFERENCES public.warna_lot(id) ON DELETE SET NULL,
  pemasok_id UUID REFERENCES public.pemasok(id) ON DELETE SET NULL,
  jenis TEXT NOT NULL CHECK (jenis IN ('kain_masuk', 'penjualan', 'penyesuaian', 'void')),
  perubahan_meter NUMERIC(10, 2) NOT NULL,
  sisa_sebelum NUMERIC(10, 2) NOT NULL,
  sisa_sesudah NUMERIC(10, 2) NOT NULL,
  keterangan TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Permintaan pembatalan/void transaksi dari Kasir ke Admin
CREATE TABLE IF NOT EXISTS public.permintaan_void (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaksi_id UUID NOT NULL REFERENCES public.transaksi(id) ON DELETE CASCADE,
  diajukan_oleh UUID NOT NULL REFERENCES public.profiles(id),
  alasan TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak')),
  diputuskan_oleh UUID REFERENCES public.profiles(id),
  catatan_admin TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Log aktivitas sistem (KHUSUS ADMIN)
CREATE TABLE IF NOT EXISTS public.log_aktivitas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id),
  aksi TEXT NOT NULL,
  entitas TEXT NOT NULL,
  entitas_id TEXT,
  detail JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pengaturan toko
CREATE TABLE IF NOT EXISTS public.pengaturan (
  kunci TEXT PRIMARY KEY,
  nilai TEXT NOT NULL,
  keterangan TEXT,
  updated_by UUID REFERENCES public.profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. FUNGSI PEMBANTU & KEAMANAN (RLS + LOGIN PIN)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND aktif = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND peran = 'admin'
      AND aktif = TRUE
  );
$$;

-- Daftar karyawan untuk layar login (aman untuk anon, hanya kolom non-sensitif)
CREATE OR REPLACE FUNCTION public.get_daftar_karyawan_login()
RETURNS TABLE (
  id UUID,
  nama TEXT,
  email TEXT,
  peran TEXT,
  aktif BOOLEAN,
  terkunci_hingga TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, nama, email, peran, aktif, terkunci_hingga
  FROM public.profiles
  ORDER BY
    CASE WHEN peran = 'admin' THEN 0 ELSE 1 END,
    nama ASC;
$$;

-- Catat kegagalan PIN (salah 5 kali mengunci akun 15 menit)
CREATE OR REPLACE FUNCTION public.catat_gagal_login(p_email TEXT)
RETURNS TABLE (
  gagal_count INTEGER,
  terkunci_hingga TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
  v_lock TIMESTAMPTZ;
BEGIN
  SELECT gagal_login_count, profiles.terkunci_hingga
  INTO v_count, v_lock
  FROM public.profiles
  WHERE email = p_email;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_lock IS NOT NULL AND v_lock > NOW() THEN
    RETURN QUERY SELECT v_count, v_lock;
    RETURN;
  END IF;

  -- Jika masa kunci sudah lewat, mulai hitung ulang dari 1
  IF v_lock IS NOT NULL AND v_lock <= NOW() THEN
    v_count := 1;
    v_lock := NULL;
  ELSE
    v_count := COALESCE(v_count, 0) + 1;
  END IF;

  IF v_count >= 5 THEN
    v_lock := NOW() + INTERVAL '15 minutes';
  END IF;

  UPDATE public.profiles
  SET gagal_login_count = v_count,
      terkunci_hingga = v_lock,
      updated_at = NOW()
  WHERE email = p_email;

  RETURN QUERY SELECT v_count, v_lock;
END;
$$;

-- Reset counter kegagalan saat login berhasil
CREATE OR REPLACE FUNCTION public.reset_gagal_login(p_email TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET gagal_login_count = 0,
      terkunci_hingga = NULL,
      updated_at = NOW()
  WHERE email = p_email;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_daftar_karyawan_login() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.catat_gagal_login(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reset_gagal_login(TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kain ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.warna_lot ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kain_modal ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pemasok ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaksi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaksi_item ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stok_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permintaan_void ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.log_aktivitas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pengaturan ENABLE ROW LEVEL SECURITY;

-- PROFILES: pengguna aktif baca profil sendiri; Admin kelola semua
CREATE POLICY "profiles_select_self_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles_insert_admin" ON public.profiles
  FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "profiles_update_admin" ON public.profiles
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "profiles_delete_admin" ON public.profiles
  FOR DELETE USING (public.is_admin());

-- KAIN: Admin & Kasir aktif boleh baca; hanya Admin boleh ubah
CREATE POLICY "kain_select_active" ON public.kain
  FOR SELECT USING (public.is_active_user());
CREATE POLICY "kain_insert_admin" ON public.kain
  FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "kain_update_admin" ON public.kain
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "kain_delete_admin" ON public.kain
  FOR DELETE USING (public.is_admin());

-- WARNA_LOT: Admin & Kasir aktif boleh baca; hanya Admin boleh ubah
CREATE POLICY "warna_lot_select_active" ON public.warna_lot
  FOR SELECT USING (public.is_active_user());
CREATE POLICY "warna_lot_insert_admin" ON public.warna_lot
  FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "warna_lot_update_admin" ON public.warna_lot
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "warna_lot_delete_admin" ON public.warna_lot
  FOR DELETE USING (public.is_admin());

-- KAIN_MODAL: KHUSUS ADMIN (Kasir tidak boleh membaca atau mengubah)
CREATE POLICY "kain_modal_admin_only" ON public.kain_modal
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- PEMASOK: KHUSUS ADMIN (Kasir tidak boleh membaca atau mengubah)
CREATE POLICY "pemasok_admin_only" ON public.pemasok
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- TRANSAKSI: Kasir buat & baca miliknya; Admin baca & kelola semua
CREATE POLICY "transaksi_select_own_or_admin" ON public.transaksi
  FOR SELECT USING (public.is_admin() OR (public.is_active_user() AND kasir_id = auth.uid()));
CREATE POLICY "transaksi_insert_active" ON public.transaksi
  FOR INSERT WITH CHECK (public.is_active_user() AND kasir_id = auth.uid());
CREATE POLICY "transaksi_update_admin" ON public.transaksi
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "transaksi_delete_admin" ON public.transaksi
  FOR DELETE USING (public.is_admin());

-- TRANSAKSI_ITEM: mengikuti kepemilikan transaksi
CREATE POLICY "transaksi_item_select_own_or_admin" ON public.transaksi_item
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.transaksi t
      WHERE t.id = transaksi_item.transaksi_id
        AND t.kasir_id = auth.uid()
        AND public.is_active_user()
    )
  );
CREATE POLICY "transaksi_item_insert_own_or_admin" ON public.transaksi_item
  FOR INSERT WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.transaksi t
      WHERE t.id = transaksi_item.transaksi_id
        AND t.kasir_id = auth.uid()
        AND public.is_active_user()
    )
  );
CREATE POLICY "transaksi_item_update_admin" ON public.transaksi_item
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "transaksi_item_delete_admin" ON public.transaksi_item
  FOR DELETE USING (public.is_admin());

-- STOK_LOG: KHUSUS ADMIN (Kasir tidak boleh membaca log/laporan)
CREATE POLICY "stok_log_admin_only" ON public.stok_log
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- PERMINTAAN_VOID: Kasir boleh ajukan & lihat pengajuan sendiri; hanya Admin setujui/tolak
CREATE POLICY "permintaan_void_select_own_or_admin" ON public.permintaan_void
  FOR SELECT USING (public.is_admin() OR (public.is_active_user() AND diajukan_oleh = auth.uid()));
CREATE POLICY "permintaan_void_insert_active" ON public.permintaan_void
  FOR INSERT WITH CHECK (public.is_active_user() AND diajukan_oleh = auth.uid());
CREATE POLICY "permintaan_void_update_admin" ON public.permintaan_void
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "permintaan_void_delete_admin" ON public.permintaan_void
  FOR DELETE USING (public.is_admin());

-- LOG_AKTIVITAS: KHUSUS ADMIN
CREATE POLICY "log_aktivitas_admin_only" ON public.log_aktivitas
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- PENGATURAN: pengguna aktif boleh baca; hanya Admin boleh ubah
CREATE POLICY "pengaturan_select_active" ON public.pengaturan
  FOR SELECT USING (public.is_active_user());
CREATE POLICY "pengaturan_write_admin" ON public.pengaturan
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. DATA AWAL PENGGUNA (Supabase Auth + Profiles)
-- Password = awalan rahasia tetap ('SinarBatik#Pin2026!') + PIN
-- ----------------------------------------------------------------------------

DO $$
DECLARE
  v_prefix CONSTANT TEXT := 'SinarBatik#Pin2026!';
  v_users RECORD;
  v_uid UUID;
BEGIN
  FOR v_users IN
    SELECT * FROM (VALUES
      ('Pak Hendra', 'hendra@sinarbatik.app', 'admin', TRUE,  '1234'),
      ('Bu Siti',    'siti@sinarbatik.app',   'admin', TRUE,  '2468'),
      ('Rina',       'rina@sinarbatik.app',   'kasir', TRUE,  '1111'),
      ('Dedi',       'dedi@sinarbatik.app',   'kasir', TRUE,  '2222'),
      ('Agus',       'agus@sinarbatik.app',   'kasir', FALSE, '3333')
    ) AS t(nama, email, peran, aktif, pin)
  LOOP
    SELECT id INTO v_uid FROM auth.users WHERE email = v_users.email;

    IF v_uid IS NULL THEN
      v_uid := gen_random_uuid();
      INSERT INTO auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token
      ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        v_uid,
        'authenticated',
        'authenticated',
        v_users.email,
        crypt(v_prefix || v_users.pin, gen_salt('bf')),
        NOW(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object('nama', v_users.nama, 'peran', v_users.peran),
        NOW(),
        NOW(),
        '',
        '',
        '',
        ''
      );

      INSERT INTO auth.identities (
        id,
        user_id,
        identity_data,
        provider,
        provider_id,
        last_sign_in_at,
        created_at,
        updated_at
      ) VALUES (
        gen_random_uuid(),
        v_uid,
        jsonb_build_object('sub', v_uid::text, 'email', v_users.email),
        'email',
        v_uid::text,
        NOW(),
        NOW(),
        NOW()
      );
    END IF;

    INSERT INTO public.profiles (id, nama, email, peran, aktif)
    VALUES (v_uid, v_users.nama, v_users.email, v_users.peran, v_users.aktif)
    ON CONFLICT (email) DO UPDATE
    SET nama = EXCLUDED.nama,
        peran = EXCLUDED.peran,
        aktif = EXCLUDED.aktif;
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 5. DATA AWAL KAIN, WARNA/LOT, MODAL, PEMASOK, PENGATURAN
-- ----------------------------------------------------------------------------

INSERT INTO public.kain (
  kode, nama, bahan, lebar_cm, harga_eceran, harga_grosir, grosir_min_meter,
  harga_roll, isi_roll_meter, sisa_meter, minimum_meter, rak, hari_tidak_laku, terlaris
) VALUES
  ('KTN-001', 'Katun Jepang Motif Bunga', 'Katun', 150, 45000, 41000, 20, 2050000, 50, 120, 40, 'A1', 0, TRUE),
  ('RYN-001', 'Rayon Twill Polos', 'Rayon', 140, 38000, 34000, 20, 1700000, 50, 87, 30, 'A3', 0, FALSE),
  ('STN-001', 'Satin Velvet', 'Satin', 150, 78000, 72000, 20, 2160000, 30, 14, 25, 'B2', 112, FALSE),
  ('DRL-001', 'Drill Hitam', 'Drill', 150, 32000, 29000, 20, 1740000, 60, 96, 50, 'C1', 0, TRUE),
  ('DNM-001', 'Denim 10 oz', 'Denim', 150, 52000, 47000, 20, 1410000, 30, 0, 30, 'C3', 0, FALSE),
  ('LNN-001', 'Linen Natural', 'Linen', 145, 65000, 60000, 20, 2400000, 40, 38, 20, 'B1', 0, FALSE),
  ('BTK-001', 'Batik Cap Pekalongan', 'Batik', 115, 55000, 50000, 20, 1250000, 25, 75, 20, 'D1', 0, TRUE),
  ('KTN-003', 'Katun Poplin Putih', 'Katun', 150, 30000, 27000, 20, 2160000, 80, 18, 50, 'A2', 0, FALSE),
  ('SRG-001', 'Seragam Sekolah Putih', 'Seragam', 150, 28000, 25000, 20, 1500000, 60, 240, 80, 'E1', 0, FALSE),
  ('LNY-001', 'Brokat Prancis Putih Gading', 'Lainnya', 120, 75000, 70000, 20, 1400000, 20, 28, 15, 'F1', 95, FALSE)
ON CONFLICT (kode) DO NOTHING;

-- Harga modal khusus Admin
INSERT INTO public.kain_modal (kain_id, modal_per_meter)
SELECT k.id, m.modal
FROM (VALUES
  ('KTN-001', 28000),
  ('RYN-001', 25000),
  ('STN-001', 55000),
  ('DRL-001', 21000),
  ('DNM-001', 36000),
  ('LNN-001', 46000),
  ('BTK-001', 38000),
  ('KTN-003', 18000),
  ('SRG-001', 18000),
  ('LNY-001', 52000)
) AS m(kode, modal)
JOIN public.kain k ON k.kode = m.kode
ON CONFLICT (kain_id) DO NOTHING;

-- Warna & Lot
INSERT INTO public.warna_lot (kain_id, nama_warna, hex_warna, kode_lot, sisa_meter)
SELECT k.id, w.nama_warna, w.hex_warna, w.kode_lot, w.sisa_meter
FROM (VALUES
  ('KTN-001', 'Merah Muda',   '#E8A0A8', 'A12', 42),
  ('KTN-001', 'Biru Langit',  '#9DBFDF', 'A12', 18),
  ('KTN-001', 'Krem',         '#EFE3C8', 'B07', 60),
  ('RYN-001', 'Hijau Sage',   '#A9B79A', 'R03', 75),
  ('RYN-001', 'Terakota',     '#C4684A', 'R03', 12),
  ('STN-001', 'Maroon',       '#6E1F2E', 'V05', 8),
  ('STN-001', 'Hitam',        '#2B2B2B', 'V05', 6),
  ('BTK-001', 'Soga',         '#7A4B2A', 'P21', 50),
  ('BTK-001', 'Indigo',       '#2E3F6F', 'P22', 25),
  ('DRL-001', 'Hitam',        '#1F1F1F', 'D01', 96),
  ('DNM-001', 'Indigo Denim', '#2B3E5A', 'M01', 0),
  ('LNN-001', 'Natural',      '#D8CFC2', 'L01', 38),
  ('KTN-003', 'Putih',        '#FFFFFF', 'P01', 18),
  ('SRG-001', 'Putih',        '#F8FAFC', 'S01', 240),
  ('LNY-001', 'Putih Gading', '#F5EFE6', 'B01', 28)
) AS w(kode, nama_warna, hex_warna, kode_lot, sisa_meter)
JOIN public.kain k ON k.kode = w.kode
ON CONFLICT (kain_id, nama_warna, kode_lot) DO NOTHING;

-- Pemasok
INSERT INTO public.pemasok (nama, kota, estimasi_kirim, syarat_bayar, minimum_order) VALUES
  ('CV Mekar Textile',           'Bandung',    '2-3 hari', 'tempo 14 hari',    'min 5 roll'),
  ('UD Solo Drill Jaya',         'Solo',       '3 hari',   'tunai',            'min 3 roll'),
  ('Batik Pekalongan Sejahtera', 'Pekalongan', '1 hari',   'tempo 7 hari',     'min 20 m'),
  ('PT Surabaya Tekstil Prima',  'Surabaya',   '4-5 hari', 'transfer di muka', 'min 10 roll')
ON CONFLICT (nama) DO NOTHING;

-- Pengaturan dasar
INSERT INTO public.pengaturan (kunci, nilai, keterangan) VALUES
  ('nama_toko', 'Sinar Batik', 'Nama toko yang tampil di aplikasi dan struk'),
  ('batas_grosir_meter', '20', 'Minimal pembelian meter untuk otomatis harga grosir'),
  ('maks_gagal_pin', '5', 'Maksimal salah PIN sebelum akun dikunci'),
  ('durasi_kunci_menit', '15', 'Durasi penguncian akun setelah salah PIN 5 kali')
ON CONFLICT (kunci) DO NOTHING;
