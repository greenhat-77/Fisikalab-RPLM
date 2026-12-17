/* ========================================================================
   MANAJEMEN KELAS, KODE UNIK, & LATIHAN SOAL KHUSUS MATERI KELAS
   ======================================================================== */

const CLASSES_STORAGE_KEY = 'fisikalab_classes_v1';

let classesDB = [];
let activeClassWorkspaceId = null;
let managingExercisesClassId = null;
let classExRunnerState = {
  classId: null,
  active: false,
  submitted: false,
  currentIndex: 0,
  userAnswers: {}
};

/* ------------------------------------------------------------------------
   PENYIMPANAN DATA KELAS (LOCALSTORAGE)
   ------------------------------------------------------------------------ */
function loadClassesDB() {
  try {
    const saved = localStorage.getItem(CLASSES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        classesDB = parsed;
        return;
      }
    }
  } catch (e) {
    console.warn('Gagal memuat data kelas:', e);
  }
  classesDB = JSON.parse(JSON.stringify(DEFAULT_CLASSES_DB));
  saveClassesDB();
}

function saveClassesDB() {
  try {
    localStorage.setItem(CLASSES_STORAGE_KEY, JSON.stringify(classesDB));
    return true;
  } catch (e) {
    console.warn('Gagal menyimpan data kelas:', e);
    showToast('Gagal menyimpan data kelas ke penyimpanan lokal.', 'error');
    return false;
  }
}

function getClassById(classId) {
  return classesDB.find(c => c.id === classId) || null;
}

function canManageClass(cls) {
  return Boolean(isTeacher() && cls && (!cls.teacherId || cls.teacherId === currentUser.id));
}

function getClassExercises(cls) {
  const allowedMaterials = new Set((cls.materialIds || []).filter(id => MATERIALS_DATA[id]));
  return (cls.exercises || []).filter(exercise => allowedMaterials.has(exercise.materialId));
}

function generateUniqueClassCode(prefixHint = 'FSL') {
  const cleanPrefix = String(prefixHint || 'FSL')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4) || 'FSL';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  do {
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    code = `${cleanPrefix}-${suffix}`;
  } while (classesDB.some(c => c.code.toUpperCase() === code));
  return code;
}

function copyTextToClipboard(text, label = 'Kode kelas') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast(`${label} (${text}) disalin ke clipboard!`, 'success');
    }).catch(() => {
      showToast(`${label}: ${text}`, 'info');
    });
  } else {
    showToast(`${label}: ${text}`, 'info');
  }
}

/* ------------------------------------------------------------------------
   PANEL GURU: KELOLA KELAS & KODE UNIK
   ------------------------------------------------------------------------ */
function renderTeacherClasses() {
  const container = document.getElementById('guru-classes-list');
  const countBadge = document.getElementById('guru-class-count-badge');
  const teacherClasses = isTeacher()
    ? classesDB.filter(cls => !cls.teacherId || cls.teacherId === currentUser.id)
    : [];
  if (countBadge) {
    countBadge.textContent = `${teacherClasses.length} Kelas Aktif`;
  }
  if (!container) return;

  if (teacherClasses.length === 0) {
    container.innerHTML = `
      <div class="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-3">
        <p class="text-sm font-semibold text-slate-700">Anda belum memiliki kelas mapel.</p>
        <p class="text-xs text-slate-500">Buat kelas baru beserta kode uniknya untuk siswa dan tambahkan latihan soal khusus materi kelas tersebut.</p>
        <div class="flex justify-center gap-2 pt-2">
          <button onclick="openClassEditor(null)" class="px-4 py-2 rounded-xl bg-academic-800 text-white text-xs font-semibold hover:bg-academic-900">+ Buat Kelas Baru</button>
          ${currentUser && currentUser.id === 'guru' ? '<button onclick="resetDefaultClasses()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50">Pulihkan Kelas Default</button>' : ''}
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = teacherClasses.map(cls => {
    const matNames = (cls.materialIds || [])
      .map(id => MATERIALS_DATA[id] ? MATERIALS_DATA[id].tabLabel || MATERIALS_DATA[id].title : id)
      .filter(Boolean);
    const memberCount = Array.isArray(cls.memberIds) ? cls.memberIds.length : 0;
    const exerciseCount = getClassExercises(cls).length;

    return `
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div class="space-y-2 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-2.5 py-1 rounded-lg bg-academic-50 text-academic-800 font-mono text-xs font-bold border border-academic-100">
                Kode: ${escapeHtml(cls.code)}
              </span>
              <button onclick="copyTextToClipboard('${escapeHtml(cls.code)}', 'Kode kelas')" class="text-[11px] font-semibold text-academic-800 hover:underline">
                Salin Kode
              </button>
              <span class="px-2.5 py-0.5 rounded-full bg-science-50 text-science-700 text-[11px] font-semibold">
                ${memberCount} Siswa Bergabung
              </span>
              <span class="px-2.5 py-0.5 rounded-full bg-amberAccent-50 text-amberAccent-700 text-[11px] font-semibold">
                ${exerciseCount} Latihan Soal
              </span>
            </div>
            <div>
              <h3 class="text-base font-bold text-slate-900">${escapeHtml(cls.name)}</h3>
              <p class="text-xs font-semibold text-academic-800">${escapeHtml(cls.subject)}</p>
            </div>
            <p class="text-xs text-slate-600">${escapeHtml(cls.description || 'Tidak ada deskripsi tambahan.')}</p>
            <div class="flex flex-wrap items-center gap-1.5 pt-1">
              <span class="text-[11px] font-semibold text-slate-500">Materi Kelas:</span>
              ${matNames.length > 0
                ? matNames.map(n => `<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">${escapeHtml(n)}</span>`).join('')
                : '<span class="text-[11px] text-red-600">Belum ada materi dipilih</span>'
              }
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button onclick="openClassExercisesManager('${escapeHtml(cls.id)}')" class="px-3.5 py-2 rounded-xl bg-science-600 hover:bg-science-700 text-white text-xs font-semibold transition">
              Latihan Soal (${exerciseCount})
            </button>
            <button onclick="openClassMembersModal('${escapeHtml(cls.id)}')" class="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition">
              Anggota (${memberCount})
            </button>
            <button onclick="openClassEditor('${escapeHtml(cls.id)}')" class="px-3 py-2 rounded-xl bg-academic-800 hover:bg-academic-900 text-white text-xs font-semibold transition">
              Ubah Kelas
            </button>
            <button onclick="deleteClassItem('${escapeHtml(cls.id)}')" class="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition">
              Hapus
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function openClassEditor(classId) {
  if (!isTeacher()) return;
  const existing = classId ? getClassById(classId) : null;
  if (classId && !canManageClass(existing)) {
    showToast('Anda hanya dapat mengubah kelas yang dibuat oleh akun Anda.', 'error');
    return;
  }

  document.getElementById('class-editor-heading').textContent = existing ? `Ubah Kelas: ${existing.name}` : 'Buat Kelas & Kode Unik Baru';
  document.getElementById('class-edit-id').value = existing ? existing.id : '';
  document.getElementById('class-edit-name').value = existing ? existing.name : '';
  document.getElementById('class-edit-subject').value = existing ? existing.subject : 'Fisika • ';
  document.getElementById('class-edit-code').value = existing ? existing.code : generateUniqueClassCode('FSL');
  document.getElementById('class-edit-desc').value = existing ? (existing.description || '') : '';

  const matContainer = document.getElementById('class-edit-materials-checklist');
  const matKeys = Object.keys(MATERIALS_DATA);
  const selectedIds = existing ? (existing.materialIds || []) : (matKeys[0] ? [matKeys[0]] : []);

  if (matKeys.length === 0) {
    matContainer.innerHTML = `<p class="text-xs text-red-600">Belum ada materi tersedia. Terbitkan materi terlebih dahulu.</p>`;
  } else {
    matContainer.innerHTML = matKeys.map(id => {
      const mat = MATERIALS_DATA[id];
      const checked = selectedIds.includes(id) ? 'checked' : '';
      return `
        <label class="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer">
          <input type="checkbox" name="class-mat-checkbox" value="${escapeHtml(id)}" ${checked} class="mt-0.5 rounded text-academic-800">
          <div>
            <span class="text-xs font-bold text-slate-900 block">${escapeHtml(mat.title)}</span>
            <span class="text-[11px] text-slate-500 font-mono">${escapeHtml(mat.badge || mat.tabLabel)}</span>
          </div>
        </label>
      `;
    }).join('');
  }

  document.getElementById('modal-class-editor').classList.remove('hidden');
}

function closeClassEditor() {
  document.getElementById('modal-class-editor').classList.add('hidden');
}

function regenerateCodeInClassModal() {
  const subjectVal = document.getElementById('class-edit-subject').value;
  const hint = subjectVal.includes('GLBB') ? 'GLBB' : subjectVal.includes('Parabola') ? 'PARA' : 'FSL';
  document.getElementById('class-edit-code').value = generateUniqueClassCode(hint);
}

function saveClassForm(event) {
  event.preventDefault();
  if (!isTeacher()) return;

  const existingId = document.getElementById('class-edit-id').value.trim();
  const name = document.getElementById('class-edit-name').value.trim();
  const subject = document.getElementById('class-edit-subject').value.trim();
  const code = document.getElementById('class-edit-code').value.trim().toUpperCase().replace(/\s+/g, '');
  const description = document.getElementById('class-edit-desc').value.trim();

  const checkedMats = Array.from(document.querySelectorAll('input[name="class-mat-checkbox"]:checked')).map(el => el.value);

  if (!name || !subject || !code) {
    showToast('Nama kelas, mata pelajaran, dan kode unik kelas wajib diisi.', 'error');
    return;
  }
  if (!/^[A-Z0-9-]{4,16}$/.test(code)) {
    showToast('Kode kelas harus 4-16 karakter huruf kapital, angka, atau tanda hubung (-).', 'error');
    return;
  }
  const duplicateCode = classesDB.find(c => c.code.toUpperCase() === code && c.id !== existingId);
  if (duplicateCode) {
    showToast(`Kode kelas "${code}" sudah digunakan kelas lain (${duplicateCode.name}).`, 'error');
    return;
  }
  if (checkedMats.length === 0) {
    showToast('Pilih minimal 1 materi pelajaran yang menjadi cakupan kelas ini.', 'error');
    return;
  }

  let updatedClass = null;
  let previousClass = null;
  let createdClass = null;
  if (existingId) {
    const cls = getClassById(existingId);
    if (!canManageClass(cls)) {
      showToast('Anda hanya dapat mengubah kelas yang dibuat oleh akun Anda.', 'error');
      return;
    }
    updatedClass = cls;
    previousClass = {
      name: cls.name,
      subject: cls.subject,
      code: cls.code,
      description: cls.description,
      materialIds: [...(cls.materialIds || [])]
    };
    cls.name = name;
    cls.subject = subject;
    cls.code = code;
    cls.description = description;
    cls.materialIds = checkedMats;
  } else {
    createdClass = {
      id: `cls_${Date.now()}`,
      name,
      subject,
      code,
      teacherId: currentUser.id,
      teacherName: currentUser.name,
      description,
      materialIds: checkedMats,
      memberIds: [],
      createdAt: new Date().toLocaleDateString('id-ID', { dateStyle: 'medium' }),
      exercises: []
    };
    classesDB.unshift(createdClass);
  }

  if (!saveClassesDB()) {
    if (updatedClass && previousClass) Object.assign(updatedClass, previousClass);
    if (createdClass) classesDB = classesDB.filter(cls => cls.id !== createdClass.id);
    return;
  }
  if (updatedClass) {
    logSystemActivity('KELAS', 'Memperbarui Kelas', `Kelas "${name}" (Kode: ${code}) diperbarui oleh guru.`);
    showToast(`Kelas "${name}" berhasil diperbarui.`, 'success');
  } else {
    logSystemActivity('KELAS', 'Membuat Kelas Baru', `Kelas "${name}" (${subject}) dibuat dengan kode unik ${code}.`);
    showToast(`Kelas baru "${name}" dibuat! Kode unik: ${code}`, 'success');
  }
  closeClassEditor();
  renderTeacherClasses();
  if (currentPage === 'kelas') renderStudentClassesView();
}

function deleteClassItem(classId) {
  if (!isTeacher()) return;
  const cls = getClassById(classId);
  if (!canManageClass(cls)) {
    showToast('Anda hanya dapat menghapus kelas yang dibuat oleh akun Anda.', 'error');
    return;
  }
  openConfirmModal(
    'Hapus Kelas',
    `Hapus kelas "${cls.name}" (Kode: ${cls.code}) beserta seluruh latihan soal di dalamnya?`,
    () => {
      const previousClasses = classesDB;
      classesDB = classesDB.filter(c => c.id !== classId);
      if (!saveClassesDB()) {
        classesDB = previousClasses;
        return;
      }
      logSystemActivity('KELAS', 'Menghapus Kelas', `Kelas "${cls.name}" (${cls.code}) dihapus oleh guru.`);
      renderTeacherClasses();
      if (currentPage === 'kelas') renderStudentClassesView();
      showToast(`Kelas "${cls.name}" berhasil dihapus.`, 'info');
    }
  );
}

function resetDefaultClasses() {
  if (!isTeacher() || currentUser.id !== 'guru') return;
  openConfirmModal(
    'Pulihkan Kelas Default',
    'Pulihkan kelas bawaan untuk akun Guru demo? Kelas milik guru lain tidak akan diubah.',
    () => {
      const previousClasses = classesDB;
      const otherTeacherClasses = classesDB.filter(cls => cls.teacherId !== currentUser.id);
      classesDB = [...JSON.parse(JSON.stringify(DEFAULT_CLASSES_DB)), ...otherTeacherClasses];
      if (!saveClassesDB()) {
        classesDB = previousClasses;
        return;
      }
      logSystemActivity('KELAS', 'Memulihkan Kelas Default', 'Daftar kelas dan latihan soal per mapel dikembalikan ke bawaan awal.');
      renderTeacherClasses();
      showToast('Daftar kelas default berhasil dipulihkan.', 'success');
    }
  );
}

function openClassMembersModal(classId) {
  if (!isTeacher()) return;
  const cls = getClassById(classId);
  if (!canManageClass(cls)) {
    showToast('Anda hanya dapat melihat anggota kelas yang dibuat oleh akun Anda.', 'error');
    return;
  }

  document.getElementById('class-members-title').textContent = `Anggota Kelas: ${cls.name}`;
  document.getElementById('class-members-subtitle').textContent = `Kode Unik: ${cls.code} • ${cls.subject}`;

  const tbody = document.getElementById('class-members-body');
  const members = (cls.memberIds || []).map(id => studentsDB[id] || findAccountById(id)).filter(Boolean);

  if (members.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="p-5 text-center text-xs text-slate-400">Belum ada siswa yang bergabung ke kelas ini.</td></tr>`;
  } else {
    tbody.innerHTML = members.map(st => {
      const hist = (st.classExerciseHistory && st.classExerciseHistory[cls.id]) || [];
      const best = hist.length ? Math.max(...hist.map(h => h.score)) : null;
      return `
        <tr class="hover:bg-slate-50">
          <td class="p-3 text-xs font-bold text-slate-900">${escapeHtml(st.name)}</td>
          <td class="p-3 text-xs font-mono text-slate-500">@${escapeHtml(st.username)}</td>
          <td class="p-3 text-xs text-slate-600">${escapeHtml(st.className || '-')}</td>
          <td class="p-3 text-xs font-mono font-bold ${best !== null && best >= 75 ? 'text-science-700' : 'text-academic-800'}">
            ${best !== null ? `${best} (${hist.length}x)` : 'Belum latihan'}
          </td>
        </tr>
      `;
    }).join('');
  }

  document.getElementById('modal-class-members').classList.remove('hidden');
}

function closeClassMembersModal() {
  document.getElementById('modal-class-members').classList.add('hidden');
}

/* ------------------------------------------------------------------------
   PANEL GURU: KELOLA LATIHAN SOAL KHUSUS MATERI KELAS
   ------------------------------------------------------------------------ */
function openClassExercisesManager(classId) {
  if (!isTeacher()) return;
  const cls = getClassById(classId);
  if (!canManageClass(cls)) {
    showToast('Anda hanya dapat mengelola latihan kelas yang dibuat oleh akun Anda.', 'error');
    return;
  }
  managingExercisesClassId = classId;
  renderClassExercisesManagerModal();
  document.getElementById('modal-class-exercises').classList.remove('hidden');
}

function closeClassExercisesManager() {
  managingExercisesClassId = null;
  document.getElementById('modal-class-exercises').classList.add('hidden');
}

function renderClassExercisesManagerModal() {
  const cls = getClassById(managingExercisesClassId);
  if (!canManageClass(cls)) return;

  document.getElementById('class-ex-mgr-title').textContent = `Latihan Soal: ${cls.name}`;
  const matLabels = (cls.materialIds || [])
    .map(id => MATERIALS_DATA[id] ? MATERIALS_DATA[id].title : id)
    .join(', ');
  document.getElementById('class-ex-mgr-subtitle').textContent = `Kode: ${cls.code} • Khusus Materi: ${matLabels || '-'}`;

  const listEl = document.getElementById('class-ex-mgr-list');
  const exercises = cls.exercises || [];

  if (exercises.length === 0) {
    listEl.innerHTML = `
      <div class="p-6 rounded-xl border border-dashed border-slate-300 text-center space-y-2">
        <p class="text-xs font-semibold text-slate-700">Belum ada latihan soal untuk kelas ini.</p>
        <p class="text-[11px] text-slate-500">Tambahkan soal khusus untuk materi di kelas ini.</p>
      </div>
    `;
    return;
  }

  const letters = ['A', 'B', 'C', 'D'];
  listEl.innerHTML = exercises.map((ex, idx) => {
    const matTitle = MATERIALS_DATA[ex.materialId] ? (MATERIALS_DATA[ex.materialId].tabLabel || MATERIALS_DATA[ex.materialId].title) : (ex.materialId || 'Materi Kelas');
    const isIncluded = (cls.materialIds || []).includes(ex.materialId) && Boolean(MATERIALS_DATA[ex.materialId]);
    const keyLabel = ex.type === 'pg'
      ? `Kunci: ${letters[ex.correctIndex]} (${escapeHtml(ex.options[ex.correctIndex] || '-')})`
      : `Kunci: ${ex.correctValue} ${escapeHtml(ex.unit || '')} (±${ex.tolerancePercent || 1}%)`;

    return `
      <div class="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[11px] font-bold">#${idx + 1}</span>
            <span class="px-2 py-0.5 rounded bg-academic-50 text-academic-800 text-[11px] font-semibold">${escapeHtml(matTitle)}</span>
            ${isIncluded ? '' : '<span class="px-2 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-semibold">Materi di luar kelas • tidak ditampilkan ke siswa</span>'}
            <span class="px-2 py-0.5 rounded bg-science-50 text-science-700 font-mono text-[11px] font-semibold">${keyLabel}</span>
          </div>
          <div class="flex gap-1.5">
            <button onclick="openClassExerciseEditor('${escapeHtml(ex.id)}')" class="px-2.5 py-1 rounded-lg bg-academic-800 text-white text-[11px] font-semibold">Ubah</button>
            <button onclick="deleteClassExercise('${escapeHtml(ex.id)}')" class="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 text-[11px] font-semibold">Hapus</button>
          </div>
        </div>
        <p class="text-xs sm:text-sm font-semibold text-slate-900">${escapeHtml(ex.question)}</p>
      </div>
    `;
  }).join('');
}

function toggleClassExEditorTypeFields() {
  const type = document.getElementById('class-ex-edit-type').value;
  document.getElementById('class-ex-pg-fields').classList.toggle('hidden', type !== 'pg');
  document.getElementById('class-ex-num-fields').classList.toggle('hidden', type !== 'numeric');
}

function openClassExerciseEditor(exId) {
  if (!isTeacher()) return;
  const cls = getClassById(managingExercisesClassId);
  if (!canManageClass(cls)) return;

  const existing = exId ? (cls.exercises || []).find(e => e.id === exId) : null;
  const allowedIds = (cls.materialIds || []).filter(id => MATERIALS_DATA[id]);
  if (allowedIds.length === 0) {
    showToast('Tambahkan materi aktif ke kelas sebelum membuat latihan soal.', 'error');
    return;
  }
  document.getElementById('class-ex-editor-heading').textContent = existing ? 'Ubah Soal Latihan Kelas' : 'Tambah Soal Latihan Kelas';
  document.getElementById('class-ex-edit-id').value = existing ? existing.id : '';

  const matSelect = document.getElementById('class-ex-edit-material');
  matSelect.innerHTML = allowedIds.map(id => {
    const title = MATERIALS_DATA[id] ? MATERIALS_DATA[id].title : id;
    return `<option value="${escapeHtml(id)}">${escapeHtml(title)}</option>`;
  }).join('');
  matSelect.value = existing && allowedIds.includes(existing.materialId) ? existing.materialId : (allowedIds[0] || '');

  document.getElementById('class-ex-edit-type').value = existing ? existing.type : 'pg';
  document.getElementById('class-ex-edit-question').value = existing ? existing.question : '';
  document.getElementById('class-ex-edit-explanation').value = existing ? existing.explanation : '';

  if (existing && existing.type === 'pg') {
    document.getElementById('class-ex-opt-0').value = existing.options[0] || '';
    document.getElementById('class-ex-opt-1').value = existing.options[1] || '';
    document.getElementById('class-ex-opt-2').value = existing.options[2] || '';
    document.getElementById('class-ex-opt-3').value = existing.options[3] || '';
    document.getElementById('class-ex-correct-idx').value = String(existing.correctIndex ?? 0);
  } else {
    document.getElementById('class-ex-opt-0').value = '';
    document.getElementById('class-ex-opt-1').value = '';
    document.getElementById('class-ex-opt-2').value = '';
    document.getElementById('class-ex-opt-3').value = '';
    document.getElementById('class-ex-correct-idx').value = '0';
  }

  if (existing && existing.type === 'numeric') {
    document.getElementById('class-ex-num-val').value = existing.correctValue ?? '';
    document.getElementById('class-ex-num-unit').value = existing.unit || 'meter';
    document.getElementById('class-ex-num-tol').value = existing.tolerancePercent ?? 1;
  } else {
    document.getElementById('class-ex-num-val').value = '';
    document.getElementById('class-ex-num-unit').value = 'meter';
    document.getElementById('class-ex-num-tol').value = '1';
  }

  toggleClassExEditorTypeFields();
  document.getElementById('modal-class-exercise-editor').classList.remove('hidden');
}

function closeClassExerciseEditor() {
  document.getElementById('modal-class-exercise-editor').classList.add('hidden');
}

function saveClassExerciseForm(event) {
  event.preventDefault();
  if (!isTeacher()) return;
  const cls = getClassById(managingExercisesClassId);
  if (!canManageClass(cls)) {
    showToast('Anda hanya dapat mengubah latihan kelas yang dibuat oleh akun Anda.', 'error');
    return;
  }

  const existingId = document.getElementById('class-ex-edit-id').value.trim();
  const materialId = document.getElementById('class-ex-edit-material').value;
  const type = document.getElementById('class-ex-edit-type').value;
  const question = document.getElementById('class-ex-edit-question').value.trim();
  const explanation = document.getElementById('class-ex-edit-explanation').value.trim();

  if (!question || !materialId) {
    showToast('Materi terkait dan pertanyaan soal wajib diisi.', 'error');
    return;
  }
  if (!(cls.materialIds || []).includes(materialId)) {
    showToast('Materi soal harus dipilih dari materi yang termasuk dalam kelas ini.', 'error');
    return;
  }

  let newItem;
  if (type === 'pg') {
    const options = [
      document.getElementById('class-ex-opt-0').value.trim(),
      document.getElementById('class-ex-opt-1').value.trim(),
      document.getElementById('class-ex-opt-2').value.trim(),
      document.getElementById('class-ex-opt-3').value.trim()
    ];
    if (options.some(o => !o)) {
      showToast('Keempat pilihan jawaban (A, B, C, D) wajib diisi.', 'error');
      return;
    }
    const correctIndex = parseInt(document.getElementById('class-ex-correct-idx').value, 10) || 0;
    newItem = {
      id: existingId || `cex_${Date.now()}`,
      materialId,
      type: 'pg',
      question,
      options,
      correctIndex,
      explanation: explanation || 'Pelajari kembali rumus dan konsep pada materi kelas ini.'
    };
  } else {
    const rawVal = document.getElementById('class-ex-num-val').value.trim().replace(',', '.');
    const correctValue = parseFloat(rawVal);
    if (isNaN(correctValue)) {
      showToast('Jawaban angka yang benar harus berupa bilangan valid.', 'error');
      return;
    }
    const unit = document.getElementById('class-ex-num-unit').value.trim() || 'm';
    const tolerancePercent = Math.max(0, parseFloat(document.getElementById('class-ex-num-tol').value) || 1);
    newItem = {
      id: existingId || `cex_${Date.now()}`,
      materialId,
      type: 'numeric',
      question,
      correctValue,
      tolerancePercent,
      unit,
      explanation: explanation || `Nilai jawaban yang tepat adalah ${correctValue} ${unit}.`
    };
  }

  const previousExercises = Array.isArray(cls.exercises) ? [...cls.exercises] : [];
  if (!Array.isArray(cls.exercises)) cls.exercises = [];
  if (existingId) {
    const idx = cls.exercises.findIndex(e => e.id === existingId);
    if (idx !== -1) cls.exercises[idx] = newItem;
  } else {
    cls.exercises.push(newItem);
  }

  if (!saveClassesDB()) {
    cls.exercises = previousExercises;
    return;
  }
  logSystemActivity('KELAS', existingId ? 'Mengubah Latihan Kelas' : 'Menambah Latihan Kelas', `Soal latihan pada kelas "${cls.name}" (${cls.code}) disimpan.`);
  closeClassExerciseEditor();
  renderClassExercisesManagerModal();
  renderTeacherClasses();
  showToast('Soal latihan kelas berhasil disimpan.', 'success');
}

function deleteClassExercise(exId) {
  if (!isTeacher()) return;
  const cls = getClassById(managingExercisesClassId);
  if (!canManageClass(cls)) {
    showToast('Anda hanya dapat menghapus latihan kelas yang dibuat oleh akun Anda.', 'error');
    return;
  }
  openConfirmModal(
    'Hapus Latihan Soal Kelas',
    'Hapus soal latihan ini dari kelas?',
    () => {
      const previousExercises = [...(cls.exercises || [])];
      cls.exercises = (cls.exercises || []).filter(e => e.id !== exId);
      if (!saveClassesDB()) {
        cls.exercises = previousExercises;
        return;
      }
      logSystemActivity('KELAS', 'Menghapus Latihan Kelas', `Satu soal latihan dihapus dari kelas "${cls.name}".`);
      renderClassExercisesManagerModal();
      renderTeacherClasses();
      showToast('Soal latihan kelas berhasil dihapus.', 'info');
    }
  );
}

/* ------------------------------------------------------------------------
   MENU KELAS SISWA: GABUNG DENGAN KODE & LATIHAN KHUSUS MATERI KELAS
   ------------------------------------------------------------------------ */
function renderStudentClassesView() {
  const gateEl = document.getElementById('kelas-guest-gate');
  const mainEl = document.getElementById('kelas-main-content');
  const workspaceEl = document.getElementById('kelas-workspace-view');
  if (!gateEl || !mainEl || !workspaceEl) return;

  if (!currentUser || isGuest() || isAdmin()) {
    gateEl.classList.remove('hidden');
    mainEl.classList.add('hidden');
    workspaceEl.classList.add('hidden');
    return;
  }

  gateEl.classList.add('hidden');

  if (activeClassWorkspaceId && getClassById(activeClassWorkspaceId)) {
    mainEl.classList.add('hidden');
    workspaceEl.classList.remove('hidden');
    renderClassWorkspace();
    return;
  }

  activeClassWorkspaceId = null;
  mainEl.classList.remove('hidden');
  workspaceEl.classList.add('hidden');

  const teacherBanner = document.getElementById('kelas-teacher-banner');
  if (teacherBanner) teacherBanner.classList.toggle('hidden', !isTeacher());

  const joinBox = document.getElementById('kelas-student-join-box');
  if (joinBox) joinBox.classList.toggle('hidden', isTeacher());

  const myClasses = isStudent()
    ? classesDB.filter(c => Array.isArray(c.memberIds) && c.memberIds.includes(currentUser.id))
    : [];

  const myGrid = document.getElementById('kelas-my-grid');
  const mySection = document.getElementById('kelas-my-section');
  if (mySection && myGrid) {
    mySection.classList.toggle('hidden', isTeacher());
    if (myClasses.length === 0) {
      myGrid.innerHTML = `
        <div class="col-span-full bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center space-y-1.5">
          <p class="text-sm font-semibold text-slate-700">Kamu belum bergabung ke kelas mana pun.</p>
          <p class="text-xs text-slate-500">Masukkan kode kelas di atas atau pilih dari daftar pilihan kelas di bawah yang sudah menampilkan kode uniknya.</p>
        </div>
      `;
    } else {
      myGrid.innerHTML = myClasses.map(cls => {
        const matLabels = (cls.materialIds || [])
          .map(id => MATERIALS_DATA[id] ? (MATERIALS_DATA[id].tabLabel || MATERIALS_DATA[id].title) : id);
        const exCount = getClassExercises(cls).length;
        const stRec = studentsDB[currentUser.id];
        const hist = (stRec && stRec.classExerciseHistory && stRec.classExerciseHistory[cls.id]) || [];
        const bestScore = hist.length ? Math.max(...hist.map(h => h.score)) : null;

        return `
          <div class="bg-white rounded-2xl border-2 border-academic-100 p-5 shadow-sm flex flex-col justify-between space-y-4">
            <div class="space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="px-2.5 py-1 rounded-md bg-science-50 text-science-700 text-[11px] font-bold">✓ Terdaftar</span>
                <span class="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-mono text-xs font-bold">${escapeHtml(cls.code)}</span>
              </div>
              <div>
                <h3 class="text-base font-bold text-slate-900">${escapeHtml(cls.name)}</h3>
                <p class="text-xs font-semibold text-academic-800">${escapeHtml(cls.subject)}</p>
              </div>
              <p class="text-xs text-slate-600">${escapeHtml(cls.description || '')}</p>
              <div class="flex flex-wrap gap-1.5">
                ${matLabels.map(m => `<span class="px-2 py-0.5 rounded bg-academic-50 text-academic-800 text-[11px] font-semibold">${escapeHtml(m)}</span>`).join('')}
              </div>
            </div>
            <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <div class="text-[11px] text-slate-500 font-mono">
                ${exCount} Latihan ${bestScore !== null ? `• Nilai Tertinggi: <strong class="text-science-700">${bestScore}</strong>` : ''}
              </div>
              <button onclick="openClassWorkspace('${escapeHtml(cls.id)}')" class="px-4 py-2 rounded-xl bg-academic-800 hover:bg-academic-900 text-white text-xs font-semibold transition">
                Masuk Kelas
              </button>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  const allGrid = document.getElementById('kelas-available-grid');
  if (!allGrid) return;

  if (classesDB.length === 0) {
    allGrid.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center">
        <p class="text-sm font-semibold text-slate-700">Belum ada kelas yang diterbitkan oleh guru.</p>
      </div>
    `;
    return;
  }

  allGrid.innerHTML = classesDB.map(cls => {
    const isJoined = isStudent() && Array.isArray(cls.memberIds) && cls.memberIds.includes(currentUser.id);
    const matLabels = (cls.materialIds || [])
      .map(id => MATERIALS_DATA[id] ? (MATERIALS_DATA[id].tabLabel || MATERIALS_DATA[id].title) : id);
    const exCount = getClassExercises(cls).length;
    const memberCount = (cls.memberIds || []).length;

    return `
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4 hover:border-academic-600 transition">
        <div class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="px-2.5 py-1 rounded-lg bg-amberAccent-50 text-amberAccent-700 border border-amber-200 font-mono text-xs font-bold">
              Kode Kelas: ${escapeHtml(cls.code)}
            </span>
            <span class="text-[11px] font-mono text-slate-500">${memberCount} siswa • ${exCount} soal</span>
          </div>
          <div>
            <h3 class="text-base font-bold text-slate-900">${escapeHtml(cls.name)}</h3>
            <p class="text-xs font-semibold text-academic-800 mt-0.5">${escapeHtml(cls.subject)}</p>
            <p class="text-[11px] text-slate-500 mt-0.5">Pengajar: ${escapeHtml(cls.teacherName || 'Guru Fisika')}</p>
          </div>
          <p class="text-xs text-slate-600 leading-relaxed">${escapeHtml(cls.description || 'Latihan soal terfokus pada materi kelas ini.')}</p>
          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Materi di Kelas Ini:</span>
            <div class="flex flex-wrap gap-1.5">
              ${matLabels.map(m => `<span class="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 text-[11px] font-semibold">${escapeHtml(m)}</span>`).join('')}
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
          ${isTeacher() ? `
            <button onclick="openClassWorkspace('${escapeHtml(cls.id)}')" class="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition">
              Pratinjau Kelas & Latihan
            </button>
          ` : isJoined ? `
            <button onclick="openClassWorkspace('${escapeHtml(cls.id)}')" class="w-full py-2.5 rounded-xl bg-science-600 hover:bg-science-700 text-white text-xs font-semibold transition">
              Sudah Bergabung • Buka Kelas
            </button>
          ` : `
            <button onclick="fillClassCodeInput('${escapeHtml(cls.code)}')" class="flex-1 py-2.5 px-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition">
              Salin Kode
            </button>
            <button onclick="joinClassByCode('${escapeHtml(cls.code)}')" class="flex-1 py-2.5 px-3 rounded-xl bg-academic-800 hover:bg-academic-900 text-white text-xs font-semibold transition">
              Gabung (${escapeHtml(cls.code)})
            </button>
          `}
        </div>
      </div>
    `;
  }).join('');
}

function fillClassCodeInput(code) {
  const input = document.getElementById('student-join-class-code');
  if (input) {
    input.value = code;
    input.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  showToast(`Kode kelas ${code} diisikan. Klik "Gabung Kelas" untuk masuk.`, 'info');
}

function handleJoinClassFormSubmit(event) {
  event.preventDefault();
  const input = document.getElementById('student-join-class-code');
  const code = input ? input.value.trim().toUpperCase() : '';
  joinClassByCode(code);
}

function joinClassByCode(rawCode) {
  if (!isStudent()) {
    showToast('Masuk sebagai Siswa untuk bergabung ke kelas.', 'error');
    return;
  }

  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    showToast('Masukkan kode unik kelas terlebih dahulu.', 'error');
    return;
  }

  const cls = classesDB.find(c => c.code.toUpperCase() === code);
  if (!cls) {
    showToast(`Kode kelas "${code}" tidak ditemukan. Periksa kembali kode pada pilihan kelas.`, 'error');
    return;
  }

  if (!Array.isArray(cls.memberIds)) cls.memberIds = [];
  if (cls.memberIds.includes(currentUser.id)) {
    showToast(`Kamu sudah tergabung di kelas "${cls.name}".`, 'info');
    openClassWorkspace(cls.id);
    return;
  }

  cls.memberIds.push(currentUser.id);
  if (!saveClassesDB()) {
    cls.memberIds.pop();
    return;
  }
  logSystemActivity('KELAS', 'Siswa Bergabung ke Kelas', `${currentUser.name} bergabung ke kelas "${cls.name}" menggunakan kode ${cls.code}.`);

  const input = document.getElementById('student-join-class-code');
  if (input) input.value = '';

  showToast(`Berhasil bergabung ke kelas "${cls.name}"!`, 'success');
  renderStudentClassesView();
}

function openClassWorkspace(classId) {
  const cls = getClassById(classId);
  if (!cls) return;
  if (!isStudent() && !isTeacher()) {
    showToast('Masuk sebagai Siswa atau Guru untuk membuka kelas.', 'error');
    if (isGuest() || !currentUser) openAuthModal(false);
    return;
  }
  if (isStudent() && !(cls.memberIds || []).includes(currentUser.id)) {
    showToast('Silakan bergabung ke kelas menggunakan kode uniknya terlebih dahulu.', 'info');
    return;
  }
  activeClassWorkspaceId = classId;
  classExRunnerState = {
    classId,
    active: false,
    submitted: false,
    currentIndex: 0,
    userAnswers: {}
  };
  renderStudentClassesView();
}

function backToClassList() {
  activeClassWorkspaceId = null;
  classExRunnerState.active = false;
  renderStudentClassesView();
}

function renderClassWorkspace() {
  const cls = getClassById(activeClassWorkspaceId);
  if (!cls) return;

  document.getElementById('ws-class-code').textContent = `Kode: ${cls.code}`;
  document.getElementById('ws-class-name').textContent = cls.name;
  document.getElementById('ws-class-subject').textContent = `${cls.subject} • Pengajar: ${cls.teacherName || 'Guru Fisika'}`;
  document.getElementById('ws-class-desc').textContent = cls.description || '';

  const matsContainer = document.getElementById('ws-class-materials');
  const matItems = (cls.materialIds || []).map(id => MATERIALS_DATA[id]).filter(Boolean);
  if (matItems.length === 0) {
    matsContainer.innerHTML = `<p class="text-xs text-slate-400">Belum ada materi yang ditautkan pada kelas ini.</p>`;
  } else {
    matsContainer.innerHTML = matItems.map(mat => `
      <div class="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span class="text-[11px] font-mono font-bold text-academic-800">${escapeHtml(mat.badge || mat.tabLabel)}</span>
          <h4 class="text-sm font-bold text-slate-900">${escapeHtml(mat.title)}</h4>
          <p class="text-xs text-slate-600 mt-0.5">${escapeHtml(mat.shortSummary || '')}</p>
        </div>
        <div class="flex gap-2 shrink-0">
          <button onclick="openTopicMaterial('${escapeHtml(mat.id)}')" class="px-3 py-1.5 rounded-lg bg-academic-800 hover:bg-academic-900 text-white text-xs font-semibold">Baca Materi</button>
          <button onclick="openMaterialSimPreset('${escapeHtml(mat.id)}')" class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold">Simulasi</button>
        </div>
      </div>
    `).join('');
  }

  renderClassExerciseArea(cls);
}

function renderClassExerciseArea(cls) {
  const container = document.getElementById('ws-class-exercise-area');
  if (!container) return;

  const exercises = getClassExercises(cls);
  if (exercises.length === 0) {
    container.innerHTML = `
      <div class="p-6 rounded-xl border border-dashed border-slate-300 text-center space-y-2">
        <p class="text-sm font-semibold text-slate-700">Belum ada latihan soal di kelas ini.</p>
        <p class="text-xs text-slate-500">Guru belum menambahkan latihan soal untuk materi kelas ini.</p>
      </div>
    `;
    return;
  }

  if (!classExRunnerState.active && !classExRunnerState.submitted) {
    const stRec = isStudent() ? studentsDB[currentUser.id] : null;
    const hist = (stRec && stRec.classExerciseHistory && stRec.classExerciseHistory[cls.id]) || [];

    container.innerHTML = `
      <div class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span class="text-[11px] text-slate-500 block">Jumlah Soal Kelas</span>
            <span class="text-base font-bold font-mono text-slate-900">${exercises.length} Soal</span>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span class="text-[11px] text-slate-500 block">Cakupan Materi</span>
            <span class="text-xs font-bold text-academic-800 mt-1 block">${escapeHtml(cls.subject)}</span>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span class="text-[11px] text-slate-500 block">Skor Tertinggi Saya</span>
            <span class="text-base font-bold font-mono text-science-700">${hist.length ? Math.max(...hist.map(h => h.score)) : '-'}</span>
          </div>
        </div>
        <button onclick="startClassExerciseSession()" class="px-5 py-2.5 rounded-xl bg-science-600 hover:bg-science-700 text-white text-xs sm:text-sm font-semibold transition">
          Mulai Latihan Soal Kelas (${exercises.length} Soal)
        </button>
        ${hist.length > 0 ? `
          <div class="pt-2 border-t border-slate-100 space-y-1.5">
            <h4 class="text-xs font-bold text-slate-700">Riwayat Latihan Kelas Ini</h4>
            <div class="space-y-1">
              ${hist.slice(0, 5).map(h => `
                <div class="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
                  <span class="text-slate-600">${escapeHtml(h.date)}</span>
                  <span class="font-mono font-bold ${h.score >= 75 ? 'text-science-700' : 'text-amberAccent-700'}">${h.score} (${h.correctCount}/${h.total} benar)</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
    return;
  }

  if (classExRunnerState.active) {
    const idx = classExRunnerState.currentIndex;
    const q = exercises[idx];
    const matTitle = MATERIALS_DATA[q.materialId] ? (MATERIALS_DATA[q.materialId].tabLabel || MATERIALS_DATA[q.materialId].title) : 'Materi Kelas';
    const savedAns = classExRunnerState.userAnswers[q.id];
    const letters = ['A', 'B', 'C', 'D'];

    const pills = exercises.map((item, i) => {
      const answered = classExRunnerState.userAnswers[item.id] !== undefined && classExRunnerState.userAnswers[item.id] !== '';
      const style = i === idx
        ? 'bg-academic-800 text-white border-academic-800'
        : answered
          ? 'bg-science-50 text-science-700 border-science-300'
          : 'bg-slate-100 text-slate-600 border-slate-200';
      return `<button onclick="jumpClassExQuestion(${i})" class="w-8 h-8 rounded-lg border font-mono text-xs font-bold ${style}">${i + 1}</button>`;
    }).join('');

    let ansHtml = '';
    if (q.type === 'pg') {
      ansHtml = q.options.map((opt, optIdx) => {
        const selected = savedAns === optIdx;
        return `
          <button onclick="selectClassExPg('${escapeHtml(q.id)}', ${optIdx})" class="w-full text-left p-3.5 rounded-xl border transition flex items-center gap-3 ${selected ? 'bg-academic-50 border-academic-800 text-academic-900 font-semibold' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'}">
            <span class="w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold ${selected ? 'bg-academic-800 text-white' : 'bg-slate-100 text-slate-600'}">${letters[optIdx]}</span>
            <span class="text-sm">${escapeHtml(opt)}</span>
          </button>
        `;
      }).join('');
    } else {
      ansHtml = `
        <div class="max-w-sm space-y-1.5">
          <label class="block text-xs font-semibold text-slate-600">Jawaban Angka (${escapeHtml(q.unit || '')}):</label>
          <div class="flex items-center gap-2">
            <input type="text" value="${escapeHtml(savedAns ?? '')}" oninput="saveClassExNumeric('${escapeHtml(q.id)}', this.value)" placeholder="Contoh: 12,5" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm">
            <span class="px-3 py-2.5 rounded-xl bg-slate-100 border border-slate-200 font-mono text-xs font-bold text-slate-700">${escapeHtml(q.unit || '')}</span>
          </div>
        </div>
      `;
    }

    const isLast = idx === exercises.length - 1;
    container.innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div class="flex flex-wrap gap-1.5">${pills}</div>
          <span class="px-2.5 py-1 rounded-lg bg-academic-50 text-academic-800 text-xs font-bold">Materi: ${escapeHtml(matTitle)}</span>
        </div>
        <div class="space-y-3">
          <span class="text-xs font-bold text-slate-500 uppercase">Soal ${idx + 1} dari ${exercises.length}</span>
          <p class="text-base font-semibold text-slate-900 leading-relaxed">${escapeHtml(q.question)}</p>
          <div class="space-y-2.5">${ansHtml}</div>
        </div>
        <div class="flex justify-between items-center pt-3 border-t border-slate-100">
          <button onclick="jumpClassExQuestion(${idx - 1})" ${idx === 0 ? 'disabled' : ''} class="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold ${idx === 0 ? 'opacity-40' : 'hover:bg-slate-50'}">Sebelumnya</button>
          <div class="flex gap-2">
            ${!isLast ? `<button onclick="jumpClassExQuestion(${idx + 1})" class="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold">Selanjutnya</button>` : ''}
            ${isLast ? `<button onclick="submitClassExerciseSession()" class="px-5 py-2 rounded-xl bg-science-600 hover:bg-science-700 text-white text-xs font-semibold">Selesai & Periksa</button>` : ''}
          </div>
        </div>
      </div>
    `;
    return;
  }

  // Review hasil latihan kelas
  const review = classExRunnerState.lastReview;
  if (!review) return;
  container.innerHTML = `
    <div class="space-y-4">
      <div class="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
        <span class="inline-block px-3 py-1 rounded-full text-xs font-bold ${review.score >= 75 ? 'bg-science-50 text-science-700' : 'bg-amberAccent-50 text-amberAccent-700'}">
          ${review.score >= 75 ? '✓ TUNTAS LATIHAN KELAS' : 'PERLU LATIHAN LAGI (KKM 75)'}
        </span>
        <div class="text-4xl font-extrabold font-mono text-academic-800">${review.score}</div>
        <p class="text-xs text-slate-600">Benar ${review.correctCount} dari ${review.total} soal materi kelas ini.</p>
        <div class="pt-2 flex justify-center gap-2">
          <button onclick="startClassExerciseSession()" class="px-4 py-2 rounded-xl bg-academic-800 text-white text-xs font-semibold">Ulangi Latihan</button>
          <button onclick="resetClassExerciseIntro()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold">Kembali ke Ringkasan</button>
        </div>
      </div>
      <div class="space-y-3">
        ${review.items.map(item => `
          <div class="p-4 rounded-xl border ${item.isCorrect ? 'border-science-200 bg-science-50/30' : 'border-red-200 bg-red-50/20'} space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-slate-500">SOAL #${item.idx}</span>
              <span class="text-xs font-bold ${item.isCorrect ? 'text-science-700' : 'text-red-700'}">${item.isCorrect ? '✓ Benar' : '✕ Salah'}</span>
            </div>
            <p class="text-sm font-semibold text-slate-900">${escapeHtml(item.question)}</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
              <div class="p-2 rounded-lg bg-white border border-slate-200">Jawabanmu: <strong>${escapeHtml(item.displayUserAns)}</strong></div>
              <div class="p-2 rounded-lg bg-white border border-science-200 text-science-900">Kunci: <strong>${escapeHtml(item.displayKeyAns)}</strong></div>
            </div>
            <p class="text-xs text-slate-600"><strong>Pembahasan:</strong> ${escapeHtml(item.explanation)}</p>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function startClassExerciseSession() {
  const cls = getClassById(activeClassWorkspaceId);
  if (!cls || !getClassExercises(cls).length) return;
  classExRunnerState = {
    classId: cls.id,
    active: true,
    submitted: false,
    currentIndex: 0,
    userAnswers: {}
  };
  renderClassExerciseArea(cls);
}

function resetClassExerciseIntro() {
  const cls = getClassById(activeClassWorkspaceId);
  classExRunnerState.active = false;
  classExRunnerState.submitted = false;
  if (cls) renderClassExerciseArea(cls);
}

function jumpClassExQuestion(idx) {
  const cls = getClassById(activeClassWorkspaceId);
  if (!cls) return;
  if (idx < 0 || idx >= getClassExercises(cls).length) return;
  classExRunnerState.currentIndex = idx;
  renderClassExerciseArea(cls);
}

function selectClassExPg(qId, optIdx) {
  const cls = getClassById(activeClassWorkspaceId);
  if (!cls) return;
  classExRunnerState.userAnswers[qId] = optIdx;
  renderClassExerciseArea(cls);
}

function saveClassExNumeric(qId, val) {
  classExRunnerState.userAnswers[qId] = val.trim();
}

function submitClassExerciseSession() {
  const cls = getClassById(activeClassWorkspaceId);
  if (!cls) return;
  const exercises = getClassExercises(cls);
  if (!exercises.length) return;

  let correctCount = 0;
  const items = exercises.map((q, idx) => {
    const userAns = classExRunnerState.userAnswers[q.id];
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
      displayKeyAns = `${formatID(q.correctValue)} ${q.unit || ''}`;
      if (userAns !== undefined && userAns !== '') {
        const parsed = parseFloat(String(userAns).replace(',', '.'));
        displayUserAns = isNaN(parsed) ? userAns : `${formatID(parsed)} ${q.unit || ''}`;
        if (!isNaN(parsed)) {
          const tol = Math.abs(q.correctValue) * ((q.tolerancePercent || 1) / 100);
          isCorrect = Math.abs(parsed - q.correctValue) <= Math.max(0.01, tol);
        }
      }
    }

    if (isCorrect) correctCount++;
    return { idx: idx + 1, question: q.question, isCorrect, displayUserAns, displayKeyAns, explanation: q.explanation };
  });

  const score = Math.round((correctCount / exercises.length) * 100);
  classExRunnerState.active = false;
  classExRunnerState.submitted = true;
  classExRunnerState.lastReview = { score, correctCount, total: exercises.length, items };

  if (isStudent()) {
    if (!studentsDB[currentUser.id]) {
      studentsDB[currentUser.id] = {
        id: currentUser.id,
        username: currentUser.username,
        name: currentUser.name,
        className: currentUser.className,
        completedMaterials: [],
        quizHistory: [],
        classExerciseHistory: {}
      };
    }
    if (!studentsDB[currentUser.id].classExerciseHistory) {
      studentsDB[currentUser.id].classExerciseHistory = {};
    }
    if (!Array.isArray(studentsDB[currentUser.id].classExerciseHistory[cls.id])) {
      studentsDB[currentUser.id].classExerciseHistory[cls.id] = [];
    }
    const nowStr = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
    studentsDB[currentUser.id].classExerciseHistory[cls.id].unshift({
      date: nowStr,
      score,
      correctCount,
      total: exercises.length
    });
    saveStudentsDB();
    logSystemActivity('KELAS', 'Menyelesaikan Latihan Kelas', `${currentUser.name} menyelesaikan latihan kelas "${cls.name}" dengan skor ${score}.`);
  }

  renderClassExerciseArea(cls);
}
