/* ========================================================================
   8. MODUL PERHITUNGAN & SIMULASI FISIKA HTML5 CANVAS (REQ-4.3, 4.4, 4.5)
   (Dimuat sebelum app.js; memakai showToast & navigateTo dari app.js saat runtime)
   ======================================================================== */
let simState = {
  mode: 'glb',
  isRunning: false,
  isPaused: false,
  elapsedSimTime: 0,
  totalDuration: 5,
  playbackSpeed: 1,
  animFrameId: null,
  lastTimestamp: null,
  results: null
};

function openSimulationWithPreset(mode, params) {
  navigateTo('simulasi');
  switchSimMode(mode, false);

  if (mode === 'glb') {
    document.getElementById('glb-x0').value = params.x0 ?? 0;
    document.getElementById('glb-v-unit').value = 'ms';
    document.getElementById('glb-v').value = params.v ?? 10;
    document.getElementById('glb-t').value = params.t ?? 5;
  } else if (mode === 'glbb') {
    document.getElementById('glbb-x0').value = params.x0 ?? 0;
    document.getElementById('glbb-v0').value = params.v0 ?? 0;
    document.getElementById('glbb-a').value = params.a ?? 2.5;
    document.getElementById('glbb-t').value = params.t ?? 4;
    document.getElementById('glbb-brake-mode').checked = Boolean(params.brake);
    document.getElementById('glbb-compare-glb').checked = Boolean(params.compare);
  } else if (mode === 'parabola') {
    document.getElementById('para-v0').value = params.v0 ?? 20;
    document.getElementById('para-angle').value = params.angle ?? 30;
    document.getElementById('para-h0').value = params.h0 ?? 0;
    document.getElementById('para-g').value = params.g ?? 9.8;
  }

  calculateAndStartSim();
  showToast('Parameter contoh berhasil dimuat ke simulator!', 'info');
}

function switchSimMode(mode, autoRun = true) {
  simState.mode = mode;
  hideSimError();

  ['glb', 'glbb', 'parabola'].forEach(m => {
    const tab = document.getElementById(`sim-tab-${m}`);
    const inputGroup = document.getElementById(`inputs-${m}`);
    if (m === mode) {
      tab.className = 'sim-tab px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-white text-academic-800 shadow-sm transition';
      inputGroup.classList.remove('hidden');
    } else {
      tab.className = 'sim-tab px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 transition';
      inputGroup.classList.add('hidden');
    }
  });

  const titles = {
    glb: 'Parameter Input GLB',
    glbb: 'Parameter Input GLBB',
    parabola: 'Parameter Gerak Parabola'
  };
  document.getElementById('sim-form-title').textContent = titles[mode];

  if (autoRun) {
    calculateAndStartSim();
  }
}

function loadSimPresetDropdown() {
  if (simState.mode === 'glb') {
    openSimulationWithPreset('glb', { x0: 0, v: 15, t: 6 });
  } else if (simState.mode === 'glbb') {
    openSimulationWithPreset('glbb', { x0: 0, v0: 20, a: -5, t: 6, brake: false, compare: true });
  } else {
    openSimulationWithPreset('parabola', { v0: 25, angle: 45, h0: 0, g: 9.8 });
  }
}

function showSimError(msg) {
  const box = document.getElementById('sim-error-box');
  document.getElementById('sim-error-text').textContent = msg;
  box.classList.remove('hidden');
}

function hideSimError() {
  document.getElementById('sim-error-box').classList.add('hidden');
}

function formatID(num, decimals = 2) {
  if (isNaN(num) || num === null) return '-';
  return Number(num).toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

// Fungsi Murni Perhitungan Fisika (Sesuai Tabel 4 & Tabel 5 SRS)
function calculateAndStartSim() {
  hideSimError();
  const mode = simState.mode;

  if (mode === 'glb') {
    const x0 = parseFloat(document.getElementById('glb-x0').value);
    let vRaw = parseFloat(document.getElementById('glb-v').value);
    const unit = document.getElementById('glb-v-unit').value;
    const t = parseFloat(document.getElementById('glb-t').value);

    if (isNaN(x0) || isNaN(vRaw) || isNaN(t)) {
      return showSimError('Semua kolom masukan GLB harus diisi dengan angka yang valid.');
    }
    if (x0 < -1000 || x0 > 1000) {
      return showSimError('Posisi awal x₀ harus berada di antara -1.000 m sampai 1.000 m.');
    }
    const v = unit === 'kmh' ? (vRaw / 3.6) : vRaw;
    if (v < -100 || v > 100) {
      return showSimError('Kecepatan v harus berada dalam rentang -100 m/s sampai 100 m/s.');
    }
    if (t <= 0 || t > 3600) {
      return showSimError('Waktu tempuh t harus lebih dari 0 detik (maksimal 3.600 s).');
    }

    const displacement = v * t;
    const xFinal = x0 + displacement;
    const distance = Math.abs(displacement);

    // Bangun titik sampel waktu
    const points = [];
    const stepsCount = 20;
    for (let i = 0; i <= stepsCount; i++) {
      const ti = (t / stepsCount) * i;
      points.push({ t: ti, x: x0 + v * ti, v: v });
    }

    simState.results = {
      mode: 'glb',
      x0, v, t, xFinal, displacement, distance, points
    };
    simState.totalDuration = t;

    // Render Metrik Hasil
    document.getElementById('sim-metrics-grid').innerHTML = `
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
        <span class="text-[11px] text-slate-500 block">Posisi Akhir (x)</span>
        <span class="font-mono font-bold text-sm text-slate-900">${formatID(xFinal)} m</span>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
        <span class="text-[11px] text-slate-500 block">Perpindahan (s)</span>
        <span class="font-mono font-bold text-sm text-academic-800">${formatID(displacement)} m</span>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
        <span class="text-[11px] text-slate-500 block">Jarak Tempuh</span>
        <span class="font-mono font-bold text-sm text-science-700">${formatID(distance)} m</span>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
        <span class="text-[11px] text-slate-500 block">Kecepatan (SI)</span>
        <span class="font-mono font-bold text-sm text-slate-900">${formatID(v)} m/s</span>
      </div>
    `;

    // Langkah Penyelesaian
    const convNote = unit === 'kmh' ? `\nKonversi: v = ${formatID(vRaw)} km/jam ÷ 3,6 = ${formatID(v)} m/s` : '';
    document.getElementById('sim-steps-output').textContent =
      `Diketahui: x₀ = ${formatID(x0)} m; v = ${formatID(v)} m/s; t = ${formatID(t)} s${convNote}\n` +
      `Rumus: s = v × t  dan  x = x₀ + s\n` +
      `Substitusi: s = ${formatID(v)} × ${formatID(t)} = ${formatID(displacement)} m\n` +
      `Hasil Akhir: Posisi x = ${formatID(xFinal)} m | Jarak = ${formatID(distance)} m`;

    document.getElementById('chart1-title').textContent = 'Grafik Posisi terhadap Waktu (x - t)';
    document.getElementById('chart2-title').textContent = 'Grafik Kecepatan terhadap Waktu (v - t)';
    document.getElementById('canvas-legend').innerHTML = `<span class="text-academic-800">● Benda GLB (v = ${formatID(v)} m/s)</span>`;
    updateDataTable(['t (s)', 'x (m)', 'v (m/s)'], points.filter((_, idx) => idx % 4 === 0).map(p => [formatID(p.t), formatID(p.x), formatID(p.v)]));

  } else if (mode === 'glbb') {
    const x0 = parseFloat(document.getElementById('glbb-x0').value);
    const v0 = parseFloat(document.getElementById('glbb-v0').value);
    const a = parseFloat(document.getElementById('glbb-a').value);
    const t = parseFloat(document.getElementById('glbb-t').value);
    const brakeMode = document.getElementById('glbb-brake-mode').checked;
    const compareGlb = document.getElementById('glbb-compare-glb').checked;

    if (isNaN(x0) || isNaN(v0) || isNaN(a) || isNaN(t)) {
      return showSimError('Semua kolom masukan GLBB harus diisi angka yang valid.');
    }
    if (t <= 0 || t > 3600) {
      return showSimError('Waktu t harus lebih dari 0 detik sampai 3.600 detik.');
    }

    // Cek apakah benda berhenti sesaat / berbalik arah (v = 0 saat t_stop = -v0/a)
    let tStop = null;
    let xStop = null;
    if (a !== 0 && ((v0 > 0 && a < 0) || (v0 < 0 && a > 0))) {
      const candidate = -v0 / a;
      if (candidate > 0 && candidate <= t) {
        tStop = candidate;
        xStop = x0 + v0 * tStop + 0.5 * a * tStop * tStop;
      }
    }

    // Hitung keadaan akhir (mempertimbangkan mode pengereman REQ-4.4.5)
    let effectiveT = t;
    if (brakeMode && tStop !== null) {
      effectiveT = tStop;
    }

    const vFinal = (brakeMode && tStop !== null) ? 0 : (v0 + a * effectiveT);
    const displacement = v0 * effectiveT + 0.5 * a * effectiveT * effectiveT;
    const xFinal = x0 + displacement;

    // Hitung jarak tempuh total (memisahkan segmen jika berbalik arah REQ-4.4.3)
    let totalDistance = 0;
    if (!brakeMode && tStop !== null) {
      const d1 = Math.abs(v0 * tStop + 0.5 * a * tStop * tStop);
      const remT = t - tStop;
      const d2 = Math.abs(0.5 * a * remT * remT);
      totalDistance = d1 + d2;
    } else {
      totalDistance = Math.abs(displacement);
    }

    const points = [];
    const stepsCount = 24;
    for (let i = 0; i <= stepsCount; i++) {
      const ti = (t / stepsCount) * i;
      const tEff = (brakeMode && tStop !== null && ti > tStop) ? tStop : ti;
      const xi = x0 + v0 * tEff + 0.5 * a * tEff * tEff;
      const vi = (brakeMode && tStop !== null && ti >= tStop) ? 0 : (v0 + a * tEff);
      const xGlb = x0 + v0 * ti;
      points.push({ t: ti, x: xi, v: vi, xGlb, vGlb: v0 });
    }

    simState.results = {
      mode: 'glbb', x0, v0, a, t, xFinal, vFinal, displacement, totalDistance, tStop, xStop, brakeMode, compareGlb, points
    };
    simState.totalDuration = t;

    document.getElementById('sim-metrics-grid').innerHTML = `
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
        <span class="text-[11px] text-slate-500 block">Kecepatan Akhir (v)</span>
        <span class="font-mono font-bold text-sm text-science-700">${formatID(vFinal)} m/s</span>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
        <span class="text-[11px] text-slate-500 block">Posisi Akhir (x)</span>
        <span class="font-mono font-bold text-sm text-slate-900">${formatID(xFinal)} m</span>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
        <span class="text-[11px] text-slate-500 block">Perpindahan (s)</span>
        <span class="font-mono font-bold text-sm text-academic-800">${formatID(displacement)} m</span>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
        <span class="text-[11px] text-slate-500 block">Jarak Tempuh Total</span>
        <span class="font-mono font-bold text-sm text-amberAccent-700">${formatID(totalDistance)} m</span>
      </div>
    `;

    let stopInfo = '';
    if (tStop !== null) {
      stopInfo = brakeMode
        ? `\n[Mode Pengereman Aktif] Benda berhenti pada t = ${formatID(tStop)} s di posisi x = ${formatID(xStop)} m.`
        : `\n[Titik Balik v=0] Terjadi pada t = ${formatID(tStop)} s (x = ${formatID(xStop)} m). Jarak ≠ Perpindahan!`;
    }

    document.getElementById('sim-steps-output').textContent =
      `Diketahui: x₀ = ${formatID(x0)} m; v₀ = ${formatID(v0)} m/s; a = ${formatID(a)} m/s²; t = ${formatID(t)} s\n` +
      `Rumus: v = v₀ + a·t  |  s = v₀·t + ½·a·t²\n` +
      `Hasil: v = ${formatID(vFinal)} m/s | Perpindahan = ${formatID(displacement)} m | Jarak = ${formatID(totalDistance)} m` +
      stopInfo;

    document.getElementById('chart1-title').textContent = 'Grafik Posisi x-t (Kurva Parabola)';
    document.getElementById('chart2-title').textContent = 'Grafik Kecepatan v-t (Linear Miring)';
    document.getElementById('canvas-legend').innerHTML = compareGlb
      ? `<span class="text-science-700 font-bold">● GLBB</span> &nbsp; <span class="text-slate-400 font-bold">● Pembanding GLB (a=0)</span>`
      : `<span class="text-science-700 font-bold">● Benda GLBB (a = ${formatID(a)} m/s²)</span>`;
    updateDataTable(['t (s)', 'x (m)', 'v (m/s)'], points.filter((_, idx) => idx % 4 === 0).map(p => [formatID(p.t), formatID(p.x), formatID(p.v)]));

  } else if (mode === 'parabola') {
    const v0 = parseFloat(document.getElementById('para-v0').value);
    const angleDeg = parseFloat(document.getElementById('para-angle').value);
    const h0 = parseFloat(document.getElementById('para-h0').value);
    const g = parseFloat(document.getElementById('para-g').value);

    if (isNaN(v0) || isNaN(angleDeg) || isNaN(h0) || isNaN(g)) {
      return showSimError('Semua kolom masukan Gerak Parabola harus diisi.');
    }
    if (v0 <= 0 || v0 > 100) {
      return showSimError('Kecepatan awal v₀ harus lebih dari 0 sampai 100 m/s.');
    }
    if (angleDeg < 0 || angleDeg > 90) {
      return showSimError('Sudut elevasi θ harus antara 0° sampai 90°.');
    }
    if (h0 < 0 || h0 > 1000) {
      return showSimError('Ketinggian awal h₀ harus antara 0 sampai 1.000 m.');
    }
    // Validasi REQ-4.5.2 & Kasus Uji 10 SRS
    if (angleDeg === 0 && h0 === 0) {
      return showSimError('Sudut 0° ditolak apabila ketinggian awal h₀ = 0 m karena benda tidak melayang.');
    }
    if (g < 1 || g > 30) {
      return showSimError('Percepatan gravitasi g harus antara 1 sampai 30 m/s².');
    }

    const rad = (angleDeg * Math.PI) / 180;
    const vx = v0 * Math.cos(rad);
    const v0y = v0 * Math.sin(rad);
    const tPeak = v0y / g;
    const hMax = h0 + (v0y * v0y) / (2 * g);
    const tTotal = (v0y + Math.sqrt(v0y * v0y + 2 * g * h0)) / g;
    const rangeR = vx * tTotal;
    const vyFinal = v0y - g * tTotal;
    const speedFinal = Math.sqrt(vx * vx + vyFinal * vyFinal);

    const points = [];
    const stepsCount = 30;
    for (let i = 0; i <= stepsCount; i++) {
      const ti = (tTotal / stepsCount) * i;
      const xi = vx * ti;
      const yi = Math.max(0, h0 + v0y * ti - 0.5 * g * ti * ti);
      const vyi = v0y - g * ti;
      points.push({ t: ti, x: xi, y: yi, vx, vy: vyi });
    }

    simState.results = {
      mode: 'parabola', v0, angleDeg, h0, g, vx, v0y, tPeak, hMax, tTotal, rangeR, speedFinal, points
    };
    simState.totalDuration = tTotal;

    document.getElementById('sim-metrics-grid').innerHTML = `
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
        <span class="text-[11px] text-slate-500 block">Tinggi Maks (h_maks)</span>
        <span class="font-mono font-bold text-sm text-amberAccent-700">${formatID(hMax)} m</span>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
        <span class="text-[11px] text-slate-500 block">Jangkauan (R)</span>
        <span class="font-mono font-bold text-sm text-academic-800">${formatID(rangeR)} m</span>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
        <span class="text-[11px] text-slate-500 block">Waktu di Udara (T)</span>
        <span class="font-mono font-bold text-sm text-slate-900">${formatID(tTotal)} s</span>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
        <span class="text-[11px] text-slate-500 block">Laju Menyentuh Tanah</span>
        <span class="font-mono font-bold text-sm text-science-700">${formatID(speedFinal)} m/s</span>
      </div>
    `;

    document.getElementById('sim-steps-output').textContent =
      `Diketahui: v₀ = ${formatID(v0)} m/s; θ = ${formatID(angleDeg)}°; h₀ = ${formatID(h0)} m; g = ${formatID(g)} m/s²\n` +
      `Komponen Awal: vₓ = ${formatID(vx)} m/s (tetap) | v₀ᵧ = ${formatID(v0y)} m/s\n` +
      `Waktu Puncak tₚ = ${formatID(tPeak)} s | Tinggi Maks = ${formatID(hMax)} m\n` +
      `Waktu Udara T = ${formatID(tTotal)} s | Jangkauan R = ${formatID(rangeR)} m`;

    document.getElementById('chart1-title').textContent = 'Grafik Ketinggian terhadap Waktu (y - t)';
    document.getElementById('chart2-title').textContent = 'Grafik Kecepatan Vertikal (vᵧ - t)';
    document.getElementById('canvas-legend').innerHTML = `<span class="text-amberAccent-700 font-bold">● Proyektil 2D</span> &nbsp; <span class="text-academic-800">→ vₓ tetap</span> &nbsp; <span class="text-science-700">↑↓ vᵧ berubah</span>`;
    updateDataTable(['t (s)', 'x (m)', 'y (m)'], points.filter((_, idx) => idx % 5 === 0).map(p => [formatID(p.t), formatID(p.x), formatID(p.y)]));
  }

  // Percepat pemutaran animasi jika durasi gerak > 5 detik (REQ-4.3.7)
  const speedBadge = document.getElementById('sim-speedup-badge');
  if (simState.totalDuration > 5) {
    simState.playbackSpeed = simState.totalDuration / 5;
    speedBadge.classList.remove('hidden');
  } else {
    simState.playbackSpeed = 1;
    speedBadge.classList.add('hidden');
  }

  resetSimAnimation();
}

function updateDataTable(headers, rows) {
  document.getElementById('sim-table-head').innerHTML = headers.map(h => `<th class="p-2 border-b">${h}</th>`).join('');
  document.getElementById('sim-table-body').innerHTML = rows.map(r => `
    <tr class="hover:bg-slate-50">
      ${r.map(cell => `<td class="p-2 text-slate-700">${cell}</td>`).join('')}
    </tr>
  `).join('');
}

function resetSimAnimation() {
  if (simState.animFrameId) cancelAnimationFrame(simState.animFrameId);
  simState.elapsedSimTime = 0;
  simState.isRunning = true;
  simState.isPaused = false;
  simState.lastTimestamp = null;
  document.getElementById('btn-pause-sim').textContent = 'Jeda';
  simState.animFrameId = requestAnimationFrame(animationLoop);
}

function togglePauseSim() {
  if (!simState.results) return;
  if (simState.elapsedSimTime >= simState.totalDuration) {
    resetSimAnimation();
    return;
  }
  simState.isPaused = !simState.isPaused;
  simState.lastTimestamp = null;
  document.getElementById('btn-pause-sim').textContent = simState.isPaused ? 'Lanjutkan' : 'Jeda';
  if (!simState.isPaused) {
    simState.animFrameId = requestAnimationFrame(animationLoop);
  }
}

function animationLoop(timestamp) {
  if (simState.isPaused) return;
  if (!simState.lastTimestamp) simState.lastTimestamp = timestamp;
  const deltaSec = (timestamp - simState.lastTimestamp) / 1000;
  simState.lastTimestamp = timestamp;

  simState.elapsedSimTime += deltaSec * simState.playbackSpeed;
  if (simState.elapsedSimTime >= simState.totalDuration) {
    simState.elapsedSimTime = simState.totalDuration;
    simState.isRunning = false;
  }

  document.getElementById('live-time-display').textContent = formatID(simState.elapsedSimTime);
  drawSimulationFrame();

  if (simState.isRunning) {
    simState.animFrameId = requestAnimationFrame(animationLoop);
  } else {
    document.getElementById('btn-pause-sim').textContent = 'Putar Ulang';
  }
}

function resizeAllCanvases() {
  ['physics-canvas', 'chart-pos-canvas', 'chart-vel-canvas'].forEach(id => {
    const canvas = document.getElementById(id);
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
    }
  });
}

window.addEventListener('resize', () => {
  if (currentPage === 'simulasi') {
    resizeAllCanvases();
    drawSimulationFrame();
  }
});

function drawSimulationFrame() {
  const res = simState.results;
  if (!res) return;

  const canvas = document.getElementById('physics-canvas');
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.width / dpr;
  const h = canvas.height / dpr;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const tNow = simState.elapsedSimTime;

  if (res.mode === 'glb' || res.mode === 'glbb') {
    // Lintasan lurus horizontal
    const trackY = h * 0.62;
    const padX = 45;
    const trackW = w - padX * 2;

    // Tentukan rentang sumbu X
    const allX = res.points.map(p => p.x);
    if (res.mode === 'glbb' && res.compareGlb) {
      res.points.forEach(p => allX.push(p.xGlb));
    }
    let minX = Math.min(0, ...allX);
    let maxX = Math.max(10, ...allX);
    if (maxX === minX) maxX += 10;
    const spanX = maxX - minX;

    const mapX = (val) => padX + ((val - minX) / spanX) * trackW;

    // Gambar Garis Lintasan & Skala
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(padX, trackY);
    ctx.lineTo(w - padX, trackY);
    ctx.stroke();

    // Ticks skala jarak
    ctx.fillStyle = '#64748B';
    ctx.font = '10px JetBrains Mono';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 5; i++) {
      const val = minX + (spanX / 5) * i;
      const px = mapX(val);
      ctx.beginPath();
      ctx.moveTo(px, trackY - 5);
      ctx.lineTo(px, trackY + 5);
      ctx.stroke();
      ctx.fillText(`${Math.round(val)}m`, px, trackY + 18);
    }

    // Hitung posisi benda saat tNow
    let curX = 0;
    let curV = 0;
    if (res.mode === 'glb') {
      curX = res.x0 + res.v * tNow;
      curV = res.v;
    } else {
      const tEff = (res.brakeMode && res.tStop !== null && tNow > res.tStop) ? res.tStop : tNow;
      curX = res.x0 + res.v0 * tEff + 0.5 * res.a * tEff * tEff;
      curV = (res.brakeMode && res.tStop !== null && tNow >= res.tStop) ? 0 : (res.v0 + res.a * tEff);

      // Gambar benda pembanding GLB jika dicentang
      if (res.compareGlb) {
        const glbX = res.x0 + res.v0 * tNow;
        const pxGlb = mapX(glbX);
        ctx.fillStyle = '#94A3B8';
        ctx.beginPath();
        ctx.arc(pxGlb, trackY - 34, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.fillText(`GLB: ${formatID(glbX, 1)}m`, pxGlb, trackY - 48);
      }

      // Tandai titik berhenti v=0 jika ada
      if (res.tStop !== null) {
        const stopPx = mapX(res.xStop);
        ctx.strokeStyle = '#D97706';
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(stopPx, trackY - 40);
        ctx.lineTo(stopPx, trackY + 8);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#B45309';
        ctx.fillText(`v=0 (${formatID(res.xStop, 1)}m)`, stopPx, trackY + 32);
      }
    }

    const objPx = mapX(curX);
    const objColor = res.mode === 'glb' ? '#1E40AF' : '#059669';

    // Gambar Benda Utama
    ctx.fillStyle = objColor;
    ctx.beginPath();
    ctx.arc(objPx, trackY - 14, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Vektor Kecepatan
    if (Math.abs(curV) > 0.05) {
      const dir = curV > 0 ? 1 : -1;
      const arrowLen = Math.min(55, Math.max(20, Math.abs(curV) * 1.5)) * dir;
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(objPx, trackY - 14);
      ctx.lineTo(objPx + arrowLen, trackY - 14);
      ctx.stroke();
    }

    // Label Telemetry Real-time di pojok kiri atas canvas
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 11px JetBrains Mono';
    ctx.fillText(`Posisi x(t) = ${formatID(curX)} m`, 16, 22);
    ctx.fillStyle = objColor;
    ctx.fillText(`Kecepatan v(t) = ${formatID(curV)} m/s`, 16, 38);

  } else if (res.mode === 'parabola') {
    // Skala proporsional 2D (REQ-4.5.4)
    const padL = 45, padR = 30, padT = 28, padB = 34;
    const drawW = w - padL - padR;
    const drawH = h - padT - padB;

    const maxRange = Math.max(5, res.rangeR);
    const maxHeight = Math.max(3, res.hMax);
    const scale = Math.min(drawW / maxRange, drawH / maxHeight);

    const originX = padL;
    const originY = h - padB;

    // Sumbu X dan Y
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(originX, padT - 10);
    ctx.lineTo(originX, originY);
    ctx.lineTo(w - padR + 10, originY);
    ctx.stroke();

    // Gambar jejak lintasan putus-putus
    ctx.strokeStyle = '#CBD5E1';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    res.points.forEach((p, idx) => {
      const px = originX + p.x * scale;
      const py = originY - p.y * scale;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Posisi saat tNow
    const curX = res.vx * tNow;
    const curY = Math.max(0, res.h0 + res.v0y * tNow - 0.5 * res.g * tNow * tNow);
    const curVy = res.v0y - res.g * tNow;

    const px = originX + curX * scale;
    const py = originY - curY * scale;

    // Vektor komponen vx (biru) dan vy (hijau) REQ-4.5.5
    ctx.strokeStyle = '#1E40AF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.min(45, res.vx * 1.5), py);
    ctx.stroke();

    ctx.strokeStyle = '#059669';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py - Math.max(-45, Math.min(45, curVy * 1.5)));
    ctx.stroke();

    // Proyektil
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fill();

    // Label telemetry
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 11px JetBrains Mono';
    ctx.fillText(`x = ${formatID(curX)} m | y = ${formatID(curY)} m`, 56, 20);
    ctx.fillStyle = '#1E40AF';
    ctx.fillText(`vₓ = ${formatID(res.vx)} m/s | vᵧ = ${formatID(curVy)} m/s`, 56, 36);
  }

  ctx.restore();
  drawCharts(tNow);
}

function drawCharts(tNow) {
  const res = simState.results;
  if (!res) return;

  const posData = res.points.map(p => ({ t: p.t, val: res.mode === 'parabola' ? p.y : p.x }));
  const velData = res.points.map(p => ({ t: p.t, val: res.mode === 'parabola' ? p.vy : p.v }));

  renderSingleLineChart('chart-pos-canvas', posData, tNow, res.totalDuration, '#1E40AF');
  renderSingleLineChart('chart-vel-canvas', velData, tNow, res.totalDuration, '#059669');
}

function renderSingleLineChart(canvasId, series, tNow, maxT, colorHex) {
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.width / dpr;
  const h = canvas.height / dpr;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const padL = 38, padR = 14, padT = 14, padB = 22;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const vals = series.map(d => d.val);
  let minV = Math.min(0, ...vals);
  let maxV = Math.max(1, ...vals);
  if (maxV === minV) { maxV += 5; minV -= 5; }
  const spanV = maxV - minV;

  const toX = (t) => padL + (t / (maxT || 1)) * plotW;
  const toY = (v) => padT + plotH - ((v - minV) / spanV) * plotH;

  // Sumbu dasar
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + plotH);
  ctx.lineTo(w - padR, padT + plotH);
  ctx.stroke();

  // Label sumbu Y
  ctx.fillStyle = '#64748B';
  ctx.font = '9px JetBrains Mono';
  ctx.textAlign = 'right';
  ctx.fillText(Math.round(maxV), padL - 4, padT + 8);
  ctx.fillText(Math.round(minV), padL - 4, padT + plotH);

  // Kurva penuh (bayangan tipis)
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  series.forEach((pt, idx) => {
    const px = toX(pt.t), py = toY(pt.val);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Kurva aktif sesuai progres waktu tNow
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  let lastPt = series[0];
  series.forEach((pt, idx) => {
    if (pt.t <= tNow + 0.001) {
      const px = toX(pt.t), py = toY(pt.val);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      lastPt = pt;
    }
  });
  ctx.stroke();

  // Titik indikator berjalan
  if (lastPt) {
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.arc(toX(lastPt.t), toY(lastPt.val), 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
