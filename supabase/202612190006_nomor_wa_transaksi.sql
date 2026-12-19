-- Simpan nomor WhatsApp pada transaksi agar struk/riwayat memiliki nomor tujuan.
ALTER TABLE public.transaksi
  ADD COLUMN IF NOT EXISTS telepon_pelanggan TEXT;

CREATE OR REPLACE FUNCTION public.simpan_telepon_transaksi_kasir(
  p_transaksi_id UUID,
  p_telepon_pelanggan TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Sesi tidak aktif. Silakan masuk ulang.';
  END IF;

  UPDATE public.transaksi
  SET telepon_pelanggan = NULLIF(TRIM(p_telepon_pelanggan), '')
  WHERE id = p_transaksi_id
    AND kasir_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaksi tidak ditemukan atau bukan transaksi milik kasir ini.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.simpan_telepon_transaksi_kasir(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.simpan_telepon_transaksi_kasir(UUID, TEXT) TO authenticated;
