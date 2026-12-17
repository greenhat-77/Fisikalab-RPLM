/* ========================================================================
   LOGIKA APLIKASI FISIKALAB.ID
   (Membutuhkan js/data.js dimuat lebih dulu)
   ======================================================================== */

/* ========================================================================
   4. STATE APLIKASI & LOCALSTORAGE (PROGRES PER AKUN SISWA)
   ======================================================================== */
const STORAGE_KEY = 'fisikalab_student_progress_v1';
let appState = {
  completedMaterials: [],
  quizHistory: []
};

function loadProgress() {
  if (currentUser && currentUser.role === 'student' && studentsDB[currentUser.id]) {
    const rec = studentsDB[currentUser.id];
    appState = {
      completedMaterials: Array.isArray(rec.completedMaterials) ? [...rec.completedMaterials] : [],
      quizHistory: Array.isArray(rec.quizHistory) ? [...rec.quizHistory] : []
    };
  } else {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        appState = JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Gagal memuat localStorage:', e);
    }
  }
  updateAllProgressUI();
}

function saveProgress() {
  if (currentUser && currentUser.role === 'student') {
    if (!studentsDB[currentUser.id]) {
      studentsDB[currentUser.id] = {
        id: currentUser.id,
        username: currentUser.username,
        name: currentUser.name,
        className: currentUser.className,
        completedMaterials: [],
        quizHistory: []
      };
    }
    studentsDB[currentUser.id].completedMaterials = [...appState.completedMaterials];
    studentsDB[currentUser.id].quizHistory = [...appState.quizHistory];
    saveStudentsDB();
  } else {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    } catch (e) {
      console.warn('Gagal menyimpan localStorage:', e);
    }
  }
  updateAllProgressUI();
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  let colors = 'bg-slate-900 text-white border-slate-700';
  if (type === 'success') colors = 'bg-emerald-900 text-white border-emerald-700';
  else if (type === 'error') colors = 'bg-red-800 text-white border-red-700';
  toast.className = `pointer-events-auto px-4 py-3 rounded-xl border shadow-lg text-xs sm:text-sm font-medium flex items-center gap-2 transition-all transform translate-y-0 ${colors}`;
  toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/* ========================================================================
   5. NAVIGASI ANTAR HALAMAN (SPA ROUTING SEDERHANA)
   ======================================================================== */
let currentPage = 'beranda';

function navigateTo(pageId) {
  if (pageId === 'guru' && !isTeacher()) {
    showToast('Halaman ini hanya dapat diakses oleh akun Guru.', 'error');
    pageId = 'beranda';
  }
  if (pageId === 'admin' && !isAdmin()) {
    showToast('Halaman ini hanya dapat diakses oleh akun Admin.', 'error');
    pageId = 'beranda';
  }
  if (pageId === 'progres' && !isStudent()) {
    if (isGuest()) {
      showToast('Masuk sebagai Siswa untuk melihat progres dan riwayat nilai.', 'info');
      openAuthModal(false);
    } else {
      showToast('Halaman Progres hanya tersedia untuk akun Siswa.', 'error');
    }
    pageId = 'beranda';
  }
  if (pageId === 'kelas' && isAdmin()) {
    pageId = 'admin';
  }
  if (pageId === 'kelas' && !isStudent() && !isTeacher()) {
    showToast('Menu Kelas hanya tersedia untuk akun Siswa dan Guru.', 'info');
    if (isGuest() || !currentUser) openAuthModal(false);
    pageId = 'beranda';
  }
  if (pageId === 'kuis' && (isGuest() || !currentUser)) {
    showToast('Kuis hanya tersedia untuk akun Siswa dan Guru.', 'info');
    if (isGuest() || !currentUser) openAuthModal(false);
    pageId = 'beranda';
  }
  if (currentPage === 'materi' && pageId !== 'materi') {
    stopMediaPlayback();
  }

  currentPage = pageId;
  document.querySelectorAll('.page-view').forEach(el => el.classList.remove('active'));
  const target = document.getElementById(`view-${pageId}`);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-btn').forEach(btn => {
    if (btn.dataset.nav === pageId) {
      btn.classList.add('bg-academic-50', 'text-academic-800', 'font-semibold');
      btn.classList.remove('text-slate-600', 'hover:bg-slate-100');
    } else {
      btn.classList.remove('bg-academic-50', 'text-academic-800', 'font-semibold');
      btn.classList.add('text-slate-600', 'hover:bg-slate-100');
    }
  });

  document.querySelectorAll('.nav-btn-mobile').forEach(btn => {
    if (btn.dataset.nav === pageId) {
      btn.classList.add('bg-academic-50', 'text-academic-800', 'font-bold');
    } else {
      btn.classList.remove('bg-academic-50', 'text-academic-800', 'font-bold');
    }
  });

  document.getElementById('mobile-menu').classList.add('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (pageId === 'simulasi') {
    setTimeout(() => {
      resizeAllCanvases();
      drawSimulationFrame();
    }, 50);
  }
  if (pageId === 'guru' && isTeacher()) {
    renderTeacherDashboard();
  }
  if (pageId === 'admin' && isAdmin()) {
    renderAdminDashboard();
  }
  if (pageId === 'kelas' && typeof renderStudentClassesView === 'function') {
    renderStudentClassesView();
  }
  if (pageId === 'kuis') {
    updateQuizIntroUI();
  }
}

function toggleMobileMenu() {
  document.getElementById('mobile-menu').classList.toggle('hidden');
}

/* ========================================================================
   6. LOGIKA HALAMAN BERANDA & MATERI INTERAKTIF (DINAMIS)
   ======================================================================== */
let activeMaterialId = 'glb';
let mockMediaPlaying = false;
let activeVideoObjectUrl = null;

function renderHomeTopics() {
  const grid = document.getElementById('home-topics-grid');
  if (!grid) return;

  const keys = Object.keys(MATERIALS_DATA);
  if (keys.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-2">
        <p class="text-sm font-semibold text-slate-700">Belum ada topik materi yang tersedia.</p>
        ${isTeacher() ? `<button onclick="navigateTo('guru'); switchTeacherTab('materi');" class="mt-2 px-4 py-2 rounded-xl bg-academic-800 text-white text-xs font-semibold">Kelola Materi di Panel Guru</button>` : ''}
      </div>
    `;
    return;
  }

  const accentClasses = {
    academic: { border: 'hover:border-academic-600', badge: 'bg-academic-50 text-academic-800' },
    science: { border: 'hover:border-science-600', badge: 'bg-science-50 text-science-700' },
    amberAccent: { border: 'hover:border-amberAccent-600', badge: 'bg-amberAccent-50 text-amberAccent-700' }
  };

  grid.innerHTML = keys.map((id, idx) => {
    const mat = MATERIALS_DATA[id];
    const theme = accentClasses[mat.accent] || accentClasses.academic;
    const isDone = isStudent() && appState.completedMaterials.includes(id);
    const formulaPreview = (mat.formulas || []).slice(0, 2).map(f => escapeHtml(f.eq)).join(' &nbsp;|&nbsp; ');
    const simLabel = mat.preset && mat.preset.mode === 'parabola'
      ? 'Simulasi 2D'
      : `Simulasi ${(mat.preset && mat.preset.mode ? mat.preset.mode : 'glb').toUpperCase()}`;

    return `
      <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm ${theme.border} transition flex flex-col justify-between">
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <span class="px-2.5 py-1 rounded-md ${theme.badge} font-mono text-xs font-bold">${escapeHtml(mat.homeBadge || `TOPIK 0${idx + 1}`)}</span>
            <span id="badge-done-${escapeHtml(id)}" class="${isDone ? '' : 'hidden '}px-2 py-0.5 rounded-full bg-science-50 text-science-700 text-xs font-semibold">✓ Selesai</span>
          </div>
          <h3 class="text-lg font-bold text-slate-900">${escapeHtml(mat.title)}</h3>
          <p class="text-sm text-slate-600 leading-relaxed">${escapeHtml(mat.shortSummary || mat.conceptText)}</p>
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80 font-mono text-xs text-slate-700">
            ${formulaPreview || '-'}
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2.5 pt-5 mt-5 border-t border-slate-100">
          <button onclick="openTopicMaterial('${escapeHtml(id)}')" class="px-3 py-2.5 rounded-xl bg-academic-800 hover:bg-academic-900 text-white text-xs font-semibold transition">Baca Materi</button>
          <button onclick="openMaterialSimPreset('${escapeHtml(id)}')" class="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition">${escapeHtml(simLabel)}</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderMaterialTabs() {
  const container = document.getElementById('material-tabs-container');
  if (!container) return;

  const keys = Object.keys(MATERIALS_DATA);
  if (keys.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = keys.map((id, idx) => {
    const mat = MATERIALS_DATA[id];
    const isActive = id === activeMaterialId;
    const cls = isActive
      ? 'mat-tab px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-white text-academic-800 shadow-sm transition'
      : 'mat-tab px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 transition';
    return `<button onclick="selectMaterialTopic('${escapeHtml(id)}')" id="mat-tab-${escapeHtml(id)}" class="${cls}">${idx + 1}. ${escapeHtml(mat.tabLabel || mat.title)}</button>`;
  }).join('');
}

function openMaterialSimPreset(topicId) {
  const mat = MATERIALS_DATA[topicId];
  if (!mat || !mat.preset) return;
  openSimulationWithPreset(mat.preset.mode, mat.preset.params);
}

function openTopicMaterial(topicId) {
  navigateTo('materi');
  selectMaterialTopic(topicId);
}

function renderEmptyMaterialState() {
  const container = document.getElementById('material-content-container');
  if (!container) return;
  container.innerHTML = `
    <div class="col-span-full bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
      <h2 class="text-lg font-bold text-slate-800">Belum Ada Materi Tersedia</h2>
      <p class="text-sm text-slate-500">Saat ini daftar materi belajar sedang kosong.</p>
      ${isTeacher() ? `
        <div class="flex justify-center gap-2 pt-2">
          <button onclick="openMaterialEditor(null)" class="px-4 py-2.5 rounded-xl bg-academic-800 text-white text-xs font-semibold">+ Tambah Materi Baru</button>
          <button onclick="resetDefaultMaterials()" class="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold">Pulihkan Materi Default</button>
        </div>
      ` : ''}
    </div>
  `;
}

function selectMaterialTopic(topicId) {
  stopMediaPlayback();
  if (!MATERIALS_DATA[topicId]) {
    const keys = Object.keys(MATERIALS_DATA);
    if (keys.length === 0) {
      activeMaterialId = '';
      renderMaterialTabs();
      renderEmptyMaterialState();
      return;
    }
    topicId = keys[0];
  }

  activeMaterialId = topicId;
  mockMediaPlaying = false;
  renderMaterialTabs();

  const data = MATERIALS_DATA[topicId];
  const isCompleted = isStudent() && appState.completedMaterials.includes(topicId);
  const container = document.getElementById('material-content-container');
  const teacherBar = isTeacher() ? `
    <div class="lg:col-span-12 bg-amberAccent-50 border border-amberAccent-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
      <div class="text-xs text-amberAccent-900">
        <strong class="font-bold">Mode Guru (Pengelola Materi):</strong> Anda dapat mengubah materi, mengatur Media Ilustrasi & Narasi Video (MP4), atau menghapus topik ini.
      </div>
      <div class="flex flex-wrap gap-2">
        <button onclick="openMaterialEditor('${escapeHtml(topicId)}')" class="px-3 py-1.5 rounded-lg bg-academic-800 hover:bg-academic-900 text-white text-xs font-semibold transition">Ubah Materi Ini</button>
        <button onclick="openMediaEditor('${escapeHtml(topicId)}')" class="px-3 py-1.5 rounded-lg bg-science-600 hover:bg-science-700 text-white text-xs font-semibold transition">${data.media ? 'Atur Video Media' : '+ Tambah Video Media'}</button>
        <button onclick="deleteMaterialTopic('${escapeHtml(topicId)}')" class="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition">Hapus Materi</button>
      </div>
    </div>
  ` : '';

  let mediaBlockHtml = '';
  if (data.media) {
    const hasVideo = Boolean(data.media.videoUrl);
    mediaBlockHtml = `
      <!-- Komponen Pemutar Media Edukasi Video MP4 (REQ-4.2.4: Kontrol manual, tidak autoplay berisik) -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="font-bold text-slate-900 text-sm">Media Ilustrasi & Narasi Video</h3>
          <div class="flex items-center gap-1.5">
            ${isTeacher() ? `
              <button onclick="openMediaEditor('${escapeHtml(topicId)}')" class="text-[11px] px-2 py-0.5 rounded bg-academic-50 text-academic-800 font-semibold hover:bg-academic-100">Ubah</button>
              <button onclick="removeMaterialMedia('${escapeHtml(topicId)}')" class="text-[11px] px-2 py-0.5 rounded bg-red-50 text-red-700 font-semibold hover:bg-red-100">Hapus Media</button>
            ` : `
              <span class="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">WCAG Kontrol Manual</span>
            `}
          </div>
        </div>
        <div class="rounded-xl bg-slate-900 text-white p-4 space-y-3">
          ${hasVideo ? `
            <div class="rounded-lg overflow-hidden border border-slate-700 bg-black">
              <video id="material-video-player" class="w-full max-h-60 object-contain block" playsinline preload="metadata" controls></video>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span id="media-visual-status" class="font-mono text-emerald-400">Video Siap Diputar (Mode Jeda)</span>
              <span class="text-slate-300 truncate max-w-full">${escapeHtml(data.media.caption || data.mediaCaption || '')}</span>
            </div>
          ` : `
            <div class="min-h-[5.5rem] rounded-lg bg-slate-800 border border-slate-700 flex flex-col items-center justify-center text-center px-3 py-2">
              <span id="media-visual-status" class="text-xs font-mono text-amber-300">Belum ada file video (.mp4) terpasang</span>
              <p class="text-[11px] text-slate-300 mt-1">${escapeHtml(data.media.caption || data.mediaCaption || '')}</p>
            </div>
          `}
          <div class="flex items-center justify-between gap-2">
            <button onclick="toggleMockMedia()" id="btn-mock-media" class="px-3.5 py-1.5 rounded-lg bg-academic-600 hover:bg-academic-800 text-white text-xs font-semibold transition">
              ▶ Putar Video
            </button>
            <div class="flex items-center gap-2 text-xs text-slate-300">
              <span>Vol</span>
              <input id="media-volume-slider" type="range" min="0" max="100" value="80" oninput="updateMediaVolume(this.value)" class="w-20 accent-academic-600" aria-label="Volume Video">
            </div>
          </div>
        </div>
      </div>
    `;
  } else if (isTeacher()) {
    mediaBlockHtml = `
      <div class="bg-white rounded-2xl border border-dashed border-slate-300 p-5 text-center space-y-2.5">
        <h3 class="font-bold text-slate-800 text-sm">Media Ilustrasi & Narasi Video</h3>
        <p class="text-xs text-slate-500">Media video (.mp4) telah dihapus atau belum ditambahkan pada materi ini.</p>
        <button onclick="openMediaEditor('${escapeHtml(topicId)}')" class="px-4 py-2 rounded-xl bg-science-600 hover:bg-science-700 text-white text-xs font-semibold transition">
          + Tambah Video Media (MP4)
        </button>
      </div>
    `;
  }

  container.innerHTML = `
    ${teacherBar}
    <!-- Kolom Kiri (7 Kolom): Penjelasan Konsep & Tabel -->
    <div class="lg:col-span-7 space-y-5">
      <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="px-2.5 py-1 rounded-md bg-academic-50 text-academic-800 font-mono text-xs font-bold">${escapeHtml(data.badge)}</span>
          ${isCompleted ? '<span class="px-2.5 py-1 rounded-full bg-science-50 text-science-700 text-xs font-bold">✓ Sudah Selesai Dibaca</span>' : ''}
        </div>
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">${escapeHtml(data.title)}</h2>

        <!-- Tujuan Pembelajaran -->
        <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Tujuan Pembelajaran</h3>
          <ul class="list-disc list-inside text-xs sm:text-sm text-slate-600 space-y-1">
            ${(data.objectives || []).map(obj => `<li>${escapeHtml(obj)}</li>`).join('')}
          </ul>
        </div>

        <!-- Penjelasan Konsep -->
        <div class="space-y-2">
          <h3 class="text-base font-bold text-slate-900">Konsep Dasar</h3>
          <p class="text-sm text-slate-600 leading-relaxed">${escapeHtml(data.conceptText)}</p>
        </div>

        <!-- Tabel Perbandingan Besaran (REQ-4.2.5) -->
        <div class="space-y-2 pt-2">
          <h3 class="text-sm font-bold text-slate-900">Perbandingan Konsep Kunci</h3>
          <div class="border border-slate-200 rounded-xl overflow-hidden">
            <table class="w-full text-left text-xs sm:text-sm border-collapse">
              <tbody class="divide-y divide-slate-200">
                ${(data.comparisonTable || []).map(row => `
                  <tr class="bg-white">
                    <td class="p-3 font-semibold text-slate-800 bg-slate-50 w-1/4">${escapeHtml(row.aspect)}</td>
                    <td class="p-3 text-slate-600 w-3/8">${escapeHtml(row.col1)}</td>
                    <td class="p-3 text-slate-600 w-3/8">${escapeHtml(row.col2)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Kolom Kanan (5 Kolom): Kotak Rumus SI, Pemutar Media Manual & Aksi -->
    <div class="lg:col-span-5 space-y-5">
      <!-- Kotak Rumus Fisika -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
        <h3 class="font-bold text-slate-900 text-sm flex items-center gap-2">
          <span class="w-6 h-6 rounded-lg bg-academic-800 text-white flex items-center justify-center font-mono text-xs">fx</span>
          <span>Rumus & Satuan SI</span>
        </h3>
        <div class="space-y-2.5">
          ${(data.formulas || []).map(f => `
            <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span class="text-[11px] font-bold uppercase text-slate-500 block">${escapeHtml(f.name)}</span>
              <div class="font-mono text-sm sm:text-base font-bold text-academic-800">${escapeHtml(f.eq)}</div>
              <p class="text-xs text-slate-600">${escapeHtml(f.desc)}</p>
            </div>
          `).join('')}
        </div>
      </div>

      ${mediaBlockHtml}

      <!-- Tombol Aksi Materi (REQ-4.2.2 & REQ-4.2.6) -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
        <button onclick="openMaterialSimPreset('${escapeHtml(topicId)}')" class="w-full py-3 px-4 rounded-xl bg-science-600 hover:bg-science-700 text-white font-semibold text-sm shadow-sm transition flex items-center justify-center gap-2">
          <span>Coba Angka Contoh di Simulasi</span>
        </button>
        ${isStudent() ? `
          <button onclick="markMaterialComplete('${escapeHtml(topicId)}')" class="w-full py-2.5 px-4 rounded-xl border ${isCompleted ? 'bg-slate-100 border-slate-200 text-slate-500' : 'bg-white border-academic-800 text-academic-800 hover:bg-academic-50'} font-semibold text-xs sm:text-sm transition">
            ${isCompleted ? '✓ Materi Sudah Ditandai Selesai' : 'Tandai Materi Ini Selesai'}
          </button>
        ` : isGuest() ? `
          <button onclick="markMaterialComplete('${escapeHtml(topicId)}')" class="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition">
            Masuk sebagai Siswa untuk Simpan Progres
          </button>
        ` : ''}
      </div>
    </div>
  `;

  if (data.media && data.media.videoUrl) {
    attachMaterialVideoSource(topicId, data.media.videoUrl);
  }
}

async function attachMaterialVideoSource(topicId, videoUrl) {
  const videoEl = document.getElementById('material-video-player');
  if (!videoEl || !videoUrl) return;

  const slider = document.getElementById('media-volume-slider');
  videoEl.volume = slider ? Number(slider.value) / 100 : 0.8;

  videoEl.onplay = () => {
    mockMediaPlaying = true;
    const btn = document.getElementById('btn-mock-media');
    const status = document.getElementById('media-visual-status');
    if (btn) btn.textContent = '❚❚ Jeda Video';
    if (status) status.textContent = '▶ Memutar Video Pembelajaran...';
  };
  videoEl.onpause = () => {
    mockMediaPlaying = false;
    const btn = document.getElementById('btn-mock-media');
    const status = document.getElementById('media-visual-status');
    if (btn) btn.textContent = '▶ Putar Video';
    if (status && !videoEl.ended) status.textContent = 'Dijeda oleh Pengguna';
  };
  videoEl.onended = () => {
    mockMediaPlaying = false;
    const btn = document.getElementById('btn-mock-media');
    const status = document.getElementById('media-visual-status');
    if (btn) btn.textContent = '▶ Putar Video';
    if (status) status.textContent = 'Video Selesai Diputar';
  };
  videoEl.onvolumechange = () => {
    const s = document.getElementById('media-volume-slider');
    if (s) s.value = videoEl.muted ? 0 : Math.round(videoEl.volume * 100);
  };
  videoEl.onerror = () => {
    const status = document.getElementById('media-visual-status');
    if (status) status.textContent = 'Gagal memuat file video MP4';
  };

  if (videoUrl.startsWith('idb:')) {
    const blob = await getVideoBlobFromIDB(videoUrl.slice(4));
    if (activeMaterialId !== topicId) return;
    const currentVideoEl = document.getElementById('material-video-player');
    if (!currentVideoEl) return;
    if (blob && typeof URL !== 'undefined' && URL.createObjectURL) {
      if (activeVideoObjectUrl) URL.revokeObjectURL(activeVideoObjectUrl);
      activeVideoObjectUrl = URL.createObjectURL(blob);
      currentVideoEl.src = activeVideoObjectUrl;
    } else {
      const status = document.getElementById('media-visual-status');
      if (status) status.textContent = 'File video lokal tidak ditemukan';
    }
  } else {
    videoEl.src = videoUrl;
  }
}

function stopMediaPlayback() {
  mockMediaPlaying = false;
  const videoEl = document.getElementById('material-video-player');
  if (videoEl) {
    videoEl.pause();
    videoEl.removeAttribute('src');
    if (typeof videoEl.load === 'function') videoEl.load();
  }
  if (activeVideoObjectUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) {
    URL.revokeObjectURL(activeVideoObjectUrl);
    activeVideoObjectUrl = null;
  }
}

function updateMediaVolume(val) {
  const vol = Math.max(0, Math.min(1, Number(val) / 100));
  const videoEl = document.getElementById('material-video-player');
  if (videoEl) {
    videoEl.volume = vol;
    videoEl.muted = vol === 0;
  }
}

function toggleMockMedia() {
  const mat = MATERIALS_DATA[activeMaterialId];
  if (!mat || !mat.media) return;

  const videoEl = document.getElementById('material-video-player');
  if (!videoEl || !mat.media.videoUrl) {
    showToast(isTeacher() ? 'Silakan unggah/tambahkan file video MP4 lewat tombol Ubah.' : 'Video pembelajaran belum tersedia pada topik ini.', 'info');
    return;
  }

  const slider = document.getElementById('media-volume-slider');
  const volume = slider ? Number(slider.value) / 100 : 0.8;
  videoEl.volume = volume;

  if (videoEl.paused) {
    videoEl.play().catch(() => {
      showToast('Tidak dapat memutar video. Pastikan format MP4 valid.', 'error');
    });
  } else {
    videoEl.pause();
  }
}

function markMaterialComplete(topicId) {
  if (!currentUser || currentUser.role !== 'student') {
    showToast('Masuk sebagai akun Siswa untuk menyimpan progres materi.', 'info');
    if (isGuest()) openAuthModal(false);
    return;
  }
  if (!appState.completedMaterials.includes(topicId)) {
    appState.completedMaterials.push(topicId);
    saveProgress();
    if (typeof logSystemActivity === 'function') {
      const matTitle = MATERIALS_DATA[topicId] ? MATERIALS_DATA[topicId].title : topicId;
      logSystemActivity('MATERI', 'Materi Diselesaikan', `${currentUser.name} menandai materi "${matTitle}" selesai dibaca.`);
    }
    selectMaterialTopic(topicId);
    showToast('Progres tersimpan! Materi ditandai selesai.', 'success');
  }
}

/* ========================================================================
   7. LOGIKA HALAMAN CONTOH SEHARI-HARI (REQ-4.6)
   ======================================================================== */
function renderExamples(filterTopic = 'all') {
  const grid = document.getElementById('examples-grid');
  const filtered = filterTopic === 'all'
    ? EXAMPLES_DATA
    : EXAMPLES_DATA.filter(item => item.topic === filterTopic);

  grid.innerHTML = filtered.map(ex => `
    <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-4">
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <span class="px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 font-mono text-xs font-bold">${ex.topicLabel}</span>
          <span class="text-xs text-slate-400 font-mono">#${ex.id.toUpperCase()}</span>
        </div>
        <h3 class="text-lg font-bold text-slate-900">${ex.title}</h3>

        <!-- Ilustrasi SVG Vektor Sederhana -->
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
          ${ex.svg}
        </div>

        <p class="text-sm text-slate-600 leading-relaxed">${ex.story}</p>

        <!-- Data Diketahui -->
        <div class="p-3 rounded-xl bg-academic-50/50 border border-academic-100 space-y-1">
          <span class="text-xs font-bold text-academic-900 block">Data Diketahui:</span>
          <ul class="text-xs font-mono text-slate-700 space-y-0.5">
            ${ex.known.map(k => `<li>• ${k}</li>`).join('')}
          </ul>
        </div>

        <!-- Catatan Penyederhanaan Fisika (REQ-4.6.4) -->
        <p class="text-[11px] text-slate-500 italic">${ex.assumption}</p>

        <!-- Kotak Penyelesaian Tersembunyi (REQ-4.6.2) -->
        <div id="sol-${ex.id}" class="hidden p-3.5 rounded-xl bg-science-50 border border-science-200 font-mono text-xs text-slate-800 whitespace-pre-line leading-relaxed">
          ${ex.steps}
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100">
        <button onclick="toggleExampleSolution('${ex.id}')" id="btn-sol-${ex.id}" class="px-3 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold transition">
          Lihat Penyelesaian
        </button>
        <button onclick='openSimulationWithPreset("${ex.preset.mode}", ${JSON.stringify(ex.preset.params)})' class="px-3 py-2.5 rounded-xl bg-academic-800 hover:bg-academic-900 text-white text-xs font-semibold transition">
          Coba di Simulasi
        </button>
      </div>
    </div>
  `).join('');
}

function filterExamples(topic) {
  document.querySelectorAll('.ex-filter').forEach(btn => {
    if (btn.dataset.filter === topic) {
      btn.className = 'ex-filter px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-academic-800 text-white';
    } else {
      btn.className = 'ex-filter px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50';
    }
  });
  renderExamples(topic);
}

function toggleExampleSolution(exId) {
  const box = document.getElementById(`sol-${exId}`);
  const btn = document.getElementById(`btn-sol-${exId}`);
  const isHidden = box.classList.contains('hidden');
  if (isHidden) {
    box.classList.remove('hidden');
    btn.textContent = 'Sembunyikan Solusi';
  } else {
    box.classList.add('hidden');
    btn.textContent = 'Lihat Penyelesaian';
  }
}

/* ========================================================================
   9. LOGIKA KUIS & EVALUASI OTOMATIS (REQ-4.7)
   ======================================================================== */
let quizState = {
  currentIndex: 0,
  userAnswers: {}, // { qId: value }
  secondsLeft: 300,
  timerId: null
};

function updateQuizIntroUI() {
  const guestGate = document.getElementById('quiz-guest-gate');
  const introCard = document.getElementById('quiz-intro-card');
  const activeCard = document.getElementById('quiz-active-card');
  const resultCard = document.getElementById('quiz-result-card');

  if (isGuest()) {
    if (guestGate) guestGate.classList.remove('hidden');
    if (introCard) introCard.classList.add('hidden');
    if (activeCard) activeCard.classList.add('hidden');
    if (resultCard) resultCard.classList.add('hidden');
    return;
  }

  if (guestGate) guestGate.classList.add('hidden');
  if (introCard && activeCard && activeCard.classList.contains('hidden') && resultCard && resultCard.classList.contains('hidden')) {
    introCard.classList.remove('hidden');
  }

  const countEl = document.getElementById('quiz-intro-count');
  const startBtn = document.getElementById('btn-start-quiz');
  const manageBtn = document.getElementById('btn-teacher-manage-quiz');
  const teacherNotice = document.getElementById('quiz-teacher-notice');

  const total = QUIZ_QUESTIONS.length;
  const pgCount = QUIZ_QUESTIONS.filter(q => q.type === 'pg').length;
  const numCount = total - pgCount;
  if (countEl) {
    countEl.textContent = total === 0
      ? '0 Soal (Belum tersedia)'
      : `${total} Soal (${pgCount} PG • ${numCount} Isian)`;
  }
  if (startBtn) {
    startBtn.disabled = total === 0;
    startBtn.classList.toggle('opacity-50', total === 0);
    startBtn.classList.toggle('cursor-not-allowed', total === 0);
  }
  if (manageBtn) {
    manageBtn.classList.toggle('hidden', !isTeacher());
  }
  if (teacherNotice) {
    teacherNotice.classList.toggle('hidden', !isTeacher());
  }
}

function startQuiz() {
  if (isGuest() || !currentUser) {
    showToast('Masuk sebagai Siswa terlebih dahulu untuk mengerjakan kuis.', 'info');
    openAuthModal(false);
    return;
  }
  if (QUIZ_QUESTIONS.length === 0) {
    showToast('Belum ada soal kuis yang tersedia. Hubungi guru untuk menambahkan soal.', 'error');
    return;
  }

  quizState.currentIndex = 0;
  quizState.userAnswers = {};
  quizState.secondsLeft = 300; // 5 menit

  document.getElementById('quiz-intro-card').classList.add('hidden');
  document.getElementById('quiz-result-card').classList.add('hidden');
  document.getElementById('quiz-active-card').classList.remove('hidden');

  renderQuizNavPills();
  renderCurrentQuestion();
  updateQuizTimerUI();

  if (quizState.timerId) clearInterval(quizState.timerId);
  quizState.timerId = setInterval(() => {
    quizState.secondsLeft--;
    updateQuizTimerUI();
    if (quizState.secondsLeft <= 0) {
      clearInterval(quizState.timerId);
      showToast('Waktu habis! Jawaban dikirim otomatis.', 'info');
      submitQuiz();
    }
  }, 1000);
}

function updateQuizTimerUI() {
  const m = Math.floor(quizState.secondsLeft / 60);
  const s = quizState.secondsLeft % 60;
  document.getElementById('quiz-timer-display').textContent =
    `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderQuizNavPills() {
  const container = document.getElementById('quiz-nav-pills');
  container.innerHTML = QUIZ_QUESTIONS.map((q, idx) => {
    const isCurrent = idx === quizState.currentIndex;
    const isAnswered = quizState.userAnswers[q.id] !== undefined && quizState.userAnswers[q.id] !== '';
    let style = 'bg-slate-100 text-slate-600 border-slate-200';
    if (isCurrent) style = 'bg-academic-800 text-white border-academic-800';
    else if (isAnswered) style = 'bg-science-50 text-science-700 border-science-300';

    return `<button onclick="jumpToQuestion(${idx})" class="w-8 h-8 rounded-lg border font-mono text-xs font-bold transition ${style}">${idx + 1}</button>`;
  }).join('');
}

function renderCurrentQuestion() {
  const idx = quizState.currentIndex;
  const q = QUIZ_QUESTIONS[idx];

  document.getElementById('quiz-q-number').textContent = `Soal ${idx + 1} dari ${QUIZ_QUESTIONS.length}`;
  document.getElementById('quiz-q-type-badge').textContent = q.type === 'pg' ? 'Pilihan Ganda' : 'Isian Angka (SI)';
  document.getElementById('quiz-q-text').textContent = q.question;

  const area = document.getElementById('quiz-answer-area');
  const savedAns = quizState.userAnswers[q.id];

  if (q.type === 'pg') {
    const letters = ['A', 'B', 'C', 'D'];
    area.innerHTML = q.options.map((opt, optIdx) => {
      const selected = savedAns === optIdx;
      return `
        <button onclick="selectPgAnswer('${escapeHtml(q.id)}', ${optIdx})" class="w-full text-left p-4 rounded-xl border transition flex items-center gap-3 ${selected ? 'bg-academic-50 border-academic-800 text-academic-900 font-semibold' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'}">
          <span class="w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold ${selected ? 'bg-academic-800 text-white' : 'bg-slate-100 text-slate-600'}">${letters[optIdx]}</span>
          <span class="text-sm">${escapeHtml(opt)}</span>
        </button>
      `;
    }).join('');
  } else {
    area.innerHTML = `
      <div class="space-y-2 max-w-sm">
        <label class="block text-xs font-semibold text-slate-600">Masukkan Nilai Akhir (${escapeHtml(q.unit)}):</label>
        <div class="flex items-center gap-2">
          <input type="text" id="numeric-q-input" value="${escapeHtml(savedAns ?? '')}" oninput="saveNumericAnswer('${escapeHtml(q.id)}', this.value)" placeholder="Contoh: 12,5 atau 12.5" class="w-full px-4 py-3 rounded-xl border border-slate-300 font-mono text-base focus:ring-2 focus:ring-academic-600 focus:outline-none">
          <span class="px-3 py-3 rounded-xl bg-slate-100 border border-slate-200 font-mono text-xs font-bold text-slate-700">${escapeHtml(q.unit)}</span>
        </div>
      </div>
    `;
  }

  document.getElementById('btn-quiz-prev').disabled = idx === 0;
  document.getElementById('btn-quiz-prev').classList.toggle('opacity-40', idx === 0);

  const isLast = idx === QUIZ_QUESTIONS.length - 1;
  document.getElementById('btn-quiz-next').classList.toggle('hidden', isLast);
  document.getElementById('btn-quiz-submit').classList.toggle('hidden', !isLast);
}

function selectPgAnswer(qId, optIdx) {
  quizState.userAnswers[qId] = optIdx;
  renderQuizNavPills();
  renderCurrentQuestion();
}

function saveNumericAnswer(qId, rawVal) {
  quizState.userAnswers[qId] = rawVal.trim();
  renderQuizNavPills();
}

function jumpToQuestion(idx) {
  quizState.currentIndex = idx;
  renderQuizNavPills();
  renderCurrentQuestion();
}

function prevQuizQuestion() {
  if (quizState.currentIndex > 0) jumpToQuestion(quizState.currentIndex - 1);
}

function nextQuizQuestion() {
  if (quizState.currentIndex < QUIZ_QUESTIONS.length - 1) jumpToQuestion(quizState.currentIndex + 1);
}

function submitQuiz() {
  if (quizState.timerId) clearInterval(quizState.timerId);

  let correctCount = 0;
  const reviewItems = QUIZ_QUESTIONS.map((q, idx) => {
    const userAns = quizState.userAnswers[q.id];
    let isCorrect = false;
    let displayUserAns = 'Tidak dijawab';
    let displayKeyAns = '';

    if (q.type === 'pg') {
      displayKeyAns = q.options[q.correctIndex];
      if (userAns !== undefined && userAns !== '') {
        displayUserAns = q.options[userAns];
        isCorrect = userAns === q.correctIndex;
      }
    } else {
      displayKeyAns = `${formatID(q.correctValue)} ${q.unit}`;
      if (userAns !== undefined && userAns !== '') {
        // Mendukung pemisah desimal koma maupun titik (REQ-4.7.3)
        const parsed = parseFloat(String(userAns).replace(',', '.'));
        displayUserAns = isNaN(parsed) ? userAns : `${formatID(parsed)} ${q.unit}`;
        if (!isNaN(parsed)) {
          const tol = Math.abs(q.correctValue) * (q.tolerancePercent / 100);
          isCorrect = Math.abs(parsed - q.correctValue) <= Math.max(0.01, tol);
        }
      }
    }

    if (isCorrect) correctCount++;
    return { idx: idx + 1, question: q.question, isCorrect, displayUserAns, displayKeyAns, explanation: q.explanation };
  });

  const finalScore = Math.round((correctCount / QUIZ_QUESTIONS.length) * 100);
  const passed = finalScore >= 75;

  // Simpan ke riwayat localStorage khusus akun Siswa (Guru hanya pratinjau)
  if (currentUser && currentUser.role === 'student') {
    const nowStr = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
    appState.quizHistory.unshift({
      date: nowStr,
      score: finalScore,
      correctCount,
      total: QUIZ_QUESTIONS.length
    });
    saveProgress();
    if (typeof logSystemActivity === 'function') {
      logSystemActivity('KUIS', 'Menyelesaikan Kuis Utama', `${currentUser.name} memperoleh skor ${finalScore} (${correctCount}/${QUIZ_QUESTIONS.length} benar).`);
    }
  } else if (isTeacher()) {
    showToast('Mode Pratinjau Guru: hasil kuis tidak dicatat ke statistik siswa.', 'info');
  }

  // Tampilkan hasil
  document.getElementById('quiz-active-card').classList.add('hidden');
  document.getElementById('quiz-result-card').classList.remove('hidden');

  const statusBadge = document.getElementById('quiz-status-badge');
  statusBadge.textContent = passed ? '✓ TUNTAS (MELAMPAUI KKM 75)' : 'BELUM TUNTAS (KKM 75)';
  statusBadge.className = passed
    ? 'inline-block px-3.5 py-1 rounded-full text-xs font-bold bg-science-50 text-science-700 border border-science-200'
    : 'inline-block px-3.5 py-1 rounded-full text-xs font-bold bg-amberAccent-50 text-amberAccent-700 border border-amberAccent-200';

  document.getElementById('quiz-final-score').textContent = finalScore;
  document.getElementById('quiz-score-summary').textContent = `Kamu menjawab benar ${correctCount} dari ${QUIZ_QUESTIONS.length} soal.`;

  const btnHistory = document.getElementById('btn-quiz-view-history');
  if (btnHistory) btnHistory.classList.toggle('hidden', isTeacher());

  document.getElementById('quiz-review-list').innerHTML = reviewItems.map(item => `
    <div class="bg-white rounded-2xl border ${item.isCorrect ? 'border-science-200' : 'border-red-200'} p-5 shadow-sm space-y-2.5">
      <div class="flex items-center justify-between">
        <span class="font-bold text-xs text-slate-500">SOAL #${item.idx}</span>
        <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${item.isCorrect ? 'bg-science-50 text-science-700' : 'bg-red-50 text-red-700'}">
          ${item.isCorrect ? '✓ Jawaban Benar' : '✕ Perlu Perbaikan'}
        </span>
      </div>
      <p class="text-sm font-semibold text-slate-900">${escapeHtml(item.question)}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono pt-1">
        <div class="p-2.5 rounded-lg bg-slate-50 border border-slate-200">Jawabanmu: <strong>${escapeHtml(item.displayUserAns)}</strong></div>
        <div class="p-2.5 rounded-lg bg-science-50/60 border border-science-200 text-science-900">Kunci Jawaban: <strong>${escapeHtml(item.displayKeyAns)}</strong></div>
      </div>
      <p class="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
        <strong>Pembahasan:</strong> ${escapeHtml(item.explanation)}
      </p>
    </div>
  `).join('');
}

function resetQuizToIntro() {
  document.getElementById('quiz-result-card').classList.add('hidden');
  document.getElementById('quiz-intro-card').classList.remove('hidden');
  updateQuizIntroUI();
}

/* ========================================================================
   10. UPDATE UI PROGRES SAYA & BERANDA
   ======================================================================== */
function updateAllProgressUI() {
  const materialKeys = Object.keys(MATERIALS_DATA);
  const totalMaterials = materialKeys.length;
  const validDone = appState.completedMaterials.filter(id => materialKeys.includes(id));
  const doneCount = validDone.length;
  const pct = totalMaterials > 0 ? Math.round((doneCount / totalMaterials) * 100) : 0;

  const homeTitle = document.getElementById('home-widget-title');
  const homeDetailBtn = document.getElementById('home-widget-detail-btn');
  const homeStat1Label = document.getElementById('home-stat1-label');
  const homeStat2Label = document.getElementById('home-stat2-label');
  const homeBarLabel = document.getElementById('home-bar-label');

  if (isAdmin()) {
    const activeAccs = typeof accountsDB !== 'undefined' ? accountsDB.filter(a => a.active !== false).length : 0;
    const totalAccs = typeof accountsDB !== 'undefined' ? accountsDB.length : 0;
    const logsCount = typeof activityLogs !== 'undefined' ? activityLogs.length : 0;
    const activePct = totalAccs > 0 ? Math.round((activeAccs / totalAccs) * 100) : 0;

    if (homeTitle) homeTitle.textContent = 'Ringkasan Sistem (Admin)';
    if (homeDetailBtn) {
      homeDetailBtn.textContent = 'Panel Admin';
      homeDetailBtn.setAttribute('onclick', "navigateTo('admin')");
    }
    if (homeStat1Label) homeStat1Label.textContent = 'Total Akun Terdaftar';
    if (homeStat2Label) homeStat2Label.textContent = 'Total Log Aktivitas';
    if (homeBarLabel) homeBarLabel.textContent = 'Rasio Akun Aktif';

    document.getElementById('home-stat-materi').textContent = `${totalAccs} Akun`;
    document.getElementById('home-stat-kuis').textContent = `${logsCount}`;
    document.getElementById('home-stat-percent').textContent = `${activePct}%`;
    document.getElementById('home-progress-bar').style.width = `${activePct}%`;
  } else if (isGuest()) {
    if (homeTitle) homeTitle.textContent = 'Mode Tamu (Akses Terbatas)';
    if (homeDetailBtn) {
      homeDetailBtn.textContent = 'Login Siswa';
      homeDetailBtn.setAttribute('onclick', 'openAuthModal(false)');
    }
    if (homeStat1Label) homeStat1Label.textContent = 'Materi Terbuka';
    if (homeStat2Label) homeStat2Label.textContent = 'Fitur Tamu';
    if (homeBarLabel) homeBarLabel.textContent = 'Akses Materi, Contoh & Simulasi';

    document.getElementById('home-stat-materi').textContent = `${totalMaterials} Topik`;
    document.getElementById('home-stat-kuis').textContent = '3 Fitur';
    document.getElementById('home-stat-percent').textContent = 'Terbatas';
    document.getElementById('home-progress-bar').style.width = '50%';
  } else if (isTeacher()) {
    const allStudents = Object.values(studentsDB);
    const metrics = allStudents.map(s => getStudentMetrics(s));
    const withQuiz = metrics.filter(m => m.attempts > 0);
    const classAvg = withQuiz.length
      ? Math.round(withQuiz.reduce((sum, m) => sum + m.avg, 0) / withQuiz.length)
      : null;
    const avgMateriPct = allStudents.length
      ? Math.round(metrics.reduce((sum, m) => sum + m.pctMateri, 0) / allStudents.length)
      : 0;

    if (homeTitle) homeTitle.textContent = 'Ringkasan Kelas (Guru)';
    if (homeDetailBtn) {
      homeDetailBtn.textContent = 'Panel Guru';
      homeDetailBtn.setAttribute('onclick', "navigateTo('guru')");
    }
    if (homeStat1Label) homeStat1Label.textContent = 'Siswa Terdaftar';
    if (homeStat2Label) homeStat2Label.textContent = 'Rata-rata Kuis Kelas';
    if (homeBarLabel) homeBarLabel.textContent = 'Rata-rata Ketuntasan Materi';

    document.getElementById('home-stat-materi').textContent = `${allStudents.length} Anak`;
    document.getElementById('home-stat-kuis').textContent = classAvg !== null ? `${classAvg}` : '-';
    document.getElementById('home-stat-percent').textContent = `${avgMateriPct}%`;
    document.getElementById('home-progress-bar').style.width = `${avgMateriPct}%`;
  } else {
    if (homeTitle) homeTitle.textContent = 'Ringkasan Progresmu';
    if (homeDetailBtn) {
      homeDetailBtn.textContent = 'Detail';
      homeDetailBtn.setAttribute('onclick', "navigateTo('progres')");
    }
    if (homeStat1Label) homeStat1Label.textContent = 'Materi Selesai';
    if (homeStat2Label) homeStat2Label.textContent = 'Nilai Kuis Tertinggi';
    if (homeBarLabel) homeBarLabel.textContent = 'Kelengkapan Modul';

    document.getElementById('home-stat-materi').textContent = `${doneCount} / ${totalMaterials}`;
    document.getElementById('home-stat-percent').textContent = `${pct}%`;
    document.getElementById('home-progress-bar').style.width = `${pct}%`;

    const scores = appState.quizHistory.map(h => h.score);
    const highest = scores.length ? Math.max(...scores) : null;
    document.getElementById('home-stat-kuis').textContent = highest !== null ? `${highest}` : '-';
  }

  materialKeys.forEach(id => {
    const badge = document.getElementById(`badge-done-${id}`);
    if (badge) badge.classList.toggle('hidden', !isStudent() || !validDone.includes(id));
  });

  const scores = appState.quizHistory.map(h => h.score);
  const highest = scores.length ? Math.max(...scores) : null;
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;

  // Update Halaman Progres Saya
  document.getElementById('prog-materi-count').textContent = doneCount;
  const totalLabel = document.getElementById('prog-materi-total');
  if (totalLabel) totalLabel.textContent = `/ ${totalMaterials} Topik`;
  document.getElementById('prog-highest-score').textContent = highest !== null ? highest : '-';
  document.getElementById('prog-avg-score').textContent = avg !== null ? avg : '-';
  document.getElementById('prog-attempts-count').textContent = scores.length;

  const topicsListEl = document.getElementById('prog-topics-list');
  if (totalMaterials === 0) {
    topicsListEl.innerHTML = `<p class="col-span-full text-xs text-slate-400">Belum ada topik materi aktif.</p>`;
  } else {
    topicsListEl.innerHTML = materialKeys.map((id, idx) => {
      const mat = MATERIALS_DATA[id];
      const isDone = validDone.includes(id);
      return `
        <div class="p-4 rounded-xl border ${isDone ? 'bg-science-50/50 border-science-200' : 'bg-slate-50 border-slate-200'} flex items-center justify-between gap-2">
          <div>
            <span class="text-xs font-bold text-slate-900 block">${idx + 1}. ${escapeHtml(mat.title)}</span>
            <span class="text-[11px] ${isDone ? 'text-science-700 font-semibold' : 'text-slate-500'}">${isDone ? '✓ Selesai Dibaca' : 'Belum Selesai'}</span>
          </div>
          <button onclick="openTopicMaterial('${escapeHtml(id)}')" class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-academic-800 hover:bg-slate-50">Buka</button>
        </div>
      `;
    }).join('');
  }

  const historyBody = document.getElementById('prog-quiz-history-body');
  if (appState.quizHistory.length === 0) {
    historyBody.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-slate-400">Belum ada riwayat pengerjaan kuis. Silakan kerjakan kuis terlebih dahulu.</td></tr>`;
  } else {
    historyBody.innerHTML = appState.quizHistory.map((item, idx) => `
      <tr class="hover:bg-slate-50">
        <td class="p-3.5 font-mono font-semibold text-slate-700">#${appState.quizHistory.length - idx}</td>
        <td class="p-3.5 text-slate-600">${escapeHtml(item.date)}</td>
        <td class="p-3.5 font-mono">${item.correctCount} / ${item.total} soal</td>
        <td class="p-3.5 font-mono font-bold text-academic-800">${item.score}</td>
        <td class="p-3.5">
          <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${item.score >= 75 ? 'bg-science-50 text-science-700' : 'bg-amberAccent-50 text-amberAccent-700'}">
            ${item.score >= 75 ? 'Tuntas' : 'Belum Tuntas'}
          </span>
        </td>
      </tr>
    `).join('');
  }
}

function clearAllProgress() {
  appState = { completedMaterials: [], quizHistory: [] };
  saveProgress();
  if (currentPage === 'materi' && activeMaterialId) selectMaterialTopic(activeMaterialId);
  showToast('Seluruh data progres akun berhasil direset.', 'info');
}

/* ========================================================================
   11. INISIALISASI SAAT HALAMAN DIMUAT
   (Membutuhkan js/simulation.js untuk fungsi simulasi)
   ======================================================================== */
window.onload = function () {
  loadAccountsDB();
  loadActivityLogs();
  loadClassesDB();
  loadEditableContent();
  loadAuthSession();
  loadProgress();
  renderHomeTopics();
  renderMaterialTabs();
  const keys = Object.keys(MATERIALS_DATA);
  if (keys.length > 0) {
    selectMaterialTopic(keys[0]);
  } else {
    renderEmptyMaterialState();
  }
  renderExamples('all');
  updateQuizIntroUI();
  navigateTo('beranda');
  switchSimMode('glb', false);
  resizeAllCanvases();
  calculateAndStartSim();

  if (!currentUser) {
    openAuthModal(true);
  }
};
