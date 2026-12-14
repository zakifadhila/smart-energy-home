# Smart Energy Home — Prototype V1

Website monitoring dan analisis konsumsi energi listrik rumah tangga.

## Cara menjalankan
1. Ekstrak folder `smart-energy-home`.
2. Buka file `index.html` menggunakan browser (Chrome, Edge, Firefox).
3. Tidak perlu instalasi package untuk menjalankan versi prototype ini.

Untuk pengalaman pengembangan yang lebih nyaman, folder ini juga dapat dibuka menggunakan Visual Studio Code dan ekstensi Live Server.

## Fitur yang sudah tersedia
- Dashboard ringkasan energi harian dan bulanan.
- Tambah, edit, dan hapus peralatan listrik.
- Perhitungan energi berdasarkan daya × jumlah × durasi.
- Grafik perbandingan dan komposisi konsumsi.
- Estimasi biaya berdasarkan tarif Rp/kWh yang dapat diubah.
- Rekomendasi penghematan berbasis aturan.
- Assistant demo berbasis aturan sederhana.
- Penyimpanan data di LocalStorage browser.

## Rumus
Energi harian (kWh) = daya (W) × jumlah unit × durasi (jam/hari) ÷ 1000

Energi bulanan (kWh) = energi harian × 30

Estimasi biaya = energi bulanan × tarif (Rp/kWh)

## Catatan penting
- Data awal adalah data contoh/simulasi dan dapat diubah atau dihapus.
- Tarif awal Rp415/kWh hanya nilai contoh untuk pengujian, bukan klaim tarif resmi.
- Estimasi belum memasukkan pajak, biaya administrasi, faktor daya, blok tarif, atau komponen tagihan lainnya.
- AI Assistant pada V1 belum menggunakan model AI eksternal. Respons dibuat dengan aturan JavaScript sederhana agar website dapat diuji tanpa API key.
- Data tersimpan secara lokal di browser dan tidak dikirim ke server.
- V1 belum menggunakan sensor atau pengukuran listrik langsung.

## Struktur folder
- `index.html` — struktur halaman
- `style.css` — desain dan responsivitas
- `app.js` — logika, kalkulasi, grafik, penyimpanan, dan assistant demo
- `README.md` — petunjuk penggunaan
