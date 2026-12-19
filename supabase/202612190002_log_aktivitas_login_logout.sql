-- Pisahkan hak baca log (Owner/Manager) dari hak tulis log (semua pengguna aktif untuk dirinya sendiri).
-- Diperlukan agar login, logout, dan tutup shift kasir tercatat tanpa memberi kasir akses membaca log seluruh toko.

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

-- Tidak memberikan hak UPDATE atau DELETE kepada pengguna aplikasi.
