# FisikaLab

FisikaLab adalah aplikasi pembelajaran fisika interaktif untuk membantu siswa SMA/SMK memahami kinematika melalui materi, contoh sehari-hari, simulasi, dan latihan. Topik yang tersedia meliputi Gerak Lurus Beraturan (GLB), Gerak Lurus Berubah Beraturan (GLBB), dan gerak parabola.

## Fitur

- **Materi interaktif** dengan konsep, rumus, dan contoh perhitungan.
- **Contoh dalam kehidupan sehari-hari** yang dapat difilter berdasarkan topik.
- **Simulasi dan kalkulator** untuk GLB, GLBB, dan gerak parabola, dilengkapi animasi serta grafik.
- **Kuis dan evaluasi** dengan soal pilihan ganda maupun jawaban numerik.
- **Akun tamu** untuk membaca materi, melihat contoh, dan menggunakan simulasi.
- **Akun siswa** untuk mengerjakan kuis, melihat progres belajar, serta bergabung ke kelas menggunakan kode.
- **Panel guru** untuk melihat statistik siswa, mengelola materi dan kuis, serta membuat kelas dengan latihan yang terkait pada materi kelas.
- **Panel admin** untuk membuat atau menonaktifkan akun guru dan siswa serta memantau log aktivitas.

## Menjalankan aplikasi

Aplikasi ini berupa situs statis dan tidak memerlukan proses build atau instalasi paket.

1. Unduh atau salin folder proyek.
2. Buka `index.html` melalui server web lokal. Di Visual Studio Code, Anda dapat menggunakan ekstensi **Live Server** lalu memilih **Open with Live Server** pada `index.html`.
3. Buka alamat lokal yang ditampilkan oleh server di browser.

Membuka `index.html` langsung dari file explorer juga dapat digunakan untuk mencoba sebagian fitur. Server lokal lebih disarankan agar penyimpanan media dan perilaku browser bekerja konsisten.

Tailwind CSS dan Google Fonts dimuat dari CDN, sehingga koneksi internet diperlukan untuk memuat gaya dan font tersebut.

## Akun demo

| Peran | Username | Password |
| --- | --- | --- |
| Siswa | `siswa1` | `123` |
| Siswa | `siswa2` | `123` |
| Siswa | `siswa3` | `123` |
| Guru | `guru` | `123` |
| Admin | `admin` | `123` |

Akun ini hanya untuk demonstrasi. Pengunjung juga dapat memilih masuk sebagai tamu melalui dialog login.

## Struktur proyek

```text
.
├── index.html              # Halaman aplikasi dan struktur antarmuka
├── assets/
│   └── fisikalab-logo.png  # Logo aplikasi
├── css/
│   └── style.css           # Gaya tambahan
└── js/
    ├── data.js             # Materi, contoh, soal, dan data demo
    ├── simulation.js       # Perhitungan dan visualisasi simulasi
    ├── teacher.js          # Login, progres siswa, dan fitur guru
    ├── classes.js          # Kelas dan latihan per kelas
    ├── admin.js            # Manajemen akun dan log aktivitas
    ├── app.js              # Navigasi, kuis, dan inisialisasi aplikasi
    └── tailwind-config.js  # Konfigurasi tema Tailwind
```

Urutan pemuatan file JavaScript di `index.html` penting karena beberapa modul menggunakan data dan fungsi dari modul sebelumnya.

## Penyimpanan dan batasan

Aplikasi ini belum menggunakan backend. Akun, kelas, materi, kuis, progres, dan log disimpan di browser menggunakan `localStorage` media video menggunakan IndexedDB. Data hanya tersedia pada browser dan perangkat tempat data tersebut dibuat, dan dapat hilang jika penyimpanan situs dibersihkan.

Autentikasi dan akun demo ditujukan untuk demonstrasi, bukan untuk melindungi data sungguhan. Jangan gunakan password atau informasi pribadi nyata. Penggunaan produksi membutuhkan backend dengan autentikasi dan penyimpanan data yang aman.
