# Aturan proyek Sinar Batik (baca setiap kali mulai bekerja)
- Aplikasi: Kasir (tablet landscape, HP cadangan) dan Admin (laptop, responsif HP) untuk toko kain. Acuan: docs/brief.pdf dan docs/desain/.
- Teknologi: React + Vite + Tailwind (JavaScript), Supabase (Auth + Postgres), dijalankan lokal lalu dipublikasi ke Netlify.
- Bahasa Indonesia sehari-hari, Rupiah, satuan meter. Istilah: "Kain Masuk", "Sisa Meter".
- Tampilan: font Inter, aksen #7B2D6B (teks putih), latar #F6F3F6, kartu putih bersudut membulat, garis #E4DDE4. Status: Aman #DCF5E5/#0B6B35, Menipis #FFEFD0/#7A4300, Habis #FDE4E1/#B3261E.
- Teks isi min 16 px, keterangan 14 px, tombol min 48 px, kontras WCAG AA. Status selalu warna + ikon + teks. Ikon vektor selalu disertai teks (tanpa emoji). Satu tombol utama per layar. Aksi penting wajib dialog konfirmasi. Pesan error menjelaskan cara memperbaiki.
- Keamanan: jangan pernah memakai service_role key di frontend. Jangan commit file .env. Aktifkan Row Level Security.
- Bekerja bertahap. Setelah tiap tahap, jalankan aplikasi dan uji sebelum lanjut. Jangan mengubah bagian yang tidak diminta.
-login menggunakna 6 angka