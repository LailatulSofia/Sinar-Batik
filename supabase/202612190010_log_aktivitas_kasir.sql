-- Audit aktivitas kasir: transaksi dan tutup shift.
-- Login/logout sudah dicatat oleh authService.

-- Pastikan Owner/Manager dapat membaca log dan setiap pengguna aktif dapat
-- menulis log miliknya sendiri (dibutuhkan untuk login/logout bila policy lama belum diperbarui).
DROP POLICY IF EXISTS "log_aktivitas_mgr_only" ON public.log_aktivitas;
DROP POLICY IF EXISTS "log_aktivitas_select_mgr" ON public.log_aktivitas;
DROP POLICY IF EXISTS "log_aktivitas_insert_own" ON public.log_aktivitas;

CREATE POLICY "log_aktivitas_select_mgr"
ON public.log_aktivitas
FOR SELECT
USING (public.is_owner_or_manager());

CREATE POLICY "log_aktivitas_insert_own"
ON public.log_aktivitas
FOR INSERT
WITH CHECK (
  public.is_active_user()
  AND user_id = auth.uid()
);

-- Helper trigger agar setiap transaksi yang dibuat kasir otomatis masuk Log Aktivitas.
CREATE OR REPLACE FUNCTION public.log_transaksi_kasir_activity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.log_aktivitas (
    user_id, aksi, entitas, entitas_id, detail
  ) VALUES (
    NEW.kasir_id,
    'buat_transaksi',
    'transaksi',
    NEW.id::text,
    jsonb_build_object(
      'nomor_transaksi', NEW.nomor_transaksi,
      'total_harga', NEW.total_harga,
      'metode_bayar', NEW.metode_bayar,
      'nama_pelanggan', NEW.nama_pelanggan
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_transaksi_kasir_activity ON public.transaksi;
CREATE TRIGGER trg_log_transaksi_kasir_activity
AFTER INSERT ON public.transaksi
FOR EACH ROW
EXECUTE FUNCTION public.log_transaksi_kasir_activity();

-- Helper trigger agar setiap tutup shift kasir otomatis masuk Log Aktivitas.
CREATE OR REPLACE FUNCTION public.log_tutup_shift_activity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.log_aktivitas (
    user_id, aksi, entitas, entitas_id, detail
  ) VALUES (
    NEW.kasir_id,
    'tutup_shift',
    'shift_kasir',
    NEW.id::text,
    jsonb_build_object(
      'total_tunai', NEW.total_tunai,
      'total_qris', NEW.total_qris,
      'total_transfer', NEW.total_transfer,
      'selisih_kas', NEW.selisih_kas,
      'catatan', NEW.catatan
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_tutup_shift_activity ON public.shift_kasir;
CREATE TRIGGER trg_log_tutup_shift_activity
AFTER INSERT ON public.shift_kasir
FOR EACH ROW
EXECUTE FUNCTION public.log_tutup_shift_activity();

GRANT EXECUTE ON FUNCTION public.log_transaksi_kasir_activity() TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_tutup_shift_activity() TO authenticated;
