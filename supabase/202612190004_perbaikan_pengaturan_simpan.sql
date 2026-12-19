-- Menjamin semua kunci yang dipakai halaman Pengaturan tersedia.
-- Aman dijalankan berulang kali dan tidak menimpa nilai yang sudah disimpan.
INSERT INTO public.pengaturan (kunci, nilai, keterangan) VALUES
  ('nama_toko', 'Sinar Batik', 'Nama toko yang tampil di aplikasi dan struk'),
  ('nomor_wa_toko', '', 'Nomor WhatsApp resmi toko dalam format 62'),
  ('alamat_toko', '', 'Alamat lengkap toko'),
  ('logo_url', '', 'URL logo toko'),
  ('pajak_aktif', 'false', 'Apakah pajak diterapkan pada transaksi'),
  ('pajak_persen', '0', 'Persentase pajak penjualan'),
  ('metode_bayar_aktif', 'tunai,qris,transfer', 'Metode pembayaran yang aktif di kasir'),
  ('transfer_bank_nama', '', 'Nama bank tujuan transfer resmi toko'),
  ('transfer_bank_nomor', '', 'Nomor rekening resmi toko'),
  ('transfer_bank_pemilik', '', 'Nama pemilik rekening toko'),
  ('ewallet_nama', '', 'Nama layanan e-wallet toko'),
  ('ewallet_nomor', '', 'Nomor akun e-wallet toko'),
  ('ewallet_pemilik', '', 'Nama pemilik akun e-wallet toko'),
  ('satuan_aktif', 'meter,yard,roll', 'Satuan kain yang diaktifkan'),
  ('qris_url', '', 'URL gambar QRIS statis resmi toko'),
  ('lebar_struk', '58', 'Lebar kertas struk dalam mm'),
  ('tampil_logo_struk', 'true', 'Tampilkan logo pada struk'),
  ('footer_struk', 'Terima kasih telah berbelanja di Sinar Batik.', 'Pesan penutup struk'),
  ('batas_grosir_meter', '20', 'Minimal pembelian meter untuk harga grosir'),
  ('pembulatan', '100', 'Kelipatan pembulatan total pembayaran')
ON CONFLICT (kunci) DO NOTHING;
