(function () {
  const STORAGE_KEY = 'water_station_inventory_pwa_v1';

  const DEFAULT_WORKERS = [
    'ذبيحي الشريف',
    'خلف الله عبد المالك',
    'عاشور يعقوب',
    'حاجي حسين'
  ];

  const DEFAULT_ITEMS = [
    {
      id: 'extinguishers',
      name: 'مطفآت الحريق (3 وحدات)',
      category: 'معدات الحماية',
      type: 'extinguishers',
      icon: 'fire',
      units: ['ok', 'ok', 'ok'],
      note: '',
      custom: false
    },
    {
      id: 'cable',
      name: 'كابل الكهرباء',
      category: 'معدات الحماية',
      type: 'status',
      icon: 'zap',
      status: 'ok',
      labels: { ok: 'سليم', warn: 'به عطل بسيط', bad: 'تالف / مفقود' },
      note: '',
      custom: false
    },
    {
      id: 'ac',
      name: 'المكيف',
      category: 'معدات الحماية',
      type: 'status',
      icon: 'wind',
      status: 'ok',
      labels: { ok: 'يعمل جيداً', warn: 'يحتاج صيانة', bad: 'متوقف / عطل' },
      note: '',
      custom: false
    },
    {
      id: 'room',
      name: 'حالة الغرفة',
      category: 'مرافق المحطة',
      type: 'status',
      icon: 'home',
      status: 'ok',
      labels: { ok: 'جيدة ونظيفة', warn: 'تحتاج ترتيب', bad: 'تحتاج صيانة' },
      note: '',
      custom: false
    },
    {
      id: 'station',
      name: 'حالة المحطة',
      category: 'مرافق المحطة',
      type: 'status',
      icon: 'activity',
      status: 'ok',
      labels: { ok: 'تعمل بشكل عادي', warn: 'عطل جزئي', bad: 'متوقفة' },
      note: '',
      custom: false
    },
    {
      id: 'pipes',
      name: 'حالة الأنابيب',
      category: 'مرافق المحطة',
      type: 'status',
      icon: 'pipes',
      status: 'ok',
      labels: { ok: 'سليمة لا تسرب', warn: 'تسرب بسيط', bad: 'تسرب / عطل خطير' },
      note: '',
      custom: false
    },
    {
      id: 'tanks',
      name: 'حالة الخزانات',
      category: 'مرافق المحطة',
      type: 'status',
      icon: 'droplet',
      status: 'ok',
      labels: { ok: 'سليمة ومؤمَّنة', warn: 'تحتاج تنظيف / متابعة', bad: 'تسرب أو عطل' },
      note: '',
      custom: false
    },
    {
      id: 'container',
      name: 'حالة الحاوية (المحطة)',
      category: 'مرافق المحطة',
      type: 'status',
      icon: 'box',
      status: 'ok',
      labels: { ok: 'مغلقة وآمنة', warn: 'تحتاج صيانة / قفل', bad: 'غير آمنة / مفتوحة' },
      note: '',
      custom: false
    }
  ];

  const DEFAULT_TASKS = [
    { id: 't1', title: 'فحص وجود وسلامة مطفآت الحريق الثلاث', done: false, tag: 'حماية' },
    { id: 't2', title: 'تفقد كابل الكهرباء وعمل المكيف داخل الغرفة', done: false, tag: 'كهرباء' },
    { id: 't3', title: 'التأكد من عدم وجود تسرب في الأنابيب والخزانات', done: false, tag: 'تشغيل' },
    { id: 't4', title: 'فحص ضغط المضخات ومستوى عمل المحطة', done: false, tag: 'تشغيل' },
    { id: 't5', title: 'التأكد من إغلاق وأمان الحاوية وأقفال الغرفة', done: false, tag: 'حماية' },
    { id: 't6', title: 'تنظيف وترتيب غرفة التحكم ومحيط المحطة', done: false, tag: 'نظافة' }
  ];

  const clone = (o) => JSON.parse(JSON.stringify(o));

  function makeDefaultState() {
    return {
      stationName: 'محطة تصفية المياه',
      workers: clone(DEFAULT_WORKERS),
      fromWorkerIdx: 0,
      toWorkerIdx: 1,
      lastHandoverAt: null,
      generalNote: '',
      keysConfirmed: true,
      inventoryConfirmed: true,
      items: clone(DEFAULT_ITEMS),
      tasks: clone(DEFAULT_TASKS),
      history: []
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return makeDefaultState();
      return Object.assign(makeDefaultState(), JSON.parse(raw));
    } catch {
      return makeDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  let state = loadState();
  let activeTab = 'inventory';
  let expandedNoteId = null;
  let deferredInstallPrompt = null;

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getIconSvg(name) {
    const map = {
      fire: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
      zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
      wind: '<path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/>',
      home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
      activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
      pipes: '<path d="M4 6h10a2 2 0 0 1 2 2v10"/><path d="M4 10h6a2 2 0 0 1 2 2v6"/><path d="M2 6h2v4H2z"/><path d="M12 18h4v2h-4z"/><path d="M16 10h4v4h-4z"/>',
      droplet: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
      box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
      shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'
    };
    return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${map[name] || map.shield}</svg>`;
  }

  function showToast(msg, tone = 'info') {
    const root = document.getElementById('toastRoot');
    const el = document.createElement('div');
    el.className = `toast ${tone}`;
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 2400);
  }

  function formatDateTime(ts) {
    const d = ts ? new Date(ts) : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return {
      dateStr: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
      timeStr: `${pad(d.getHours())}:${pad(d.getMinutes())}`
    };
  }

  function getCountdownInfo() {
    if (!state.lastHandoverAt) {
      return { text: 'لم يُسجَّل تسليم بعد — جاهز لأول نوبة (24 ساعة)', overdue: false, hasLast: false, pct: 0 };
    }
    const elapsed = Date.now() - state.lastHandoverAt;
    const cycle = 24 * 60 * 60 * 1000;
    const rem = cycle - elapsed;
    if (rem <= 0) {
      const h = Math.floor(Math.abs(rem) / 3600000);
      const m = Math.floor((Math.abs(rem) % 3600000) / 60000);
      return { text: `تجاوز موعد التسليم بـ ${h} ساعة و${m} دقيقة`, overdue: true, hasLast: true, pct: 100 };
    }
    const h = Math.floor(rem / 3600000);
    const m = Math.floor((rem % 3600000) / 60000);
    return {
      text: `متبقي للتسليم القادم: ${h} ساعة و${m} دقيقة`,
      overdue: false,
      hasLast: true,
      pct: Math.min(100, Math.round((elapsed / cycle) * 100))
    };
  }

  function getItemSummary(item) {
    if (item.type === 'extinguishers') {
      const ok = item.units.filter((u) => u === 'ok').length;
      const warn = item.units.filter((u) => u === 'warn').length;
      const bad = item.units.filter((u) => u === 'bad').length;
      const status = bad > 0 ? 'bad' : warn > 0 ? 'warn' : 'ok';
      const parts = [];
      if (ok) parts.push(`${ok} سليمة`);
      if (warn) parts.push(`${warn} صيانة`);
      if (bad) parts.push(`${bad} مفقودة`);
      return { status, text: `${ok}/${item.units.length} سليمة (${parts.join('، ')})` };
    }
    const label = (item.labels && item.labels[item.status]) || (item.status === 'ok' ? 'سليم' : item.status === 'warn' ? 'يحتاج متابعة' : 'عطل / مفقود');
    return { status: item.status, text: label };
  }

  function getOverallStats() {
    let ok = 0, warn = 0, bad = 0;
    state.items.forEach((item) => {
      const s = getItemSummary(item).status;
      if (s === 'ok') ok++;
      else if (s === 'warn') warn++;
      else bad++;
    });
    return { ok, warn, bad, total: state.items.length };
  }

  function buildReportText(source = null) {
    const ts = source ? source.createdAt : Date.now();
    const { dateStr, timeStr } = formatDateTime(ts);
    const fromW = source ? source.fromWorker : (state.workers[state.fromWorkerIdx] || 'غير محدد');
    const toW = source ? source.toWorker : (state.workers[state.toWorkerIdx] || 'غير محدد');
    const items = source ? source.items : state.items;
    const tasks = source ? source.tasks : state.tasks;
    const generalNote = source ? source.generalNote : state.generalNote;
    const keysOk = source ? source.keysConfirmed : state.keysConfirmed;
    const invOk = source ? source.inventoryConfirmed : state.inventoryConfirmed;

    let warnCount = 0, badCount = 0;
    const itemLines = items.map((item) => {
      const sum = getItemSummary(item);
      if (sum.status === 'warn') warnCount++;
      if (sum.status === 'bad') badCount++;
      const icon = sum.status === 'ok' ? '✅' : sum.status === 'warn' ? '⚠️' : '🚨';
      let line = `${icon} ${item.name}: ${sum.text}`;
      if (item.note && item.note.trim()) line += `\n   ↳ ملاحظة: ${item.note.trim()}`;
      return line;
    });

    const doneTasks = tasks.filter((t) => t.done).length;
    const taskLines = tasks.length ? tasks.map((t) => `${t.done ? '☑️' : '⬜'} ${t.title}`) : ['• لا توجد مهام مسجلة'];

    let overall = '🟢 الحالة العامة: كل شيء سليم ومؤمَّن';
    if (badCount > 0) overall = `🔴 الحالة العامة: يوجد ${badCount} عطل/نقص عاجل${warnCount ? ` و${warnCount} تنبيه` : ''}`;
    else if (warnCount > 0) overall = `🟡 الحالة العامة: توجد ${warnCount} حالة تحتاج متابعة/صيانة`;

    const lines = [
      `*📋 تقرير تسليم واستلام الجرد — ${state.stationName}*`,
      `━━━━━━━━━━━━━━━━`,
      `📅 التاريخ: ${dateStr} | ⏰ الساعة: ${timeStr}`,
      `🔄 نظام النوبة: تبادل كل 24 ساعة`,
      `👤 العامل المسلِّم: *${fromW}*`,
      `👥 العامل المستلِم: *${toW}*`,
      ``,
      `*🛠️ جرد المعدات وحالة المحطة:*`,
      ...itemLines,
      ``,
      `*📝 المهام اليومية (${doneTasks}/${tasks.length} مكتملة):*`,
      ...taskLines,
      ``,
      `*🔐 تأكيد التسليم:*`,
      `${invOk ? '✅' : '⬜'} مطابقة الجرد الفعلي بين العاملين`,
      `${keysOk ? '✅' : '⬜'} استلام المفاتيح وعهدة المحطة`
    ];
    if (generalNote && generalNote.trim()) {
      lines.push(``, `*💬 ملاحظات إضافية:*`, generalNote.trim());
    }
    lines.push(``, `━━━━━━━━━━━━━━━━`, overall);
    return lines.join('\n');
  }

  function updateChrome() {
    document.getElementById('headerStationName').textContent = state.stationName;
    document.getElementById('headerShiftMeta').textContent = `${state.workers[state.fromWorkerIdx] || ''} ← ${state.workers[state.toWorkerIdx] || ''}`;
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === activeTab);
    });
    const rem = state.tasks.filter((t) => !t.done).length;
    const badge = document.getElementById('tasksNavBadge');
    badge.textContent = rem;
    badge.classList.toggle('hidden', rem === 0);
  }

  function renderInventoryTab() {
    const stats = getOverallStats();
    const cd = getCountdownInfo();
    const sameWorker = state.fromWorkerIdx === state.toWorkerIdx;

    const opts = (sel) => state.workers.map((w, i) =>
      `<option value="${i}" ${i === sel ? 'selected' : ''}>${escapeHtml(w)}</option>`
    ).join('');

    const itemCard = (item) => {
      const sum = getItemSummary(item);
      const showNote = expandedNoteId === item.id || (item.note && item.note.trim()) || sum.status !== 'ok';
      let controls = '';
      if (item.type === 'extinguishers') {
        controls = `
          <div class="choices-grid">
            ${item.units.map((u, idx) => {
              const lbl = u === 'ok' ? 'سليمة' : u === 'warn' ? 'صيانة' : 'مفقودة';
              return `
                <button type="button" class="choice-btn active-${u}" data-action="cycle-ext" data-item-id="${item.id}" data-unit-idx="${idx}">
                  <span>مطفأة ${idx + 1}</span>
                  <strong>${lbl}</strong>
                </button>
              `;
            }).join('')}
          </div>
          <p class="helper-note">اضغط على أي مطفأة لتبديل حالتها (سليمة ← صيانة ← مفقودة)</p>
        `;
      } else {
        const list = [
          { key: 'ok', label: item.labels.ok },
          { key: 'warn', label: item.labels.warn },
          { key: 'bad', label: item.labels.bad }
        ];
        controls = `
          <div class="choices-grid">
            ${list.map((c) => `
              <button type="button" class="choice-btn ${item.status === c.key ? 'active-' + c.key : ''}" data-action="set-status" data-item-id="${item.id}" data-status="${c.key}">
                ${escapeHtml(c.label)}
              </button>
            `).join('')}
          </div>
        `;
      }

      return `
        <article class="card">
          <div class="item-head">
            <div class="item-title-wrap">
              <div class="item-icon ${sum.status}">${getIconSvg(item.icon)}</div>
              <div>
                <h3 class="item-title">${escapeHtml(item.name)}</h3>
                <span class="item-cat">${escapeHtml(item.category || 'بند جرد')}</span>
              </div>
            </div>
            <div class="item-right">
              <span class="badge ${sum.status}">${sum.status === 'ok' ? 'سليم' : sum.status === 'warn' ? 'متابعة' : 'تنبيه'}</span>
              <button type="button" class="icon-btn" data-action="toggle-note" data-item-id="${item.id}" aria-label="إضافة ملاحظة">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              </button>
            </div>
          </div>
          ${controls}
          ${showNote ? `
            <div style="margin-top:10px">
              <input type="text" class="input" data-action="item-note" data-item-id="${item.id}" value="${escapeHtml(item.note || '')}" placeholder="أضف ملاحظة حول هذا البند (اختياري)..." />
            </div>
          ` : ''}
        </article>
      `;
    };

    const equipment = state.items.filter((i) => i.category === 'معدات الحماية');
    const facilities = state.items.filter((i) => i.category !== 'معدات الحماية');

    return `
      <section class="card card-stack">
        <div class="section-head" style="padding:0">
          <div>
            <h2>تبادل النوبة (كل 24 ساعة)</h2>
            <div class="sub">${escapeHtml(cd.text)}</div>
          </div>
          <button type="button" id="rotateWorkersBtn" class="btn-pill">تبديل ↻</button>
        </div>
        ${cd.hasLast ? `<div class="progress-track"><div class="progress-fill ${cd.overdue ? 'error' : ''}" style="width:${cd.pct}%"></div></div>` : ''}
        <div class="grid-2 stack-sm">
          <div class="field">
            <label for="fromWorkerSelect">العامل المسلِّم (ينهي النوبة)</label>
            <select id="fromWorkerSelect" class="select">${opts(state.fromWorkerIdx)}</select>
          </div>
          <div class="field">
            <label for="toWorkerSelect">العامل المستلِم (يبدأ النوبة)</label>
            <select id="toWorkerSelect" class="select">${opts(state.toWorkerIdx)}</select>
          </div>
        </div>
        ${sameWorker ? `<div class="alert">تنبيه: العامل المسلِّم والمستلِم هما نفس الشخص. اضغط «تبديل» لاختيار العامل التالي.</div>` : ''}
        <div class="worker-strip">
          ${state.workers.map((w, i) => {
            const cls = i === state.fromWorkerIdx ? 'from' : i === state.toWorkerIdx ? 'to' : '';
            const role = i === state.fromWorkerIdx ? ' (مسلِّم)' : i === state.toWorkerIdx ? ' (مستلِم)' : '';
            return `<span class="worker-chip ${cls}">${escapeHtml(w.split(' ')[0])}${role}</span>`;
          }).join('')}
        </div>
      </section>

      <section class="stats-grid">
        <div class="stat-box"><div class="num text-success tabular-nums">${stats.ok}/${stats.total}</div><div class="lbl">سليم وجاهز</div></div>
        <div class="stat-box"><div class="num ${stats.warn ? 'text-warning' : ''} tabular-nums">${stats.warn}</div><div class="lbl">يحتاج متابعة</div></div>
        <div class="stat-box"><div class="num ${stats.bad ? 'text-error' : ''} tabular-nums">${stats.bad}</div><div class="lbl">عطل / مفقود</div></div>
      </section>

      <section class="card-stack">
        <div class="section-head">
          <h2>معدات الحماية والأجهزة</h2>
          <button type="button" id="markAllOkBtn" class="link-btn">تعيين الكل كسليم</button>
        </div>
        ${equipment.map(itemCard).join('')}
      </section>

      <section class="card-stack">
        <div class="section-head">
          <h2>حالة مرافق المحطة</h2>
          <span class="sub tabular-nums">${facilities.length} بنود</span>
        </div>
        ${facilities.map(itemCard).join('')}
      </section>

      <section class="card card-stack">
        <div class="section-head" style="padding:0"><h2>ملاحظات عامة وتأكيد الاستلام</h2></div>
        <textarea id="generalNoteInput" class="textarea" placeholder="اكتب أي ملاحظة مهمة للعامل المستلِم...">${escapeHtml(state.generalNote)}</textarea>
        <label class="check-row"><input id="invConfirmCheck" type="checkbox" ${state.inventoryConfirmed ? 'checked' : ''} /><span>أؤكد مطابقة الجرد الفعلي للمعدات وحالة المحطة</span></label>
        <label class="check-row"><input id="keysConfirmCheck" type="checkbox" ${state.keysConfirmed ? 'checked' : ''} /><span>تم تسليم/استلام مفاتيح الغرفة والحاوية والعهدة</span></label>
      </section>

      <button type="button" id="openReportMainBtn" class="btn-primary">إنشاء تقرير الجرد والمشاركة عبر واتساب</button>
    `;
  }

  function renderTasksTab() {
    const done = state.tasks.filter((t) => t.done).length;
    const total = state.tasks.length;
    const pct = total ? Math.round((done / total) * 100) : 0;

    return `
      <section class="card card-stack">
        <div class="section-head" style="padding:0">
          <div>
            <h2>المهام اليومية للنوبة</h2>
            <div class="sub">تُدرَج تلقائياً في تقرير واتساب</div>
          </div>
          <div style="text-align:left">
            <div class="text-primary tabular-nums" style="font-size:1.15rem;font-weight:800">${done}/${total}</div>
            <div class="sub">مكتملة</div>
          </div>
        </div>
        <div class="progress-track"><div class="progress-fill success" style="width:${pct}%"></div></div>
        <div class="section-head" style="padding:0">
          <span class="sub">العامل الحالي: <strong style="color:var(--text)">${escapeHtml(state.workers[state.fromWorkerIdx] || '')}</strong></span>
          <button type="button" id="resetTasksBtn" class="link-btn">تصفير الكل</button>
        </div>
      </section>

      <form id="addTaskForm" class="inline-form">
        <input id="newTaskInput" class="input" type="text" placeholder="أضف مهمة يومية جديدة..." />
        <button type="submit" class="btn-primary">إضافة</button>
      </form>

      <section class="card-stack">
        ${state.tasks.length === 0 ? `<div class="card empty-state"><p class="sub">لا توجد مهام حالياً. أضف مهمة من الحقل أعلاه.</p></div>` :
          state.tasks.map((t) => `
            <article class="card task-row">
              <button type="button" class="task-check ${t.done ? 'done' : ''}" data-action="toggle-task" data-task-id="${t.id}" aria-label="إنجاز المهمة">
                ${t.done ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
              </button>
              <div class="task-body" data-action="toggle-task" data-task-id="${t.id}">
                <p class="task-title ${t.done ? 'done' : ''}">${escapeHtml(t.title)}</p>
                ${t.tag ? `<span class="task-tag">${escapeHtml(t.tag)}</span>` : ''}
              </div>
              <button type="button" class="icon-btn danger" data-action="delete-task" data-task-id="${t.id}" aria-label="حذف المهمة">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
              </button>
            </article>
          `).join('')}
      </section>
    `;
  }

  function renderHistoryTab() {
    return `
      <div class="section-head">
        <div>
          <h2>سجل تقارير الجرد</h2>
          <div class="sub">محفوظة محلياً على هذا الهاتف</div>
        </div>
        <span class="badge ok tabular-nums">${state.history.length} تقرير</span>
      </div>
      ${state.history.length === 0 ? `
        <section class="card empty-state">
          <div class="empty-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          </div>
          <h3 style="margin:0 0 6px;font-size:0.95rem">لا توجد تقارير محفوظة بعد</h3>
          <p class="sub" style="margin:0">اضغط على «حفظ التسليم وتدوير النوبة» بعد مراجعة تقرير الجرد.</p>
        </section>
      ` : `
        <section class="card-stack">
          ${state.history.map((e) => {
            const { dateStr, timeStr } = formatDateTime(e.createdAt);
            const cls = e.badCount > 0 ? 'bad' : e.warnCount > 0 ? 'warn' : 'ok';
            const lbl = e.badCount > 0 ? `${e.badCount} عطل / مفقود` : e.warnCount > 0 ? `${e.warnCount} يحتاج متابعة` : 'سليم بالكامل';
            const doneT = (e.tasks || []).filter((t) => t.done).length;
            const totT = (e.tasks || []).length;
            return `
              <article class="card">
                <div class="item-head">
                  <div>
                    <h3 class="item-title">${escapeHtml(e.fromWorker)} ← ${escapeHtml(e.toWorker)}</h3>
                    <span class="item-cat tabular-nums">${dateStr} — الساعة ${timeStr} • المهام ${doneT}/${totT}</span>
                  </div>
                  <span class="badge ${cls}">${lbl}</span>
                </div>
                <div class="history-actions">
                  <button type="button" class="btn-pill" data-action="view-history" data-history-id="${e.id}">عرض ومشاركة واتساب</button>
                  <button type="button" class="btn-secondary" data-action="delete-history" data-history-id="${e.id}">حذف</button>
                </div>
              </article>
            `;
          }).join('')}
        </section>
      `}
    `;
  }

  function renderSettingsTab() {
    return `
      <section class="card card-stack">
        <div class="field">
          <label for="stationNameInput">اسم المحطة</label>
          <input id="stationNameInput" class="input" type="text" value="${escapeHtml(state.stationName)}" />
        </div>
      </section>

      <section class="card card-stack">
        <div class="section-head" style="padding:0">
          <div>
            <h2>أسماء العمال الأربعة (ترتيب التناوب)</h2>
            <div class="sub">يتم التبديل التلقائي بهذا الترتيب كل 24 ساعة</div>
          </div>
        </div>
        ${state.workers.map((w, i) => `
          <div class="worker-edit-row">
            <span class="worker-num tabular-nums">${i + 1}</span>
            <input class="input" type="text" data-action="worker-name" data-worker-idx="${i}" value="${escapeHtml(w)}" />
          </div>
        `).join('')}
      </section>

      <section class="card card-stack">
        <div class="section-head" style="padding:0">
          <div>
            <h2>إدارة بنود الجرد والمعدات</h2>
            <div class="sub">أضف أي معدة جديدة لحمايتها وتتبعها</div>
          </div>
        </div>
        <form id="addItemForm" class="card-stack">
          <div class="inline-form">
            <input id="newItemName" class="input" type="text" placeholder="مثال: مضخة الاحتياط، الكشاف، قفل السياج..." />
            <button type="submit" class="btn-primary">إضافة</button>
          </div>
          <select id="newItemCat" class="select">
            <option value="معدات الحماية">ضمن قسم: معدات الحماية والأجهزة</option>
            <option value="مرافق المحطة">ضمن قسم: حالة مرافق المحطة</option>
          </select>
        </form>
        ${state.items.map((item) => `
          <div class="setting-item-row">
            <strong>${escapeHtml(item.name)}</strong>
            ${item.custom
              ? `<button type="button" class="link-btn text-error" data-action="delete-item" data-item-id="${item.id}">حذف</button>`
              : `<span class="text-muted">أساسي</span>`}
          </div>
        `).join('')}
      </section>

      <section class="card card-stack">
        <h2 style="margin:0;font-size:0.9rem">نسخ احتياطي وإعادة ضبط</h2>
        <button type="button" id="factoryResetBtn" class="btn-danger-outline">إعادة تعيين الإعدادات الافتراضية</button>
      </section>
    `;
  }

  function render() {
    updateChrome();
    const main = document.getElementById('mainContent');
    if (activeTab === 'inventory') main.innerHTML = renderInventoryTab();
    else if (activeTab === 'tasks') main.innerHTML = renderTasksTab();
    else if (activeTab === 'history') main.innerHTML = renderHistoryTab();
    else main.innerHTML = renderSettingsTab();
    bindEvents();
  }

  function bindEvents() {
    const fromSel = document.getElementById('fromWorkerSelect');
    if (fromSel) fromSel.onchange = (e) => { state.fromWorkerIdx = Number(e.target.value); saveState(); render(); };
    const toSel = document.getElementById('toWorkerSelect');
    if (toSel) toSel.onchange = (e) => { state.toWorkerIdx = Number(e.target.value); saveState(); render(); };
    const rotateBtn = document.getElementById('rotateWorkersBtn');
    if (rotateBtn) rotateBtn.onclick = () => {
      const n = state.workers.length;
      state.fromWorkerIdx = (state.fromWorkerIdx + 1) % n;
      state.toWorkerIdx = (state.fromWorkerIdx + 1) % n;
      saveState(); render();
      showToast(`تم التبديل: ${state.workers[state.fromWorkerIdx]} ← ${state.workers[state.toWorkerIdx]}`);
    };
    const markAll = document.getElementById('markAllOkBtn');
    if (markAll) markAll.onclick = () => {
      state.items.forEach((it) => { if (it.type === 'extinguishers') it.units = it.units.map(() => 'ok'); else it.status = 'ok'; });
      saveState(); render();
      showToast('تم تعيين جميع البنود كسليمة', 'success');
    };
    const genNote = document.getElementById('generalNoteInput');
    if (genNote) genNote.oninput = (e) => { state.generalNote = e.target.value; saveState(); };
    const invChk = document.getElementById('invConfirmCheck');
    if (invChk) invChk.onchange = (e) => { state.inventoryConfirmed = e.target.checked; saveState(); };
    const keyChk = document.getElementById('keysConfirmCheck');
    if (keyChk) keyChk.onchange = (e) => { state.keysConfirmed = e.target.checked; saveState(); };
    const openMain = document.getElementById('openReportMainBtn');
    if (openMain) openMain.onclick = () => openReportModal(null);

    document.querySelectorAll('[data-action="cycle-ext"]').forEach((btn) => {
      btn.onclick = () => {
        const it = state.items.find((x) => x.id === btn.dataset.itemId);
        const idx = Number(btn.dataset.unitIdx);
        if (!it) return;
        const order = ['ok', 'warn', 'bad'];
        it.units[idx] = order[(order.indexOf(it.units[idx]) + 1) % 3];
        saveState(); render();
      };
    });
    document.querySelectorAll('[data-action="set-status"]').forEach((btn) => {
      btn.onclick = () => {
        const it = state.items.find((x) => x.id === btn.dataset.itemId);
        if (!it) return;
        it.status = btn.dataset.status;
        saveState(); render();
      };
    });
    document.querySelectorAll('[data-action="toggle-note"]').forEach((btn) => {
      btn.onclick = () => { expandedNoteId = expandedNoteId === btn.dataset.itemId ? null : btn.dataset.itemId; render(); };
    });
    document.querySelectorAll('[data-action="item-note"]').forEach((inp) => {
      inp.oninput = (e) => {
        const it = state.items.find((x) => x.id === inp.dataset.itemId);
        if (it) { it.note = e.target.value; saveState(); }
      };
    });

    const addTaskForm = document.getElementById('addTaskForm');
    if (addTaskForm) addTaskForm.onsubmit = (e) => {
      e.preventDefault();
      const v = document.getElementById('newTaskInput').value.trim();
      if (!v) return;
      state.tasks.unshift({ id: 't_' + Date.now(), title: v, done: false, tag: 'يومية' });
      saveState(); render(); showToast('تمت إضافة المهمة', 'success');
    };
    const resetTasksBtn = document.getElementById('resetTasksBtn');
    if (resetTasksBtn) resetTasksBtn.onclick = () => {
      state.tasks.forEach((t) => (t.done = false));
      saveState(); render(); showToast('تم تصفير المهام');
    };
    document.querySelectorAll('[data-action="toggle-task"]').forEach((el) => {
      el.onclick = () => {
        const t = state.tasks.find((x) => x.id === el.dataset.taskId);
        if (t) { t.done = !t.done; saveState(); render(); }
      };
    });
    document.querySelectorAll('[data-action="delete-task"]').forEach((btn) => {
      btn.onclick = () => {
        state.tasks = state.tasks.filter((x) => x.id !== btn.dataset.taskId);
        saveState(); render(); showToast('تم حذف المهمة');
      };
    });

    document.querySelectorAll('[data-action="view-history"]').forEach((btn) => {
      btn.onclick = () => {
        const e = state.history.find((h) => h.id === btn.dataset.historyId);
        if (e) openReportModal(e);
      };
    });
    document.querySelectorAll('[data-action="delete-history"]').forEach((btn) => {
      btn.onclick = () => {
        state.history = state.history.filter((h) => h.id !== btn.dataset.historyId);
        saveState(); render(); showToast('تم حذف التقرير');
      };
    });

    const stInp = document.getElementById('stationNameInput');
    if (stInp) stInp.oninput = (e) => { state.stationName = e.target.value || 'محطة تصفية المياه'; saveState(); updateChrome(); };
    document.querySelectorAll('[data-action="worker-name"]').forEach((inp) => {
      inp.oninput = (e) => { state.workers[Number(inp.dataset.workerIdx)] = e.target.value; saveState(); updateChrome(); };
    });
    const addItemForm = document.getElementById('addItemForm');
    if (addItemForm) addItemForm.onsubmit = (e) => {
      e.preventDefault();
      const name = document.getElementById('newItemName').value.trim();
      const category = document.getElementById('newItemCat').value;
      if (!name) return;
      state.items.push({
        id: 'c_' + Date.now(), name, category, type: 'status', icon: 'shield',
        status: 'ok', labels: { ok: 'سليم', warn: 'يحتاج متابعة', bad: 'عطل / مفقود' }, note: '', custom: true
      });
      saveState(); render(); showToast('تمت إضافة البند الجديد', 'success');
    };
    document.querySelectorAll('[data-action="delete-item"]').forEach((btn) => {
      btn.onclick = () => {
        state.items = state.items.filter((i) => i.id !== btn.dataset.itemId);
        saveState(); render(); showToast('تم حذف البند');
      };
    });
    const resetBtn = document.getElementById('factoryResetBtn');
    if (resetBtn) resetBtn.onclick = () => {
      if (confirm('هل تريد إعادة ضبط التطبيق للإعدادات الافتراضية؟')) {
        state = makeDefaultState(); saveState(); render(); showToast('تمت إعادة الضبط', 'success');
      }
    };
  }

  function openReportModal(historyEntry = null) {
    const text = buildReportText(historyEntry);
    document.getElementById('reportPreviewText').textContent = text;
    document.getElementById('whatsappShareLink').href = 'https://wa.me/?text=' + encodeURIComponent(text);

    const isSaved = Boolean(historyEntry);
    document.getElementById('reportModalTitle').textContent = isSaved ? 'تقرير جرد محفوظ' : 'معاينة تقرير الجرد للواتساب';
    document.getElementById('reportModalSubtitle').textContent = isSaved
      ? `تسليم ${historyEntry.fromWorker} ← ${historyEntry.toWorker}`
      : 'أرسله عبر واتساب أو احفظ التسليم لبدء نوبة 24 ساعة جديدة';
    document.getElementById('saveHandoverBtn').classList.toggle('hidden', isSaved);
    document.getElementById('resetTasksAfterSaveWrap').classList.toggle('hidden', isSaved);

    const banner = document.getElementById('reportValidationBanner');
    if (!isSaved && state.fromWorkerIdx === state.toWorkerIdx) {
      banner.textContent = 'ملاحظة: اخترت نفس العامل كمسلِّم ومستلِم. يفضّل تحديد العامل المستلِم قبل الحفظ.';
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
    document.getElementById('reportModal').classList.remove('hidden');
  }

  function closeReportModal() {
    document.getElementById('reportModal').classList.add('hidden');
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      const ok = document.execCommand('copy');
      ta.remove(); return ok;
    } catch { return false; }
  }

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.onclick = () => { activeTab = btn.dataset.tab; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  });
  document.getElementById('openReportTopBtn').onclick = () => openReportModal(null);
  document.getElementById('closeReportModalBtn').onclick = closeReportModal;
  document.getElementById('reportBackdrop').onclick = closeReportModal;

  document.getElementById('copyReportBtn').onclick = async () => {
    const ok = await copyText(document.getElementById('reportPreviewText').textContent);
    showToast(ok ? 'تم نسخ التقرير — جاهز للصق في واتساب' : 'انسخ النص يدوياً من الأعلى', ok ? 'success' : 'warning');
  };

  document.getElementById('saveHandoverBtn').onclick = () => {
    const stats = getOverallStats();
    const entry = {
      id: 'r_' + Date.now(),
      createdAt: Date.now(),
      fromWorker: state.workers[state.fromWorkerIdx] || 'غير محدد',
      toWorker: state.workers[state.toWorkerIdx] || 'غير محدد',
      items: clone(state.items),
      tasks: clone(state.tasks),
      generalNote: state.generalNote,
      keysConfirmed: state.keysConfirmed,
      inventoryConfirmed: state.inventoryConfirmed,
      warnCount: stats.warn,
      badCount: stats.bad
    };
    state.history.unshift(entry);
    state.lastHandoverAt = entry.createdAt;
    state.generalNote = '';
    const n = state.workers.length;
    state.fromWorkerIdx = state.toWorkerIdx;
    state.toWorkerIdx = (state.toWorkerIdx + 1) % n;
    if (document.getElementById('resetTasksAfterSave').checked) {
      state.tasks.forEach((t) => (t.done = false));
    }
    saveState(); closeReportModal(); activeTab = 'history'; render();
    showToast('تم حفظ التسليم وتدوير النوبة للـ 24 ساعة القادمة', 'success');
  };

  // PWA Service Worker & Install Prompt
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    document.getElementById('installBanner').classList.remove('hidden');
  });
  document.getElementById('installAppBtn').onclick = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    document.getElementById('installBanner').classList.add('hidden');
  };

  render();
})();
