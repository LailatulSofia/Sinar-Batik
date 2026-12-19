-- Perbaikan validasi pergerakan stok kain.
-- Jalankan melalui Supabase SQL Editor setelah memastikan backup skema tersedia.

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
  v_lot RECORD;
BEGIN
  IF NOT public.is_warehouse_staff() THEN
    RAISE EXCEPTION 'Anda tidak memiliki izin mencatat Kain Masuk.';
  END IF;

  IF p_jumlah_meter IS NULL OR p_jumlah_meter <= 0 THEN
    RAISE EXCEPTION 'Jumlah meter harus lebih dari 0.';
  END IF;

  SELECT * INTO v_kain
  FROM public.kain
  WHERE id = p_kain_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kain tidak ditemukan.';
  END IF;

  IF p_warna_lot_id IS NOT NULL THEN
    SELECT * INTO v_lot
    FROM public.warna_lot
    WHERE id = p_warna_lot_id AND kain_id = p_kain_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Warna/lot tidak ditemukan atau bukan milik kain yang dipilih.';
    END IF;

    UPDATE public.warna_lot
    SET sisa_meter = sisa_meter + p_jumlah_meter,
        updated_at = NOW()
    WHERE id = v_lot.id;
  END IF;

  UPDATE public.kain
  SET sisa_meter = sisa_meter + p_jumlah_meter,
      updated_at = NOW()
  WHERE id = p_kain_id;

  INSERT INTO public.stok_log (
    kain_id, warna_lot_id, pemasok_id, jenis, perubahan_meter,
    sisa_sebelum, sisa_sesudah, keterangan, created_by
  ) VALUES (
    p_kain_id,
    p_warna_lot_id,
    CASE WHEN public.is_owner_or_manager() THEN p_pemasok_id ELSE NULL END,
    'kain_masuk',
    p_jumlah_meter,
    v_kain.sisa_meter,
    v_kain.sisa_meter + p_jumlah_meter,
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

  SELECT * INTO v_kain
  FROM public.kain
  WHERE id = p_kain_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kain tidak ditemukan.';
  END IF;

  IF v_kain.sisa_meter < p_jumlah_meter THEN
    RAISE EXCEPTION 'Sisa Meter kain tidak mencukupi (tersedia % m).', v_kain.sisa_meter;
  END IF;

  IF p_warna_lot_id IS NOT NULL THEN
    SELECT * INTO v_lot
    FROM public.warna_lot
    WHERE id = p_warna_lot_id AND kain_id = p_kain_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Warna/lot tidak ditemukan atau bukan milik kain yang dipilih.';
    END IF;

    IF v_lot.sisa_meter < p_jumlah_meter THEN
      RAISE EXCEPTION 'Sisa Meter lot % tidak mencukupi (tersedia % m).', v_lot.kode_lot, v_lot.sisa_meter;
    END IF;

    UPDATE public.warna_lot
    SET sisa_meter = sisa_meter - p_jumlah_meter,
        updated_at = NOW()
    WHERE id = v_lot.id;
  END IF;

  UPDATE public.kain
  SET sisa_meter = sisa_meter - p_jumlah_meter,
      updated_at = NOW()
  WHERE id = p_kain_id;

  INSERT INTO public.stok_log (
    kain_id, warna_lot_id, jenis, perubahan_meter,
    sisa_sebelum, sisa_sesudah, keterangan, created_by
  ) VALUES (
    p_kain_id,
    p_warna_lot_id,
    'sisa_potongan',
    -p_jumlah_meter,
    v_kain.sisa_meter,
    v_kain.sisa_meter - p_jumlah_meter,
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

GRANT EXECUTE ON FUNCTION public.catat_kain_masuk(UUID, UUID, UUID, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.catat_sisa_potongan(UUID, UUID, NUMERIC, TEXT) TO authenticated;
