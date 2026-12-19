-- Pengaturan tambahan Sinar Batik.
-- Aman dijalankan berulang kali; tidak menghapus atau menimpa nilai yang sudah ada.
INSERT INTO public.pengaturan (kunci, nilai, keterangan) VALUES
  ('nomor_wa_toko', '', 'Nomor WhatsApp resmi toko dalam format 62'),
  ('alamat_toko', '', 'Alamat lengkap toko'),
  ('logo_url', '', 'URL logo toko'),
  ('pajak_aktif', 'false', 'Apakah pajak diterapkan pada transaksi'),
  ('satuan_aktif', 'meter,yard,roll', 'Daftar satuan kain yang diaktifkan'),
  ('satuan_default', 'meter', 'Satuan default transaksi'),
  ('qris_url', '', 'URL gambar QRIS statis resmi toko'),
  ('transfer_bank_nama', '', 'Nama bank tujuan transfer'),
  ('transfer_bank_nomor', '', 'Nomor rekening resmi toko'),
  ('transfer_bank_pemilik', '', 'Nama pemilik rekening toko'),
  ('ewallet_nama', '', 'Nama layanan e-wallet toko'),
  ('ewallet_nomor', '', 'Nomor akun e-wallet toko'),
  ('ewallet_pemilik', '', 'Nama pemilik akun e-wallet'),
  ('lebar_struk', '58', 'Lebar kertas struk dalam mm'),
  ('tampil_logo_struk', 'true', 'Tampilkan logo pada struk'),
  ('pembulatan', '100', 'Kelipatan pembulatan total pembayaran')
ON CONFLICT (kunci) DO NOTHING;
