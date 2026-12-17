/* ========================================================================
   PANEL OTORITAS ADMIN: MANAJEMEN AKUN & PEMANTAUAN LOG AKTIVITAS SISTEM
   ======================================================================== */

const ACCOUNTS_STORAGE_KEY = 'fisikalab_accounts_v1';
const ACTIVITY_LOGS_KEY = 'fisikalab_activity_logs_v1';

let accountsDB = [];
let activityLogs = [];
let activeAdminTab = 'accounts';

function isAdmin() {
  return Boolean(currentUser && currentUser.role === 'admin');
}

function isStudent() {
  return Boolean(currentUser && currentUser.role === 'student');
}

function isGuest() {
  return Boolean(currentUser && currentUser.role === 'guest');
}

/* ------------------------------------------------------------------------
   PENYIMPANAN AKUN PENGGUNA (LOCALSTORAGE)
   ------------------------------------------------------------------------ */
function loadAccountsDB() {
  try {
    const saved = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        accountsDB = parsed.map(acc => ({
          ...acc,
          active: acc.active !== false
        }));
        const defaultAdmin = DEFAULT_ACCOUNTS.find(acc => acc.role === 'admin');
        if (defaultAdmin && !accountsDB.some(acc => acc.role === 'admin')) {
          accountsDB.push({ ...defaultAdmin });
          saveAccountsDB();
        }
        DEMO_ACCOUNTS = accountsDB;
        return;
      }
    }
  } catch (e) {
    console.warn('Gagal memuat daftar akun:', e);
  }
  accountsDB = JSON.parse(JSON.stringify(DEFAULT_ACCOUNTS));
  DEMO_ACCOUNTS = accountsDB;
  saveAccountsDB();
}

function saveAccountsDB() {
  try {
    DEMO_ACCOUNTS = accountsDB;
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accountsDB));
    return true;
  } catch (e) {
    console.warn('Gagal menyimpan daftar akun:', e);
    return false;
  }
}

function findAccountByUsername(username) {
  const target = String(username || '').trim().toLowerCase();
  return accountsDB.find(acc => acc.username.toLowerCase() === target) || null;
}

function findAccountById(id) {
  return accountsDB.find(acc => acc.id === id) || null;
}

/* ------------------------------------------------------------------------
   LOG AKTIVITAS SISTEM (LOCALSTORAGE)
   ------------------------------------------------------------------------ */
function loadActivityLogs() {
  try {
    const saved = localStorage.getItem(ACTIVITY_LOGS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        activityLogs = parsed;
        return;
      }
    }
  } catch (e) {
    console.warn('Gagal memuat log aktivitas:', e);
  }
  activityLogs = JSON.parse(JSON.stringify(DEFAULT_ACTIVITY_LOGS));
  saveActivityLogs();
}

function saveActivityLogs() {
  try {
    localStorage.setItem(ACTIVITY_LOGS_KEY, JSON.stringify(activityLogs.slice(0, 200)));
  } catch (e) {
    console.warn('Gagal menyimpan log aktivitas:', e);
  }
}

function logSystemActivity(category, action, detail, actorOverride = null) {
  const actorUser = actorOverride || currentUser;
  const actorLabel = actorUser
    ? `${actorUser.name} (${actorUser.username || actorUser.role})`
    : 'Pengunjung (Belum Masuk)';
  const actorRole = actorUser ? actorUser.role : 'guest';
  const nowStr = new Date().toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  const entry = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowStr,
    category: category || 'SYSTEM',
    actor: actorLabel,
    role: actorRole,
    action: action || '-',
    detail: detail || '-'
  };

  activityLogs.unshift(entry);
  if (activityLogs.length > 200) {
    activityLogs = activityLogs.slice(0, 200);
  }
  saveActivityLogs();

  if (currentPage === 'admin' && isAdmin() && activeAdminTab === 'logs') {
    renderAdminLogs();
  }
}

/* ------------------------------------------------------------------------
   PANEL ADMIN: NAVIGASI TAB & RENDER DASHBOARD
   ------------------------------------------------------------------------ */
function switchAdminTab(tabName) {
  activeAdminTab = tabName;
  ['accounts', 'logs'].forEach(t => {
    const btn = document.getElementById(`admin-tab-btn-${t}`);
    const panel = document.getElementById(`admin-panel-${t}`);
    if (!btn || !panel) return;
    if (t === tabName) {
      btn.className = 'px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-white text-academic-800 shadow-sm transition';
      panel.classList.remove('hidden');
    } else {
      btn.className = 'px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 transition';
      panel.classList.add('hidden');
    }
  });
  renderAdminDashboard();
}

function renderAdminDashboard() {
  if (!isAdmin()) return;
  if (activeAdminTab === 'accounts') {
    renderAdminAccounts();
  } else {
    renderAdminLogs();
  }
}

/* ------------------------------------------------------------------------
   ADMIN FITUR 1: KELOLA SELURUH AKUN (GURU, SISWA, NONAKTIFKAN)
   ------------------------------------------------------------------------ */
function renderAdminAccounts() {
  const searchEl = document.getElementById('admin-account-search');
  const roleFilterEl = document.getElementById('admin-account-role-filter');
  const statusFilterEl = document.getElementById('admin-account-status-filter');

  const query = searchEl ? searchEl.value.trim().toLowerCase() : '';
  const roleFilter = roleFilterEl ? roleFilterEl.value : 'all';
  const statusFilter = statusFilterEl ? statusFilterEl.value : 'all';

  const total = accountsDB.length;
  const activeCount = accountsDB.filter(a => a.active !== false).length;
  const inactiveCount = total - activeCount;
  const teacherCount = accountsDB.filter(a => a.role === 'teacher').length;
  const studentCount = accountsDB.filter(a => a.role === 'student').length;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setTxt('admin-stat-total-accounts', total);
  setTxt('admin-stat-active-accounts', activeCount);
  setTxt('admin-stat-inactive-accounts', inactiveCount);
  setTxt('admin-stat-role-breakdown', `${teacherCount} Guru • ${studentCount} Siswa`);

  const filtered = accountsDB.filter(acc => {
    const matchQuery = !query
      || acc.name.toLowerCase().includes(query)
      || acc.username.toLowerCase().includes(query)
      || (acc.className || '').toLowerCase().includes(query);
    const matchRole = roleFilter === 'all' || acc.role === roleFilter;
    const isActive = acc.active !== false;
    const matchStatus = statusFilter === 'all'
      || (statusFilter === 'active' && isActive)
      || (statusFilter === 'inactive' && !isActive);
    return matchQuery && matchRole && matchStatus;
  });

  const tbody = document.getElementById('admin-accounts-table-body');
  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-slate-400">Tidak ada akun yang cocok dengan filter pencarian.</td></tr>`;
    return;
  }

  const roleBadgeMap = {
    admin: '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-900 text-white">ADMIN</span>',
    teacher: '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amberAccent-50 text-amberAccent-700 border border-amber-200">GURU</span>',
    student: '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-academic-50 text-academic-800 border border-academic-100">SISWA</span>'
  };

  tbody.innerHTML = filtered.map(acc => {
    const isActive = acc.active !== false;
    const isSelf = currentUser && currentUser.id === acc.id;
    const statusBadge = isActive
      ? '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-science-50 text-science-700 border border-emerald-200">Aktif</span>'
      : '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">Nonaktif</span>';

    return `
      <tr class="hover:bg-slate-50 ${isActive ? '' : 'opacity-75 bg-red-50/20'}">
        <td class="p-3.5">
          <div class="font-bold text-slate-900">${escapeHtml(acc.name)} ${isSelf ? '<span class="text-[10px] font-mono text-academic-800">(Anda)</span>' : ''}</div>
          <div class="text-xs font-mono text-slate-500">@${escapeHtml(acc.username)}</div>
        </td>
        <td class="p-3.5">${roleBadgeMap[acc.role] || escapeHtml(acc.role)}</td>
        <td class="p-3.5 text-xs text-slate-600">${escapeHtml(acc.className || '-')}</td>
        <td class="p-3.5">${statusBadge}</td>
        <td class="p-3.5 text-right">
          <div class="inline-flex items-center gap-2">
            ${isSelf ? `
              <span class="text-[11px] text-slate-400 italic">Sesi aktif saat ini</span>
            ` : `
              <button onclick="toggleAccountActiveStatus('${escapeHtml(acc.id)}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold transition ${isActive ? 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200' : 'bg-science-600 hover:bg-science-700 text-white'}">
                ${isActive ? 'Nonaktifkan' : 'Aktifkan'}
              </button>
            `}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openAccountCreatorModal() {
  if (!isAdmin()) return;
  document.getElementById('admin-acc-role').value = 'student';
  document.getElementById('admin-acc-name').value = '';
  document.getElementById('admin-acc-username').value = '';
  document.getElementById('admin-acc-password').value = '';
  document.getElementById('admin-acc-classname').value = '';
  updateAdminAccountClassPlaceholder();
  document.getElementById('modal-admin-account').classList.remove('hidden');
}

function closeAccountCreatorModal() {
  document.getElementById('modal-admin-account').classList.add('hidden');
}

function updateAdminAccountClassPlaceholder() {
  const role = document.getElementById('admin-acc-role').value;
  const label = document.getElementById('admin-acc-classname-label');
  const input = document.getElementById('admin-acc-classname');
  if (role === 'teacher') {
    label.textContent = 'Bidang / Keterangan Guru *';
    input.placeholder = 'Mis. Guru Fisika XI';
  } else {
    label.textContent = 'Kelas Asal Siswa *';
    input.placeholder = 'Mis. X IPA 1';
  }
}

function saveNewAccountForm(event) {
  event.preventDefault();
  if (!isAdmin()) return;

  const role = document.getElementById('admin-acc-role').value;
  const name = document.getElementById('admin-acc-name').value.trim();
  const username = document.getElementById('admin-acc-username').value.trim().toLowerCase();
  const password = document.getElementById('admin-acc-password').value;
  const className = document.getElementById('admin-acc-classname').value.trim();

  if (!name || !username || !password || !className) {
    showToast('Semua kolom pembuatan akun wajib diisi.', 'error');
    return;
  }
  if (!['teacher', 'student'].includes(role)) {
    showToast('Admin hanya dapat membuat akun Guru atau Siswa.', 'error');
    return;
  }
  if (!/^[a-z0-9_.-]{3,24}$/.test(username)) {
    showToast('Username harus 3-24 karakter huruf kecil, angka, titik, atau garis bawah tanpa spasi.', 'error');
    return;
  }
  if (findAccountByUsername(username) || username === 'tamu' || username === 'guest') {
    showToast(`Username "${username}" sudah terdaftar. Gunakan username lain.`, 'error');
    return;
  }

  const id = `${role === 'teacher' ? 'guru' : 'siswa'}_${Date.now()}`;
  const newAcc = {
    id,
    username,
    password,
    role,
    name,
    className,
    label: role === 'teacher' ? 'Akun Guru' : 'Akun Siswa',
    active: true
  };

  accountsDB.push(newAcc);
  if (!saveAccountsDB()) {
    accountsDB.pop();
    DEMO_ACCOUNTS = accountsDB;
    showToast('Akun tidak dapat disimpan. Periksa ruang penyimpanan browser.', 'error');
    return;
  }

  if (role === 'student' && !studentsDB[id]) {
    studentsDB[id] = {
      id,
      username,
      name,
      className,
      completedMaterials: [],
      quizHistory: [],
      classExerciseHistory: {}
    };
    saveStudentsDB();
  }

  logSystemActivity(
    'ADMIN',
    'Membuat Akun Baru',
    `Admin membuat akun ${role === 'teacher' ? 'Guru' : 'Siswa'} "${name}" (@${username}, ${className}).`
  );

  closeAccountCreatorModal();
  renderAdminAccounts();
  if (typeof renderLoginDemoAccountsGrid === 'function') renderLoginDemoAccountsGrid();
  showToast(`Akun ${role === 'teacher' ? 'Guru' : 'Siswa'} @${username} berhasil dibuat.`, 'success');
}

function toggleAccountActiveStatus(accountId) {
  if (!isAdmin()) return;
  const acc = findAccountById(accountId);
  if (!acc) return;
  if (currentUser && currentUser.id === acc.id) {
    showToast('Tidak dapat menonaktifkan akun Admin yang sedang digunakan.', 'error');
    return;
  }

  const currentlyActive = acc.active !== false;
  const actionLabel = currentlyActive ? 'Nonaktifkan' : 'Aktifkan';

  openConfirmModal(
    `${actionLabel} Akun Pengguna`,
    `Apakah Anda yakin ingin ${currentlyActive ? 'menonaktifkan' : 'mengaktifkan kembali'} akun "${acc.name}" (@${acc.username})?`,
    () => {
      acc.active = !currentlyActive;
      if (!saveAccountsDB()) {
        acc.active = currentlyActive;
        DEMO_ACCOUNTS = accountsDB;
        showToast('Perubahan status akun gagal disimpan.', 'error');
        return;
      }
      logSystemActivity(
        'ADMIN',
        currentlyActive ? 'Menonaktifkan Akun' : 'Mengaktifkan Akun',
        `Status akun ${acc.name} (@${acc.username}, peran: ${acc.role}) diubah menjadi ${acc.active ? 'Aktif' : 'Nonaktif'}.`
      );
      renderAdminAccounts();
      if (typeof renderLoginDemoAccountsGrid === 'function') renderLoginDemoAccountsGrid();
      showToast(`Akun @${acc.username} sekarang berstatus ${acc.active ? 'Aktif' : 'Nonaktif'}.`, acc.active ? 'success' : 'info');
    }
  );
}

/* ------------------------------------------------------------------------
   ADMIN FITUR 2: MEMANTAU LOG AKTIVITAS SISTEM
   ------------------------------------------------------------------------ */
function renderAdminLogs() {
  const searchEl = document.getElementById('admin-log-search');
  const catFilterEl = document.getElementById('admin-log-category-filter');

  const query = searchEl ? searchEl.value.trim().toLowerCase() : '';
  const catFilter = catFilterEl ? catFilterEl.value : 'ALL';

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setTxt('admin-log-stat-total', activityLogs.length);
  setTxt('admin-log-stat-auth', activityLogs.filter(l => l.category === 'AUTH').length);
  setTxt('admin-log-stat-admin', activityLogs.filter(l => l.category === 'ADMIN').length);
  setTxt('admin-log-stat-learning', activityLogs.filter(l => ['KELAS', 'MATERI', 'KUIS'].includes(l.category)).length);

  const filtered = activityLogs.filter(log => {
    const matchCat = catFilter === 'ALL' || log.category === catFilter;
    const matchQuery = !query
      || (log.actor || '').toLowerCase().includes(query)
      || (log.action || '').toLowerCase().includes(query)
      || (log.detail || '').toLowerCase().includes(query);
    return matchCat && matchQuery;
  });

  const tbody = document.getElementById('admin-logs-table-body');
  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="p-6 text-center text-slate-400">Belum ada log aktivitas yang sesuai filter.</td></tr>`;
    return;
  }

  const catStyle = {
    AUTH: 'bg-academic-50 text-academic-800 border-academic-100',
    ADMIN: 'bg-slate-900 text-white border-slate-900',
    KELAS: 'bg-science-50 text-science-700 border-emerald-200',
    MATERI: 'bg-amberAccent-50 text-amberAccent-700 border-amber-200',
    KUIS: 'bg-purple-50 text-purple-700 border-purple-200',
    SYSTEM: 'bg-slate-100 text-slate-700 border-slate-200'
  };

  tbody.innerHTML = filtered.map(log => `
    <tr class="hover:bg-slate-50">
      <td class="p-3.5 whitespace-nowrap font-mono text-[11px] text-slate-500">${escapeHtml(log.timestamp)}</td>
      <td class="p-3.5">
        <span class="px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${catStyle[log.category] || catStyle.SYSTEM}">
          ${escapeHtml(log.category)}
        </span>
      </td>
      <td class="p-3.5">
        <div class="text-xs font-semibold text-slate-900">${escapeHtml(log.action)}</div>
        <div class="text-[11px] text-slate-500">${escapeHtml(log.actor)}</div>
      </td>
      <td class="p-3.5 text-xs text-slate-700 leading-relaxed">${escapeHtml(log.detail)}</td>
    </tr>
  `).join('');
}

function clearActivityLogs() {
  if (!isAdmin()) return;
  openConfirmModal(
    'Bersihkan Log Aktivitas',
    'Hapus seluruh riwayat log aktivitas sistem saat ini? Tindakan pembersihan log tetap akan dicatat sebagai entri baru.',
    () => {
      activityLogs = [];
      saveActivityLogs();
      logSystemActivity('ADMIN', 'Membersihkan Log Sistem', 'Seluruh riwayat log sebelumnya telah dibersihkan oleh Admin.');
      renderAdminLogs();
      showToast('Log aktivitas berhasil dibersihkan.', 'info');
    }
  );
}
