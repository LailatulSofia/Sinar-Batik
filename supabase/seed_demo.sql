-- ============================================================================
-- Sinar Batik - Dataset Demo Realistis & Idempoten (Aman Dijalankan Ulang)
-- Jalankan file ini di Supabase SQL Editor SETELAH supabase/schema.sql.
-- Tidak menghapus data operasional asli yang sudah ada.
-- ============================================================================

-- 1. 20 PRODUK KAIN (Berbagai kategori, harga realistis, status Aman/Menipis/Habis)
INSERT INTO public.kain (
  kode, nama, bahan, lebar_cm, gramasi, harga_eceran, harga_grosir, grosir_min_meter,
  harga_roll, isi_roll_meter, sisa_meter, minimum_meter, rak, hari_tidak_laku, terlaris, aktif
) VALUES
  ('KTN-001', 'Katun Jepang Motif Bunga',      'Katun',   150, '130 gsm', 45000, 41000, 20, 2050000, 50, 120.0, 40, 'A1', 0,   TRUE,  TRUE),
  ('KTN-002', 'Katun Toyobo Fodu Premium',     'Katun',   150, '145 gsm', 42000, 38000, 20, 1900000, 50,  85.0, 30, 'A1', 0,   TRUE,  TRUE),
  ('KTN-003', 'Katun Poplin Putih',            'Katun',   150, '120 gsm', 30000, 27000, 20, 2160000, 80,  18.0, 50, 'A2', 0,   FALSE, TRUE),
  ('KTN-004', 'Katun Madina Polos',            'Katun',   150, '135 gsm', 39000, 35000, 20, 1750000, 50,  64.5, 25, 'A2', 0,   FALSE, TRUE),
  ('RYN-001', 'Rayon Twill Polos',             'Rayon',   140, '140 gsm', 38000, 34000, 20, 1700000, 50,  87.0, 30, 'A3', 0,   FALSE, TRUE),
  ('RYN-002', 'Rayon Viscose Motif Daun',      'Rayon',   145, '125 gsm', 36000, 32500, 20, 1625000, 50,  22.0, 30, 'A3', 0,   TRUE,  TRUE),
  ('STN-001', 'Satin Velvet',                  'Satin',   150, '160 gsm', 78000, 72000, 20, 2160000, 30,  14.0, 25, 'B2', 112, FALSE, TRUE),
  ('STN-002', 'Satin Silk Roberto Cavalli',    'Satin',   150, '150 gsm', 68000, 62000, 20, 1860000, 30,  48.0, 20, 'B2', 0,   FALSE, TRUE),
  ('DRL-001', 'Drill Hitam',                   'Drill',   150, '220 gsm', 32000, 29000, 20, 1740000, 60,  96.0, 50, 'C1', 0,   TRUE,  TRUE),
  ('DRL-002', 'American Drill Khaki',          'Drill',   150, '215 gsm', 34000, 31000, 20, 1860000, 60,  19.0, 40, 'C1', 0,   FALSE, TRUE),
  ('DRL-003', 'Nagata Drill Navy',             'Drill',   150, '230 gsm', 36000, 33000, 20, 1980000, 60,  72.0, 35, 'C2', 0,   FALSE, TRUE),
  ('DNM-001', 'Denim 10 oz Indigo',            'Denim',   150, '10 oz',   52000, 47000, 20, 1410000, 30,   0.0, 30, 'C3', 0,   FALSE, TRUE),
  ('DNM-002', 'Denim Stretch 12 oz Hitam',     'Denim',   150, '12 oz',   58000, 53000, 20, 1590000, 30,  36.0, 20, 'C3', 0,   FALSE, TRUE),
  ('LNN-001', 'Linen Natural',                 'Linen',   145, '170 gsm', 65000, 60000, 20, 2400000, 40,  38.0, 20, 'B1', 0,   FALSE, TRUE),
  ('LNN-002', 'Linen Rami Slub',               'Linen',   145, '165 gsm', 62000, 57000, 20, 2280000, 40,  12.5, 25, 'B1', 96,  FALSE, TRUE),
  ('BTK-001', 'Batik Cap Pekalongan',          'Batik',   115, '125 gsm', 55000, 50000, 20, 1250000, 25,  75.0, 20, 'D1', 0,   TRUE,  TRUE),
  ('BTK-002', 'Batik Dobby Motif Parang',      'Batik',   115, '135 gsm', 72000, 66000, 20, 1650000, 25,  44.0, 15, 'D1', 0,   FALSE, TRUE),
  ('SRG-001', 'Seragam Sekolah Putih',         'Seragam', 150, '180 gsm', 28000, 25000, 20, 1500000, 60, 240.0, 80, 'E1', 0,   FALSE, TRUE),
  ('SRG-002', 'Seragam Pramuka Coklat Tua',    'Seragam', 150, '190 gsm', 31000, 28000, 20, 1680000, 60, 110.0, 50, 'E1', 0,   FALSE, TRUE),
  ('LNY-001', 'Brokat Prancis Putih Gading',   'Lainnya', 120, '150 gsm', 75000, 70000, 20, 1400000, 20,  28.0, 15, 'F1', 95,  FALSE, TRUE)
ON CONFLICT (kode) DO NOTHING;

-- Harga modal untuk 20 kain
INSERT INTO public.kain_modal (kain_id, modal_per_meter)
SELECT k.id, m.modal
FROM (VALUES
  ('KTN-001', 28000), ('KTN-002', 26500), ('KTN-003', 18000), ('KTN-004', 24000),
  ('RYN-001', 25000), ('RYN-002', 23000), ('STN-001', 55000), ('STN-002', 47000),
  ('DRL-001', 21000), ('DRL-002', 22500), ('DRL-003', 24000), ('DNM-001', 36000),
  ('DNM-002', 40000), ('LNN-001', 46000), ('LNN-002', 43000), ('BTK-001', 38000),
  ('BTK-002', 50000), ('SRG-001', 18000), ('SRG-002', 20000), ('LNY-001', 52000)
) AS m(kode, modal)
JOIN public.kain k ON k.kode = m.kode
ON CONFLICT (kain_id) DO NOTHING;

-- 2. 35+ DATA WARNA & LOT (3-5 warna untuk kain utama, berbagai lot & status)
INSERT INTO public.warna_lot (kain_id, nama_warna, hex_warna, kode_lot, sisa_meter)
SELECT k.id, w.nama_warna, w.hex_warna, w.kode_lot, w.sisa_meter
FROM (VALUES
  ('KTN-001', 'Merah Muda',   '#E8A0A8', 'A12', 42.0),
  ('KTN-001', 'Biru Langit',  '#9DBFDF', 'A12', 18.0),
  ('KTN-001', 'Krem',         '#EFE3C8', 'B07', 60.0),
  ('KTN-002', 'Navy',         '#1B263B', 'T01', 30.0),
  ('KTN-002', 'Olive',        '#6B7B58', 'T01', 25.0),
  ('KTN-002', 'Milo',         '#B08E6B', 'T02', 20.0),
  ('KTN-002', 'Broken White', '#F7F3EA', 'T02', 10.0),
  ('KTN-003', 'Putih',        '#FFFFFF', 'P01', 18.0),
  ('KTN-004', 'Dusty Pink',   '#D8A2A6', 'M04', 24.5),
  ('KTN-004', 'Abu Muda',     '#C7CCD1', 'M05', 40.0),
  ('RYN-001', 'Hijau Sage',   '#A9B79A', 'R03', 45.0),
  ('RYN-001', 'Terakota',     '#C4684A', 'R03', 12.0),
  ('RYN-001', 'Hitam',        '#222222', 'R04', 30.0),
  ('RYN-002', 'Mustard',      '#D49B38', 'R11', 22.0),
  ('STN-001', 'Maroon',       '#6E1F2E', 'V05',  8.0),
  ('STN-001', 'Hitam',        '#2B2B2B', 'V05',  6.0),
  ('STN-002', 'Champagne',    '#E6D6B8', 'S12', 28.0),
  ('STN-002', 'Emerald',      '#1C6B4B', 'S12', 20.0),
  ('DRL-001', 'Hitam',        '#1F1F1F', 'D01', 96.0),
  ('DRL-002', 'Khaki',        '#C2B280', 'D08', 19.0),
  ('DRL-003', 'Navy',         '#1F2E4D', 'D09', 72.0),
  ('DNM-001', 'Indigo Denim', '#2B3E5A', 'M01',  0.0),
  ('DNM-002', 'Hitam Pekat',  '#1A1A1D', 'M09', 36.0),
  ('LNN-001', 'Natural',      '#D8CFC2', 'L01', 23.0),
  ('LNN-001', 'Putih Tulang', '#F4EFE6', 'L02', 15.0),
  ('LNN-002', 'Caramel',      '#A86C42', 'L05', 12.5),
  ('BTK-001', 'Soga',         '#7A4B2A', 'P21', 35.0),
  ('BTK-001', 'Indigo',       '#2E3F6F', 'P22', 25.0),
  ('BTK-001', 'Sogan Hitam',  '#3A281E', 'P23', 15.0),
  ('BTK-002', 'Maroon Emas',  '#6E232B', 'P30', 44.0),
  ('SRG-001', 'Putih',        '#F8FAFC', 'S01', 240.0),
  ('SRG-002', 'Coklat Tua',   '#5B3A29', 'S05', 110.0),
  ('LNY-001', 'Putih Gading', '#F5EFE6', 'B01', 18.0),
  ('LNY-001', 'Silver',       '#C9CED4', 'B02', 10.0)
) AS w(kode, nama_warna, hex_warna, kode_lot, sisa_meter)
JOIN public.kain k ON k.kode = w.kode
ON CONFLICT (kain_id, nama_warna, kode_lot) DO NOTHING;

-- 3. 8 PEMASOK REALISTIS
INSERT INTO public.pemasok (nama, kota, jenis_kain, kontak_wa, alamat, estimasi_kirim, syarat_bayar, minimum_order, catatan_kualitas) VALUES
  ('CV Mekar Textile',           'Bandung',     'Katun, Rayon',             '6281220011001', 'Jl. Cigondewah Kaler No. 18, Bandung',  '2-3 hari', 'tempo 14 hari',    'min 5 roll',  'Warna stabil dan potongan rapi'),
  ('UD Solo Drill Jaya',         'Solo',        'Drill, Seragam',           '6281329002202', 'Jl. Slamet Riyadi No. 104, Solo',      '3 hari',   'tunai',            'min 3 roll',  'Serat tebal, cocok untuk seragam'),
  ('Batik Pekalongan Sejahtera', 'Pekalongan',  'Batik Cap, Batik Dobby',   '6281568003303', 'Kampung Batik Kauman No. 9, Pekalongan','1 hari',   'tempo 7 hari',     'min 20 m',    'Motif klasik, perhatikan kode lot'),
  ('PT Surabaya Tekstil Prima',  'Surabaya',    'Satin, Denim, Brokat',     '6281131004404', 'Kawasan Rungkut Industri Blok C-12',   '4-5 hari', 'transfer di muka', 'min 10 roll', 'Kualitas ekspor, stok roll konsisten'),
  ('PT Kahatex Mitra Abadi',     'Bandung',     'Katun Toyobo, Madina',     '6281221005505', 'Jl. Raya Rancaekek KM 23, Bandung',    '2 hari',   'tempo 30 hari',    'min 5 roll',  'Grade A pabrik, warna seragam'),
  ('CV Jogja Linen Nusantara',   'Yogyakarta',  'Linen Natural, Linen Rami','6281804006606', 'Jl. Bantul KM 6, Yogyakarta',          '2-3 hari', 'tunai',            'min 2 roll',  'Tekstur alami, tidak mudah susut'),
  ('Toko Grosir Tanah Abang Jaya','Jakarta',    'Brokat, Satin Silk',       '6281198007707', 'Blok B Tanah Abang Lt. 2, Jakarta',    '1-2 hari', 'transfer di muka', 'min 1 roll',  'Update motif baru tiap minggu'),
  ('UD Tasik Rayon Mandiri',     'Tasikmalaya', 'Rayon Twill, Viscose',     '6285223008808', 'Jl. HZ Mustofa No. 88, Tasikmalaya',   '2 hari',   'tempo 7 hari',     'min 4 roll',  'Bahan adem dan jatuh')
ON CONFLICT (nama) DO NOTHING;

-- 4. 12 PELANGGAN REALISTIS (Idempoten berdasarkan nama + telepon)
INSERT INTO public.pelanggan (nama, telepon, alamat, tipe, catatan)
SELECT v.nama, v.telepon, v.alamat, v.tipe, v.catatan
FROM (VALUES
  ('Konveksi Berkah Jaya',   '081234500101', 'Jl. Ahmad Yani No. 45',        'konveksi', 'Langganan drill & seragam'),
  ('Penjahit Ibu Hartini',   '081328900102', 'Gg. Melati No. 12',            'penjahit', 'Sering beli katun Jepang 5-15 m'),
  ('Butik Kartika',          '081567800103', 'Jl. Diponegoro No. 88',        'butik',    'Cari batik dobby & linen'),
  ('Modiste Rini',           '081904500104', 'Perum Griya Asri Blok B4',     'penjahit', 'Pesan brokat dan satin kebaya'),
  ('CV Seragam Nusantara',   '081122300105', 'Kawasan Industri Blok E2',     'konveksi', 'Beli per roll seragam sekolah'),
  ('Ibu Sulastri',           '085643200106', 'Jl. Pemuda No. 19',            'umum',     'Pelanggan eceran'),
  ('Penjahit Pak Bambang',   '081390100107', 'Jl. Veteran No. 7',            'penjahit', 'Langganan katun toyobo'),
  ('Atelier Sekar',          '081789000108', 'Jl. Sudirman No. 120',         'butik',    'Suka rayon motif daun'),
  ('Konveksi Maju Bersama',  '081299800109', 'Jl. Pahlawan No. 33',          'konveksi', 'Ambil grosir min 20 meter'),
  ('Bapak Adi Wijaya',       '085211200110', 'Jl. Kenanga No. 5',            'umum',     'Beli batik cap untuk acara keluarga'),
  ('Rumah Jahit Nadia',      '081802200111', 'Jl. Kartini No. 27',           'penjahit', 'Butuh warna seragam satu lot'),
  ('Ibu Dewi Lestari',       '081344500112', 'Jl. Cempaka No. 14',           'umum',     'Pelanggan tetap')
) AS v(nama, telepon, alamat, tipe, catatan)
WHERE NOT EXISTS (
  SELECT 1 FROM public.pelanggan p WHERE p.nama = v.nama AND p.telepon = v.telepon
);

-- 5. 20 TRANSAKSI PENJUALAN (7 hari terakhir, termasuk hari ini) + ITEM + VOID + SHIFT + LOG
DO $$
DECLARE
  v_rina_id UUID;
  v_dedi_id UUID;
  v_owner_id UUID;
  v_mgr_id UUID;
  v_gudang_id UUID;
  v_ktn1 UUID; v_ktn2 UUID; v_ryn1 UUID; v_drl1 UUID; v_btk1 UUID; v_lnn1 UUID; v_srg1 UUID; v_stn1 UUID;
  v_wl_ktn1 UUID; v_wl_ktn2 UUID; v_wl_ryn1 UUID; v_wl_drl1 UUID; v_wl_btk1 UUID; v_wl_lnn1 UUID; v_wl_srg1 UUID; v_wl_stn1 UUID;
  v_pemasok1 UUID; v_pemasok2 UUID;
  v_trx_id UUID;
  i INTEGER;
  v_nomor TEXT;
  v_kasir UUID;
  v_metode TEXT;
  v_days_ago INTEGER;
  v_status TEXT;
  v_pelanggan TEXT;
  v_total INTEGER;
  v_void_trx_1 UUID;
  v_void_trx_2 UUID;
  v_void_trx_3 UUID;
BEGIN
  SELECT id INTO v_owner_id  FROM public.profiles WHERE username = 'lailatulsofia' LIMIT 1;
  SELECT id INTO v_mgr_id    FROM public.profiles WHERE username = 'hendrakurniawan' LIMIT 1;
  SELECT id INTO v_gudang_id FROM public.profiles WHERE username = 'sitidewisetiani' LIMIT 1;
  SELECT id INTO v_rina_id   FROM public.profiles WHERE username = 'rina' LIMIT 1;
  SELECT id INTO v_dedi_id   FROM public.profiles WHERE username = 'dedi' LIMIT 1;

  IF v_rina_id IS NULL THEN
    RETURN;
  END IF;

  SELECT id INTO v_ktn1 FROM public.kain WHERE kode = 'KTN-001' LIMIT 1;
  SELECT id INTO v_ktn2 FROM public.kain WHERE kode = 'KTN-002' LIMIT 1;
  SELECT id INTO v_ryn1 FROM public.kain WHERE kode = 'RYN-001' LIMIT 1;
  SELECT id INTO v_drl1 FROM public.kain WHERE kode = 'DRL-001' LIMIT 1;
  SELECT id INTO v_btk1 FROM public.kain WHERE kode = 'BTK-001' LIMIT 1;
  SELECT id INTO v_lnn1 FROM public.kain WHERE kode = 'LNN-001' LIMIT 1;
  SELECT id INTO v_srg1 FROM public.kain WHERE kode = 'SRG-001' LIMIT 1;
  SELECT id INTO v_stn1 FROM public.kain WHERE kode = 'STN-001' LIMIT 1;

  SELECT id INTO v_wl_ktn1 FROM public.warna_lot WHERE kain_id = v_ktn1 LIMIT 1;
  SELECT id INTO v_wl_ktn2 FROM public.warna_lot WHERE kain_id = v_ktn2 LIMIT 1;
  SELECT id INTO v_wl_ryn1 FROM public.warna_lot WHERE kain_id = v_ryn1 LIMIT 1;
  SELECT id INTO v_wl_drl1 FROM public.warna_lot WHERE kain_id = v_drl1 LIMIT 1;
  SELECT id INTO v_wl_btk1 FROM public.warna_lot WHERE kain_id = v_btk1 LIMIT 1;
  SELECT id INTO v_wl_lnn1 FROM public.warna_lot WHERE kain_id = v_lnn1 LIMIT 1;
  SELECT id INTO v_wl_srg1 FROM public.warna_lot WHERE kain_id = v_srg1 LIMIT 1;
  SELECT id INTO v_wl_stn1 FROM public.warna_lot WHERE kain_id = v_stn1 LIMIT 1;

  SELECT id INTO v_pemasok1 FROM public.pemasok WHERE nama = 'CV Mekar Textile' LIMIT 1;
  SELECT id INTO v_pemasok2 FROM public.pemasok WHERE nama = 'UD Solo Drill Jaya' LIMIT 1;

  FOR i IN 1..20 LOOP
    v_nomor := 'SB-DEMO-' || LPAD(i::TEXT, 2, '0');
    IF EXISTS (SELECT 1 FROM public.transaksi WHERE nomor_transaksi = v_nomor) THEN
      CONTINUE;
    END IF;

    v_kasir := CASE WHEN i % 2 = 1 THEN v_rina_id ELSE COALESCE(v_dedi_id, v_rina_id) END;
    v_metode := CASE (i % 4)
      WHEN 0 THEN 'tunai'
      WHEN 1 THEN 'qris'
      WHEN 2 THEN 'transfer'
      ELSE 'ewallet'
    END;
    -- Transaksi 15..20 dibuat hari ini agar Dashboard & Riwayat Hari Ini langsung terisi
    v_days_ago := CASE WHEN i >= 15 THEN 0 ELSE (20 - i) / 3 END;
    v_status := CASE
      WHEN i = 18 THEN 'void_diajukan'
      WHEN i = 10 THEN 'dibatalkan'
      ELSE 'selesai'
    END;
    v_pelanggan := CASE (i % 5)
      WHEN 0 THEN 'Konveksi Berkah Jaya'
      WHEN 1 THEN 'Penjahit Ibu Hartini'
      WHEN 2 THEN 'Butik Kartika'
      WHEN 3 THEN 'Modiste Rini'
      ELSE NULL
    END;

    v_total := CASE (i % 4)
      WHEN 0 THEN 1500000 -- 1 roll seragam
      WHEN 1 THEN 225000  -- 5 m katun jepang
      WHEN 2 THEN 820000  -- 20 m grosir katun jepang
      ELSE 275000         -- 5 m batik cap
    END;

    INSERT INTO public.transaksi (
      nomor_transaksi, kasir_id, nama_pelanggan, subtotal_kotor, diskon_nominal,
      total_harga, metode_bayar, jumlah_bayar, kembalian, status, catatan, created_at
    ) VALUES (
      v_nomor,
      v_kasir,
      v_pelanggan,
      v_total,
      0,
      v_total,
      v_metode,
      v_total,
      0,
      v_status,
      CASE WHEN i % 3 = 0 THEN 'Dipotong lurus' ELSE NULL END,
      NOW() - (v_days_ago || ' days')::INTERVAL - ((i % 7) || ' hours')::INTERVAL
    )
    RETURNING id INTO v_trx_id;

    IF (i % 4) = 0 THEN
      INSERT INTO public.transaksi_item (transaksi_id, kain_id, warna_lot_id, jenis_satuan, jumlah_meter, jumlah_roll, harga_satuan, subtotal)
      VALUES (v_trx_id, v_srg1, v_wl_srg1, 'roll', 60, 1, 1500000, 1500000);
    ELSIF (i % 4) = 1 THEN
      INSERT INTO public.transaksi_item (transaksi_id, kain_id, warna_lot_id, jenis_satuan, jumlah_meter, jumlah_roll, harga_satuan, subtotal)
      VALUES (v_trx_id, v_ktn1, v_wl_ktn1, 'eceran', 5, 0, 45000, 225000);
    ELSIF (i % 4) = 2 THEN
      INSERT INTO public.transaksi_item (transaksi_id, kain_id, warna_lot_id, jenis_satuan, jumlah_meter, jumlah_roll, harga_satuan, subtotal)
      VALUES (v_trx_id, v_ktn1, v_wl_ktn1, 'grosir', 20, 0, 41000, 820000);
    ELSE
      INSERT INTO public.transaksi_item (transaksi_id, kain_id, warna_lot_id, jenis_satuan, jumlah_meter, jumlah_roll, harga_satuan, subtotal)
      VALUES (v_trx_id, v_btk1, v_wl_btk1, 'eceran', 5, 0, 55000, 275000);
    END IF;
  END LOOP;

  -- Permintaan Void / Retur Demo (1 menunggu, 1 disetujui, 1 ditolak)
  SELECT id INTO v_void_trx_1 FROM public.transaksi WHERE nomor_transaksi = 'SB-DEMO-18' LIMIT 1;
  SELECT id INTO v_void_trx_2 FROM public.transaksi WHERE nomor_transaksi = 'SB-DEMO-10' LIMIT 1;
  SELECT id INTO v_void_trx_3 FROM public.transaksi WHERE nomor_transaksi = 'SB-DEMO-12' LIMIT 1;

  IF v_void_trx_1 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.permintaan_void WHERE transaksi_id = v_void_trx_1) THEN
    INSERT INTO public.permintaan_void (transaksi_id, diajukan_oleh, jenis, alasan, status)
    VALUES (v_void_trx_1, v_rina_id, 'void', 'Pelanggan ganti pilihan warna kain sebelum dipotong', 'menunggu');
  END IF;

  IF v_void_trx_2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.permintaan_void WHERE transaksi_id = v_void_trx_2) THEN
    INSERT INTO public.permintaan_void (transaksi_id, diajukan_oleh, jenis, alasan, status, diputuskan_oleh, catatan_admin)
    VALUES (v_void_trx_2, COALESCE(v_dedi_id, v_rina_id), 'retur', 'Salah ukuran potongan 2 meter', 'disetujui', COALESCE(v_mgr_id, v_owner_id), 'Disetujui, kain utuh dikembalikan ke rak');
  END IF;

  IF v_void_trx_3 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.permintaan_void WHERE transaksi_id = v_void_trx_3) THEN
    INSERT INTO public.permintaan_void (transaksi_id, diajukan_oleh, jenis, alasan, status, diputuskan_oleh, catatan_admin)
    VALUES (v_void_trx_3, v_rina_id, 'retur', 'Pelanggan berubah pikiran setelah kain dipotong', 'ditolak', COALESCE(v_owner_id, v_mgr_id), 'Kain sudah dipotong sesuai pesanan');
  END IF;

  -- Riwayat Stok Demo (Kain Masuk, Kain Keluar, Koreksi Stok, Sisa Potongan)
  IF NOT EXISTS (SELECT 1 FROM public.stok_log WHERE keterangan LIKE '[DEMO]%') THEN
    INSERT INTO public.stok_log (kain_id, warna_lot_id, pemasok_id, jenis, perubahan_meter, sisa_sebelum, sisa_sesudah, keterangan, created_by, created_at) VALUES
      (v_ktn1, v_wl_ktn1, v_pemasok1, 'kain_masuk', 50, 70, 120, '[DEMO] Pembelian 1 roll Katun Jepang dari CV Mekar Textile', v_owner_id, NOW() - INTERVAL '5 days'),
      (v_drl1, v_wl_drl1, v_pemasok2, 'kain_masuk', 60, 36, 96,  '[DEMO] Pembelian 1 roll Drill Hitam dari UD Solo Drill Jaya', v_mgr_id, NOW() - INTERVAL '3 days'),
      (v_ryn1, v_wl_ryn1, NULL, 'kain_keluar', -3, 90, 87, '[DEMO] Sampel display toko & katalog warna', v_gudang_id, NOW() - INTERVAL '2 days'),
      (v_lnn1, v_wl_lnn1, NULL, 'koreksi_stok', -2, 40, 38, '[DEMO] Koreksi stok opname bulanan rak B1', v_gudang_id, NOW() - INTERVAL '1 day'),
      (v_stn1, v_wl_stn1, NULL, 'sisa_potongan', -1.5, 15.5, 14, '[DEMO] Potongan sisa pendek 1,5 m dipindah ke keranjang obral', v_gudang_id, NOW() - INTERVAL '12 hours');
  END IF;

  -- Shift Kasir Demo
  IF NOT EXISTS (SELECT 1 FROM public.shift_kasir WHERE catatan LIKE '[DEMO]%') THEN
    INSERT INTO public.shift_kasir (kasir_id, kas_awal, total_tunai, total_qris, total_transfer, kas_fisik_akhir, selisih_kas, catatan, dibuka_pada, ditutup_pada) VALUES
      (v_rina_id, 200000, 1725000, 820000, 275000, 1925000, 0, '[DEMO] Shift pagi berjalan lancar, kas pas', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days' + INTERVAL '8 hours'),
      (COALESCE(v_dedi_id, v_rina_id), 200000, 450000, 1500000, 0, 645000, -5000, '[DEMO] Selisih Rp 5.000 kembalian pecahan kecil', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day' + INTERVAL '8 hours');
  END IF;

  -- Log Aktivitas Demo
  IF NOT EXISTS (SELECT 1 FROM public.log_aktivitas WHERE detail->>'sumber' = 'demo') THEN
    INSERT INTO public.log_aktivitas (user_id, aksi, entitas, entitas_id, detail, created_at) VALUES
      (v_owner_id, 'ubah_harga_kain', 'kain', v_ktn1::text, '{"sumber":"demo","kode":"KTN-001","eceran_lama":43000,"eceran_baru":45000}'::jsonb, NOW() - INTERVAL '4 days'),
      (v_mgr_id,   'kain_masuk',      'kain', v_drl1::text, '{"sumber":"demo","kode":"DRL-001","jumlah_meter":60}'::jsonb, NOW() - INTERVAL '3 days'),
      (v_gudang_id,'koreksi_stok',    'kain', v_lnn1::text, '{"sumber":"demo","kode":"LNN-001","selisih":-2}'::jsonb, NOW() - INTERVAL '1 day');
  END IF;
END $$;
