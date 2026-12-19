-- PERBAIKAN LOG AKTIVITAS KASIR
-- Owner/Manager tetap menjadi pihak yang dapat membaca seluruh log.
-- Semua pengguna aktif (termasuk Kasir dan Admin Gudang) dapat menulis
-- aktivitas miliknya sendiri.

DROP POLICY IF EXISTS "log_aktivitas_mgr_only" ON public.log_aktivitas;
DROP POLICY IF EXISTS "log_aktivitas_select_mgr" ON public.log_aktivitas;
DROP POLICY IF EXISTS "log_aktivitas_insert_own" ON public.log_aktivitas;
DROP POLICY IF EXISTS "log_aktivitas_insert_active" ON public.log_aktivitas;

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

-- Tidak memberikan hak UPDATE/DELETE kepada pengguna aplikasi.