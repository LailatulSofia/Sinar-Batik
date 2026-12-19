-- Status baca notifikasi operasional per pengguna.
-- Isi notifikasi dihitung dari transaksi dan stok aktual; tabel ini hanya menyimpan status baca.
CREATE TABLE IF NOT EXISTS public.notifikasi_baca (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  notification_key TEXT NOT NULL,
  read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, notification_key)
);
ALTER TABLE public.notifikasi_baca ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.notifikasi_baca TO authenticated;
DROP POLICY IF EXISTS notifikasi_baca_select_own ON public.notifikasi_baca;
DROP POLICY IF EXISTS notifikasi_baca_insert_own ON public.notifikasi_baca;
DROP POLICY IF EXISTS notifikasi_baca_update_own ON public.notifikasi_baca;
CREATE POLICY notifikasi_baca_select_own ON public.notifikasi_baca FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY notifikasi_baca_insert_own ON public.notifikasi_baca FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_active_user());
CREATE POLICY notifikasi_baca_update_own ON public.notifikasi_baca FOR UPDATE USING (auth.uid() = user_id AND public.is_active_user()) WITH CHECK (auth.uid() = user_id AND public.is_active_user());
