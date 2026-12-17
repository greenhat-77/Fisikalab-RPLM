/* ========================================================================
   DATA KONTEN: MATERI, CONTOH KEHIDUPAN SEHARI-HARI, DAN BANK SOAL KUIS
   ======================================================================== */

/* ------------------------------------------------------------------------
   0. AKUN DEMO & DATA AWAL STATISTIK SISWA (ROLE: SISWA, GURU, ADMIN)
   ------------------------------------------------------------------------ */
const DEFAULT_ACCOUNTS = [
  {
    id: 'siswa1',
    username: 'siswa1',
    password: '123',
    role: 'student',
    name: 'Andi Pratama',
    className: 'X IPA 1',
    label: 'Siswa Demo 1',
    active: true
  },
  {
    id: 'siswa2',
    username: 'siswa2',
    password: '123',
    role: 'student',
    name: 'Siti Rahmawati',
    className: 'X IPA 1',
    label: 'Siswa Demo 2',
    active: true
  },
  {
    id: 'siswa3',
    username: 'siswa3',
    password: '123',
    role: 'student',
    name: 'Rizky Ramadhan',
    className: 'X IPA 2',
    label: 'Siswa Demo 3',
    active: true
  },
  {
    id: 'guru',
    username: 'guru',
    password: '123',
    role: 'teacher',
    name: 'Budi Santoso, S.Pd.',
    className: 'Guru Fisika',
    label: 'Guru Demo',
    active: true
  },
  {
    id: 'admin',
    username: 'admin',
    password: '123',
    role: 'admin',
    name: 'Administrator Sistem',
    className: 'Admin FisikaLab',
    label: 'Admin Sistem',
    active: true
  }
];

let DEMO_ACCOUNTS = JSON.parse(JSON.stringify(DEFAULT_ACCOUNTS));

const DEFAULT_STUDENTS_DB = {
  siswa1: {
    id: 'siswa1',
    username: 'siswa1',
    name: 'Andi Pratama',
    className: 'X IPA 1',
    completedMaterials: ['glb', 'glbb'],
    quizHistory: [
      { date: '15 Des 2026, 10.15', score: 83, correctCount: 5, total: 6 },
      { date: '14 Des 2026, 14.20', score: 67, correctCount: 4, total: 6 }
    ],
    classExerciseHistory: {}
  },
  siswa2: {
    id: 'siswa2',
    username: 'siswa2',
    name: 'Siti Rahmawati',
    className: 'X IPA 1',
    completedMaterials: ['glb', 'glbb', 'parabola'],
    quizHistory: [
      { date: '16 Des 2026, 09.05', score: 100, correctCount: 6, total: 6 },
      { date: '14 Des 2026, 16.40', score: 83, correctCount: 5, total: 6 }
    ],
    classExerciseHistory: {}
  },
  siswa3: {
    id: 'siswa3',
    username: 'siswa3',
    name: 'Rizky Ramadhan',
    className: 'X IPA 2',
    completedMaterials: ['glb'],
    quizHistory: [
      { date: '15 Des 2026, 19.30', score: 50, correctCount: 3, total: 6 }
    ],
    classExerciseHistory: {}
  }
};

/* ------------------------------------------------------------------------
   0B. DATA AWAL KELAS & LATIHAN SOAL PER MAPEL / MATERI KELAS
   ------------------------------------------------------------------------ */
const DEFAULT_CLASSES_DB = [
  {
    id: 'cls_glb_xipa1',
    name: 'Kelas X IPA 1 — Kinematika GLB',
    subject: 'Fisika • Gerak Lurus Beraturan (GLB)',
    code: 'FSL-GLB1',
    teacherId: 'guru',
    teacherName: 'Budi Santoso, S.Pd.',
    description: 'Kelas khusus pembahasan konsep kecepatan konstan dan latihan soal GLB.',
    materialIds: ['glb'],
    memberIds: ['siswa1'],
    createdAt: '15 Des 2026',
    exercises: [
      {
        id: 'ex_glb_1',
        materialId: 'glb',
        type: 'pg',
        question: 'Sebuah bus bergerak lurus beraturan dengan kelajuan tetap 54 km/jam. Jarak yang ditempuh bus selama 20 detik adalah...',
        options: ['108 meter', '300 meter', '540 meter', '1.080 meter'],
        correctIndex: 1,
        explanation: 'Konversi v = 54 / 3,6 = 15 m/s. Maka s = v × t = 15 × 20 = 300 meter.'
      },
      {
        id: 'ex_glb_2',
        materialId: 'glb',
        type: 'numeric',
        question: 'Pelari menempuh lintasan lurus sepanjang 400 meter dengan kecepatan konstan 8 m/s. Berapa waktu tempuh pelari tersebut (dalam detik)?',
        correctValue: 50,
        tolerancePercent: 1,
        unit: 'detik',
        explanation: 't = s / v = 400 / 8 = 50 detik.'
      },
      {
        id: 'ex_glb_3',
        materialId: 'glb',
        type: 'pg',
        question: 'Ciri utama dari Gerak Lurus Beraturan (GLB) adalah...',
        options: [
          'Percepatan benda berubah secara teratur',
          'Kecepatan benda selalu nol',
          'Kecepatan tetap dan percepatan bernilai nol',
          'Lintasan berbentuk melengkung parabola'
        ],
        correctIndex: 2,
        explanation: 'Pada GLB, benda bergerak pada lintasan lurus dengan kecepatan konstan sehingga percepatannya a = 0.'
      }
    ]
  },
  {
    id: 'cls_glbb_xipa1',
    name: 'Kelas X IPA 1 — Dinamika GLBB',
    subject: 'Fisika • Gerak Lurus Berubah Beraturan (GLBB)',
    code: 'FSL-GLBB',
    teacherId: 'guru',
    teacherName: 'Budi Santoso, S.Pd.',
    description: 'Kelas khusus percepatan konstan, pengereman kendaraan, dan gerak jatuh bebas.',
    materialIds: ['glbb'],
    memberIds: ['siswa2'],
    createdAt: '15 Des 2026',
    exercises: [
      {
        id: 'ex_glbb_1',
        materialId: 'glbb',
        type: 'numeric',
        question: 'Sepeda motor mula-mula diam (v₀ = 0) lalu dipercepat konstan 3 m/s² selama 6 detik. Berapa kecepatan akhirnya (dalam m/s)?',
        correctValue: 18,
        tolerancePercent: 1,
        unit: 'm/s',
        explanation: 'v = v₀ + a·t = 0 + (3)(6) = 18 m/s.'
      },
      {
        id: 'ex_glbb_2',
        materialId: 'glbb',
        type: 'pg',
        question: 'Mobil melaju 24 m/s lalu direm hingga berhenti dalam waktu 4 detik. Besar perlambatan mobil adalah...',
        options: ['4 m/s²', '6 m/s²', '8 m/s²', '12 m/s²'],
        correctIndex: 1,
        explanation: '0 = 24 + a(4) → a = -24 / 4 = -6 m/s² (perlambatan 6 m/s²).'
      },
      {
        id: 'ex_glbb_3',
        materialId: 'glbb',
        type: 'numeric',
        question: 'Sebuah batu dijatuhkan bebas (v₀ = 0) dari gedung dengan g = 9,8 m/s². Berapa jarak jatuh batu setelah 2 detik (dalam meter)?',
        correctValue: 19.6,
        tolerancePercent: 1,
        unit: 'meter',
        explanation: 's = ½·g·t² = 0,5 × 9,8 × 2² = 19,6 meter.'
      }
    ]
  },
  {
    id: 'cls_para_xipa2',
    name: 'Kelas X IPA 2 — Pengayaan Parabola',
    subject: 'Fisika • Gerak Parabola',
    code: 'FSL-PARA',
    teacherId: 'guru',
    teacherName: 'Budi Santoso, S.Pd.',
    description: 'Kelas pengayaan analisis gerak dua dimensi (komponen horizontal & vertikal).',
    materialIds: ['parabola'],
    memberIds: [],
    createdAt: '16 Des 2026',
    exercises: [
      {
        id: 'ex_para_1',
        materialId: 'parabola',
        type: 'pg',
        question: 'Pada gerak parabola di udara (gesekan udara diabaikan), komponen kecepatan pada arah horizontal (vₓ) bersifat...',
        options: [
          'Selalu berkurang hingga nol di titik puncak',
          'Selalu bertambah karena gravitasi',
          'Konstan sepanjang lintasan gerak',
          'Berubah tanda setelah melewati puncak'
        ],
        correctIndex: 2,
        explanation: 'Pada sumbu horizontal tidak ada percepatan (aₓ = 0), sehingga berlaku GLB dengan vₓ konstan.'
      },
      {
        id: 'ex_para_2',
        materialId: 'parabola',
        type: 'numeric',
        question: 'Bola ditendang dengan kecepatan awal 20 m/s pada sudut 30° terhadap tanah (g = 9,8 m/s²). Hitung komponen kecepatan vertikal awal v₀ᵧ (dalam m/s)!',
        correctValue: 10,
        tolerancePercent: 1,
        unit: 'm/s',
        explanation: 'v₀ᵧ = v₀ · sin 30° = 20 × 0,5 = 10 m/s.'
      }
    ]
  }
];

const DEFAULT_ACTIVITY_LOGS = [
  {
    id: 'log_init_1',
    timestamp: '16 Des 2026, 09.00',
    category: 'SYSTEM',
    actor: 'Administrator Sistem (admin)',
    role: 'admin',
    action: 'Inisialisasi Sistem FisikaLab',
    detail: 'Akun demo Guru, Siswa, Admin, serta 3 kelas mapel aktif dimuat.'
  },
  {
    id: 'log_init_2',
    timestamp: '16 Des 2026, 09.05',
    category: 'KELAS',
    actor: 'Budi Santoso, S.Pd. (guru)',
    role: 'teacher',
    action: 'Membuat Kelas Mapel',
    detail: 'Kelas "Kelas X IPA 2 — Pengayaan Parabola" dibuat dengan kode unik FSL-PARA.'
  }
];

/* ------------------------------------------------------------------------
   1. DATA KONTEN MATERI (SESUAI BAGIAN 4.2 & 6.1 SRS)
   ------------------------------------------------------------------------ */
const DEFAULT_MATERIALS_DATA = {
  glb: {
    id: 'glb',
    tabLabel: 'GLB',
    homeBadge: 'TOPIK 01  INTI',
    accent: 'academic',
    badge: 'TOPIK 01  KINEMATIKA LURUS',
    title: 'Gerak Lurus Beraturan (GLB)',
    shortSummary: 'Gerak benda pada lintasan lurus dengan kecepatan tetap (v konstan) dan percepatan nol.',
    objectives: [
      'Memahami karakteristik benda yang bergerak lurus dengan kecepatan konstan.',
      'Membedakan konsep jarak dengan perpindahan serta kelajuan dengan kecepatan.',
      'Menghitung posisi akhir, perpindahan, dan waktu tempuh menggunakan rumus GLB.'
    ],
    conceptText: 'Gerak Lurus Beraturan (GLB) adalah gerak suatu benda pada lintasan lurus dengan kecepatan tetap (konstan). Karena kecepatannya tidak berubah terhadap waktu, maka percepatan benda pada GLB bernilai nol (a = 0). Dalam selang waktu yang sama, benda menempuh perpindahan yang sama panjang.',
    comparisonTable: [
      { aspect: 'Jarak vs Perpindahan', col1: 'Jarak: Panjang seluruh lintasan yang ditempuh benda (besaran skalar, selalu positif).', col2: 'Perpindahan: Perubahan posisi dari titik awal ke titik akhir beserta arahnya (besaran vektor).' },
      { aspect: 'Kelajuan vs Kecepatan', col1: 'Kelajuan: Jarak dibagi waktu tempuh (tidak memperhatikan arah).', col2: 'Kecepatan: Perpindahan per satuan waktu (memperhatikan arah gerak +/-).' }
    ],
    formulas: [
      { name: 'Perpindahan', eq: 's = v × t', desc: 's = perpindahan (m), v = kecepatan (m/s), t = waktu (s)' },
      { name: 'Posisi Akhir', eq: 'x = x₀ + v × t', desc: 'x = posisi akhir (m), x₀ = posisi awal (m)' }
    ],
    media: {
      caption: 'Ilustrasi Video/Animasi: Kereta api melaju konstan 25 m/s di rel lurus tanpa hambatan.',
      videoUrl: '',
      videoName: ''
    },
    mediaCaption: 'Ilustrasi Video/Animasi: Kereta api melaju konstan 25 m/s di rel lurus tanpa hambatan.',
    preset: { mode: 'glb', params: { x0: 0, v: 25, t: 10 } }
  },
  glbb: {
    id: 'glbb',
    tabLabel: 'GLBB',
    homeBadge: 'TOPIK 02  INTI',
    accent: 'science',
    badge: 'TOPIK 02  PERCEPATAN KONSTAN',
    title: 'Gerak Lurus Berubah Beraturan (GLBB)',
    shortSummary: 'Gerak pada lintasan lurus dengan percepatan tetap (a konstan), mencakup gerak dipercepat, pengereman, dan jatuh bebas.',
    objectives: [
      'Menganalisis perubahan kecepatan secara teratur pada benda dengan percepatan tetap.',
      'Membedakan GLBB dipercepat (a searah v₀) dan GLBB diperlambat/pengereman (a berlawanan v₀).',
      'Menerapkan konsep GLBB vertikal pada peristiwa benda jatuh bebas (a = g = 9,8 m/s²).'
    ],
    conceptText: 'Gerak Lurus Berubah Beraturan (GLBB) adalah gerak benda pada lintasan lurus yang kecepatannya berubah secara beraturan setiap detik karena mengalami percepatan tetap (a ≠ 0). Jika percepatan berlawanan arah dengan kecepatan awal, benda akan melambat, berhenti sesaat (v = 0), dan dapat berbalik arah.',
    comparisonTable: [
      { aspect: 'GLBB Dipercepat', col1: 'Tanda percepatan (a) sama dengan kecepatan awal (v₀).', col2: 'Kelajuan benda semakin bertambah seiring waktu (contoh: motor mulai digas).' },
      { aspect: 'GLBB Diperlambat', col1: 'Tanda percepatan (a) berlawanan dengan kecepatan awal (v₀).', col2: 'Kelajuan benda berkurang hingga berhenti saat t = -v₀ / a (contoh: pengereman).' }
    ],
    formulas: [
      { name: 'Kecepatan Akhir', eq: 'v = v₀ + a × t', desc: 'v = kecepatan akhir (m/s), v₀ = kecepatan awal (m/s), a = percepatan (m/s²)' },
      { name: 'Perpindahan', eq: 's = v₀·t + ½·a·t²', desc: 's = perpindahan benda selama selang waktu t (m)' },
      { name: 'Tanpa Variabel Waktu', eq: 'v² = v₀² + 2·a·s', desc: 'Digunakan jika waktu tempuh t tidak diketahui' }
    ],
    media: {
      caption: 'Ilustrasi Video/Animasi: Perbandingan gerak mobil dipercepat vs pengereman hingga berhenti.',
      videoUrl: '',
      videoName: ''
    },
    mediaCaption: 'Ilustrasi Audio-Visual: Perbandingan gerak mobil dipercepat vs pengereman hingga berhenti.',
    preset: { mode: 'glbb', params: { x0: 0, v0: 20, a: -4, t: 5, brake: true } }
  },
  parabola: {
    id: 'parabola',
    tabLabel: 'Parabola',
    homeBadge: 'TOPIK 03  PENGAYAAN',
    accent: 'amberAccent',
    badge: 'TOPIK 03  MATERI PENGAYAAN',
    title: 'Gerak Parabola (Gerak Peluru)',
    shortSummary: 'Perpaduan GLB pada sumbu horizontal (x) dan GLBB pada sumbu vertikal (y) akibat gravitasi bumi.',
    objectives: [
      'Memahami gerak parabola sebagai perpaduan GLB horizontal dan GLBB vertikal.',
      'Menguraikan vektor kecepatan awal v₀ menjadi komponen vₓ dan v₀ᵧ.',
      'Menghitung tinggi maksimum (h_maks) dan jangkauan mendatar terjauh (R).'
    ],
    conceptText: 'Gerak parabola adalah gerak dua dimensi dengan lintasan melengkung akibat pengaruh gravitasi bumi. Pada sumbu mendatar (x), tidak ada percepatan sehingga berlaku GLB (vₓ tetap). Pada sumbu vertikal (y), benda mengalami percepatan gravitasi g ke bawah sehingga berlaku GLBB.',
    comparisonTable: [
      { aspect: 'Sumbu Horizontal (X)', col1: 'Jenis Gerak: GLB (aₓ = 0)', col2: 'Kecepatan vₓ = v₀ · cos θ selalu tetap dari awal hingga menyentuh tanah.' },
      { aspect: 'Sumbu Vertikal (Y)', col1: 'Jenis Gerak: GLBB (aᵧ = -g)', col2: 'Kecepatan vᵧ berkurang saat naik, bernilai 0 di titik puncak, lalu bertambah saat turun.' }
    ],
    formulas: [
      { name: 'Komponen Kecepatan', eq: 'vₓ = v₀·cos θ  |  v₀ᵧ = v₀·sin θ', desc: 'θ = sudut elevasi terhadap bidang datar (derajat)' },
      { name: 'Tinggi Maksimum', eq: 'h_maks = h₀ + v₀ᵧ² / (2·g)', desc: 'Dicapai saat waktu puncak tₚ = v₀ᵧ / g' },
      { name: 'Jangkauan Terjauh', eq: 'R = vₓ × T', desc: 'T = total waktu benda melayang di udara (s)' }
    ],
    media: {
      caption: 'Ilustrasi Video 2D: Penguraian vektor vₓ konstan dan vᵧ berubah pada tendangan bola.',
      videoUrl: '',
      videoName: ''
    },
    mediaCaption: 'Ilustrasi Vektor 2D: Penguraian vektor vₓ konstan dan vᵧ berubah pada tendangan bola.',
    preset: { mode: 'parabola', params: { v0: 20, angle: 30, h0: 0, g: 9.8 } }
  }
};

let MATERIALS_DATA = JSON.parse(JSON.stringify(DEFAULT_MATERIALS_DATA));

/* ------------------------------------------------------------------------
   2. DATA CONTOH KEHIDUPAN SEHARI-HARI (SESUAI REQ-4.6.1 & TABEL 5 SRS)
   ------------------------------------------------------------------------ */
const EXAMPLES_DATA = [
  {
    id: 'ex1', topic: 'glb', topicLabel: 'GLB',
    title: 'Eskalator Pusat Perbelanjaan',
    story: 'Seorang pengunjung berdiri diam di atas eskalator yang bergerak naik dengan kecepatan tetap 0,5 m/s. Berapa perpindahan pengunjung tersebut setelah berada di eskalator selama 24 detik?',
    known: ['Kecepatan eskalator (v) = 0,5 m/s', 'Waktu tempuh (t) = 24 s', 'Posisi awal (x₀) = 0 m'],
    assumption: 'Penyederhanaan: Eskalator dianggap bergerak lurus beraturan tanpa slip dan pengunjung diam relatif terhadap anak tangga.',
    steps: 'Diketahui: v = 0,5 m/s; t = 24 s\nRumus: s = v × t\nSubstitusi: s = 0,5 × 24\nHasil: s = 12,00 meter',
    preset: { mode: 'glb', params: { x0: 0, v: 0.5, t: 24 } },
    svg: `<svg viewBox="0 0 200 70" class="w-full h-16"><line x1="20" y1="55" x2="180" y2="20" stroke="#1E40AF" stroke-width="4" stroke-linecap="round"/><circle cx="85" cy="32" r="7" fill="#059669"/><path d="M110 25 L145 17" stroke="#D97706" stroke-width="2" marker-end="url(#arrow)"/><text x="20" y="18" font-size="10" fill="#475569" font-family="monospace">v = 0,5 m/s (konstan)</text></svg>`
  },
  {
    id: 'ex2', topic: 'glb', topicLabel: 'GLB',
    title: 'Kereta Api di Jalur Lurus',
    story: 'Sebuah kereta antarkota melaju pada lintasan rel lurus datar dengan kelajuan konstan 25 m/s (90 km/jam). Tentukan jarak yang ditempuh kereta dalam waktu 2 menit (120 detik).',
    known: ['Kecepatan kereta (v) = 25 m/s', 'Waktu tempuh (t) = 120 s'],
    assumption: 'Penyederhanaan: Kelengkungan bumi dan hambatan angin diabaikan; masinis menjaga kelajuan tetap.',
    steps: 'Diketahui: v = 25 m/s; t = 120 s\nRumus: s = v × t\nSubstitusi: s = 25 × 120\nHasil: s = 3.000,00 meter (3 km)',
    preset: { mode: 'glb', params: { x0: 0, v: 25, t: 120 } },
    svg: `<svg viewBox="0 0 200 70" class="w-full h-16"><line x1="10" y1="52" x2="190" y2="52" stroke="#94A3B8" stroke-width="3"/><rect x="35" y="28" width="70" height="20" rx="4" fill="#1E40AF"/><circle cx="50" cy="50" r="4" fill="#0F172A"/><circle cx="90" cy="50" r="4" fill="#0F172A"/><path d="M115 38 L160 38" stroke="#059669" stroke-width="2.5"/><text x="35" y="20" font-size="10" fill="#475569" font-family="monospace">v = 25 m/s | t = 120 s</text></svg>`
  },
  {
    id: 'ex3', topic: 'glbb', topicLabel: 'GLBB',
    title: 'Sepeda Motor Mulai Berjalan',
    story: 'Sebuah sepeda motor mula-mula berhenti di lampu hijau (v₀ = 0), lalu digas dengan percepatan tetap 2,5 m/s² selama 4 detik. Hitung kecepatan akhir dan jarak tempuhnya.',
    known: ['Kecepatan awal (v₀) = 0 m/s', 'Percepatan (a) = 2,5 m/s²', 'Waktu (t) = 4 s'],
    assumption: 'Penyederhanaan: Percepatan mesin dianggap konstan dan gesekan udara diabaikan.',
    steps: 'Diketahui: v₀ = 0; a = 2,5 m/s²; t = 4 s\n1) v = v₀ + a·t = 0 + (2,5)(4) = 10,00 m/s\n2) s = v₀·t + ½·a·t² = 0 + 0,5(2,5)(16) = 20,00 m',
    preset: { mode: 'glbb', params: { x0: 0, v0: 0, a: 2.5, t: 4, brake: false } },
    svg: `<svg viewBox="0 0 200 70" class="w-full h-16"><line x1="10" y1="55" x2="190" y2="55" stroke="#94A3B8" stroke-width="2"/><circle cx="45" cy="48" r="7" fill="#0F172A"/><circle cx="80" cy="48" r="7" fill="#0F172A"/><path d="M45 48 L62 35 L78 48" stroke="#059669" stroke-width="3" fill="none"/><text x="95" y="36" font-size="10" fill="#059669" font-family="monospace">a = +2,5 m/s² →→</text></svg>`
  },
  {
    id: 'ex4', topic: 'glbb', topicLabel: 'GLBB',
    title: 'Buah Mangga Jatuh Bebas',
    story: 'Sebuah mangga matang terlepas dari tangkainya tanpa kecepatan awal (v₀ = 0) dan jatuh bebas menuju tanah dengan percepatan gravitasi g = 9,8 m/s² selama 1 detik.',
    known: ['Kecepatan awal (v₀) = 0 m/s', 'Percepatan gravitasi (a = g) = 9,8 m/s²', 'Waktu jatuh (t) = 1 s'],
    assumption: 'Penyederhanaan: Hambatan udara diabaikan dan arah gerak ke bawah ditetapkan bernilai positif.',
    steps: 'Diketahui: v₀ = 0; a = 9,8 m/s²; t = 1 s\n1) v = 0 + (9,8)(1) = 9,80 m/s\n2) s = 0 + ½(9,8)(1)² = 4,90 meter',
    preset: { mode: 'glbb', params: { x0: 0, v0: 0, a: 9.8, t: 1, brake: false } },
    svg: `<svg viewBox="0 0 200 70" class="w-full h-16"><path d="M20 15 Q60 25 90 12" stroke="#059669" stroke-width="3" fill="none"/><circle cx="70" cy="28" r="7" fill="#D97706"/><path d="M70 38 L70 58" stroke="#1E40AF" stroke-width="2" stroke-dasharray="3,2"/><text x="90" y="42" font-size="10" fill="#475569" font-family="monospace">g = 9,8 m/s² ↓</text></svg>`
  },
  {
    id: 'ex5', topic: 'parabola', topicLabel: 'Parabola',
    title: 'Tendangan Bola Sudut 30°',
    story: 'Seorang pemain sepak bola menendang bola dari permukaan tanah (h₀ = 0) dengan kecepatan awal 20 m/s dan sudut elevasi 30° (g = 9,8 m/s²). Hitung tinggi maksimum dan jarak jatuhnya bola.',
    known: ['Kecepatan awal (v₀) = 20 m/s', 'Sudut elevasi (θ) = 30°', 'Tinggi awal (h₀) = 0 m', 'Gravitasi (g) = 9,8 m/s²'],
    assumption: 'Penyederhanaan: Efek putaran bola (efek Magnus) dan gesekan angin diabaikan.',
    steps: 'v₀ᵧ = 20·sin 30° = 10 m/s | vₓ = 20·cos 30° = 17,32 m/s\n1) Tinggi maks: h_maks = 10² / (2×9,8) = 5,10 m\n2) Waktu udara: T = 2×10 / 9,8 = 2,04 s\n3) Jangkauan: R = 17,32 × 2,04 = 35,35 m',
    preset: { mode: 'parabola', params: { v0: 20, angle: 30, h0: 0, g: 9.8 } },
    svg: `<svg viewBox="0 0 200 70" class="w-full h-16"><line x1="15" y1="58" x2="185" y2="58" stroke="#94A3B8" stroke-width="2"/><path d="M25 58 Q100 5 175 58" stroke="#D97706" stroke-width="2.5" fill="none" stroke-dasharray="4,3"/><circle cx="25" cy="58" r="5" fill="#1E40AF"/><text x="72" y="22" font-size="10" fill="#D97706" font-family="monospace">θ = 30°, v₀ = 20 m/s</text></svg>`
  },
  {
    id: 'ex6', topic: 'parabola', topicLabel: 'Parabola',
    title: 'Bola Menggelinding Jatuh dari Meja',
    story: 'Sebuah bola kecil menggelinding mendatar (θ = 0°) meninggalkan tepi meja setinggi 0,8 meter dengan kecepatan 1,5 m/s. Berapa lama bola di udara dan seberapa jauh bola jatuh dari kaki meja?',
    known: ['Kecepatan awal mendatar (v₀) = 1,5 m/s', 'Sudut awal (θ) = 0°', 'Ketinggian meja (h₀) = 0,8 m', 'Gravitasi (g) = 9,8 m/s²'],
    assumption: 'Penyederhanaan: Bola dianggap partikel titik dan tidak memantul di tepi meja.',
    steps: 'Karena θ = 0°, maka v₀ᵧ = 0 dan vₓ = 1,5 m/s\n1) Waktu jatuh: T = √(2·h₀ / g) = √(1,6 / 9,8) = 0,40 s\n2) Jarak mendatar: R = vₓ × T = 1,5 × 0,40 = 0,61 m',
    preset: { mode: 'parabola', params: { v0: 1.5, angle: 0, h0: 0.8, g: 9.8 } },
    svg: `<svg viewBox="0 0 200 70" class="w-full h-16"><rect x="15" y="25" width="55" height="33" fill="#CBD5E1"/><line x1="15" y1="58" x2="185" y2="58" stroke="#64748B" stroke-width="2"/><path d="M70 22 Q115 22 140 58" stroke="#1E40AF" stroke-width="2.5" fill="none" stroke-dasharray="3,2"/><circle cx="70" cy="21" r="4" fill="#D97706"/><text x="85" y="18" font-size="10" fill="#475569" font-family="monospace">h₀ = 0,8 m | θ = 0°</text></svg>`
  }
];

/* ------------------------------------------------------------------------
   3. BANK SOAL KUIS (PILIHAN GANDA & ISIAN ANGKA - SESUAI REQ-4.7)
   ------------------------------------------------------------------------ */
const DEFAULT_QUIZ_QUESTIONS = [
  {
    id: 'q1',
    type: 'pg',
    question: 'Sebuah mobil bergerak lurus beraturan (GLB) dengan kecepatan tetap 72 km/jam. Berapakah jarak yang ditempuh mobil tersebut selama 10 detik?',
    options: ['72 meter', '200 meter', '720 meter', '20 meter'],
    correctIndex: 1,
    explanation: 'Konversi satuan terlebih dahulu: v = 72 km/jam = 72 / 3,6 = 20 m/s. Maka jarak tempuh GLB adalah s = v × t = 20 m/s × 10 s = 200 meter.'
  },
  {
    id: 'q2',
    type: 'numeric',
    question: 'Sebuah kereta melaju dengan kecepatan tetap 25 m/s selama 120 detik. Hitung perpindahan kereta tersebut (dalam satuan meter)!',
    correctValue: 3000,
    tolerancePercent: 1,
    unit: 'meter',
    explanation: 'Menggunakan rumus GLB s = v × t = 25 m/s × 120 s = 3.000 meter.'
  },
  {
    id: 'q3',
    type: 'pg',
    question: 'Manakah pernyataan yang BENAR mengenai perbedaan jarak dan perpindahan?',
    options: [
      'Jarak selalu bernilai lebih kecil daripada perpindahan',
      'Perpindahan merupakan besaran skalar yang tidak memiliki arah',
      'Jarak menghitung seluruh panjang lintasan, sedangkan perpindahan hanya melihat perubahan posisi awal ke akhir',
      'Jika benda kembali ke titik awal, jaraknya bernilai nol'
    ],
    correctIndex: 2,
    explanation: 'Jarak adalah total panjang lintasan yang ditempuh (besaran skalar), sedangkan perpindahan adalah vektor perubahan posisi dari titik awal ke titik akhir.'
  },
  {
    id: 'q4',
    type: 'numeric',
    question: 'Sebuah benda jatuh bebas dari ketinggian tanpa kecepatan awal (v₀ = 0) dengan percepatan gravitasi g = 9,8 m/s². Berapa jarak tempuh benda setelah 1 detik (dalam meter)?',
    correctValue: 4.9,
    tolerancePercent: 1,
    unit: 'meter',
    explanation: 'Pada gerak jatuh bebas: s = v₀·t + ½·g·t² = 0 + 0,5 × 9,8 × (1)² = 4,90 meter.'
  },
  {
    id: 'q5',
    type: 'pg',
    question: 'Sebuah kendaraan melaju 20 m/s lalu direm dengan perlambatan tetap 4 m/s² (a = -4 m/s²). Berapa waktu yang dibutuhkan kendaraan hingga tepat berhenti (v = 0)?',
    options: ['4 detik', '5 detik', '8 detik', '10 detik'],
    correctIndex: 1,
    explanation: 'Saat berhenti v = 0. Menggunakan rumus v = v₀ + a·t → 0 = 20 + (-4)·t → 4t = 20 → t = 5 detik.'
  },
  {
    id: 'q6',
    type: 'numeric',
    question: 'Pada gerak parabola, bola ditendang dengan kecepatan awal 20 m/s dan sudut elevasi 30° dari tanah (g = 9,8 m/s²). Hitung tinggi maksimum yang dicapai bola (dalam meter)!',
    correctValue: 5.10,
    tolerancePercent: 1.5,
    unit: 'meter',
    explanation: 'Komponen vertikal v₀ᵧ = 20 · sin 30° = 10 m/s. Tinggi maksimum h_maks = v₀ᵧ² / (2·g) = 100 / 19,6 ≈ 5,10 meter.'
  }
];

let QUIZ_QUESTIONS = JSON.parse(JSON.stringify(DEFAULT_QUIZ_QUESTIONS));
