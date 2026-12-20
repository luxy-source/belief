# Bilif — Personal Liquid Glass Website

Website personal bertema **liquid glass** dengan halaman **Home**, **About**, **Music (Spotify Embed)**, **Social Media**, **Backsound Web**, **Efek Suara Klik Variatif**, serta **Admin Studio** untuk mengelola konten, audio, tema, dan ekspor arsip ZIP.

## Menjalankan Secara Lokal

1. Instal dependensi:
   ```bash
   npm install
   ```
2. Jalankan mode pengembangan:
   ```bash
   npm run dev
   ```
3. Atau build untuk produksi:
   ```bash
   npm run build
   npm start
   ```
4. Buka `http://localhost:3000` di browser.

## Konfigurasi Admin

- Secara bawaan, saat pertama kali membuka tab **Admin**, kamu bisa langsung membuat kata sandi admin sendiri.
- Untuk mengunci kata sandi melalui environment variable, salin `.env.example` menjadi `.env` lalu isi `ADMIN_PASSCODE=kata_sandi_kamu`.
- Di dalam Admin Studio kamu dapat:
  - Mengganti **backsound web** (ambient bawaan, URL audio HTTPS, atau unggah file MP3/WAV/OGG/M4A/WebM).
  - Menambah, menghapus, dan memilih playlist **Spotify** utama.
  - Mengedit profil, foto utama, halaman **About**, dan **Social Media**.
  - Mengganti atmosfer **Liquid Glass** dan tingkat frost.
  - Mengunduh seluruh kode website dalam bentuk file **.ZIP**.
