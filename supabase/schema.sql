-- ============================================================================
-- Sinar Batik - Skema Database Lengkap, RLS 4 Peran, RPC, & 6 Akun Awal
-- Jalankan file ini di Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABEL UTAMA
-- ----------------------------------------------------------------------------

-- Profil karyawan (terhubung ke auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE,
  nama TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  peran TEXT NOT NULL,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  gagal_login_count INTEGER NOT NULL DEFAULT 0,
  terkunci_hingga TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pastikan kolom username dan constraint peran terbaru jika tabel sudah ada
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username TEXT;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_peran_check;
UPDATE public.profiles SET peran = 'manager' WHERE peran = 'admin';
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_peran_check
  CHECK (peran IN ('owner', 'manager', 'admin_gudang', 'kasir'));

CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_unique_idx
  ON public.profiles (LOWER(username));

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
  foto_url TEXT,
  gramasi TEXT,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  hari_tidak_laku INTEGER NOT NULL DEFAULT 0,
  terlaris BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.kain ADD COLUMN IF NOT EXISTS foto_url TEXT;
ALTER TABLE public.kain ADD COLUMN IF NOT EXISTS gramasi TEXT;
ALTER TABLE public.kain ADD COLUMN IF NOT EXISTS aktif BOOLEAN NOT NULL DEFAULT TRUE;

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

-- Harga beli / modal per meter (KHUSUS OWNER & MANAGER)
CREATE TABLE IF NOT EXISTS public.kain_modal (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kain_id UUID NOT NULL UNIQUE REFERENCES public.kain(id) ON DELETE CASCADE,
  modal_per_meter INTEGER NOT NULL CHECK (modal_per_meter >= 0),
  catatan TEXT,
  updated_by UUID REFERENCES public.profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pemasok kain (KHUSUS OWNER & MANAGER)
CREATE TABLE IF NOT EXISTS public.pemasok (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL UNIQUE,
  kota TEXT NOT NULL,
  jenis_kain TEXT,
  kontak_wa TEXT,
  alamat TEXT,
  estimasi_kirim TEXT NOT NULL,
  syarat_bayar TEXT NOT NULL,
  minimum_order TEXT NOT NULL,
  catatan_kualitas TEXT,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.pemasok ADD COLUMN IF NOT EXISTS jenis_kain TEXT;
ALTER TABLE public.pemasok ADD COLUMN IF NOT EXISTS kontak_wa TEXT;
ALTER TABLE public.pemasok ADD COLUMN IF NOT EXISTS alamat TEXT;
ALTER TABLE public.pemasok ADD COLUMN IF NOT EXISTS catatan_kualitas TEXT;

-- Transaksi penjualan
CREATE TABLE IF NOT EXISTS public.transaksi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nomor_transaksi TEXT NOT NULL UNIQUE,
  kasir_id UUID NOT NULL REFERENCES public.profiles(id),
  nama_pelanggan TEXT,
  subtotal_kotor INTEGER NOT NULL DEFAULT 0 CHECK (subtotal_kotor >= 0),
  diskon_nominal INTEGER NOT NULL DEFAULT 0 CHECK (diskon_nominal >= 0),
  total_harga INTEGER NOT NULL CHECK (total_harga >= 0),
  metode_bayar TEXT NOT NULL DEFAULT 'tunai' CHECK (metode_bayar IN ('tunai', 'qris', 'transfer', 'ewallet')),
  jumlah_bayar INTEGER NOT NULL DEFAULT 0 CHECK (jumlah_bayar >= 0),
  kembalian INTEGER NOT NULL DEFAULT 0 CHECK (kembalian >= 0),
  status TEXT NOT NULL DEFAULT 'selesai' CHECK (status IN ('selesai', 'void_diajukan', 'dibatalkan')),
  catatan TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.transaksi ADD COLUMN IF NOT EXISTS nama_pelanggan TEXT;
ALTER TABLE public.transaksi ADD COLUMN IF NOT EXISTS subtotal_kotor INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.transaksi ADD COLUMN IF NOT EXISTS diskon_nominal INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.transaksi ADD COLUMN IF NOT EXISTS jumlah_bayar INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.transaksi ADD COLUMN IF NOT EXISTS kembalian INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.transaksi ADD COLUMN IF NOT EXISTS catatan TEXT;

ALTER TABLE public.transaksi DROP CONSTRAINT IF EXISTS transaksi_metode_bayar_check;
ALTER TABLE public.transaksi
  ADD CONSTRAINT transaksi_metode_bayar_check
  CHECK (metode_bayar IN ('tunai', 'qris', 'transfer', 'ewallet'));

-- Item detail per transaksi
CREATE TABLE IF NOT EXISTS public.transaksi_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaksi_id UUID NOT NULL REFERENCES public.transaksi(id) ON DELETE CASCADE,
  kain_id UUID NOT NULL REFERENCES public.kain(id),
  warna_lot_id UUID REFERENCES public.warna_lot(id),
  jenis_satuan TEXT NOT NULL,
  jumlah_meter NUMERIC(10, 2) NOT NULL CHECK (jumlah_meter > 0),
  jumlah_roll INTEGER NOT NULL DEFAULT 0 CHECK (jumlah_roll >= 0),
  harga_satuan INTEGER NOT NULL CHECK (harga_satuan >= 0),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0)
);

ALTER TABLE public.transaksi_item DROP CONSTRAINT IF EXISTS transaksi_item_jenis_satuan_check;
ALTER TABLE public.transaksi_item
  ADD CONSTRAINT transaksi_item_jenis_satuan_check
  CHECK (jenis_satuan IN ('eceran', 'grosir', 'yard', 'roll'));

-- Master pelanggan toko kain (penjahit, konveksi, umum)
CREATE TABLE IF NOT EXISTS public.pelanggan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  telepon TEXT,
  alamat TEXT,
  tipe TEXT NOT NULL DEFAULT 'umum' CHECK (tipe IN ('umum', 'penjahit', 'konveksi', 'butik')),
  catatan TEXT,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Riwayat keluar/masuk stok (KHUSUS OWNER & MANAGER untuk baca/laporan)
CREATE TABLE IF NOT EXISTS public.stok_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kain_id UUID NOT NULL REFERENCES public.kain(id) ON DELETE CASCADE,
  warna_lot_id UUID REFERENCES public.warna_lot(id) ON DELETE SET NULL,
  pemasok_id UUID REFERENCES public.pemasok(id) ON DELETE SET NULL,
  jenis TEXT NOT NULL,
  perubahan_meter NUMERIC(10, 2) NOT NULL,
  sisa_sebelum NUMERIC(10, 2) NOT NULL,
  sisa_sesudah NUMERIC(10, 2) NOT NULL,
  keterangan TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.stok_log DROP CONSTRAINT IF EXISTS stok_log_jenis_check;
ALTER TABLE public.stok_log
  ADD CONSTRAINT stok_log_jenis_check
  CHECK (jenis IN ('kain_masuk', 'kain_keluar', 'penjualan', 'koreksi_stok', 'sisa_potongan', 'penyesuaian', 'void', 'retur'));

-- Permintaan pembatalan/void transaksi dari Kasir ke Manager/Owner
CREATE TABLE IF NOT EXISTS public.permintaan_void (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaksi_id UUID NOT NULL REFERENCES public.transaksi(id) ON DELETE CASCADE,
  diajukan_oleh UUID NOT NULL REFERENCES public.profiles(id),
  jenis TEXT NOT NULL DEFAULT 'void' CHECK (jenis IN ('void', 'retur')),
  alasan TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak')),
  diputuskan_oleh UUID REFERENCES public.profiles(id),
  catatan_admin TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.permintaan_void ADD COLUMN IF NOT EXISTS jenis TEXT NOT NULL DEFAULT 'void';
ALTER TABLE public.permintaan_void ADD COLUMN IF NOT EXISTS catatan_admin TEXT;

-- Tutup shift kasir
CREATE TABLE IF NOT EXISTS public.shift_kasir (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kasir_id UUID NOT NULL REFERENCES public.profiles(id),
  kas_awal INTEGER NOT NULL DEFAULT 0 CHECK (kas_awal >= 0),
  total_tunai INTEGER NOT NULL DEFAULT 0 CHECK (total_tunai >= 0),
  total_qris INTEGER NOT NULL DEFAULT 0 CHECK (total_qris >= 0),
  total_transfer INTEGER NOT NULL DEFAULT 0 CHECK (total_transfer >= 0),
  kas_fisik_akhir INTEGER NOT NULL DEFAULT 0 CHECK (kas_fisik_akhir >= 0),
  selisih_kas INTEGER NOT NULL DEFAULT 0,
  catatan TEXT,
  dibuka_pada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ditutup_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Log aktivitas sistem (KHUSUS OWNER & MANAGER)
CREATE TABLE IF NOT EXISTS public.log_aktivitas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id),
  aksi TEXT NOT NULL,
  entitas TEXT NOT NULL,
  entitas_id TEXT,
  detail JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pengaturan toko (hanya OWNER yang boleh ubah)
CREATE TABLE IF NOT EXISTS public.pengaturan (
  kunci TEXT PRIMARY KEY,
  nilai TEXT NOT NULL,
  keterangan TEXT,
  updated_by UUID REFERENCES public.profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. FUNGSI PEMBANTU PERAN & KEAMANAN
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT peran
  FROM public.profiles
  WHERE id = auth.uid()
    AND aktif = TRUE;
$$;

CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS TABLE (
  id UUID,
  username TEXT,
  nama TEXT,
  email TEXT,
  peran TEXT,
  aktif BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, username, nama, email, peran, aktif
  FROM public.profiles
  WHERE id = auth.uid()
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND aktif = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND peran = 'owner' AND aktif = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_owner_or_manager()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND peran IN ('owner', 'manager') AND aktif = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_warehouse_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND peran IN ('owner', 'manager', 'admin_gudang') AND aktif = TRUE
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. FUNGSI LOGIN BERBASIS USERNAME (TANPA MEMBOCORKAN DAFTAR NAMA)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.cek_status_login_username(p_username TEXT)
RETURNS TABLE (
  email TEXT,
  aktif BOOLEAN,
  terkunci_hingga TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email, aktif, terkunci_hingga
  FROM public.profiles
  WHERE LOWER(username) = LOWER(TRIM(p_username))
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.catat_gagal_login_username(p_username TEXT)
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
  WHERE LOWER(username) = LOWER(TRIM(p_username));

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_lock IS NOT NULL AND v_lock > NOW() THEN
    RETURN QUERY SELECT v_count, v_lock;
    RETURN;
  END IF;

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
  WHERE LOWER(username) = LOWER(TRIM(p_username));

  RETURN QUERY SELECT v_count, v_lock;
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_gagal_login_username(p_username TEXT)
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
  WHERE LOWER(username) = LOWER(TRIM(p_username));
END;
$$;

GRANT EXECUTE ON FUNCTION public.cek_status_login_username(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.catat_gagal_login_username(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reset_gagal_login_username(TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 4. RPC PENGELOLAAN PENGGUNA (OWNER & MANAGER) + LOG AKTIVITAS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_tambah_karyawan(
  p_nama TEXT,
  p_username TEXT,
  p_peran TEXT,
  p_sandi_6_angka TEXT,
  p_prefix TEXT DEFAULT 'SinarBatikPin2026!'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_role TEXT := public.get_my_role();
  v_uid UUID;
  v_clean_username TEXT := LOWER(REGEXP_REPLACE(TRIM(p_username), '\s+', '', 'g'));
  v_email TEXT := v_clean_username || '@sinarbatik.app';
BEGIN
  IF v_actor_role NOT IN ('owner', 'manager') THEN
    RAISE EXCEPTION 'Anda tidak memiliki izin menambah karyawan.';
  END IF;

  IF v_actor_role = 'manager' AND p_peran = 'owner' THEN
    RAISE EXCEPTION 'Manager tidak diizinkan membuat akun Owner.';
  END IF;

  IF p_peran NOT IN ('owner', 'manager', 'admin_gudang', 'kasir') THEN
    RAISE EXCEPTION 'Peran karyawan tidak valid.';
  END IF;

  IF p_sandi_6_angka !~ '^\d{6}$' THEN
    RAISE EXCEPTION 'Kata sandi harus terdiri dari tepat 6 angka.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.profiles WHERE LOWER(username) = v_clean_username) THEN
    RAISE EXCEPTION 'Nama pengguna "%" sudah digunakan.', v_clean_username;
  END IF;

  v_uid := gen_random_uuid();

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    v_uid, 'authenticated', 'authenticated', v_email,
    crypt(p_prefix || p_sandi_6_angka, gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('nama', TRIM(p_nama), 'username', v_clean_username, 'peran', p_peran),
    NOW(), NOW(), '', '', '', ''
  );

  INSERT INTO auth.identities (
    id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(), v_uid,
    jsonb_build_object('sub', v_uid::text, 'email', v_email, 'email_verified', true),
    'email', v_uid::text, NOW(), NOW(), NOW()
  );

  INSERT INTO public.profiles (id, username, nama, email, peran, aktif)
  VALUES (v_uid, v_clean_username, TRIM(p_nama), v_email, p_peran, TRUE);

  INSERT INTO public.log_aktivitas (user_id, aksi, entitas, entitas_id, detail)
  VALUES (
    auth.uid(),
    'tambah_karyawan',
    'profiles',
    v_uid::text,
    jsonb_build_object('username', v_clean_username, 'nama', TRIM(p_nama), 'peran', p_peran)
  );

  RETURN v_uid;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_reset_sandi(
  p_target_id UUID,
  p_sandi_baru TEXT,
  p_prefix TEXT DEFAULT 'SinarBatikPin2026!'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_role TEXT := public.get_my_role();
  v_target RECORD;
BEGIN
  IF v_actor_role NOT IN ('owner', 'manager') THEN
    RAISE EXCEPTION 'Anda tidak memiliki izin mengatur ulang kata sandi.';
  END IF;

  IF p_sandi_baru !~ '^\d{6}$' THEN
    RAISE EXCEPTION 'Kata sandi baru harus terdiri dari tepat 6 angka.';
  END IF;

  SELECT * INTO v_target FROM public.profiles WHERE id = p_target_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Karyawan tidak ditemukan.';
  END IF;

  IF v_actor_role = 'manager' AND v_target.peran = 'owner' THEN
    RAISE EXCEPTION 'Manager tidak diizinkan mengubah kata sandi Owner.';
  END IF;

  UPDATE auth.users
  SET encrypted_password = crypt(p_prefix || p_sandi_baru, gen_salt('bf')),
      updated_at = NOW()
  WHERE id = p_target_id;

  UPDATE public.profiles
  SET gagal_login_count = 0,
      terkunci_hingga = NULL,
      updated_at = NOW()
  WHERE id = p_target_id;

  INSERT INTO public.log_aktivitas (user_id, aksi, entitas, entitas_id, detail)
  VALUES (
    auth.uid(),
    'reset_kata_sandi',
    'profiles',
    p_target_id::text,
    jsonb_build_object('username', v_target.username, 'nama', v_target.nama)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_ubah_status_karyawan(
  p_target_id UUID,
  p_aktif BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_role TEXT := public.get_my_role();
  v_target RECORD;
BEGIN
  IF v_actor_role NOT IN ('owner', 'manager') THEN
    RAISE EXCEPTION 'Anda tidak memiliki izin mengubah status karyawan.';
  END IF;

  IF p_target_id = auth.uid() AND p_aktif = FALSE THEN
    RAISE EXCEPTION 'Anda tidak dapat menonaktifkan akun Anda sendiri.';
  END IF;

  SELECT * INTO v_target FROM public.profiles WHERE id = p_target_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Karyawan tidak ditemukan.';
  END IF;

  IF v_actor_role = 'manager' AND v_target.peran = 'owner' THEN
    RAISE EXCEPTION 'Manager tidak diizinkan mengubah status akun Owner.';
  END IF;

  UPDATE public.profiles
  SET aktif = p_aktif,
      updated_at = NOW()
  WHERE id = p_target_id;

  INSERT INTO public.log_aktivitas (user_id, aksi, entitas, entitas_id, detail)
  VALUES (
    auth.uid(),
    CASE WHEN p_aktif THEN 'aktifkan_karyawan' ELSE 'nonaktifkan_karyawan' END,
    'profiles',
    p_target_id::text,
    jsonb_build_object('username', v_target.username, 'nama', v_target.nama, 'aktif', p_aktif)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_tambah_karyawan(TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reset_sandi(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_ubah_status_karyawan(UUID, BOOLEAN) TO authenticated;

-- ----------------------------------------------------------------------------
-- 5. RPC KAIN MASUK, KAIN KELUAR, KASIR, & VOID
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.catat_kain_masuk(
  p_kain_id UUID,
  p_warna_lot_id UUID,
  p_pemasok_id UUID,
  p_jumlah_meter NUMERIC,
  p_keterangan TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_kain RECORD;
BEGIN
  IF NOT public.is_warehouse_staff() THEN
    RAISE EXCEPTION 'Anda tidak memiliki izin mencatat Kain Masuk.';
  END IF;

  IF p_jumlah_meter IS NULL OR p_jumlah_meter <= 0 THEN
    RAISE EXCEPTION 'Jumlah meter harus lebih dari 0.';
  END IF;

  SELECT * INTO v_kain FROM public.kain WHERE id = p_kain_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kain tidak ditemukan.';
  END IF;

  IF p_warna_lot_id IS NOT NULL THEN
    UPDATE public.warna_lot
    SET sisa_meter = sisa_meter + p_jumlah_meter,
        updated_at = NOW()
    WHERE id = p_warna_lot_id AND kain_id = p_kain_id;
  END IF;

  UPDATE public.kain
  SET sisa_meter = sisa_meter + p_jumlah_meter,
      updated_at = NOW()
  WHERE id = p_kain_id;

  INSERT INTO public.stok_log (
    kain_id, warna_lot_id, pemasok_id, jenis, perubahan_meter,
    sisa_sebelum, sisa_sesudah, keterangan, created_by
  ) VALUES (
    p_kain_id, p_warna_lot_id,
    CASE WHEN public.is_owner_or_manager() THEN p_pemasok_id ELSE NULL END,
    'kain_masuk', p_jumlah_meter,
    v_kain.sisa_meter, v_kain.sisa_meter + p_jumlah_meter,
    COALESCE(NULLIF(TRIM(p_keterangan), ''), 'Kain Masuk'),
    auth.uid()
  );

  INSERT INTO public.log_aktivitas (user_id, aksi, entitas, entitas_id, detail)
  VALUES (
    auth.uid(), 'kain_masuk', 'kain', p_kain_id::text,
    jsonb_build_object('kode', v_kain.kode, 'jumlah_meter', p_jumlah_meter)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.catat_kain_keluar(
  p_kain_id UUID,
  p_warna_lot_id UUID,
  p_jumlah_meter NUMERIC,
  p_alasan TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_kain RECORD;
  v_lot RECORD;
BEGIN
  IF NOT public.is_warehouse_staff() THEN
    RAISE EXCEPTION 'Anda tidak memiliki izin mencatat Kain Keluar.';
  END IF;

  IF p_jumlah_meter IS NULL OR p_jumlah_meter <= 0 THEN
    RAISE EXCEPTION 'Jumlah meter harus lebih dari 0.';
  END IF;

  IF NULLIF(TRIM(p_alasan), '') IS NULL THEN
    RAISE EXCEPTION 'Alasan Kain Keluar wajib diisi.';
  END IF;

  SELECT * INTO v_kain FROM public.kain WHERE id = p_kain_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kain tidak ditemukan.';
  END IF;

  IF p_warna_lot_id IS NOT NULL THEN
    SELECT * INTO v_lot FROM public.warna_lot
    WHERE id = p_warna_lot_id AND kain_id = p_kain_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Warna/lot tidak ditemukan.';
    END IF;
    IF v_lot.sisa_meter < p_jumlah_meter THEN
      RAISE EXCEPTION 'Sisa Meter lot % tidak mencukupi (tersedia % m).', v_lot.kode_lot, v_lot.sisa_meter;
    END IF;
    UPDATE public.warna_lot
    SET sisa_meter = sisa_meter - p_jumlah_meter, updated_at = NOW()
    WHERE id = v_lot.id;
  END IF;

  IF v_kain.sisa_meter < p_jumlah_meter THEN
    RAISE EXCEPTION 'Sisa Meter kain % tidak mencukupi (tersedia % m).', v_kain.nama, v_kain.sisa_meter;
  END IF;

  UPDATE public.kain
  SET sisa_meter = sisa_meter - p_jumlah_meter, updated_at = NOW()
  WHERE id = p_kain_id;

  INSERT INTO public.stok_log (
    kain_id, warna_lot_id, jenis, perubahan_meter,
    sisa_sebelum, sisa_sesudah, keterangan, created_by
  ) VALUES (
    p_kain_id, p_warna_lot_id, 'kain_keluar', -p_jumlah_meter,
    v_kain.sisa_meter, v_kain.sisa_meter - p_jumlah_meter,
    TRIM(p_alasan), auth.uid()
  );

  INSERT INTO public.log_aktivitas (user_id, aksi, entitas, entitas_id, detail)
  VALUES (
    auth.uid(), 'kain_keluar', 'kain', p_kain_id::text,
    jsonb_build_object('kode', v_kain.kode, 'jumlah_meter', p_jumlah_meter, 'alasan', TRIM(p_alasan))
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.buat_transaksi_kasir(
  p_nama_pelanggan TEXT,
  p_subtotal_kotor INTEGER,
  p_diskon_nominal INTEGER,
  p_total_harga INTEGER,
  p_metode_bayar TEXT,
  p_jumlah_bayar INTEGER,
  p_kembalian INTEGER,
  p_catatan TEXT,
  p_items JSONB
)
RETURNS TABLE (
  id UUID,
  nomor_transaksi TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_trx_id UUID;
  v_nomor TEXT;
  v_created TIMESTAMPTZ;
  v_item JSONB;
  v_kain RECORD;
  v_lot RECORD;
  v_qty NUMERIC(10, 2);
  v_roll INTEGER;
BEGIN
  IF NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Sesi tidak aktif. Silakan masuk ulang.';
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Keranjang masih kosong. Tambahkan minimal 1 kain sebelum bayar.';
  END IF;

  v_nomor := 'SB-' || TO_CHAR(NOW(), 'YYYYMMDD-HH24MISS') || '-' || SUBSTR(gen_random_uuid()::TEXT, 1, 4);

  INSERT INTO public.transaksi (
    nomor_transaksi, kasir_id, nama_pelanggan, subtotal_kotor, diskon_nominal,
    total_harga, metode_bayar, jumlah_bayar, kembalian, status, catatan
  ) VALUES (
    v_nomor, v_uid, NULLIF(TRIM(p_nama_pelanggan), ''), COALESCE(p_subtotal_kotor, 0),
    COALESCE(p_diskon_nominal, 0), p_total_harga, p_metode_bayar,
    COALESCE(p_jumlah_bayar, p_total_harga), COALESCE(p_kembalian, 0),
    'selesai', NULLIF(TRIM(p_catatan), '')
  )
  RETURNING transaksi.id, transaksi.created_at INTO v_trx_id, v_created;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'jumlah_meter')::NUMERIC(10, 2);
    v_roll := COALESCE((v_item->>'jumlah_roll')::INTEGER, 0);

    SELECT * INTO v_kain FROM public.kain
    WHERE kain.id = (v_item->>'kain_id')::UUID FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Data kain tidak ditemukan di database.';
    END IF;

    IF (v_item->>'warna_lot_id') IS NOT NULL AND (v_item->>'warna_lot_id') <> '' THEN
      SELECT * INTO v_lot FROM public.warna_lot
      WHERE warna_lot.id = (v_item->>'warna_lot_id')::UUID FOR UPDATE;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Varian warna/lot untuk % tidak ditemukan.', v_kain.nama;
      END IF;

      IF v_lot.sisa_meter < v_qty THEN
        RAISE EXCEPTION 'Stok % (% / Lot %) tidak mencukupi. Sisa Meter: % m, diminta: % m.',
          v_kain.nama, v_lot.nama_warna, v_lot.kode_lot, v_lot.sisa_meter, v_qty;
      END IF;

      UPDATE public.warna_lot
      SET sisa_meter = sisa_meter - v_qty, updated_at = NOW()
      WHERE warna_lot.id = v_lot.id;
    END IF;

    IF v_kain.sisa_meter < v_qty THEN
      RAISE EXCEPTION 'Stok % tidak mencukupi. Sisa Meter: % m, diminta: % m.',
        v_kain.nama, v_kain.sisa_meter, v_qty;
    END IF;

    UPDATE public.kain
    SET sisa_meter = sisa_meter - v_qty, updated_at = NOW()
    WHERE kain.id = v_kain.id;

    INSERT INTO public.transaksi_item (
      transaksi_id, kain_id, warna_lot_id, jenis_satuan,
      jumlah_meter, jumlah_roll, harga_satuan, subtotal
    ) VALUES (
      v_trx_id, v_kain.id, NULLIF(v_item->>'warna_lot_id', '')::UUID,
      v_item->>'jenis_satuan', v_qty, v_roll,
      (v_item->>'harga_satuan')::INTEGER, (v_item->>'subtotal')::INTEGER
    );

    INSERT INTO public.stok_log (
      kain_id, warna_lot_id, jenis, perubahan_meter,
      sisa_sebelum, sisa_sesudah, keterangan, created_by
    ) VALUES (
      v_kain.id, NULLIF(v_item->>'warna_lot_id', '')::UUID,
      'penjualan', -v_qty, v_kain.sisa_meter, v_kain.sisa_meter - v_qty,
      'Penjualan ' || v_nomor, v_uid
    );
  END LOOP;

  RETURN QUERY SELECT v_trx_id, v_nomor, v_created;
END;
$$;

CREATE OR REPLACE FUNCTION public.ajukan_void_transaksi(
  p_transaksi_id UUID,
  p_jenis TEXT,
  p_alasan TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_trx RECORD;
  v_void_id UUID;
BEGIN
  IF NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Sesi tidak aktif. Silakan masuk ulang.';
  END IF;

  IF NULLIF(TRIM(p_alasan), '') IS NULL THEN
    RAISE EXCEPTION 'Alasan pengajuan void/retur wajib diisi.';
  END IF;

  SELECT * INTO v_trx FROM public.transaksi WHERE id = p_transaksi_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaksi tidak ditemukan.';
  END IF;

  IF NOT public.is_owner_or_manager() AND v_trx.kasir_id <> v_uid THEN
    RAISE EXCEPTION 'Anda hanya dapat mengajukan void/retur untuk transaksi Anda sendiri.';
  END IF;

  IF v_trx.status <> 'selesai' THEN
    RAISE EXCEPTION 'Transaksi ini sudah berstatus %.', v_trx.status;
  END IF;

  INSERT INTO public.permintaan_void (
    transaksi_id, diajukan_oleh, jenis, alasan, status
  ) VALUES (
    p_transaksi_id, v_uid, COALESCE(NULLIF(p_jenis, ''), 'void'), TRIM(p_alasan), 'menunggu'
  )
  RETURNING id INTO v_void_id;

  UPDATE public.transaksi SET status = 'void_diajukan' WHERE id = p_transaksi_id;
  RETURN v_void_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.catat_kain_masuk(UUID, UUID, UUID, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.catat_kain_keluar(UUID, UUID, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.buat_transaksi_kasir(TEXT, INTEGER, INTEGER, INTEGER, TEXT, INTEGER, INTEGER, TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ajukan_void_transaksi(UUID, TEXT, TEXT) TO authenticated;

-- Simpan (Tambah/Ubah) Master Kain + Harga Modal + Log Perubahan Harga
CREATE OR REPLACE FUNCTION public.admin_simpan_kain(
  p_id UUID,
  p_kode TEXT,
  p_nama TEXT,
  p_bahan TEXT,
  p_lebar_cm INTEGER,
  p_gramasi TEXT,
  p_harga_eceran INTEGER,
  p_harga_grosir INTEGER,
  p_grosir_min_meter INTEGER,
  p_harga_roll INTEGER,
  p_isi_roll_meter INTEGER,
  p_minimum_meter NUMERIC,
  p_rak TEXT,
  p_foto_url TEXT,
  p_modal_per_meter INTEGER,
  p_warna_nama TEXT DEFAULT NULL,
  p_warna_hex TEXT DEFAULT '#1B263B',
  p_kode_lot TEXT DEFAULT 'L01',
  p_stok_awal NUMERIC DEFAULT 0
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
  v_old RECORD;
BEGIN
  IF NOT public.is_owner_or_manager() THEN
    RAISE EXCEPTION 'Hanya Owner atau Manager yang dapat mengelola data kain.';
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.kain (
      kode, nama, bahan, lebar_cm, gramasi, harga_eceran, harga_grosir,
      grosir_min_meter, harga_roll, isi_roll_meter, sisa_meter, minimum_meter, rak, foto_url, aktif
    ) VALUES (
      UPPER(TRIM(p_kode)), TRIM(p_nama), TRIM(p_bahan), p_lebar_cm, NULLIF(TRIM(p_gramasi), ''),
      p_harga_eceran, p_harga_grosir, COALESCE(p_grosir_min_meter, 20),
      p_harga_roll, p_isi_roll_meter, COALESCE(p_stok_awal, 0), p_minimum_meter,
      UPPER(TRIM(p_rak)), NULLIF(TRIM(p_foto_url), ''), TRUE
    )
    RETURNING id INTO v_id;

    INSERT INTO public.kain_modal (kain_id, modal_per_meter, updated_by)
    VALUES (v_id, COALESCE(p_modal_per_meter, 0), auth.uid())
    ON CONFLICT (kain_id) DO UPDATE
    SET modal_per_meter = EXCLUDED.modal_per_meter, updated_by = auth.uid(), updated_at = NOW();

    IF NULLIF(TRIM(p_warna_nama), '') IS NOT NULL THEN
      INSERT INTO public.warna_lot (kain_id, nama_warna, hex_warna, kode_lot, sisa_meter)
      VALUES (v_id, TRIM(p_warna_nama), COALESCE(NULLIF(TRIM(p_warna_hex), ''), '#1B263B'), COALESCE(NULLIF(UPPER(TRIM(p_kode_lot)), ''), 'L01'), COALESCE(p_stok_awal, 0));
    END IF;

    INSERT INTO public.log_aktivitas (user_id, aksi, entitas, entitas_id, detail)
    VALUES (auth.uid(), 'tambah_kain', 'kain', v_id::text, jsonb_build_object('kode', UPPER(TRIM(p_kode)), 'nama', TRIM(p_nama)));

    RETURN v_id;
  ELSE
    SELECT * INTO v_old FROM public.kain WHERE id = p_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Kain tidak ditemukan.';
    END IF;

    UPDATE public.kain
    SET kode = UPPER(TRIM(p_kode)),
        nama = TRIM(p_nama),
        bahan = TRIM(p_bahan),
        lebar_cm = p_lebar_cm,
        gramasi = NULLIF(TRIM(p_gramasi), ''),
        harga_eceran = p_harga_eceran,
        harga_grosir = p_harga_grosir,
        grosir_min_meter = COALESCE(p_grosir_min_meter, 20),
        harga_roll = p_harga_roll,
        isi_roll_meter = p_isi_roll_meter,
        minimum_meter = p_minimum_meter,
        rak = UPPER(TRIM(p_rak)),
        foto_url = NULLIF(TRIM(p_foto_url), ''),
        updated_at = NOW()
    WHERE id = p_id;

    INSERT INTO public.kain_modal (kain_id, modal_per_meter, updated_by)
    VALUES (p_id, COALESCE(p_modal_per_meter, 0), auth.uid())
    ON CONFLICT (kain_id) DO UPDATE
    SET modal_per_meter = EXCLUDED.modal_per_meter, updated_by = auth.uid(), updated_at = NOW();

    IF v_old.harga_eceran <> p_harga_eceran OR v_old.harga_grosir <> p_harga_grosir OR v_old.harga_roll <> p_harga_roll THEN
      INSERT INTO public.log_aktivitas (user_id, aksi, entitas, entitas_id, detail)
      VALUES (
        auth.uid(),
        'ubah_harga_kain',
        'kain',
        p_id::text,
        jsonb_build_object(
          'kode', UPPER(TRIM(p_kode)),
          'eceran_lama', v_old.harga_eceran,
          'eceran_baru', p_harga_eceran,
          'grosir_lama', v_old.harga_grosir,
          'grosir_baru', p_harga_grosir
        )
      );
    ELSE
      INSERT INTO public.log_aktivitas (user_id, aksi, entitas, entitas_id, detail)
      VALUES (auth.uid(), 'ubah_kain', 'kain', p_id::text, jsonb_build_object('kode', UPPER(TRIM(p_kode)), 'nama', TRIM(p_nama)));
    END IF;

    RETURN p_id;
  END IF;
END;
$$;

-- Koreksi Stok (Stok Opname)
CREATE OR REPLACE FUNCTION public.catat_koreksi_stok(
  p_kain_id UUID,
  p_warna_lot_id UUID,
  p_sisa_aktual NUMERIC,
  p_alasan TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_kain RECORD;
  v_lot RECORD;
  v_selisih NUMERIC(10, 2);
  v_new_kain_total NUMERIC(10, 2);
BEGIN
  IF NOT public.is_warehouse_staff() THEN
    RAISE EXCEPTION 'Anda tidak memiliki izin melakukan koreksi stok.';
  END IF;
  IF p_sisa_aktual IS NULL OR p_sisa_aktual < 0 THEN
    RAISE EXCEPTION 'Sisa stok aktual tidak boleh negatif.';
  END IF;
  IF NULLIF(TRIM(p_alasan), '') IS NULL THEN
    RAISE EXCEPTION 'Alasan koreksi stok wajib diisi.';
  END IF;

  SELECT * INTO v_kain FROM public.kain WHERE id = p_kain_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kain tidak ditemukan.';
  END IF;

  IF p_warna_lot_id IS NOT NULL THEN
    SELECT * INTO v_lot FROM public.warna_lot WHERE id = p_warna_lot_id AND kain_id = p_kain_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Warna/lot tidak ditemukan.';
    END IF;
    v_selisih := p_sisa_aktual - v_lot.sisa_meter;
    UPDATE public.warna_lot SET sisa_meter = p_sisa_aktual, updated_at = NOW() WHERE id = v_lot.id;
    SELECT COALESCE(SUM(sisa_meter), 0) INTO v_new_kain_total FROM public.warna_lot WHERE kain_id = p_kain_id;
  ELSE
    v_selisih := p_sisa_aktual - v_kain.sisa_meter;
    v_new_kain_total := p_sisa_aktual;
  END IF;

  UPDATE public.kain SET sisa_meter = v_new_kain_total, updated_at = NOW() WHERE id = p_kain_id;

  INSERT INTO public.stok_log (
    kain_id, warna_lot_id, jenis, perubahan_meter,
    sisa_sebelum, sisa_sesudah, keterangan, created_by
  ) VALUES (
    p_kain_id, p_warna_lot_id, 'koreksi_stok', v_selisih,
    v_kain.sisa_meter, v_new_kain_total,
    'Koreksi Stok: ' || TRIM(p_alasan), auth.uid()
  );

  INSERT INTO public.log_aktivitas (user_id, aksi, entitas, entitas_id, detail)
  VALUES (
    auth.uid(), 'koreksi_stok', 'kain', p_kain_id::text,
    jsonb_build_object('kode', v_kain.kode, 'selisih', v_selisih, 'alasan', TRIM(p_alasan))
  );
END;
$$;

-- Catat Sisa Potongan (kain sisa pendek)
CREATE OR REPLACE FUNCTION public.catat_sisa_potongan(
  p_kain_id UUID,
  p_warna_lot_id UUID,
  p_jumlah_meter NUMERIC,
  p_keterangan TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_kain RECORD;
  v_lot RECORD;
BEGIN
  IF NOT public.is_warehouse_staff() THEN
    RAISE EXCEPTION 'Anda tidak memiliki izin mencatat sisa potongan.';
  END IF;
  IF p_jumlah_meter IS NULL OR p_jumlah_meter <= 0 THEN
    RAISE EXCEPTION 'Panjang sisa potongan harus lebih dari 0.';
  END IF;

  SELECT * INTO v_kain FROM public.kain WHERE id = p_kain_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kain tidak ditemukan.';
  END IF;

  IF p_warna_lot_id IS NOT NULL THEN
    SELECT * INTO v_lot FROM public.warna_lot WHERE id = p_warna_lot_id AND kain_id = p_kain_id FOR UPDATE;
    IF FOUND AND v_lot.sisa_meter >= p_jumlah_meter THEN
      UPDATE public.warna_lot SET sisa_meter = sisa_meter - p_jumlah_meter, updated_at = NOW() WHERE id = v_lot.id;
    END IF;
  END IF;

  IF v_kain.sisa_meter < p_jumlah_meter THEN
    RAISE EXCEPTION 'Sisa Meter tidak mencukupi (tersedia % m).', v_kain.sisa_meter;
  END IF;

  UPDATE public.kain SET sisa_meter = sisa_meter - p_jumlah_meter, updated_at = NOW() WHERE id = p_kain_id;

  INSERT INTO public.stok_log (
    kain_id, warna_lot_id, jenis, perubahan_meter,
    sisa_sebelum, sisa_sesudah, keterangan, created_by
  ) VALUES (
    p_kain_id, p_warna_lot_id, 'sisa_potongan', -p_jumlah_meter,
    v_kain.sisa_meter, v_kain.sisa_meter - p_jumlah_meter,
    'Sisa Potongan: ' || COALESCE(NULLIF(TRIM(p_keterangan), ''), 'Kain sisa pendek untuk obral'),
    auth.uid()
  );

  INSERT INTO public.log_aktivitas (user_id, aksi, entitas, entitas_id, detail)
  VALUES (
    auth.uid(), 'sisa_potongan', 'kain', p_kain_id::text,
    jsonb_build_object('kode', v_kain.kode, 'meter', p_jumlah_meter)
  );
END;
$$;

-- Persetujuan / Penolakan Void & Retur oleh Owner atau Manager
CREATE OR REPLACE FUNCTION public.proses_permintaan_void(
  p_void_id UUID,
  p_keputusan TEXT,
  p_kembalikan_stok BOOLEAN DEFAULT FALSE,
  p_catatan_admin TEXT DEFAULT ''
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req RECORD;
  v_trx RECORD;
  v_item RECORD;
  v_kain RECORD;
BEGIN
  IF NOT public.is_owner_or_manager() THEN
    RAISE EXCEPTION 'Hanya Owner atau Manager yang dapat menyetujui atau menolak void/retur.';
  END IF;

  IF p_keputusan NOT IN ('disetujui', 'ditolak') THEN
    RAISE EXCEPTION 'Keputusan harus disetujui atau ditolak.';
  END IF;

  SELECT * INTO v_req FROM public.permintaan_void WHERE id = p_void_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Permintaan void/retur tidak ditemukan.';
  END IF;
  IF v_req.status <> 'menunggu' THEN
    RAISE EXCEPTION 'Permintaan ini sudah diproses sebelumnya (%).', v_req.status;
  END IF;

  SELECT * INTO v_trx FROM public.transaksi WHERE id = v_req.transaksi_id FOR UPDATE;

  UPDATE public.permintaan_void
  SET status = p_keputusan,
      diputuskan_oleh = auth.uid(),
      catatan_admin = NULLIF(TRIM(p_catatan_admin), ''),
      updated_at = NOW()
  WHERE id = p_void_id;

  IF p_keputusan = 'ditolak' THEN
    UPDATE public.transaksi SET status = 'selesai' WHERE id = v_req.transaksi_id;
  ELSE
    UPDATE public.transaksi SET status = 'dibatalkan' WHERE id = v_req.transaksi_id;

    IF p_kembalikan_stok THEN
      FOR v_item IN SELECT * FROM public.transaksi_item WHERE transaksi_id = v_req.transaksi_id
      LOOP
        SELECT * INTO v_kain FROM public.kain WHERE id = v_item.kain_id FOR UPDATE;
        IF FOUND THEN
          IF v_item.warna_lot_id IS NOT NULL THEN
            UPDATE public.warna_lot
            SET sisa_meter = sisa_meter + v_item.jumlah_meter, updated_at = NOW()
            WHERE id = v_item.warna_lot_id;
          END IF;

          UPDATE public.kain
          SET sisa_meter = sisa_meter + v_item.jumlah_meter, updated_at = NOW()
          WHERE id = v_kain.id;

          INSERT INTO public.stok_log (
            kain_id, warna_lot_id, jenis, perubahan_meter,
            sisa_sebelum, sisa_sesudah, keterangan, created_by
          ) VALUES (
            v_kain.id, v_item.warna_lot_id,
            CASE WHEN v_req.jenis = 'retur' THEN 'retur' ELSE 'void' END,
            v_item.jumlah_meter, v_kain.sisa_meter, v_kain.sisa_meter + v_item.jumlah_meter,
            UPPER(v_req.jenis) || ' disetujui: ' || v_trx.nomor_transaksi, auth.uid()
          );
        END IF;
      END LOOP;
    END IF;
  END IF;

  INSERT INTO public.log_aktivitas (user_id, aksi, entitas, entitas_id, detail)
  VALUES (
    auth.uid(),
    'proses_' || v_req.jenis,
    'permintaan_void',
    p_void_id::text,
    jsonb_build_object(
      'nomor_transaksi', v_trx.nomor_transaksi,
      'keputusan', p_keputusan,
      'kembalikan_stok', p_kembalikan_stok
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_simpan_kain(UUID, TEXT, TEXT, TEXT, INTEGER, TEXT, INTEGER, INTEGER, INTEGER, INTEGER, INTEGER, NUMERIC, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT, NUMERIC) TO authenticated;
GRANT EXECUTE ON FUNCTION public.catat_koreksi_stok(UUID, UUID, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.catat_sisa_potongan(UUID, UUID, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.proses_permintaan_void(UUID, TEXT, BOOLEAN, TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) UNTUK 4 PERAN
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
ALTER TABLE public.shift_kasir ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pelanggan ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

-- Hapus policy lama agar idempotent
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
  ) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I;', r.policyname, r.schemaname, r.tablename);
  END LOOP;
END $$;

-- PROFILES: pengguna baca profil sendiri; Owner/Manager baca & kelola (Manager tidak boleh ubah Owner)
CREATE POLICY "profiles_select_self_or_mgr" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_owner_or_manager());
CREATE POLICY "profiles_insert_mgr" ON public.profiles
  FOR INSERT WITH CHECK (public.is_owner() OR (public.is_owner_or_manager() AND peran <> 'owner'));
CREATE POLICY "profiles_update_mgr" ON public.profiles
  FOR UPDATE USING (public.is_owner() OR (public.is_owner_or_manager() AND peran <> 'owner'))
  WITH CHECK (public.is_owner() OR (public.is_owner_or_manager() AND peran <> 'owner'));

-- KAIN & WARNA_LOT: semua user aktif baca; Owner/Manager ubah master & harga
CREATE POLICY "kain_select_active" ON public.kain
  FOR SELECT USING (public.is_active_user());
CREATE POLICY "kain_write_mgr" ON public.kain
  FOR ALL USING (public.is_owner_or_manager()) WITH CHECK (public.is_owner_or_manager());

CREATE POLICY "warna_lot_select_active" ON public.warna_lot
  FOR SELECT USING (public.is_active_user());
CREATE POLICY "warna_lot_write_mgr" ON public.warna_lot
  FOR ALL USING (public.is_owner_or_manager()) WITH CHECK (public.is_owner_or_manager());

-- KAIN_MODAL, PEMASOK, STOK_LOG, LOG_AKTIVITAS: KHUSUS OWNER & MANAGER
CREATE POLICY "kain_modal_mgr_only" ON public.kain_modal
  FOR ALL USING (public.is_owner_or_manager()) WITH CHECK (public.is_owner_or_manager());

CREATE POLICY "pemasok_mgr_only" ON public.pemasok
  FOR ALL USING (public.is_owner_or_manager()) WITH CHECK (public.is_owner_or_manager());

CREATE POLICY "stok_log_mgr_only" ON public.stok_log
  FOR ALL USING (public.is_owner_or_manager()) WITH CHECK (public.is_owner_or_manager());

CREATE POLICY "log_aktivitas_mgr_only" ON public.log_aktivitas
  FOR ALL USING (public.is_owner_or_manager()) WITH CHECK (public.is_owner_or_manager());

-- TRANSAKSI & TRANSAKSI_ITEM: Kasir buat & baca miliknya; Owner/Manager baca & kelola semua
CREATE POLICY "transaksi_select_own_or_mgr" ON public.transaksi
  FOR SELECT USING (public.is_owner_or_manager() OR (public.is_active_user() AND kasir_id = auth.uid()));
CREATE POLICY "transaksi_insert_active" ON public.transaksi
  FOR INSERT WITH CHECK (public.is_active_user() AND kasir_id = auth.uid());
CREATE POLICY "transaksi_update_mgr" ON public.transaksi
  FOR UPDATE USING (public.is_owner_or_manager()) WITH CHECK (public.is_owner_or_manager());

CREATE POLICY "transaksi_item_select_own_or_mgr" ON public.transaksi_item
  FOR SELECT USING (
    public.is_owner_or_manager() OR EXISTS (
      SELECT 1 FROM public.transaksi t
      WHERE t.id = transaksi_item.transaksi_id AND t.kasir_id = auth.uid() AND public.is_active_user()
    )
  );
CREATE POLICY "transaksi_item_insert_own_or_mgr" ON public.transaksi_item
  FOR INSERT WITH CHECK (
    public.is_owner_or_manager() OR EXISTS (
      SELECT 1 FROM public.transaksi t
      WHERE t.id = transaksi_item.transaksi_id AND t.kasir_id = auth.uid() AND public.is_active_user()
    )
  );

-- PERMINTAAN_VOID: Kasir ajukan & baca miliknya; Owner/Manager setujui/tolak
CREATE POLICY "permintaan_void_select_own_or_mgr" ON public.permintaan_void
  FOR SELECT USING (public.is_owner_or_manager() OR (public.is_active_user() AND diajukan_oleh = auth.uid()));
CREATE POLICY "permintaan_void_insert_active" ON public.permintaan_void
  FOR INSERT WITH CHECK (public.is_active_user() AND diajukan_oleh = auth.uid());
CREATE POLICY "permintaan_void_update_mgr" ON public.permintaan_void
  FOR UPDATE USING (public.is_owner_or_manager()) WITH CHECK (public.is_owner_or_manager());

-- PENGATURAN: semua user aktif baca; HANYA OWNER boleh ubah
CREATE POLICY "pengaturan_select_active" ON public.pengaturan
  FOR SELECT USING (public.is_active_user());
CREATE POLICY "pengaturan_write_owner" ON public.pengaturan
  FOR ALL USING (public.is_owner()) WITH CHECK (public.is_owner());

-- SHIFT_KASIR: Kasir buat & baca miliknya; Owner/Manager baca semua
CREATE POLICY "shift_kasir_select_own_or_mgr" ON public.shift_kasir
  FOR SELECT USING (public.is_owner_or_manager() OR (public.is_active_user() AND kasir_id = auth.uid()));
CREATE POLICY "shift_kasir_insert_active" ON public.shift_kasir
  FOR INSERT WITH CHECK (public.is_active_user() AND kasir_id = auth.uid());

-- PELANGGAN: pengguna aktif baca & tambah; Owner/Manager ubah & hapus
CREATE POLICY "pelanggan_select_active" ON public.pelanggan
  FOR SELECT USING (public.is_active_user());
CREATE POLICY "pelanggan_insert_active" ON public.pelanggan
  FOR INSERT WITH CHECK (public.is_active_user());
CREATE POLICY "pelanggan_update_mgr" ON public.pelanggan
  FOR UPDATE USING (public.is_owner_or_manager()) WITH CHECK (public.is_owner_or_manager());
CREATE POLICY "pelanggan_delete_mgr" ON public.pelanggan
  FOR DELETE USING (public.is_owner_or_manager());

-- ----------------------------------------------------------------------------
-- 7. DATA AWAL 6 AKUN PENGGUNA (Supabase Auth + Profiles)
-- Awalan tetap = 'SinarBatikPin2026!' + kata sandi 6 angka
-- ----------------------------------------------------------------------------

DO $$
DECLARE
  v_prefix CONSTANT TEXT := 'SinarBatikPin2026!';
  v_users RECORD;
  v_uid UUID;
BEGIN
  -- Bersihkan akun lama yang sudah diganti username-nya jika ada
  DELETE FROM auth.users WHERE email IN ('hendra@sinarbatik.app', 'siti@sinarbatik.app');

  FOR v_users IN
    SELECT * FROM (VALUES
      ('lailatulsofia',   'Lailatul Sofia',    'lailatulsofia@sinarbatik.app',   'owner',        TRUE,  '111111'),
      ('hendrakurniawan', 'Hendra Kurniawan',  'hendrakurniawan@sinarbatik.app', 'manager',      TRUE,  '222222'),
      ('sitidewisetiani', 'Siti Dewi Setiani', 'sitidewisetiani@sinarbatik.app', 'admin_gudang', TRUE,  '333333'),
      ('rina',            'Rina',              'rina@sinarbatik.app',            'kasir',        TRUE,  '444444'),
      ('dedi',            'Dedi',              'dedi@sinarbatik.app',            'kasir',        TRUE,  '555555'),
      ('agus',            'Agus',              'agus@sinarbatik.app',            'kasir',        FALSE, '666666')
    ) AS t(username, nama, email, peran, aktif, pin)
  LOOP
    SELECT id INTO v_uid FROM auth.users WHERE email = v_users.email;

    IF v_uid IS NULL THEN
      v_uid := gen_random_uuid();
      INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, email_change, email_change_token_new, recovery_token
      ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        v_uid, 'authenticated', 'authenticated', v_users.email,
        crypt(v_prefix || v_users.pin, gen_salt('bf')),
        NOW(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object('username', v_users.username, 'nama', v_users.nama, 'peran', v_users.peran),
        NOW(), NOW(), '', '', '', ''
      );

      INSERT INTO auth.identities (
        id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
      ) VALUES (
        gen_random_uuid(), v_uid,
        jsonb_build_object('sub', v_uid::text, 'email', v_users.email, 'email_verified', true),
        'email', v_uid::text, NOW(), NOW(), NOW()
      );
    ELSE
      UPDATE auth.users
      SET encrypted_password = crypt(v_prefix || v_users.pin, gen_salt('bf')),
          email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
          raw_user_meta_data = jsonb_build_object('username', v_users.username, 'nama', v_users.nama, 'peran', v_users.peran),
          updated_at = NOW()
      WHERE id = v_uid;
    END IF;

    INSERT INTO public.profiles (id, username, nama, email, peran, aktif, gagal_login_count, terkunci_hingga)
    VALUES (v_uid, v_users.username, v_users.nama, v_users.email, v_users.peran, v_users.aktif, 0, NULL)
    ON CONFLICT (email) DO UPDATE
    SET id = EXCLUDED.id,
        username = EXCLUDED.username,
        nama = EXCLUDED.nama,
        peran = EXCLUDED.peran,
        aktif = EXCLUDED.aktif,
        gagal_login_count = 0,
        terkunci_hingga = NULL;
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 8. DATA AWAL KAIN, WARNA/LOT, MODAL, PEMASOK, PENGATURAN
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

INSERT INTO public.kain_modal (kain_id, modal_per_meter)
SELECT k.id, m.modal
FROM (VALUES
  ('KTN-001', 28000), ('RYN-001', 25000), ('STN-001', 55000), ('DRL-001', 21000), ('DNM-001', 36000),
  ('LNN-001', 46000), ('BTK-001', 38000), ('KTN-003', 18000), ('SRG-001', 18000), ('LNY-001', 52000)
) AS m(kode, modal)
JOIN public.kain k ON k.kode = m.kode
ON CONFLICT (kain_id) DO NOTHING;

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

INSERT INTO public.pemasok (nama, kota, jenis_kain, kontak_wa, alamat, estimasi_kirim, syarat_bayar, minimum_order, catatan_kualitas) VALUES
  ('CV Mekar Textile',           'Bandung',    'Katun, Rayon',           '6281220011001', 'Jl. Cigondewah Kaler No. 18, Bandung', '2-3 hari', 'tempo 14 hari',    'min 5 roll',  'Warna stabil dan potongan rapi'),
  ('UD Solo Drill Jaya',         'Solo',       'Drill, Seragam',         '6281329002202', 'Jl. Slamet Riyadi No. 104, Solo',     '3 hari',   'tunai',            'min 3 roll',  'Serat tebal, cocok untuk seragam'),
  ('Batik Pekalongan Sejahtera', 'Pekalongan', 'Batik Cap, Batik Tulis', '6281568003303', 'Kampung Batik Kauman No. 9, Pekalongan', '1 hari', 'tempo 7 hari',     'min 20 m',    'Motif klasik, perhatikan kode lot'),
  ('PT Surabaya Tekstil Prima',  'Surabaya',   'Satin, Denim, Brokat',   '6281131004404', 'Kawasan Rungkut Industri Blok C-12',  '4-5 hari', 'transfer di muka', 'min 10 roll', 'Kualitas ekspor, stok roll konsisten')
ON CONFLICT (nama) DO UPDATE SET
  jenis_kain = COALESCE(public.pemasok.jenis_kain, EXCLUDED.jenis_kain),
  kontak_wa = COALESCE(public.pemasok.kontak_wa, EXCLUDED.kontak_wa),
  alamat = COALESCE(public.pemasok.alamat, EXCLUDED.alamat),
  catatan_kualitas = COALESCE(public.pemasok.catatan_kualitas, EXCLUDED.catatan_kualitas);

INSERT INTO public.pengaturan (kunci, nilai, keterangan) VALUES
  ('nama_toko', 'Sinar Batik', 'Nama toko yang tampil di aplikasi dan struk'),
  ('batas_grosir_meter', '20', 'Minimal pembelian meter untuk otomatis harga grosir'),
  ('pajak_persen', '0', 'Persentase pajak PPN opsional (0 jika tanpa pajak)'),
  ('footer_struk', 'Terima kasih telah berbelanja di Sinar Batik.', 'Catatan bagian bawah struk 58 mm'),
  ('metode_bayar_aktif', 'tunai,qris,transfer', 'Metode bayar yang aktif di kasir'),
  ('maks_gagal_pin', '5', 'Maksimal salah kata sandi sebelum akun dikunci'),
  ('durasi_kunci_menit', '15', 'Durasi penguncian akun setelah salah 5 kali')
ON CONFLICT (kunci) DO NOTHING;