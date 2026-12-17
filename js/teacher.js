/* ========================================================================
   AUTENTIKASI (SISWA, GURU, ADMIN, TAMU) + PANEL OTORITAS GURU
   ======================================================================== */

const AUTH_SESSION_KEY = 'fisikalab_auth_session_v1';
const MATERIALS_STORAGE_KEY = 'fisikalab_materials_v1';
const QUIZ_STORAGE_KEY = 'fisikalab_quiz_questions_v1';
const STUDENTS_DB_KEY = 'fisikalab_students_db_v1';

let currentUser = null; // { id, username, role, name, className }
let studentsDB = {};
let activeTeacherTab = 'statistik';
let confirmCallback = null;

/* ------------------------------------------------------------------------
   UTILITAS KEAMANAN TEKS & MODAL KONFIRMASI
   ------------------------------------------------------------------------ */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isTeacher() {
  return currentUser && currentUser.role === 'teacher';
}

function openConfirmModal(title, message, onConfirm) {
  confirmCallback = onConfirm;
  document.getElementById('confirm-modal-title').textContent = title;
  document.getElementById('confirm-modal-message').textContent = message;
  document.getElementById('modal-confirm').classList.remove('hidden');
}

function closeConfirmModal() {
  confirmCallback = null;
  document.getElementById('modal-confirm').classList.add('hidden');
}

function executeConfirmAction() {
  const fn = confirmCallback;
  closeConfirmModal();
  if (typeof fn === 'function') fn();
}

/* ------------------------------------------------------------------------
   PENYIMPANAN KONTEN DINAMIS (MATERI, KUIS, DATA SISWA)
   ------------------------------------------------------------------------ */
function loadEditableContent() {
  try {
    const savedMaterials = localStorage.getItem(MATERIALS_STORAGE_KEY);
    if (savedMaterials) {
      const parsed = JSON.parse(savedMaterials);
      if (parsed && typeof parsed === 'object') {
        MATERIALS_DATA = parsed;
      }
    }
  } catch (e) {
    console.warn('Gagal memuat materi dari localStorage:', e);
  }

  try {
    const savedQuiz = localStorage.getItem(QUIZ_STORAGE_KEY);
    if (savedQuiz) {
      const parsed = JSON.parse(savedQuiz);
      if (Array.isArray(parsed)) {
        QUIZ_QUESTIONS = parsed;
      }
    }
  } catch (e) {
    console.warn('Gagal memuat soal kuis dari localStorage:', e);
  }

  loadStudentsDB();
}

function saveMaterialsData() {
  try {
    localStorage.setItem(MATERIALS_STORAGE_KEY, JSON.stringify(MATERIALS_DATA));
    return true;
  } catch (e) {
    console.warn('Gagal menyimpan materi:', e);
    showToast('Gagal menyimpan ke penyimpanan lokal (ukuran file media terlalu besar).', 'error');
    return false;
  }
}

function saveQuizQuestions() {
  try {
    localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(QUIZ_QUESTIONS));
    return true;
  } catch (e) {
    console.warn('Gagal menyimpan soal kuis:', e);
    showToast('Gagal menyimpan pengaturan kuis.', 'error');
    return false;
  }
}

function loadStudentsDB() {
  try {
    const saved = localStorage.getItem(STUDENTS_DB_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        studentsDB = parsed;
        return;
      }
    }
  } catch (e) {
    console.warn('Gagal memuat data siswa:', e);
  }
  studentsDB = JSON.parse(JSON.stringify(DEFAULT_STUDENTS_DB));
  saveStudentsDB();
}

function saveStudentsDB() {
  try {
    localStorage.setItem(STUDENTS_DB_KEY, JSON.stringify(studentsDB));
  } catch (e) {
    console.warn('Gagal menyimpan database siswa:', e);
  }
}

/* ------------------------------------------------------------------------
   AUTENTIKASI DEMO (SISWA, GURU, ADMIN, TAMU)
   ------------------------------------------------------------------------ */
function loadAuthSession() {
  try {
    const saved = localStorage.getItem(AUTH_SESSION_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.username && parsed.role) {
        if (parsed.role === 'guest') {
          currentUser = parsed;
        } else {
          const acc = typeof findAccountById === 'function' ? findAccountById(parsed.id) : null;
          if (acc && acc.active !== false) {
            currentUser = {
              id: acc.id,
              username: acc.username,
              role: acc.role,
              name: acc.name,
              className: acc.className
            };
          } else {
            currentUser = null;
            localStorage.removeItem(AUTH_SESSION_KEY);
          }
        }
      }
    }
  } catch (e) {
    console.warn('Gagal memuat sesi login:', e);
  }
  updateAuthUI();
}

function saveAuthSession() {
  try {
    if (currentUser) {
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(AUTH_SESSION_KEY);
    }
  } catch (e) {
    console.warn('Gagal menyimpan sesi login:', e);
  }
}

function applyLoggedInUser(account, options = {}) {
  currentUser = {
    id: account.id,
    username: account.username,
    role: account.role,
    name: account.name,
    className: account.className
  };
  saveAuthSession();

  if (account.role === 'student') {
    if (!studentsDB[account.id]) {
      studentsDB[account.id] = {
        id: account.id,
        username: account.username,
        name: account.name,
        className: account.className,
        completedMaterials: [],
        quizHistory: [],
        classExerciseHistory: {}
      };
      saveStudentsDB();
    }
    loadProgress();
  } else {
    appState = { completedMaterials: [], quizHistory: [] };
    updateAllProgressUI();
  }

  closeAuthModal();
  updateAuthUI();
  renderHomeTopics();
  renderMaterialTabs();
  const keys = Object.keys(MATERIALS_DATA);
  if (keys.length > 0) {
    selectMaterialTopic(MATERIALS_DATA[activeMaterialId] ? activeMaterialId : keys[0]);
  } else {
    renderEmptyMaterialState();
  }
  updateQuizIntroUI();
  if (typeof resetQuizToIntro === 'function') resetQuizToIntro();

  if (!options.silentLog && typeof logSystemActivity === 'function') {
    logSystemActivity(
      'AUTH',
      'Login Berhasil',
      `${account.name} (@${account.username}) masuk sebagai ${account.role.toUpperCase()}.`,
      currentUser
    );
  }

  if (account.role === 'admin') {
    renderAdminDashboard();
    if (currentPage !== 'admin') navigateTo('admin');
    showToast(`Selamat datang, ${account.name} (Mode Admin).`, 'success');
  } else if (account.role === 'teacher') {
    renderTeacherDashboard();
    if (currentPage === 'admin' || currentPage === 'progres') navigateTo('guru');
    showToast(`Selamat datang, ${account.name} (Mode Guru).`, 'success');
  } else if (account.role === 'guest') {
    if (['guru', 'admin', 'progres', 'kelas', 'kuis'].includes(currentPage)) {
      navigateTo('beranda');
    }
    showToast('Masuk sebagai Tamu: akses terbatas pada Materi, Contoh Kasus, dan Simulasi.', 'info');
  } else {
    if (currentPage === 'guru' || currentPage === 'admin') navigateTo('beranda');
    if (currentPage === 'kelas' && typeof renderStudentClassesView === 'function') {
      activeClassWorkspaceId = null;
      renderStudentClassesView();
    }
    showToast(`Berhasil masuk sebagai ${account.name} (${account.className}).`, 'success');
  }
}

function handleLoginSubmit(event) {
  event.preventDefault();
  const username = document.getElementById('login-username').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;
  const errBox = document.getElementById('login-error-box');

  const sourceList = (typeof accountsDB !== 'undefined' && accountsDB.length) ? accountsDB : DEMO_ACCOUNTS;
  const foundByUsername = sourceList.find(acc => acc.username.toLowerCase() === username);

  if (!foundByUsername || foundByUsername.password !== password) {
    if (typeof logSystemActivity === 'function') {
      logSystemActivity('AUTH', 'Percobaan Login Gagal', `Username "${username || '-'}" gagal masuk (kredensial tidak cocok).`, { name: username || 'Anonim', username: username || '-', role: 'guest' });
    }
    errBox.textContent = 'Username atau kata sandi salah. Periksa kembali akun yang terdaftar.';
    errBox.classList.remove('hidden');
    return;
  }

  if (foundByUsername.active === false) {
    if (typeof logSystemActivity === 'function') {
      logSystemActivity('AUTH', 'Login Ditolak (Akun Nonaktif)', `Akun "${foundByUsername.name}" (@${foundByUsername.username}) mencoba masuk namun berstatus nonaktif.`, foundByUsername);
    }
    errBox.textContent = 'Akun ini telah dinonaktifkan oleh Admin. Hubungi administrator sistem.';
    errBox.classList.remove('hidden');
    return;
  }

  errBox.classList.add('hidden');
  applyLoggedInUser(foundByUsername);
}

function loginDemoAccount(accountId) {
  const sourceList = (typeof accountsDB !== 'undefined' && accountsDB.length) ? accountsDB : DEMO_ACCOUNTS;
  const found = sourceList.find(acc => acc.id === accountId);
  if (!found) return;

  const errBox = document.getElementById('login-error-box');
  if (found.active === false) {
    errBox.textContent = `Akun "${found.name}" (@${found.username}) sedang dinonaktifkan oleh Admin.`;
    errBox.classList.remove('hidden');
    return;
  }

  document.getElementById('login-username').value = found.username;
  document.getElementById('login-password').value = found.password;
  errBox.classList.add('hidden');
  applyLoggedInUser(found);
}

function loginAsGuest() {
  const guestAccount = {
    id: 'guest',
    username: 'tamu',
    role: 'guest',
    name: 'Pengunjung Tamu',
    className: 'Akses Terbatas'
  };
  document.getElementById('login-error-box').classList.add('hidden');
  applyLoggedInUser(guestAccount);
}

function logoutUser() {
  const prevUser = currentUser;
  stopMediaPlayback();
  if (prevUser && typeof logSystemActivity === 'function') {
    logSystemActivity('AUTH', 'Keluar Akun', `${prevUser.name} (@${prevUser.username}) keluar dari sistem.`, prevUser);
  }
  currentUser = null;
  if (typeof activeClassWorkspaceId !== 'undefined') activeClassWorkspaceId = null;
  saveAuthSession();
  updateAuthUI();
  if (['guru', 'admin', 'progres', 'kelas'].includes(currentPage)) navigateTo('beranda');
  openAuthModal(true);
  showToast('Anda telah keluar dari akun.', 'info');
}

function renderLoginDemoAccountsGrid() {
  const grid = document.getElementById('auth-demo-accounts-grid');
  if (!grid) return;
  const sourceList = (typeof accountsDB !== 'undefined' && accountsDB.length) ? accountsDB : DEMO_ACCOUNTS;
  const demoIds = ['siswa1', 'siswa2', 'siswa3', 'guru', 'admin'];
  const items = sourceList.filter(a => demoIds.includes(a.id));

  grid.innerHTML = items.map(acc => {
    const isInactive = acc.active === false;
    let roleLabel = 'SISWA';
    let cardBorder = 'border-slate-200 hover:border-academic-600 hover:bg-academic-50/50';
    let badgeClass = 'bg-academic-50 text-academic-800';
    if (acc.role === 'teacher') {
      roleLabel = 'GURU';
      cardBorder = 'border-amber-200 bg-amberAccent-50/40 hover:border-amberAccent-600 hover:bg-amberAccent-50';
      badgeClass = 'bg-amberAccent-50 text-amberAccent-700 border border-amber-200';
    } else if (acc.role === 'admin') {
      roleLabel = 'ADMIN';
      cardBorder = 'border-slate-300 bg-slate-50 hover:border-slate-800 hover:bg-slate-100';
      badgeClass = 'bg-slate-900 text-white';
    }

    return `
      <button type="button" onclick="loginDemoAccount('${escapeHtml(acc.id)}')" class="text-left p-3 rounded-xl border transition ${cardBorder} ${isInactive ? 'opacity-60' : ''}">
        <div class="flex items-center justify-between gap-1">
          <span class="text-xs font-bold text-slate-900 truncate">${escapeHtml(acc.name)}</span>
          <span class="px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${isInactive ? 'bg-red-100 text-red-700' : badgeClass}">
            ${isInactive ? 'NONAKTIF' : roleLabel}
          </span>
        </div>
        <span class="text-[11px] font-mono text-slate-500 block mt-0.5">${escapeHtml(acc.username)} / ${escapeHtml(acc.password)} • ${escapeHtml(acc.className)}</span>
      </button>
    `;
  }).join('');
}

function openAuthModal(required = false) {
  const modal = document.getElementById('auth-modal');
  const closeBtn = document.getElementById('auth-close-btn');
  document.getElementById('login-error-box').classList.add('hidden');
  renderLoginDemoAccountsGrid();
  if (required || !currentUser) {
    closeBtn.classList.add('hidden');
  } else {
    closeBtn.classList.remove('hidden');
  }
  modal.classList.remove('hidden');
}

function closeAuthModal() {
  if (!currentUser) return;
  document.getElementById('auth-modal').classList.add('hidden');
}

function updateAuthUI() {
  const badge = document.getElementById('user-role-badge');
  const mobileBadge = document.getElementById('mobile-user-badge');
  const authBtn = document.getElementById('btn-auth-action');
  const mobileAuthBtn = document.getElementById('mobile-btn-auth-action');
  const teacherNav = document.querySelectorAll('[data-teacher-only="true"]');
  const studentNav = document.querySelectorAll('[data-student-only="true"]');
  const adminNav = document.querySelectorAll('[data-admin-only="true"]');
  const classNav = document.querySelectorAll('[data-class-nav="true"]');
  const quizNav = document.querySelectorAll('[data-quiz-nav="true"]');

  if (!currentUser) {
    badge.innerHTML = `<span>Belum Masuk</span>`;
    badge.className = 'hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-medium text-slate-600';
    if (mobileBadge) mobileBadge.textContent = 'Belum Masuk';
    if (authBtn) authBtn.textContent = 'Masuk';
    if (mobileAuthBtn) mobileAuthBtn.textContent = 'Masuk Akun';
    teacherNav.forEach(el => el.classList.add('hidden'));
    studentNav.forEach(el => el.classList.add('hidden'));
    adminNav.forEach(el => el.classList.add('hidden'));
    classNav.forEach(el => el.classList.add('hidden'));
    quizNav.forEach(el => el.classList.add('hidden'));
    return;
  }

  const teacherMode = currentUser.role === 'teacher';
  const adminMode = currentUser.role === 'admin';
  const studentMode = currentUser.role === 'student';
  const guestMode = currentUser.role === 'guest';

  teacherNav.forEach(el => el.classList.toggle('hidden', !teacherMode));
  adminNav.forEach(el => el.classList.toggle('hidden', !adminMode));
  studentNav.forEach(el => el.classList.toggle('hidden', !studentMode));
  classNav.forEach(el => el.classList.toggle('hidden', !(studentMode || teacherMode)));
  quizNav.forEach(el => el.classList.toggle('hidden', !(studentMode || teacherMode)));

  if (adminMode) {
    badge.className = 'hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs font-semibold text-white';
    badge.innerHTML = `<span>Admin • ${escapeHtml(currentUser.name)}</span>`;
    if (mobileBadge) mobileBadge.textContent = `Admin: ${currentUser.name}`;
  } else if (teacherMode) {
    badge.className = 'hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-amberAccent-50 border border-amberAccent-200 text-xs font-semibold text-amberAccent-700';
    badge.innerHTML = `<span>Guru • ${escapeHtml(currentUser.name)}</span>`;
    if (mobileBadge) mobileBadge.textContent = `Guru: ${currentUser.name}`;
  } else if (guestMode) {
    badge.className = 'hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-700';
    badge.innerHTML = `<span>Mode Tamu (Terbatas)</span>`;
    if (mobileBadge) mobileBadge.textContent = `Tamu (Baca, Contoh, Simulasi)`;
  } else {
    badge.className = 'hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-academic-50 border border-academic-100 text-xs font-semibold text-academic-800';
    badge.innerHTML = `<span>Siswa • ${escapeHtml(currentUser.name)}</span>`;
    if (mobileBadge) mobileBadge.textContent = `Siswa: ${currentUser.name} (${currentUser.className})`;
  }

  if (authBtn) authBtn.textContent = guestMode ? 'Login Siswa / Ganti' : 'Keluar';
  if (mobileAuthBtn) mobileAuthBtn.textContent = guestMode ? 'Masuk Akun Siswa' : 'Keluar / Ganti Akun';
}

function handleAuthButtonClick() {
  if (currentUser && currentUser.role !== 'guest') {
    logoutUser();
  } else {
    openAuthModal(false);
  }
}

/* ------------------------------------------------------------------------
   PANEL GURU: NAVIGASI SUB-TAB
   ------------------------------------------------------------------------ */
function switchTeacherTab(tabName) {
  activeTeacherTab = tabName;
  ['statistik', 'materi', 'kuis', 'kelas'].forEach(t => {
    const btn = document.getElementById(`guru-tab-btn-${t}`);
    const panel = document.getElementById(`guru-panel-${t}`);
    if (!btn || !panel) return;
    if (t === tabName) {
      btn.className = 'px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-white text-academic-800 shadow-sm transition';
      panel.classList.remove('hidden');
    } else {
      btn.className = 'px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 transition';
      panel.classList.add('hidden');
    }
  });
  renderTeacherDashboard();
}

function renderTeacherDashboard() {
  if (!isTeacher()) return;
  if (activeTeacherTab === 'statistik') renderTeacherStats();
  if (activeTeacherTab === 'materi') renderTeacherMaterials();
  if (activeTeacherTab === 'kuis') renderTeacherQuiz();
  if (activeTeacherTab === 'kelas' && typeof renderTeacherClasses === 'function') renderTeacherClasses();
}

/* ------------------------------------------------------------------------
   FITUR GURU 1: MEMANTAU STATISTIK ANAK SISWA
   ------------------------------------------------------------------------ */
function getStudentMetrics(student) {
  const materialKeys = Object.keys(MATERIALS_DATA);
  const validDone = (student.completedMaterials || []).filter(id => materialKeys.includes(id));
  const totalMaterials = materialKeys.length;
  const pctMateri = totalMaterials > 0 ? Math.round((validDone.length / totalMaterials) * 100) : 0;

  const history = Array.isArray(student.quizHistory) ? student.quizHistory : [];
  const scores = history.map(h => h.score);
  const highest = scores.length ? Math.max(...scores) : null;
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const passed = highest !== null && highest >= 75;

  return {
    validDone,
    doneCount: validDone.length,
    totalMaterials,
    pctMateri,
    attempts: history.length,
    highest,
    avg,
    passed,
    history
  };
}

function renderTeacherStats() {
  const searchInput = document.getElementById('guru-student-search');
  const filterSelect = document.getElementById('guru-student-filter');
  const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
  const statusFilter = filterSelect ? filterSelect.value : 'all';

  const allStudents = Object.values(studentsDB);
  const metricsAll = allStudents.map(s => ({ student: s, m: getStudentMetrics(s) }));

  // Ringkasan Kelas
  const totalStudents = allStudents.length;
  const studentsWithQuiz = metricsAll.filter(x => x.m.attempts > 0);
  const classAvgScore = studentsWithQuiz.length
    ? Math.round(studentsWithQuiz.reduce((sum, x) => sum + x.m.avg, 0) / studentsWithQuiz.length)
    : null;
  const passedCount = metricsAll.filter(x => x.m.passed).length;
  const passRate = totalStudents > 0 ? Math.round((passedCount / totalStudents) * 100) : 0;
  const avgMateriPct = totalStudents > 0
    ? Math.round(metricsAll.reduce((sum, x) => sum + x.m.pctMateri, 0) / totalStudents)
    : 0;

  document.getElementById('guru-stat-total-students').textContent = totalStudents;
  document.getElementById('guru-stat-class-avg').textContent = classAvgScore !== null ? classAvgScore : '-';
  document.getElementById('guru-stat-pass-rate').textContent = `${passRate}%`;
  document.getElementById('guru-stat-materi-avg').textContent = `${avgMateriPct}%`;

  // Filter tabel siswa
  const filtered = metricsAll.filter(({ student, m }) => {
    const matchQuery = !query
      || student.name.toLowerCase().includes(query)
      || student.username.toLowerCase().includes(query)
      || (student.className || '').toLowerCase().includes(query);

    let matchStatus = true;
    if (statusFilter === 'passed') matchStatus = m.passed;
    else if (statusFilter === 'not_passed') matchStatus = m.attempts > 0 && !m.passed;
    else if (statusFilter === 'no_quiz') matchStatus = m.attempts === 0;

    return matchQuery && matchStatus;
  });

  const tbody = document.getElementById('guru-students-table-body');
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-slate-400">Tidak ada data siswa yang sesuai filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(({ student, m }) => {
    let statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">Belum Kuis</span>`;
    if (m.attempts > 0 && m.passed) {
      statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-science-50 text-science-700">Tuntas (≥75)</span>`;
    } else if (m.attempts > 0) {
      statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amberAccent-50 text-amberAccent-700">Perlu Pendampingan</span>`;
    }

    return `
      <tr class="hover:bg-slate-50">
        <td class="p-3.5">
          <div class="font-bold text-slate-900">${escapeHtml(student.name)}</div>
          <div class="text-xs text-slate-500 font-mono">${escapeHtml(student.className || '-')} • @${escapeHtml(student.username)}</div>
        </td>
        <td class="p-3.5">
          <div class="flex items-center gap-2">
            <span class="font-mono text-xs font-semibold text-slate-700">${m.doneCount}/${m.totalMaterials}</span>
            <div class="w-20 h-2 bg-slate-200 rounded-full overflow-hidden">
              <div class="h-full bg-academic-800 rounded-full" style="width: ${m.pctMateri}%"></div>
            </div>
            <span class="font-mono text-[11px] text-slate-500">${m.pctMateri}%</span>
          </div>
        </td>
        <td class="p-3.5 font-mono text-slate-700">${m.attempts}x</td>
        <td class="p-3.5 font-mono font-bold text-academic-800">${m.highest !== null ? m.highest : '-'}</td>
        <td class="p-3.5">${statusBadge}</td>
        <td class="p-3.5 text-right">
          <button onclick="openStudentDetailModal('${escapeHtml(student.id)}')" class="px-3 py-1.5 rounded-lg bg-academic-50 hover:bg-academic-100 text-academic-800 text-xs font-semibold transition">
            Lihat Detail
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function openStudentDetailModal(studentId) {
  const student = studentsDB[studentId];
  if (!student) return;
  const m = getStudentMetrics(student);

  document.getElementById('student-detail-name').textContent = student.name;
  document.getElementById('student-detail-meta').textContent = `${student.className || '-'} • Username: @${student.username}`;

  const topicsHtml = Object.values(MATERIALS_DATA).map(mat => {
    const isDone = m.validDone.includes(mat.id);
    return `
      <div class="p-3 rounded-xl border ${isDone ? 'bg-science-50 border-science-200' : 'bg-slate-50 border-slate-200'} flex items-center justify-between gap-2">
        <span class="text-xs font-semibold text-slate-800">${escapeHtml(mat.title)}</span>
        <span class="text-[11px] font-bold ${isDone ? 'text-science-700' : 'text-slate-400'}">${isDone ? '✓ Selesai' : 'Belum'}</span>
      </div>
    `;
  }).join('') || `<p class="text-xs text-slate-400">Belum ada topik materi aktif.</p>`;

  document.getElementById('student-detail-topics').innerHTML = topicsHtml;

  const historyBody = document.getElementById('student-detail-history');
  if (m.history.length === 0) {
    historyBody.innerHTML = `<tr><td colspan="4" class="p-4 text-center text-slate-400 text-xs">Siswa ini belum memiliki riwayat pengerjaan kuis.</td></tr>`;
  } else {
    historyBody.innerHTML = m.history.map((item, idx) => `
      <tr>
        <td class="p-2.5 font-mono text-xs">#${m.history.length - idx}</td>
        <td class="p-2.5 text-xs text-slate-600">${escapeHtml(item.date)}</td>
        <td class="p-2.5 font-mono text-xs">${item.correctCount}/${item.total}</td>
        <td class="p-2.5 font-mono text-xs font-bold ${item.score >= 75 ? 'text-science-700' : 'text-amberAccent-700'}">${item.score}</td>
      </tr>
    `).join('');
  }

  document.getElementById('modal-student-detail').classList.remove('hidden');
}

function closeStudentDetailModal() {
  document.getElementById('modal-student-detail').classList.add('hidden');
}

function resetDemoStudentsData() {
  openConfirmModal(
    'Reset Data Statistik Siswa',
    'Kembalikan statistik seluruh siswa demo ke kondisi awal? Riwayat terbaru siswa akan tergantikan.',
    () => {
      studentsDB = JSON.parse(JSON.stringify(DEFAULT_STUDENTS_DB));
      saveStudentsDB();
      renderTeacherStats();
      showToast('Statistik siswa demo dikembalikan ke kondisi awal.', 'info');
    }
  );
}

/* ------------------------------------------------------------------------
   FITUR GURU 2: MENGATUR MENU MATERI + MEDIA ILUSTRASI & NARASI AUDIO
   ------------------------------------------------------------------------ */
function renderTeacherMaterials() {
  const container = document.getElementById('guru-materials-list');
  const keys = Object.keys(MATERIALS_DATA);

  if (keys.length === 0) {
    container.innerHTML = `
      <div class="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-3">
        <p class="text-sm font-semibold text-slate-700">Semua materi telah dihapus.</p>
        <p class="text-xs text-slate-500">Tambahkan materi baru atau pulihkan materi bawaan sistem.</p>
        <div class="flex justify-center gap-2 pt-2">
          <button onclick="openMaterialEditor(null)" class="px-4 py-2 rounded-xl bg-academic-800 text-white text-xs font-semibold hover:bg-academic-900">+ Tambah Materi</button>
          <button onclick="resetDefaultMaterials()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50">Pulihkan Materi Default</button>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = keys.map(id => {
    const mat = MATERIALS_DATA[id];
    const hasMedia = Boolean(mat.media);
    const hasVideo = hasMedia && Boolean(mat.media.videoUrl);
    const videoLabel = hasVideo && mat.media.videoName ? `MP4: ${mat.media.videoName}` : 'Video MP4 Terpasang';

    return `
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="space-y-1.5 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-0.5 rounded bg-academic-50 text-academic-800 font-mono text-[11px] font-bold">${escapeHtml(mat.homeBadge || mat.badge)}</span>
            <span class="px-2.5 py-0.5 rounded text-[11px] font-semibold ${hasMedia ? 'bg-science-50 text-science-700' : 'bg-slate-100 text-slate-500'}">
              ${hasMedia ? '✓ Kotak Media Aktif' : '✕ Tanpa Media Video'}
            </span>
            ${hasVideo ? `<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-mono">${escapeHtml(videoLabel)}</span>` : ''}
          </div>
          <h3 class="text-base font-bold text-slate-900">${escapeHtml(mat.title)}</h3>
          <p class="text-xs text-slate-600 line-clamp-2">${escapeHtml(mat.conceptText)}</p>
        </div>

        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <button onclick="openTopicMaterial('${escapeHtml(id)}')" class="px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition">
            Lihat
          </button>
          <button onclick="openMediaEditor('${escapeHtml(id)}')" class="px-3 py-2 rounded-xl bg-science-50 hover:bg-emerald-100 text-science-700 border border-emerald-200 text-xs font-semibold transition">
            ${hasMedia ? 'Atur Video Media' : '+ Tambah Video Media'}
          </button>
          ${hasMedia ? `
            <button onclick="removeMaterialMedia('${escapeHtml(id)}')" class="px-3 py-2 rounded-xl bg-amberAccent-50 hover:bg-amber-100 text-amberAccent-700 border border-amber-200 text-xs font-semibold transition">
              Hapus Media
            </button>
          ` : ''}
          <button onclick="openMaterialEditor('${escapeHtml(id)}')" class="px-3 py-2 rounded-xl bg-academic-800 hover:bg-academic-900 text-white text-xs font-semibold transition">
            Ubah Materi
          </button>
          <button onclick="deleteMaterialTopic('${escapeHtml(id)}')" class="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition">
            Hapus
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function toggleMaterialPresetFields() {
  const mode = document.getElementById('mat-edit-preset-mode').value;
  const glbBox = document.getElementById('mat-preset-glb');
  const glbbBox = document.getElementById('mat-preset-glbb');
  const paraBox = document.getElementById('mat-preset-parabola');
  if (glbBox) glbBox.classList.toggle('hidden', mode !== 'glb');
  if (glbbBox) glbbBox.classList.toggle('hidden', mode !== 'glbb');
  if (paraBox) paraBox.classList.toggle('hidden', mode !== 'parabola');
}

function openMaterialEditor(topicId) {
  if (!isTeacher()) return;
  const isNew = !topicId || !MATERIALS_DATA[topicId];
  const nextIndex = Object.keys(MATERIALS_DATA).length + 1;
  const numTag = String(nextIndex).padStart(2, '0');
  const mat = isNew ? {
    id: '',
    tabLabel: '',
    homeBadge: `TOPIK ${numTag}  BARU`,
    accent: 'academic',
    badge: `TOPIK ${numTag}  KINEMATIKA`,
    title: '',
    shortSummary: '',
    objectives: [],
    conceptText: '',
    comparisonTable: [],
    formulas: [],
    media: { caption: '', videoUrl: '', videoName: '' },
    preset: { mode: 'glb', params: { x0: 0, v: 25, t: 10 } }
  } : MATERIALS_DATA[topicId];

  document.getElementById('mat-editor-heading').textContent = isNew ? 'Terbitkan Topik Materi Baru (Sesuai Standar Modul)' : `Ubah Materi: ${mat.title}`;
  document.getElementById('mat-edit-id').value = isNew ? '' : mat.id;
  document.getElementById('mat-edit-tablabel').value = mat.tabLabel || '';
  document.getElementById('mat-edit-badge').value = mat.badge || '';
  document.getElementById('mat-edit-homebadge').value = mat.homeBadge || mat.badge || '';
  document.getElementById('mat-edit-accent').value = mat.accent || 'academic';
  document.getElementById('mat-edit-title').value = mat.title || '';
  document.getElementById('mat-edit-summary').value = mat.shortSummary || '';
  document.getElementById('mat-edit-concept').value = mat.conceptText || '';
  document.getElementById('mat-edit-objectives').value = (mat.objectives || []).join('\n');
  document.getElementById('mat-edit-formulas').value = (mat.formulas || [])
    .map(f => `${f.name} | ${f.eq} | ${f.desc}`).join('\n');
  document.getElementById('mat-edit-comparison').value = (mat.comparisonTable || [])
    .map(r => `${r.aspect} | ${r.col1} | ${r.col2}`).join('\n');

  const presetMode = (mat.preset && mat.preset.mode) ? mat.preset.mode : 'glb';
  const params = (mat.preset && mat.preset.params) ? mat.preset.params : {};
  document.getElementById('mat-edit-preset-mode').value = presetMode;

  document.getElementById('mat-preset-glb-x0').value = presetMode === 'glb' ? (params.x0 ?? 0) : 0;
  document.getElementById('mat-preset-glb-v').value = presetMode === 'glb' ? (params.v ?? 25) : 25;
  document.getElementById('mat-preset-glb-t').value = presetMode === 'glb' ? (params.t ?? 10) : 10;

  document.getElementById('mat-preset-glbb-x0').value = presetMode === 'glbb' ? (params.x0 ?? 0) : 0;
  document.getElementById('mat-preset-glbb-v0').value = presetMode === 'glbb' ? (params.v0 ?? 20) : 20;
  document.getElementById('mat-preset-glbb-a').value = presetMode === 'glbb' ? (params.a ?? -4) : -4;
  document.getElementById('mat-preset-glbb-t').value = presetMode === 'glbb' ? (params.t ?? 5) : 5;
  document.getElementById('mat-preset-glbb-brake').checked = presetMode === 'glbb' ? Boolean(params.brake) : false;

  document.getElementById('mat-preset-para-v0').value = presetMode === 'parabola' ? (params.v0 ?? 20) : 20;
  document.getElementById('mat-preset-para-angle').value = presetMode === 'parabola' ? (params.angle ?? 30) : 30;
  document.getElementById('mat-preset-para-h0').value = presetMode === 'parabola' ? (params.h0 ?? 0) : 0;
  document.getElementById('mat-preset-para-g').value = presetMode === 'parabola' ? (params.g ?? 9.8) : 9.8;

  document.getElementById('mat-edit-media-caption').value = (mat.media && mat.media.caption) ? mat.media.caption : (mat.mediaCaption || '');
  document.getElementById('mat-edit-media-url').value = (mat.media && mat.media.videoUrl && !mat.media.videoUrl.startsWith('idb:')) ? mat.media.videoUrl : '';

  const classSelect = document.getElementById('mat-edit-target-class');
  if (classSelect) {
    const classList = typeof classesDB !== 'undefined' ? classesDB : [];
    classSelect.innerHTML = `<option value="">-- Umum (Tersedia di Modul Utama) --</option>` +
      classList.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${escapeHtml(c.code)})</option>`).join('');
    if (!isNew) {
      const linked = classList.find(c => Array.isArray(c.materialIds) && c.materialIds.includes(mat.id));
      classSelect.value = linked ? linked.id : '';
    } else {
      classSelect.value = '';
    }
  }

  toggleMaterialPresetFields();
  document.getElementById('modal-material-editor').classList.remove('hidden');
}

function closeMaterialEditor() {
  document.getElementById('modal-material-editor').classList.add('hidden');
}

function saveMaterialForm(event) {
  event.preventDefault();
  if (!isTeacher()) return;

  const existingId = document.getElementById('mat-edit-id').value.trim();
  const title = document.getElementById('mat-edit-title').value.trim();
  const tabLabel = document.getElementById('mat-edit-tablabel').value.trim();
  const badge = document.getElementById('mat-edit-badge').value.trim();
  const homeBadge = document.getElementById('mat-edit-homebadge').value.trim();
  const accent = document.getElementById('mat-edit-accent').value || 'academic';
  const shortSummary = document.getElementById('mat-edit-summary').value.trim();
  const conceptText = document.getElementById('mat-edit-concept').value.trim();
  const mediaCaption = document.getElementById('mat-edit-media-caption').value.trim();
  const mediaUrlInput = document.getElementById('mat-edit-media-url').value.trim();

  if (!title || !tabLabel || !homeBadge || !badge || !shortSummary || !conceptText || !mediaCaption) {
    showToast('Semua kolom utama materi (Judul, Tab, Badge, Ringkasan, Konsep Dasar, dan Keterangan Media) wajib diisi.', 'error');
    return;
  }

  const objectives = document.getElementById('mat-edit-objectives').value
    .split('\n').map(s => s.trim()).filter(Boolean);
  if (objectives.length === 0) {
    showToast('Isi minimal 1 Tujuan Pembelajaran (sama seperti materi sebelumnya).', 'error');
    return;
  }

  const rawFormulas = document.getElementById('mat-edit-formulas').value
    .split('\n').map(s => s.trim()).filter(Boolean);
  if (rawFormulas.length === 0) {
    showToast('Isi minimal 1 Rumus & Satuan SI dengan format: Nama | Rumus | Keterangan.', 'error');
    return;
  }
  const formulas = [];
  for (const line of rawFormulas) {
    const parts = line.split('|').map(p => p.trim());
    if (parts.length < 3 || !parts[0] || !parts[1] || !parts[2]) {
      showToast('Setiap baris Rumus harus memakai format lengkap: Nama | Rumus | Keterangan.', 'error');
      return;
    }
    formulas.push({ name: parts[0], eq: parts[1], desc: parts[2] });
  }

  const rawComparison = document.getElementById('mat-edit-comparison').value
    .split('\n').map(s => s.trim()).filter(Boolean);
  if (rawComparison.length === 0) {
    showToast('Isi minimal 1 baris Tabel Perbandingan Konsep: Aspek | Kolom 1 | Kolom 2.', 'error');
    return;
  }
  const comparisonTable = [];
  for (const line of rawComparison) {
    const parts = line.split('|').map(p => p.trim());
    if (parts.length < 3 || !parts[0] || !parts[1] || !parts[2]) {
      showToast('Setiap baris Tabel Perbandingan harus memakai format: Aspek | Kolom 1 | Kolom 2.', 'error');
      return;
    }
    comparisonTable.push({ aspect: parts[0], col1: parts[1], col2: parts[2] });
  }

  const presetMode = document.getElementById('mat-edit-preset-mode').value || 'glb';
  let presetParams;
  if (presetMode === 'glb') {
    const x0 = parseFloat(document.getElementById('mat-preset-glb-x0').value);
    const v = parseFloat(document.getElementById('mat-preset-glb-v').value);
    const t = parseFloat(document.getElementById('mat-preset-glb-t').value);
    if ([x0, v, t].some(n => isNaN(n)) || t <= 0) {
      showToast('Parameter preset simulasi GLB harus valid (t > 0).', 'error');
      return;
    }
    presetParams = { x0, v, t };
  } else if (presetMode === 'glbb') {
    const x0 = parseFloat(document.getElementById('mat-preset-glbb-x0').value);
    const v0 = parseFloat(document.getElementById('mat-preset-glbb-v0').value);
    const a = parseFloat(document.getElementById('mat-preset-glbb-a').value);
    const t = parseFloat(document.getElementById('mat-preset-glbb-t').value);
    const brake = document.getElementById('mat-preset-glbb-brake').checked;
    if ([x0, v0, a, t].some(n => isNaN(n)) || t <= 0) {
      showToast('Parameter preset simulasi GLBB harus valid (t > 0).', 'error');
      return;
    }
    presetParams = { x0, v0, a, t, brake };
  } else {
    const v0 = parseFloat(document.getElementById('mat-preset-para-v0').value);
    const angle = parseFloat(document.getElementById('mat-preset-para-angle').value);
    const h0 = parseFloat(document.getElementById('mat-preset-para-h0').value);
    const g = parseFloat(document.getElementById('mat-preset-para-g').value);
    if ([v0, angle, h0, g].some(n => isNaN(n)) || g <= 0) {
      showToast('Parameter preset simulasi Parabola harus valid (g > 0).', 'error');
      return;
    }
    presetParams = { v0, angle, h0, g };
  }

  const id = existingId || (`topik_${Date.now()}`);
  const prev = MATERIALS_DATA[id];
  const prevMedia = prev && prev.media ? prev.media : { videoUrl: '', videoName: '' };
  const resolvedVideoUrl = mediaUrlInput || (prevMedia.videoUrl && prevMedia.videoUrl.startsWith('idb:') ? prevMedia.videoUrl : '');
  const resolvedVideoName = mediaUrlInput
    ? (mediaUrlInput.split('/').pop().split('?')[0] || 'video.mp4')
    : (prevMedia.videoName || '');

  MATERIALS_DATA[id] = {
    id,
    tabLabel,
    homeBadge,
    accent,
    badge,
    title,
    shortSummary,
    objectives,
    conceptText,
    comparisonTable,
    formulas,
    media: {
      caption: mediaCaption,
      videoUrl: resolvedVideoUrl,
      videoName: resolvedVideoName
    },
    mediaCaption,
    preset: { mode: presetMode, params: presetParams }
  };

  const targetClassId = document.getElementById('mat-edit-target-class')
    ? document.getElementById('mat-edit-target-class').value
    : '';
  const targetClass = targetClassId && typeof getClassById === 'function'
    ? getClassById(targetClassId)
    : null;
  if (targetClassId && !targetClass) {
    showToast('Kelas tujuan sudah tidak tersedia. Perbarui pilihan kelas, lalu coba lagi.', 'error');
    return;
  }

  if (saveMaterialsData()) {
    let linkedToClass = false;
    if (targetClass) {
      const previousMaterialIds = Array.isArray(targetClass.materialIds) ? [...targetClass.materialIds] : [];
      if (!previousMaterialIds.includes(id)) {
        targetClass.materialIds = [...previousMaterialIds, id];
        if (saveClassesDB()) {
          linkedToClass = true;
        } else {
          targetClass.materialIds = previousMaterialIds;
          showToast('Materi tersimpan, tetapi gagal menautkannya ke kelas.', 'error');
        }
      } else {
        linkedToClass = true;
      }
    }
    if (typeof logSystemActivity === 'function') {
      logSystemActivity(
        'MATERI',
        existingId ? 'Memperbarui Materi' : 'Menerbitkan Materi Baru',
        `Materi "${title}" (${presetMode.toUpperCase()}) ${existingId ? 'diperbarui' : 'diterbitkan'} oleh guru.${linkedToClass ? ' Ditautkan ke kelas.' : ''}`
      );
    }
    closeMaterialEditor();
    renderHomeTopics();
    renderMaterialTabs();
    selectMaterialTopic(id);
    renderTeacherMaterials();
    if (activeTeacherTab === 'kelas' && typeof renderTeacherClasses === 'function') renderTeacherClasses();
    updateAllProgressUI();
    if (!targetClass || linkedToClass) {
      showToast(existingId ? 'Perubahan materi berhasil disimpan.' : 'Materi baru berhasil diterbitkan!', 'success');
    }
  }
}

function deleteMaterialTopic(topicId) {
  if (!isTeacher() || !MATERIALS_DATA[topicId]) return;
  const title = MATERIALS_DATA[topicId].title;
  openConfirmModal(
    'Hapus Topik Materi',
    `Apakah Anda yakin ingin menghapus materi "${title}"? Materi akan hilang dari menu belajar siswa.`,
    () => {
      delete MATERIALS_DATA[topicId];
      saveMaterialsData();
      if (typeof logSystemActivity === 'function') {
        logSystemActivity('MATERI', 'Menghapus Materi', `Materi "${title}" dihapus oleh guru.`);
      }
      const remaining = Object.keys(MATERIALS_DATA);
      if (activeMaterialId === topicId) {
        activeMaterialId = remaining[0] || '';
      }
      renderHomeTopics();
      renderMaterialTabs();
      if (activeMaterialId) {
        selectMaterialTopic(activeMaterialId);
      } else {
        renderEmptyMaterialState();
      }
      renderTeacherMaterials();
      updateAllProgressUI();
      showToast(`Materi "${title}" berhasil dihapus.`, 'info');
    }
  );
}

function resetDefaultMaterials() {
  if (!isTeacher()) return;
  openConfirmModal(
    'Pulihkan Materi Default',
    'Kembalikan semua materi beserta media ilustrasinya ke setelan bawaan awal?',
    () => {
      MATERIALS_DATA = JSON.parse(JSON.stringify(DEFAULT_MATERIALS_DATA));
      saveMaterialsData();
      activeMaterialId = 'glb';
      renderHomeTopics();
      renderMaterialTabs();
      selectMaterialTopic('glb');
      renderTeacherMaterials();
      updateAllProgressUI();
      showToast('Materi bawaan berhasil dipulihkan.', 'success');
    }
  );
}

/* --- Penyimpanan Video MP4 (IndexedDB + fallback memori sesi) --- */
const VIDEO_IDB_NAME = 'fisikalab_media_db_v1';
const VIDEO_IDB_STORE = 'videos';
const sessionVideoBlobMap = {};
let pendingVideoFile = null;
let pendingVideoCleared = false;

function openMediaIDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(VIDEO_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(VIDEO_IDB_STORE)) {
        db.createObjectStore(VIDEO_IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveVideoBlobToIDB(key, blob) {
  sessionVideoBlobMap[key] = blob;
  try {
    const db = await openMediaIDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(VIDEO_IDB_STORE, 'readwrite');
      tx.objectStore(VIDEO_IDB_STORE).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn('IndexedDB tidak tersedia, video disimpan di memori sesi:', e);
  }
}

async function getVideoBlobFromIDB(key) {
  if (sessionVideoBlobMap[key]) return sessionVideoBlobMap[key];
  try {
    const db = await openMediaIDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(VIDEO_IDB_STORE, 'readonly');
      const req = tx.objectStore(VIDEO_IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    return null;
  }
}

async function deleteVideoBlobFromIDB(key) {
  delete sessionVideoBlobMap[key];
  try {
    const db = await openMediaIDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(VIDEO_IDB_STORE, 'readwrite');
      tx.objectStore(VIDEO_IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    // Abaikan jika IndexedDB tidak tersedia
  }
}

/* --- Editor Media Ilustrasi & Narasi Video (MP4) --- */
function openMediaEditor(topicId) {
  if (!isTeacher() || !MATERIALS_DATA[topicId]) return;
  const mat = MATERIALS_DATA[topicId];
  const media = mat.media || { caption: '', videoUrl: '', videoName: '' };

  pendingVideoFile = null;
  pendingVideoCleared = false;

  document.getElementById('media-editor-topic-title').textContent = mat.title;
  document.getElementById('media-edit-topic-id').value = topicId;
  document.getElementById('media-edit-caption').value = media.caption || '';

  const urlInput = document.getElementById('media-edit-video-url');
  const statusEl = document.getElementById('media-edit-video-status');
  document.getElementById('media-edit-video-file').value = '';

  if (media.videoUrl && media.videoUrl.startsWith('idb:')) {
    urlInput.value = '';
    statusEl.textContent = `Video lokal tersimpan: ${media.videoName || 'video.mp4'}. Unggah file baru atau masukkan URL untuk menggantinya.`;
  } else if (media.videoUrl) {
    urlInput.value = media.videoUrl;
    statusEl.textContent = `Menggunakan URL video: ${media.videoUrl}`;
  } else {
    urlInput.value = '';
    statusEl.textContent = 'Pilih file video (.mp4) dari perangkat Anda atau masukkan URL video langsung.';
  }

  document.getElementById('modal-media-editor').classList.remove('hidden');
}

function closeMediaEditor() {
  pendingVideoFile = null;
  pendingVideoCleared = false;
  document.getElementById('modal-media-editor').classList.add('hidden');
}

function handleVideoFileSelect(inputEl) {
  const file = inputEl.files && inputEl.files[0];
  if (!file) return;
  pendingVideoFile = file;
  pendingVideoCleared = false;
  document.getElementById('media-edit-video-url').value = '';
  const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
  document.getElementById('media-edit-video-status').textContent = `File video siap disimpan: ${file.name} (${sizeMb} MB)`;
}

function clearSelectedVideoInModal() {
  pendingVideoFile = null;
  pendingVideoCleared = true;
  document.getElementById('media-edit-video-url').value = '';
  document.getElementById('media-edit-video-file').value = '';
  document.getElementById('media-edit-video-status').textContent = 'Video dikosongkan. Klik Simpan untuk menerapkan.';
}

async function saveMediaForm(event) {
  event.preventDefault();
  if (!isTeacher()) return;

  const topicId = document.getElementById('media-edit-topic-id').value;
  const mat = MATERIALS_DATA[topicId];
  if (!mat) return;

  const caption = document.getElementById('media-edit-caption').value.trim() || `Media Video: ${mat.title}`;
  const typedUrl = document.getElementById('media-edit-video-url').value.trim();
  const prevMedia = mat.media || {};
  const idbKey = `video_${topicId}`;

  let videoUrl = '';
  let videoName = '';

  if (pendingVideoFile) {
    await saveVideoBlobToIDB(idbKey, pendingVideoFile);
    videoUrl = `idb:${idbKey}`;
    videoName = pendingVideoFile.name;
  } else if (typedUrl) {
    if (prevMedia.videoUrl && prevMedia.videoUrl.startsWith('idb:')) {
      await deleteVideoBlobFromIDB(prevMedia.videoUrl.slice(4));
    }
    videoUrl = typedUrl;
    videoName = typedUrl.split('/').pop().split('?')[0] || 'video.mp4';
  } else if (!pendingVideoCleared && prevMedia.videoUrl && prevMedia.videoUrl.startsWith('idb:')) {
    videoUrl = prevMedia.videoUrl;
    videoName = prevMedia.videoName || 'video.mp4';
  } else if (prevMedia.videoUrl && prevMedia.videoUrl.startsWith('idb:')) {
    await deleteVideoBlobFromIDB(prevMedia.videoUrl.slice(4));
  }

  mat.media = { caption, videoUrl, videoName };
  mat.mediaCaption = caption;

  if (saveMaterialsData()) {
    if (typeof logSystemActivity === 'function') {
      logSystemActivity('MATERI', 'Mengatur Media Video', `Media video untuk materi "${mat.title}" diperbarui.`);
    }
    closeMediaEditor();
    if (activeMaterialId === topicId) selectMaterialTopic(topicId);
    renderTeacherMaterials();
    showToast('Media Ilustrasi & Narasi Video berhasil diperbarui.', 'success');
  }
}

function removeMaterialMedia(topicId) {
  if (!isTeacher() || !MATERIALS_DATA[topicId]) return;
  const mat = MATERIALS_DATA[topicId];
  openConfirmModal(
    'Hapus Media Ilustrasi & Narasi Video',
    `Hapus kotak Media Ilustrasi & Narasi Video dari materi "${mat.title}"?`,
    () => {
      if (mat.media && mat.media.videoUrl && mat.media.videoUrl.startsWith('idb:')) {
        deleteVideoBlobFromIDB(mat.media.videoUrl.slice(4));
      }
      mat.media = null;
      mat.mediaCaption = '';
      saveMaterialsData();
      if (typeof logSystemActivity === 'function') {
        logSystemActivity('MATERI', 'Menghapus Media Video', `Media video pada materi "${mat.title}" dihapus.`);
      }
      stopMediaPlayback();
      if (activeMaterialId === topicId) selectMaterialTopic(topicId);
      renderTeacherMaterials();
      showToast('Media Ilustrasi & Narasi Video berhasil dihapus dari materi.', 'info');
    }
  );
}

/* ------------------------------------------------------------------------
   FITUR GURU 3: PENGATURAN KUIS (TAMBAH, UBAH, KURANGI SOAL)
   ------------------------------------------------------------------------ */
function renderTeacherQuiz() {
  const container = document.getElementById('guru-quiz-list');
  const countBadge = document.getElementById('guru-quiz-count-badge');
  const pgCount = QUIZ_QUESTIONS.filter(q => q.type === 'pg').length;
  const numCount = QUIZ_QUESTIONS.length - pgCount;
  if (countBadge) {
    countBadge.textContent = `${QUIZ_QUESTIONS.length} Soal (${pgCount} PG • ${numCount} Isian Angka)`;
  }

  if (QUIZ_QUESTIONS.length === 0) {
    container.innerHTML = `
      <div class="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-3">
        <p class="text-sm font-semibold text-slate-700">Belum ada soal pada kuis.</p>
        <div class="flex justify-center gap-2">
          <button onclick="openQuizEditor(null)" class="px-4 py-2 rounded-xl bg-academic-800 text-white text-xs font-semibold">+ Tambah Soal Baru</button>
          <button onclick="resetDefaultQuiz()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold">Pulihkan Soal Default</button>
        </div>
      </div>
    `;
    return;
  }

  const letters = ['A', 'B', 'C', 'D'];
  container.innerHTML = QUIZ_QUESTIONS.map((q, idx) => {
    const keyLabel = q.type === 'pg'
      ? `Kunci: ${letters[q.correctIndex]} (${escapeHtml(q.options[q.correctIndex] || '-')})`
      : `Kunci: ${q.correctValue} ${escapeHtml(q.unit || '')} (±${q.tolerancePercent || 1}%)`;

    return `
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-mono text-xs font-bold">SOAL #${idx + 1}</span>
            <span class="px-2.5 py-1 rounded-lg text-xs font-semibold ${q.type === 'pg' ? 'bg-academic-50 text-academic-800' : 'bg-science-50 text-science-700'}">
              ${q.type === 'pg' ? 'Pilihan Ganda' : 'Isian Angka (SI)'}
            </span>
            <span class="text-xs font-mono font-semibold text-science-700">${keyLabel}</span>
          </div>
          <div class="flex items-center gap-2">
            <button onclick="openQuizEditor('${escapeHtml(q.id)}')" class="px-3 py-1.5 rounded-lg bg-academic-800 hover:bg-academic-900 text-white text-xs font-semibold transition">
              Ubah Soal
            </button>
            <button onclick="deleteQuizQuestion('${escapeHtml(q.id)}')" class="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition">
              Hapus
            </button>
          </div>
        </div>
        <p class="text-sm font-semibold text-slate-900">${escapeHtml(q.question)}</p>
        ${q.type === 'pg' ? `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600">
            ${q.options.map((opt, oIdx) => `
              <div class="px-3 py-1.5 rounded-lg border ${oIdx === q.correctIndex ? 'bg-science-50 border-science-200 font-semibold text-science-800' : 'bg-slate-50 border-slate-200'}">
                <span class="font-mono font-bold mr-1">${letters[oIdx]}.</span> ${escapeHtml(opt)}
              </div>
            `).join('')}
          </div>
        ` : ''}
        <p class="text-xs text-slate-500"><strong>Pembahasan:</strong> ${escapeHtml(q.explanation)}</p>
      </div>
    `;
  }).join('');
}

function toggleQuizEditorTypeFields() {
  const type = document.getElementById('quiz-edit-type').value;
  document.getElementById('quiz-editor-pg-fields').classList.toggle('hidden', type !== 'pg');
  document.getElementById('quiz-editor-num-fields').classList.toggle('hidden', type !== 'numeric');
}

function openQuizEditor(qId) {
  if (!isTeacher()) return;
  const existing = qId ? QUIZ_QUESTIONS.find(q => q.id === qId) : null;
  document.getElementById('quiz-editor-heading').textContent = existing ? 'Ubah Soal Kuis' : 'Tambah Soal Kuis Baru';
  document.getElementById('quiz-edit-id').value = existing ? existing.id : '';
  document.getElementById('quiz-edit-type').value = existing ? existing.type : 'pg';
  document.getElementById('quiz-edit-question').value = existing ? existing.question : '';
  document.getElementById('quiz-edit-explanation').value = existing ? existing.explanation : '';

  if (existing && existing.type === 'pg') {
    document.getElementById('quiz-edit-opt-0').value = existing.options[0] || '';
    document.getElementById('quiz-edit-opt-1').value = existing.options[1] || '';
    document.getElementById('quiz-edit-opt-2').value = existing.options[2] || '';
    document.getElementById('quiz-edit-opt-3').value = existing.options[3] || '';
    document.getElementById('quiz-edit-correct-idx').value = String(existing.correctIndex ?? 0);
  } else {
    document.getElementById('quiz-edit-opt-0').value = '';
    document.getElementById('quiz-edit-opt-1').value = '';
    document.getElementById('quiz-edit-opt-2').value = '';
    document.getElementById('quiz-edit-opt-3').value = '';
    document.getElementById('quiz-edit-correct-idx').value = '0';
  }

  if (existing && existing.type === 'numeric') {
    document.getElementById('quiz-edit-num-val').value = existing.correctValue ?? '';
    document.getElementById('quiz-edit-num-unit').value = existing.unit || 'meter';
    document.getElementById('quiz-edit-num-tol').value = existing.tolerancePercent ?? 1;
  } else {
    document.getElementById('quiz-edit-num-val').value = '';
    document.getElementById('quiz-edit-num-unit').value = 'meter';
    document.getElementById('quiz-edit-num-tol').value = '1';
  }

  toggleQuizEditorTypeFields();
  document.getElementById('modal-quiz-editor').classList.remove('hidden');
}

function closeQuizEditor() {
  document.getElementById('modal-quiz-editor').classList.add('hidden');
}

function saveQuizQuestionForm(event) {
  event.preventDefault();
  if (!isTeacher()) return;

  const existingId = document.getElementById('quiz-edit-id').value.trim();
  const type = document.getElementById('quiz-edit-type').value;
  const question = document.getElementById('quiz-edit-question').value.trim();
  const explanation = document.getElementById('quiz-edit-explanation').value.trim();

  if (!question) {
    showToast('Teks pertanyaan wajib diisi.', 'error');
    return;
  }

  let newItem;
  if (type === 'pg') {
    const options = [
      document.getElementById('quiz-edit-opt-0').value.trim(),
      document.getElementById('quiz-edit-opt-1').value.trim(),
      document.getElementById('quiz-edit-opt-2').value.trim(),
      document.getElementById('quiz-edit-opt-3').value.trim()
    ];
    if (options.some(o => !o)) {
      showToast('Keempat pilihan jawaban (A, B, C, D) wajib diisi.', 'error');
      return;
    }
    const correctIndex = parseInt(document.getElementById('quiz-edit-correct-idx').value, 10) || 0;
    newItem = {
      id: existingId || `q_${Date.now()}`,
      type: 'pg',
      question,
      options,
      correctIndex,
      explanation: explanation || 'Lihat kembali konsep materi terkait.'
    };
  } else {
    const rawVal = document.getElementById('quiz-edit-num-val').value.trim().replace(',', '.');
    const correctValue = parseFloat(rawVal);
    if (isNaN(correctValue)) {
      showToast('Jawaban angka yang benar harus berupa bilangan valid.', 'error');
      return;
    }
    const unit = document.getElementById('quiz-edit-num-unit').value.trim() || 'm';
    const tolerancePercent = Math.max(0, parseFloat(document.getElementById('quiz-edit-num-tol').value) || 1);
    newItem = {
      id: existingId || `q_${Date.now()}`,
      type: 'numeric',
      question,
      correctValue,
      tolerancePercent,
      unit,
      explanation: explanation || `Jawaban benar adalah ${correctValue} ${unit}.`
    };
  }

  if (existingId) {
    const idx = QUIZ_QUESTIONS.findIndex(q => q.id === existingId);
    if (idx !== -1) QUIZ_QUESTIONS[idx] = newItem;
  } else {
    QUIZ_QUESTIONS.push(newItem);
  }

  if (saveQuizQuestions()) {
    if (typeof logSystemActivity === 'function') {
      logSystemActivity('KUIS', existingId ? 'Mengubah Soal Kuis' : 'Menambah Soal Kuis', `Soal kuis (${type.toUpperCase()}) "${question.slice(0, 60)}" disimpan.`);
    }
    closeQuizEditor();
    renderTeacherQuiz();
    updateQuizIntroUI();
    showToast(existingId ? 'Soal kuis berhasil diperbarui.' : 'Soal kuis baru berhasil ditambahkan.', 'success');
  }
}

function deleteQuizQuestion(qId) {
  if (!isTeacher()) return;
  openConfirmModal(
    'Hapus Soal Kuis',
    'Apakah Anda yakin ingin mengurangi/menghapus soal ini dari kuis?',
    () => {
      QUIZ_QUESTIONS = QUIZ_QUESTIONS.filter(q => q.id !== qId);
      saveQuizQuestions();
      if (typeof logSystemActivity === 'function') {
        logSystemActivity('KUIS', 'Menghapus Soal Kuis', `Satu soal kuis (${qId}) dihapus oleh guru.`);
      }
      renderTeacherQuiz();
      updateQuizIntroUI();
      showToast('Soal berhasil dihapus dari daftar kuis.', 'info');
    }
  );
}

function resetDefaultQuiz() {
  if (!isTeacher()) return;
  openConfirmModal(
    'Pulihkan Soal Default',
    'Kembalikan bank soal kuis ke 6 soal bawaan awal?',
    () => {
      QUIZ_QUESTIONS = JSON.parse(JSON.stringify(DEFAULT_QUIZ_QUESTIONS));
      saveQuizQuestions();
      renderTeacherQuiz();
      updateQuizIntroUI();
      showToast('Bank soal kuis bawaan berhasil dipulihkan.', 'success');
    }
  );
}
