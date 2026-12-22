// ==============================================
// STORAGE & DEFAULT STATE
// ==============================================
const STORAGE_KEY = 'soubella_station_official_v2';

const WORKERS = [
  'ذبيحي الشريف',
  'خلف الله عبد المالك',
  'عاشور يعقوب',
  'حاجي حسين'
];

function getNowFormatted() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`
  };
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createDefaultDraft() {
  const now = getNowFormatted();
  return {
    date: now.date,
    time: now.time,
    from: WORKERS[0],
    to: WORKERS[1],
    pressure: '2 بار',
    equipment: [
      {
        id: 'extinguishers',
        label: 'مطفآت الحريق (3 وحدات)',
        options: ['0/3 سليمة (3 صيانة)', '1/3 سليمة (2 صيانة)', '2/3 سليمة (1 صيانة)', '3/3 سليمة وجاهزة'],
        value: '0/3 سليمة (3 صيانة)',
        warningValues: ['0/3 سليمة (3 صيانة)', '1/3 سليمة (2 صيانة)', '2/3 سليمة (1 صيانة)']
      },
      { id: 'cable', label: 'كابل الكهرباء', options: ['سليم', 'يحتاج صيانة'], value: 'سليم', warningValues: ['يحتاج صيانة'] },
      { id: 'ac', label: 'المكيف', options: ['يعمل جيداً', 'عطل / صيانة'], value: 'يعمل جيداً', warningValues: ['عطل / صيانة'] },
      { id: 'room', label: 'حالة الغرفة', options: ['جيدة ونظيفة', 'تحتاج تنظيف'], value: 'جيدة ونظيفة', warningValues: ['تحتاج تنظيف'] },
      { id: 'station', label: 'حالة المحطة', options: ['تعمل بشكل عادي', 'متوقفة / صيانة'], value: 'تعمل بشكل عادي', warningValues: ['متوقفة / صيانة'] },
      { id: 'pipes', label: 'حالة الأنابيب', options: ['سليمة لا تسرب', 'يوجد تسرب'], value: 'سليمة لا تسرب', warningValues: ['يوجد تسرب'] },
      { id: 'tanks', label: 'حالة الخزانات', options: ['سليمة ومؤمَّنة', 'تحتاج متابعة'], value: 'سليمة ومؤمَّنة', warningValues: ['تحتاج متابعة'] },
      { id: 'container', label: 'حالة الحاوية (المحطة)', options: ['مغلقة وآمنة', 'ملاحظة أمنية'], value: 'مغلقة وآمنة', warningValues: ['ملاحظة أمنية'] }
    ],
    solutions: [
      { id: 'cl', name: 'خزان محلول الكلور (NaOCl)', status: 'جيد', note: '' },
      { id: 'hcl', name: 'خزان محلول الأسيد (HCl)', status: 'جيد', note: '' },
      { id: 'naoh', name: 'خزان محلول السود (Soude / NaOH)', status: 'جيد', note: '' }
    ],
    tasks: [
      { text: 'فحص وجود وسلامة مطفآت الحريق الثلاث', done: false },
      { text: 'تفقد كابل الكهرباء وعمل المكيف داخل الغرفة', done: false },
      { text: 'التأكد من عدم وجود تسرب في الأنابيب والخزانات', done: false },
      { text: 'فحص ضغط المضخات ومستوى عمل المحطة', done: false },
      { text: 'التأكد من إغلاق وأمان الحاوية وأقفال الغرفة', done: false },
      { text: 'تنظيف وترتيب غرفة التحكم ومحيط المحطة', done: false }
    ],
    visitors: [{ name: '', entry: '', exit: '' }],
    confirmInventory: true,
    confirmKeys: true,
    notes: ''
  };
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { draft: createDefaultDraft(), history: [], lastHandoverAt: null };
    const parsed = JSON.parse(raw);
    return {
      draft: Object.assign(createDefaultDraft(), parsed.draft || {}),
      history: Array.isArray(parsed.history) ? parsed.history : [],
      lastHandoverAt: parsed.lastHandoverAt || null
    };
  } catch {
    return { draft: createDefaultDraft(), history: [], lastHandoverAt: null };
  }
}

function persistStore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {}
}

const store = loadStore();
const state = store.draft;
let activeHistoryPreview = null; // null = live draft preview
let deferredInstallPrompt = null;

// Sync form inputs from state on load
function syncStaticInputsFromState() {
  document.getElementById('input-date').value = state.date;
  document.getElementById('input-time').value = state.time;
  document.getElementById('input-handover-from').value = state.from;
  document.getElementById('input-handover-to').value = state.to;
  document.getElementById('confirm-inventory').checked = Boolean(state.confirmInventory);
  document.getElementById('confirm-keys').checked = Boolean(state.confirmKeys);
  document.getElementById('input-notes').value = state.notes || '';
}

function saveDraft() {
  state.date = document.getElementById('input-date').value;
  state.time = document.getElementById('input-time').value;
  state.from = document.getElementById('input-handover-from').value;
  state.to = document.getElementById('input-handover-to').value;
  state.confirmInventory = document.getElementById('confirm-inventory').checked;
  state.confirmKeys = document.getElementById('confirm-keys').checked;
  state.notes = document.getElementById('input-notes').value;
  renderWorkersCycleStrip();
  persistStore();
}

function setNowDateTime() {
  const now = getNowFormatted();
  document.getElementById('input-date').value = now.date;
  document.getElementById('input-time').value = now.time;
  saveDraft();
  showToast('تم تحديث التاريخ والوقت الحالي', '🕒');
}

function rotateWorkers() {
  const curIdx = WORKERS.indexOf(document.getElementById('input-handover-from').value.trim());
  const nextFromIdx = curIdx === -1 ? 0 : (curIdx + 1) % WORKERS.length;
  const nextToIdx = (nextFromIdx + 1) % WORKERS.length;
  document.getElementById('input-handover-from').value = WORKERS[nextFromIdx];
  document.getElementById('input-handover-to').value = WORKERS[nextToIdx];
  saveDraft();
  showToast(`تم التبديل: ${WORKERS[nextFromIdx]} ← ${WORKERS[nextToIdx]}`, '🔄');
}

function updateCountdownBadge() {
  const el = document.getElementById('shift-countdown-badge');
  if (!store.lastHandoverAt) {
    el.textContent = 'تبادل كل 24 ساعة';
    return;
  }
  const rem = 24 * 3600000 - (Date.now() - store.lastHandoverAt);
  if (rem <= 0) {
    el.textContent = 'حان موعد التسليم!';
    return;
  }
  const h = Math.floor(rem / 3600000);
  const m = Math.floor((rem % 3600000) / 60000);
  el.textContent = `متبقي: ${h}س ${m}د`;
}

function renderWorkersCycleStrip() {
  const strip = document.getElementById('workers-cycle-strip');
  const fromVal = state.from.trim();
  const toVal = state.to.trim();
  strip.innerHTML = WORKERS.map((w) => {
    const isFrom = w === fromVal;
    const isTo = w === toVal;
    const cls = isFrom
      ? 'bg-[#0e2e52] text-[#f8e7b9] border-[#c59b41]'
      : isTo
      ? 'bg-emerald-100 text-emerald-900 border-emerald-500'
      : 'bg-slate-100 text-slate-600 border-slate-200';
    const role = isFrom ? ' (مسلِّم)' : isTo ? ' (مستلِم)' : '';
    return `<span class="px-2 py-0.5 rounded-lg border text-[11px] font-bold ${cls}">${escapeHtml(w.split(' ')[0])}${role}</span>`;
  }).join('');
}

// ==============================================
// RENDER FORM FUNCTIONS
// ==============================================
function renderPressureButtons() {
  const btns = [
    { id: 'btn-pressure-0', val: '0 بار', activeClass: 'border-red-600 bg-red-50 text-red-700 ring-2 ring-red-200' },
    { id: 'btn-pressure-1', val: '1 بار', activeClass: 'border-amber-500 bg-amber-50 text-amber-800 ring-2 ring-amber-200' },
    { id: 'btn-pressure-2', val: '2 بار', activeClass: 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-200' }
  ];
  btns.forEach((b) => {
    const el = document.getElementById(b.id);
    el.className = 'pressure-btn py-3 px-2 rounded-xl border-2 font-extrabold text-base sm:text-lg transition-all flex flex-col items-center gap-1 ' +
      (state.pressure === b.val ? b.activeClass : 'border-slate-200 text-slate-600 hover:bg-slate-50');
  });
}

function setPressure(val) {
  state.pressure = val;
  renderPressureButtons();
  persistStore();
}

function renderSolutionsForm() {
  const container = document.getElementById('solutions-form-container');
  container.innerHTML = state.solutions.map((sol, idx) => `
    <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="font-extrabold text-sm text-[#0b2545]">${escapeHtml(sol.name)}</span>
        <div class="flex items-center gap-1.5">
          ${['جيد', 'متوسط', 'ضعيف'].map((status) => {
            const isActive = sol.status === status;
            let colorClass = 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100';
            let icon = '⚪';
            if (status === 'جيد') { icon = '🟢'; if (isActive) colorClass = 'bg-emerald-100 border-emerald-600 text-emerald-800 ring-2 ring-emerald-200'; }
            if (status === 'متوسط') { icon = '🟡'; if (isActive) colorClass = 'bg-amber-100 border-amber-500 text-amber-800 ring-2 ring-amber-200'; }
            if (status === 'ضعيف') { icon = '🔴'; if (isActive) colorClass = 'bg-red-100 border-red-600 text-red-800 ring-2 ring-red-200'; }
            return `<button type="button" onclick="setSolutionStatus(${idx}, '${status}')" class="px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${colorClass}">${icon} ${status}</button>`;
          }).join('')}
        </div>
      </div>
      <input type="text" value="${escapeHtml(sol.note)}" oninput="setSolutionNote(${idx}, this.value)" placeholder="ملاحظة قصيرة حول ${escapeHtml(sol.name)}..." class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white focus:border-[#0e2e52] outline-none" />
    </div>
  `).join('');
}

function setSolutionStatus(idx, status) {
  state.solutions[idx].status = status;
  renderSolutionsForm();
  persistStore();
}

function setSolutionNote(idx, note) {
  state.solutions[idx].note = note;
  persistStore();
}

function renderEquipmentForm() {
  const container = document.getElementById('equipment-form-container');
  container.innerHTML = state.equipment.map((eq, idx) => {
    const isWarning = eq.warningValues.includes(eq.value);
    return `
      <div class="p-3 rounded-xl border ${isWarning ? 'bg-amber-50 border-amber-300' : 'bg-slate-50 border-slate-200'} flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span class="font-bold text-xs sm:text-sm text-[#0b2545]">${isWarning ? '⚠️' : '✅'} ${escapeHtml(eq.label)}</span>
        <select onchange="setEquipmentValue(${idx}, this.value)" class="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 outline-none focus:border-[#0e2e52]">
          ${eq.options.map((opt) => `<option value="${escapeHtml(opt)}" ${eq.value === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
        </select>
      </div>
    `;
  }).join('');
}

function setEquipmentValue(idx, val) {
  state.equipment[idx].value = val;
  renderEquipmentForm();
  persistStore();
}

function setAllEquipmentOk() {
  state.equipment.forEach((eq) => {
    const okOpt = eq.options.find((o) => !eq.warningValues.includes(o));
    if (okOpt) eq.value = okOpt;
  });
  renderEquipmentForm();
  persistStore();
  showToast('تم تعيين جميع المعدات كسليمة', '✅');
}

function renderTasksForm() {
  const container = document.getElementById('tasks-form-container');
  const doneCount = state.tasks.filter((t) => t.done).length;
  document.getElementById('tasks-counter-badge').textContent = `${doneCount} / ${state.tasks.length} مكتملة`;

  container.innerHTML = state.tasks.map((task, idx) => `
    <div class="flex items-center gap-2 p-3 rounded-xl border transition-all ${task.done ? 'bg-emerald-50 border-emerald-400' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'}">
      <label class="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
        <input type="checkbox" ${task.done ? 'checked' : ''} onchange="toggleTask(${idx})" class="w-4 h-4 accent-emerald-600 rounded shrink-0" />
        <span class="text-xs sm:text-sm font-semibold ${task.done ? 'text-emerald-900 line-through' : 'text-slate-800'}">${escapeHtml(task.text)}</span>
      </label>
      ${idx >= 6 ? `<button type="button" onclick="removeTask(${idx})" class="text-xs text-red-600 font-bold px-1.5" aria-label="حذف">✕</button>` : ''}
    </div>
  `).join('');
}

function toggleTask(idx) {
  state.tasks[idx].done = !state.tasks[idx].done;
  renderTasksForm();
  persistStore();
}

function addTask(e) {
  e.preventDefault();
  const inp = document.getElementById('new-task-input');
  const text = inp.value.trim();
  if (!text) return;
  state.tasks.push({ text, done: false });
  inp.value = '';
  renderTasksForm();
  persistStore();
  showToast('تمت إضافة المهمة', '✅');
}

function removeTask(idx) {
  state.tasks.splice(idx, 1);
  renderTasksForm();
  persistStore();
}

function resetTasks() {
  state.tasks.forEach((t) => { t.done = false; });
  renderTasksForm();
  persistStore();
  showToast('تم تصفير علامات المهام', '🔄');
}

function renderVisitorsForm() {
  const container = document.getElementById('visitors-form-container');
  container.innerHTML = state.visitors.map((v, idx) => `
    <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-slate-50 p-3 rounded-xl border border-slate-200">
      <div class="sm:col-span-6">
        <label class="block text-[11px] font-bold text-slate-500 mb-1">الاسم واللقب</label>
        <input type="text" value="${escapeHtml(v.name)}" oninput="updateVisitor(${idx}, 'name', this.value)" placeholder="اسم الزائر..." class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm outline-none focus:border-[#0e2e52]" />
      </div>
      <div class="sm:col-span-2">
        <label class="block text-[11px] font-bold text-slate-500 mb-1">ساعة الدخول</label>
        <input type="text" value="${escapeHtml(v.entry)}" oninput="updateVisitor(${idx}, 'entry', this.value)" placeholder="00:00" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-center outline-none focus:border-[#0e2e52]" />
      </div>
      <div class="sm:col-span-2">
        <label class="block text-[11px] font-bold text-slate-500 mb-1">ساعة الخروج</label>
        <input type="text" value="${escapeHtml(v.exit)}" oninput="updateVisitor(${idx}, 'exit', this.value)" placeholder="00:00" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-center outline-none focus:border-[#0e2e52]" />
      </div>
      <div class="sm:col-span-2 flex justify-end sm:pt-4">
        ${state.visitors.length > 1
          ? `<button type="button" onclick="removeVisitorRow(${idx})" class="text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg border border-red-200 transition-all">حذف</button>`
          : `<span class="text-[11px] text-slate-400 px-2">صف افتراضي</span>`}
      </div>
    </div>
  `).join('');
}

function updateVisitor(idx, field, val) {
  state.visitors[idx][field] = val;
  persistStore();
}

function addVisitorRow() {
  state.visitors.push({ name: '', entry: '', exit: '' });
  renderVisitorsForm();
  persistStore();
}

function removeVisitorRow(idx) {
  state.visitors.splice(idx, 1);
  renderVisitorsForm();
  persistStore();
}

// ==============================================
// REPORT DATA & PREVIEW RENDERING
// ==============================================
function getPreviewSource() {
  if (activeHistoryPreview) return activeHistoryPreview;
  saveDraft();
  return state;
}

function countWarnings(src) {
  let warningCount = 0;
  src.equipment.forEach((eq) => {
    if (eq.warningValues.includes(eq.value)) warningCount++;
  });
  if (src.pressure === '0 بار') warningCount++;
  src.solutions.forEach((sol) => {
    if (sol.status === 'ضعيف') warningCount++;
  });
  return warningCount;
}

function renderReportPreview() {
  const src = getPreviewSource();
  const isSaved = Boolean(activeHistoryPreview);

  document.getElementById('viewing-history-badge').classList.toggle('hidden', !isSaved);
  document.getElementById('save-handover-bar').classList.toggle('hidden', isSaved);
  document.getElementById('preview-back-btn').innerHTML = isSaved
    ? '<span>← العودة للسجل</span>'
    : '<span>← العودة للتعديل</span>';

  const date = src.date || '—';
  const time = src.time || '—';
  const from = src.from || '—';
  const to = src.to || '—';

  document.getElementById('rep-datetime').textContent = `${date} | ${time}`;
  document.getElementById('rep-from').textContent = from;
  document.getElementById('rep-to').textContent = to;
  document.getElementById('rep-sig-from').textContent = from;
  document.getElementById('rep-sig-to').textContent = to;

  // Equipment
  document.getElementById('rep-equipment-body').innerHTML = src.equipment.map((eq, i) => {
    const isWarning = eq.warningValues.includes(eq.value);
    const rowBg = isWarning ? 'bg-amber-50' : (i % 2 === 0 ? 'bg-white' : 'bg-slate-50/70');
    return `
      <tr class="${rowBg}">
        <td class="py-1.5 px-3 font-bold text-[#0b2545]">${escapeHtml(eq.label)}</td>
        <td class="py-1.5 px-3 font-bold ${isWarning ? 'text-amber-800' : 'text-emerald-700'}">
          ${isWarning ? '⚠️' : '✅'} ${escapeHtml(eq.value)}
        </td>
      </tr>
    `;
  }).join('');

  // Pressure
  document.getElementById('rep-pressure-badges').innerHTML = ['0 بار', '1 بار', '2 بار'].map((p) => {
    const active = src.pressure === p;
    let cls = 'bg-slate-100 text-slate-400 border-slate-200 opacity-60';
    if (active) {
      if (p === '0 بار') cls = 'bg-red-100 text-red-800 border-red-600 ring-2 ring-red-200 scale-105';
      if (p === '1 بار') cls = 'bg-amber-100 text-amber-800 border-amber-500 ring-2 ring-amber-200 scale-105';
      if (p === '2 بار') cls = 'bg-emerald-100 text-emerald-800 border-emerald-600 ring-2 ring-emerald-200 scale-105';
    }
    return `<span class="px-3 py-1 rounded-full border font-extrabold text-xs sm:text-sm ${cls}">${active ? '● ' : ''}${p}</span>`;
  }).join('');

  // Solutions
  document.getElementById('rep-solutions-body').innerHTML = src.solutions.map((sol, i) => {
    let badge = '<span class="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">🟢 جيد</span>';
    if (sol.status === 'متوسط') badge = '<span class="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-xs">🟡 متوسط</span>';
    if (sol.status === 'ضعيف') badge = '<span class="inline-block px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 font-bold text-xs">🔴 ضعيف</span>';
    return `
      <tr class="${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}">
        <td class="py-1.5 px-3 font-bold text-[#0b2545]">${escapeHtml(sol.name)}</td>
        <td class="py-1.5 px-3 text-center">${badge}</td>
        <td class="py-1.5 px-3 text-slate-700 font-medium">${escapeHtml(sol.note) || '—'}</td>
      </tr>
    `;
  }).join('');

  // Tasks
  const doneCount = src.tasks.filter((t) => t.done).length;
  document.getElementById('rep-tasks-header').textContent = `قسم 3: المهام اليومية (${doneCount}/${src.tasks.length} مكتملة)`;
  document.getElementById('rep-tasks-body').innerHTML = src.tasks.map((t) => `
    <div class="flex items-center gap-2 ${t.done ? 'text-emerald-800 font-bold' : 'text-slate-600 font-medium'}">
      <span class="text-sm">${t.done ? '✅' : '⬜'}</span>
      <span>${escapeHtml(t.text)}</span>
    </div>
  `).join('');

  // Confirmation
  document.getElementById('rep-confirm-inv').textContent = `${src.confirmInventory ? '✅' : '⬜'} مطابقة الجرد الفعلي بين العاملين`;
  document.getElementById('rep-confirm-keys').textContent = `${src.confirmKeys ? '✅' : '⬜'} استلام المفاتيح وعهدة المحطة`;

  // Visitors
  document.getElementById('rep-visitors-body').innerHTML = src.visitors.map((v) => `
    <tr class="h-8">
      <td class="py-1.5 px-3 font-semibold text-slate-800">${v.name ? escapeHtml(v.name) : '&nbsp;'}</td>
      <td class="py-1.5 px-3 text-center font-semibold text-slate-800">${v.entry ? escapeHtml(v.entry) : '&nbsp;'}</td>
      <td class="py-1.5 px-3 text-center font-semibold text-slate-800">${v.exit ? escapeHtml(v.exit) : '&nbsp;'}</td>
    </tr>
  `).join('');

  // Notes
  document.getElementById('rep-notes').textContent = (src.notes && src.notes.trim()) ? src.notes : ' ';

  // Overall status
  const warningCount = countWarnings(src);
  const overallEl = document.getElementById('rep-overall-status');
  if (warningCount === 0) {
    overallEl.className = 'rounded-lg py-2 px-4 text-center font-black text-xs sm:text-sm mb-6 border-2 bg-emerald-100 border-emerald-600 text-emerald-900';
    overallEl.textContent = '🟢 الحالة العامة: المحطة تعمل بشكل ممتاز ولا توجد أي ملاحظات صيانة';
  } else {
    overallEl.className = 'rounded-lg py-2 px-4 text-center font-black text-xs sm:text-sm mb-6 border-2 bg-amber-100 border-[#c59b41] text-[#6b4f10]';
    overallEl.textContent = `🟡 الحالة العامة: توجد ${warningCount} ${warningCount === 1 ? 'حالة تحتاج' : 'حالات تحتاج'} متابعة / صيانة`;
  }
}

function buildWhatsAppText(src) {
  const warningCount = countWarnings(src);
  const doneCount = src.tasks.filter((t) => t.done).length;
  const activeVisitors = src.visitors.filter((v) => v.name && v.name.trim());
  const pIcon = src.pressure === '0 بار' ? '🔴' : src.pressure === '1 بار' ? '🟡' : '🟢';

  const lines = [
    `*📋 تقرير تسليم واستلام الجرد — محطة سد سوبلة مقرة*`,
    `الجزائرية للمياه — وحدة المسيلة — مركز مقرة`,
    `━━━━━━━━━━━━━━━━`,
    `📅 التاريخ: ${src.date || '—'} | ⏰ الساعة: ${src.time || '—'}`,
    `🔄 نظام النوبة: تبادل كل 24 ساعة`,
    `👤 العامل المسلِّم: *${src.from || '—'}*`,
    `👥 العامل المستلِم: *${src.to || '—'}*`,
    ``,
    `*🛠️ جرد المعدات وحالة المحطة:*`,
    ...src.equipment.map((eq) => `${eq.warningValues.includes(eq.value) ? '⚠️' : '✅'} ${eq.label}: ${eq.value}`),
    ``,
    `*⏱️ مؤشر الخرج (الضغط):* ${pIcon} ${src.pressure}`,
    ``,
    `*🧪 حالة خزانات المحاليل الكيميائية:*`,
    ...src.solutions.map((s) => {
      const ic = s.status === 'جيد' ? '🟢' : s.status === 'متوسط' ? '🟡' : '🔴';
      return `${ic} ${s.name}: ${s.status}${s.note && s.note.trim() ? ` (${s.note.trim()})` : ''}`;
    }),
    ``,
    `*📝 المهام اليومية (${doneCount}/${src.tasks.length} مكتملة):*`,
    ...src.tasks.map((t) => `${t.done ? '✅' : '⬜'} ${t.text}`),
    ``,
    `*🔐 تأكيد التسليم:*`,
    `${src.confirmInventory ? '✅' : '⬜'} مطابقة الجرد الفعلي بين العاملين`,
    `${src.confirmKeys ? '✅' : '⬜'} استلام المفاتيح وعهدة المحطة`
  ];

  if (activeVisitors.length) {
    lines.push(
      ``,
      `*👥 سجل دخول الزوار:*`,
      ...activeVisitors.map((v) => `• ${v.name} (دخول: ${v.entry || '—'} | خروج: ${v.exit || '—'})`)
    );
  }
  if (src.notes && src.notes.trim()) {
    lines.push(``, `*💬 ملاحظات إضافية:*`, src.notes.trim());
  }
  lines.push(
    ``,
    `━━━━━━━━━━━━━━━━`,
    warningCount === 0
      ? '🟢 الحالة العامة: المحطة تعمل بشكل ممتاز ولا توجد أي ملاحظات صيانة'
      : `🟡 الحالة العامة: توجد ${warningCount} ${warningCount === 1 ? 'حالة تحتاج' : 'حالات تحتاج'} متابعة / صيانة`
  );
  return lines.join('\n');
}

// ==============================================
// HISTORY MANAGEMENT
// ==============================================
function updateHistoryCounters() {
  document.getElementById('history-count-tab').textContent = store.history.length;
  document.getElementById('history-total-badge').textContent = `${store.history.length} تقرير`;
}

function renderHistoryList() {
  updateHistoryCounters();
  const container = document.getElementById('history-list-container');
  if (store.history.length === 0) {
    container.innerHTML = `
      <div class="text-center py-10 space-y-2">
        <div class="text-4xl">🗂️</div>
        <p class="font-bold text-slate-700">لا توجد تقارير محفوظة بعد</p>
        <p class="text-xs text-slate-500">افتح «معاينة التقرير» ثم اضغط «حفظ التسليم وتدوير النوبة» ليُحفظ هنا.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = store.history.map((entry, idx) => {
    const warnings = countWarnings(entry);
    const done = entry.tasks.filter((t) => t.done).length;
    const badgeCls = warnings === 0
      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
      : 'bg-amber-100 text-amber-900 border-amber-300';
    const badgeText = warnings === 0 ? 'ممتاز' : `${warnings} ملاحظة`;
    return `
      <article class="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="font-extrabold text-sm text-[#0b2545]">${escapeHtml(entry.from)} ← ${escapeHtml(entry.to)}</h3>
            <span class="px-2 py-0.5 rounded-full border text-[11px] font-bold ${badgeCls}">${badgeText}</span>
          </div>
          <p class="text-xs text-slate-600 font-semibold">📅 ${escapeHtml(entry.date)} | ⏰ ${escapeHtml(entry.time)} • ⏱️ ${escapeHtml(entry.pressure)} • 📝 ${done}/${entry.tasks.length} مهام</p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button type="button" onclick="openHistoryReport(${idx})" class="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-[#0e2e52] text-[#f8e7b9] border border-[#c59b41] text-xs font-bold">عرض وتصدير</button>
          <button type="button" onclick="deleteHistoryReport(${idx})" class="px-3 py-2 rounded-xl bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold">حذف</button>
        </div>
      </article>
    `;
  }).join('');
}

function saveHandoverToHistory() {
  saveDraft();
  const snapshot = clone(state);
  snapshot.id = 'rep_' + Date.now();
  snapshot.savedAt = Date.now();
  store.history.unshift(snapshot);
  store.lastHandoverAt = snapshot.savedAt;

  // Rotate workers for next 24h shift
  const nextFrom = state.to.trim() || WORKERS[0];
  const idx = WORKERS.indexOf(nextFrom);
  const nextTo = idx !== -1 ? WORKERS[(idx + 1) % WORKERS.length] : WORKERS[0];
  state.from = nextFrom;
  state.to = nextTo;
  const now = getNowFormatted();
  state.date = now.date;
  state.time = now.time;
  state.notes = '';
  state.visitors = [{ name: '', entry: '', exit: '' }];

  if (document.getElementById('reset-tasks-on-save').checked) {
    state.tasks.forEach((t) => { t.done = false; });
  }

  persistStore();
  syncStaticInputsFromState();
  renderWorkersCycleStrip();
  renderTasksForm();
  renderVisitorsForm();
  updateCountdownBadge();
  updateHistoryCounters();

  switchView('history');
  showToast('تم حفظ التسليم وتدوير النوبة للـ 24 ساعة القادمة!', '💾');
}

function openHistoryReport(idx) {
  activeHistoryPreview = store.history[idx] || null;
  if (!activeHistoryPreview) return;
  switchView('preview', true);
}

function deleteHistoryReport(idx) {
  if (!confirm('هل تريد حذف هذا التقرير من السجل؟')) return;
  store.history.splice(idx, 1);
  persistStore();
  renderHistoryList();
  showToast('تم حذف التقرير من السجل', '🗑️');
}

// ==============================================
// VIEW SWITCHING & EXPORTS
// ==============================================
function switchView(view, keepHistoryPreview = false) {
  if (view === 'preview' && !keepHistoryPreview) {
    activeHistoryPreview = null;
  }
  if (view === 'form' && activeHistoryPreview) {
    activeHistoryPreview = null;
    view = 'history';
  }

  const formSec = document.getElementById('form-section');
  const prevSec = document.getElementById('preview-section');
  const histSec = document.getElementById('history-section');
  const tabForm = document.getElementById('tab-form-btn');
  const tabPrev = document.getElementById('tab-preview-btn');
  const tabHist = document.getElementById('tab-history-btn');

  formSec.classList.toggle('hidden', view !== 'form');
  prevSec.classList.toggle('hidden', view !== 'preview');
  histSec.classList.toggle('hidden', view !== 'history');

  tabForm.className = `nav-tab ${view === 'form' ? 'active' : 'idle'} flex-1 sm:flex-none px-3 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap`;
  tabPrev.className = `nav-tab ${view === 'preview' ? 'active' : 'idle'} flex-1 sm:flex-none px-3 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap`;
  tabHist.className = `nav-tab ${view === 'history' ? 'active' : 'idle'} flex-1 sm:flex-none px-3 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap`;

  if (view === 'preview') renderReportPreview();
  if (view === 'history') renderHistoryList();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showToast(text, icon = '✅') {
  const toast = document.getElementById('toast-msg');
  document.getElementById('toast-text').textContent = text;
  document.getElementById('toast-icon').textContent = icon;
  toast.classList.remove('hidden');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.add('hidden'), 3200);
}

async function copyReportText() {
  const text = buildWhatsAppText(getPreviewSource());
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      showToast('تم نسخ نص التقرير للواتساب!', '📋');
      return;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast('تم نسخ نص التقرير للواتساب!', '📋');
  } catch {
    showToast('تعذّر النسخ التلقائي', '⚠️');
  }
}

async function generateReportCanvas() {
  if (typeof html2canvas !== 'function') {
    throw new Error('html2canvas unavailable (offline?)');
  }
  const target = document.getElementById('report-capture-area');
  target.classList.add('capture-export-mode');
  try {
    return await html2canvas(target, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false
    });
  } finally {
    target.classList.remove('capture-export-mode');
  }
}

async function downloadReportImage() {
  const btn = document.getElementById('btn-download-img');
  const originalText = btn.innerHTML;
  btn.innerHTML = '<span>⏳ جاري تجهيز الصورة...</span>';
  btn.disabled = true;

  try {
    const canvas = await generateReportCanvas();
    const src = getPreviewSource();
    const dateStr = (src.date || 'report').replace(/\//g, '-');
    const link = document.createElement('a');
    link.download = `تقرير_محطة_سد_سوبلة_${dateStr}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('تم تحميل صورة التقرير بنجاح!', '🖼️');
  } catch (err) {
    console.error(err);
    showToast('تعذّر تصدير الصورة (تحقق من الإنترنت أو استخدم الطباعة)', '⚠️');
  } finally {
    btn.innerHTML = originalText;
    btn.disabled = false;
  }
}

async function shareReportImageOrText() {
  const src = getPreviewSource();
  const text = buildWhatsAppText(src);
  const btn = document.getElementById('btn-share-img');
  const orig = btn.innerHTML;

  // Try native file share (sends PNG directly into WhatsApp on Android Chrome)
  if (navigator.canShare && typeof html2canvas === 'function') {
    try {
      btn.innerHTML = '<span>⏳ جاري التجهيز...</span>';
      btn.disabled = true;
      const canvas = await generateReportCanvas();
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      const dateStr = (src.date || 'report').replace(/\//g, '-');
      const file = new File([blob], `تقرير_محطة_سد_سوبلة_${dateStr}.png`, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'تقرير تسليم واستلام الجرد — محطة سد سوبلة',
          text,
          files: [file]
        });
        showToast('تمت المشاركة بنجاح!', '📲');
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      console.warn('File share fallback to WhatsApp text:', e);
    } finally {
      btn.innerHTML = orig;
      btn.disabled = false;
    }
  }

  // Fallback: open WhatsApp with formatted text report
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
  showToast('جارٍ فتح واتساب بنص التقرير...', '📲');
}

// ==============================================
// PWA SERVICE WORKER & INSTALL PROMPT
// ==============================================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.update().catch(() => {});
    }).catch(() => {});
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.getElementById('install-banner').classList.remove('hidden');
});

document.getElementById('install-app-btn').addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  document.getElementById('install-banner').classList.add('hidden');
});

// Initialize on Load
window.addEventListener('DOMContentLoaded', () => {
  syncStaticInputsFromState();
  renderWorkersCycleStrip();
  renderPressureButtons();
  renderSolutionsForm();
  renderEquipmentForm();
  renderTasksForm();
  renderVisitorsForm();
  updateHistoryCounters();
  updateCountdownBadge();
});
