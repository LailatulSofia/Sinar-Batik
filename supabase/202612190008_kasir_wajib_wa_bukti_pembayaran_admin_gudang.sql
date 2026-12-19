-- Perbaikan Kasir Sinar Batik:
-- 1) Nama pelanggan + nomor WhatsApp wajib diisi.
-- 2) Jika nama pelanggan sudah ada, frontend mengambil nomor dari public.pelanggan.
-- 3) QRIS dan Transfer/E-Wallet wajib menyimpan path bukti pembayaran.
-- 4) Admin Gudang mendapat akses menu Data Kain melalui frontend; RLS master kain tetap Owner/Manager.

ALTER TABLE public.transaksi ADD COLUMN IF NOT EXISTS telepon_pelanggan TEXT;
ALTER TABLE public.transaksi ADD COLUMN IF NOT EXISTS bukti_pembayaran_path TEXT;

CREATE INDEX IF NOT EXISTS transaksi_telepon_pelanggan_idx
  ON public.transaksi (telepon_pelanggan);

-- Bucket privat untuk bukti pembayaran.
INSERT INTO storage.buckets (id, name, public)
VALUES ('bukti-pembayaran', 'bukti-pembayaran', false)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS "bukti_pembayaran_insert_active" ON storage.objects;
CREATE POLICY "bukti_pembayaran_insert_active"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'bukti-pembayaran'
  AND public.is_active_user()
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "bukti_pembayaran_select_own_or_mgr" ON storage.objects;
CREATE POLICY "bukti_pembayaran_select_own_or_mgr"
ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'bukti-pembayaran'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.is_owner_or_manager()
  )
);

DROP POLICY IF EXISTS "bukti_pembayaran_delete_own_or_mgr" ON storage.objects;
CREATE POLICY "bukti_pembayaran_delete_own_or_mgr"
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'bukti-pembayaran'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.is_owner_or_manager()
  )
);

DROP FUNCTION IF EXISTS public.buat_transaksi_kasir(TEXT, INTEGER, INTEGER, INTEGER, TEXT, INTEGER, INTEGER, TEXT, JSONB);
DROP FUNCTION IF EXISTS public.buat_transaksi_kasir(TEXT, TEXT, INTEGER, INTEGER, INTEGER, TEXT, INTEGER, INTEGER, TEXT, JSONB);

CREATE OR REPLACE FUNCTION public.buat_transaksi_kasir(
  p_nama_pelanggan TEXT,
  p_telepon_pelanggan TEXT,
  p_subtotal_kotor INTEGER,
  p_diskon_nominal INTEGER,
  p_total_harga INTEGER,
  p_metode_bayar TEXT,
  p_jumlah_bayar INTEGER,
  p_kembalian INTEGER,
  p_catatan TEXT,
  p_bukti_pembayaran_path TEXT,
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

  IF NULLIF(TRIM(p_nama_pelanggan), '') IS NULL THEN
    RAISE EXCEPTION 'Nama pelanggan wajib diisi.';
  END IF;

  IF NULLIF(TRIM(p_telepon_pelanggan), '') IS NULL THEN
    RAISE EXCEPTION 'Nomor WhatsApp pelanggan wajib diisi.';
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Keranjang masih kosong. Tambahkan minimal 1 kain sebelum bayar.';
  END IF;

  IF COALESCE(p_total_harga, 0) < 0 OR COALESCE(p_subtotal_kotor, 0) < 0 OR COALESCE(p_diskon_nominal, 0) < 0 THEN
    RAISE EXCEPTION 'Nilai pembayaran tidak valid.';
  END IF;

  IF p_metode_bayar NOT IN ('tunai', 'qris', 'transfer', 'ewallet') THEN
    RAISE EXCEPTION 'Metode pembayaran tidak valid.';
  END IF;

  IF p_metode_bayar = 'tunai' AND COALESCE(p_jumlah_bayar, 0) < COALESCE(p_total_harga, 0) THEN
    RAISE EXCEPTION 'Uang tunai masih kurang.';
  END IF;

  IF p_metode_bayar <> 'tunai' AND NULLIF(TRIM(p_bukti_pembayaran_path), '') IS NULL THEN
    RAISE EXCEPTION 'Bukti pembayaran wajib diunggah untuk QRIS dan Transfer/E-Wallet.';
  END IF;

  v_nomor := 'SB-' || TO_CHAR(NOW(), 'YYYYMMDD-HH24MISS') || '-' || SUBSTR(gen_random_uuid()::TEXT, 1, 4);

  INSERT INTO public.transaksi (
    nomor_transaksi, kasir_id, nama_pelanggan, telepon_pelanggan,
    subtotal_kotor, diskon_nominal, total_harga, metode_bayar,
    jumlah_bayar, kembalian, status, catatan, bukti_pembayaran_path
  ) VALUES (
    v_nomor, v_uid, NULLIF(TRIM(p_nama_pelanggan), ''), NULLIF(TRIM(p_telepon_pelanggan), ''),
    COALESCE(p_subtotal_kotor, 0), COALESCE(p_diskon_nominal, 0), p_total_harga,
    p_metode_bayar, COALESCE(p_jumlah_bayar, p_total_harga), COALESCE(p_kembalian, 0),
    'selesai', NULLIF(TRIM(p_catatan), ''), NULLIF(TRIM(p_bukti_pembayaran_path), '')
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
      WHERE public.warna_lot.id = v_lot.id;
    END IF;

    IF v_kain.sisa_meter < v_qty THEN
      RAISE EXCEPTION 'Stok % tidak mencukupi. Sisa Meter: % m, diminta: % m.',
        v_kain.nama, v_kain.sisa_meter, v_qty;
    END IF;

    UPDATE public.kain
    SET sisa_meter = sisa_meter - v_qty, updated_at = NOW()
    WHERE public.kain.id = v_kain.id;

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

GRANT EXECUTE ON FUNCTION public.buat_transaksi_kasir(TEXT, TEXT, INTEGER, INTEGER, INTEGER, TEXT, INTEGER, INTEGER, TEXT, TEXT, JSONB) TO authenticated;
