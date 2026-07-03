/* スケジュール & 設備予約 — J-MOTTO style (demo, sample data) */
(function(global) {
  'use strict';

  const DEMO_TODAY = new Date(2026, 6, 3); /* 2026-07-03 */
  const DAY_NAMES = ['日', '月', '火', '水', '木', '金', '土'];
  const SCHEDULE_COLORS = ['#b8d4f0', '#b8e6c8', '#fde68a', '#fbcfe8', '#c4b5fd', '#fed7aa'];
  const FACILITY_COLORS = ['#b8e6c8', '#b8d4f0', '#fde68a', '#fbcfe8', '#c4b5fd'];

  const SCHEDULE_USERS = [
    '山田 太郎', '佐藤 花子', '田中 健一', '高橋 美咲', '渡辺 誠',
    '佐藤 健', '鈴木 一郎', '伊藤 由紀'
  ];

  const SCHEDULE_USER_DEPT_FALLBACK = {
    '山田 太郎': '営業部', '佐藤 花子': '営業部', '田中 健一': '営業部',
    '高橋 美咲': '営業部', '渡辺 誠': '営業部', '佐藤 健': '開発部',
    '鈴木 一郎': '開発部', '伊藤 由紀': '人事部'
  };

  /** 組織別 — 株式会社 → 部署（サンプル） */
  const SCHEDULE_ORG = [
    { id: 'holdings', name: '心幸ホールディングス株式会社', depts: ['顧問', '人事総務部', '社長室', '管理会計', '法人営業部', '広報'] },
    { id: 'shinko', name: '心幸株式会社', depts: ['営業部', '経営企画部', '総務部'] },
    { id: 'service', name: '心幸サービス株式会社', depts: ['サービス部', 'カスタマー部'] },
    { id: 'create', name: '心幸クリエイト株式会社', depts: ['開発部', 'デザイン部'] },
    { id: 'support', name: '心幸サポートシステム株式会社', depts: ['システム部', 'サポート部'] },
    { id: 'wellness', name: '心幸ウェルネス株式会社', depts: ['ウェルネス部', '店舗運営部'] }
  ];

  const SCHEDULE_USER_ORG_FALLBACK = {
    '山田 太郎': { company: 'shinko', dept: '営業部' },
    '佐藤 花子': { company: 'shinko', dept: '営業部' },
    '田中 健一': { company: 'shinko', dept: '営業部' },
    '高橋 美咲': { company: 'shinko', dept: '営業部' },
    '渡辺 誠': { company: 'shinko', dept: '営業部' },
    '佐藤 健': { company: 'create', dept: '開発部' },
    '鈴木 一郎': { company: 'create', dept: '開発部' },
    '伊藤 由紀': { company: 'holdings', dept: '人事総務部' }
  };

  const SCHEDULE_USER_ROLE_FALLBACK = {
    '山田 太郎': '部長', '佐藤 花子': '課長', '田中 健一': '主任',
    '高橋 美咲': '一般', '渡辺 誠': '一般', '佐藤 健': '課長',
    '鈴木 一郎': '主任', '伊藤 由紀': '課長'
  };

  const DEFAULT_FACILITIES = [
    { id: 'moroh', name: 'モロヘイヤ', sub: '大会議室', floor: '3F' },
    { id: 'cabbage', name: 'キャベツ', sub: '中会議室', floor: '2F' },
    { id: 'pumpkin', name: 'パンプキン', sub: '小会議室', floor: '2F' },
    { id: 'kiwi', name: 'キウイ', sub: 'ショールーム', floor: '1F' }
  ];

  const FACILITY_MASTER_KEY = 'shinko_facility_master_v1';

  function readFacilityMasterFromStorage() {
    try {
      const raw = localStorage.getItem(FACILITY_MASTER_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.groups) || !Array.isArray(parsed.facilities)) return null;
      const groupByIdMap = {};
      parsed.groups.forEach(g => { groupByIdMap[g.id] = g; });
      const sorted = parsed.groups.slice().sort((a, b) => {
        const sa = a.sortOrder != null ? a.sortOrder : 999;
        const sb = b.sortOrder != null ? b.sortOrder : 999;
        if (sa !== sb) return sa - sb;
        const na = a.name || a.code || '';
        const nb = b.name || b.code || '';
        return na.localeCompare(nb);
      });
      const ordered = [];
      const facilityGroupId = f => {
        if (f.groupId != null) return f.groupId;
        if (f.groupCode && parsed.groups.length) {
          const g = parsed.groups.find(x => x.code === f.groupCode);
          return g ? g.id : null;
        }
        return null;
      };
      sorted.forEach(g => {
        parsed.facilities
          .filter(f => facilityGroupId(f) === g.id)
          .sort((a, b) => a.name.localeCompare(b.name))
          .forEach(f => {
            ordered.push({
              id: f.id,
              name: f.name,
              sub: f.sub || '',
              floor: f.floor || '',
              groupId: g.id,
              groupName: g.name || g.code || ''
            });
          });
      });
      parsed.facilities
        .filter(f => {
          const gid = facilityGroupId(f);
          return gid == null || !groupByIdMap[gid];
        })
        .forEach(f => {
          ordered.push({
            id: f.id,
            name: f.name,
            sub: f.sub || '',
            floor: f.floor || '',
            groupId: facilityGroupId(f),
            groupName: ''
          });
        });
      return ordered.length ? ordered : null;
    } catch (e) {
      return null;
    }
  }

  function getFacilityList() {
    if (global.ShinkoFacilityMaster && typeof global.ShinkoFacilityMaster.getFacilities === 'function') {
      const list = global.ShinkoFacilityMaster.getFacilities();
      if (list && list.length) return list;
    }
    const fromStorage = readFacilityMasterFromStorage();
    if (fromStorage && fromStorage.length) return fromStorage;
    return DEFAULT_FACILITIES;
  }

  function getFacilityGroupsForFilter() {
    const list = getFacilityList();
    const map = new Map(); // gid(string) -> label
    list.forEach(f => {
      if (f.groupId == null) return;
      const gid = String(f.groupId);
      const label = f.groupName || ('グループ ' + gid);
      if (!map.has(gid)) map.set(gid, label);
    });
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  function getVisibleFacilities() {
    const list = getFacilityList();
    if (!facilityGroupFilter || facilityGroupFilter === 'all') return list;
    return list.filter(f => String(f.groupId || '') === String(facilityGroupFilter));
  }

  function pad(n) { return String(n).padStart(2, '0'); }
  function fmtDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDate(s) { const p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function addMonths(d, n) {
    const x = new Date(d.getFullYear(), d.getMonth() + n, 1);
    return x;
  }
  function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
  function startOfWeek(d) {
    const x = new Date(d);
    const day = x.getDay();
    x.setDate(x.getDate() - (day === 0 ? 6 : day - 1));
    return x;
  }
  function fmtJpDate(d) {
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日(' + DAY_NAMES[d.getDay()] + ')';
  }
  function fmtJpShort(d) { return d.getDate() + '(' + DAY_NAMES[d.getDay()] + ')'; }
  function fmtJpMonth(d) { return d.getFullYear() + '年' + (d.getMonth() + 1) + '月'; }
  function initials(name) { return [...(name || '')][0] || '?'; }

  function getSampleSchedules() {
    return [
      { id: 1, user: '山田 太郎', date: '2026-07-03', start: '09:00', end: '10:00', title: '営業定例MTG', location: '会議室A', color: SCHEDULE_COLORS[0] },
      { id: 2, user: '山田 太郎', date: '2026-07-06', start: '14:00', end: '17:00', title: '社内会議', location: '大会議室', color: SCHEDULE_COLORS[1] },
      { id: 3, user: '佐藤 花子', date: '2026-07-03', start: '10:30', end: '12:00', title: '顧客訪問', location: '社外', color: SCHEDULE_COLORS[2] },
      { id: 4, user: '佐藤 花子', date: '2026-07-07', start: '13:00', end: '15:00', title: '提案資料作成', location: '自席', color: SCHEDULE_COLORS[0] },
      { id: 5, user: '田中 健一', date: '2026-07-06', start: '09:00', end: '11:00', title: '新人研修', location: '研修室', color: SCHEDULE_COLORS[3] },
      { id: 6, user: '田中 健一', date: '2026-07-08', start: '15:00', end: '16:30', title: '週次報告', location: '会議室B', color: SCHEDULE_COLORS[1] },
      { id: 7, user: '高橋 美咲', date: '2026-07-03', start: '13:00', end: '14:00', title: '1on1', location: '会議室C', color: SCHEDULE_COLORS[4] },
      { id: 8, user: '渡辺 誠', date: '2026-07-04', start: '10:00', end: '12:00', title: '展示会準備', location: '倉庫', color: SCHEDULE_COLORS[2], off: false },
      { id: 9, user: '佐藤 健', date: '2026-07-03', start: '09:30', end: '11:30', title: '開発レビュー', location: '開発フロア', color: SCHEDULE_COLORS[0] },
      { id: 10, user: '佐藤 健', date: '2026-07-07', start: '14:00', end: '16:00', title: 'スプリント計画', location: '中会議室', color: SCHEDULE_COLORS[1] },
      { id: 11, user: '鈴木 一郎', date: '2026-07-06', start: '10:00', end: '11:00', title: 'コードレビュー', location: '自席', color: SCHEDULE_COLORS[3] },
      { id: 12, user: '伊藤 由紀', date: '2026-07-03', start: '11:00', end: '12:00', title: '採用面接', location: '人事部', color: SCHEDULE_COLORS[4] },
      { id: 13, user: '伊藤 由紀', date: '2026-07-08', start: '00:00', end: '23:59', title: '公休', off: true },
      { id: 14, user: '山田 太郎', date: '2026-07-05', start: '00:00', end: '23:59', title: '公休', off: true },
      { id: 15, user: '佐藤 花子', date: '2026-07-05', start: '00:00', end: '23:59', title: '公休', off: true }
    ];
  }

  function getSampleFacilityBookings() {
    return [
      { id: 1, facilityId: 'moroh', date: '2026-07-03', start: '09:00', end: '11:00', user: '三浦 悦子', purpose: '社内会議', color: FACILITY_COLORS[0] },
      { id: 2, facilityId: 'moroh', date: '2026-07-06', start: '13:00', end: '15:00', user: '山田 太郎', purpose: '営業会議', color: FACILITY_COLORS[1] },
      { id: 3, facilityId: 'moroh', date: '2026-07-07', start: '10:00', end: '12:00', user: '佐藤 健', purpose: '開発MTG', color: FACILITY_COLORS[2] },
      { id: 4, facilityId: 'cabbage', date: '2026-07-03', start: '14:00', end: '16:00', user: '田中 健一', purpose: '研修', color: FACILITY_COLORS[0] },
      { id: 5, facilityId: 'cabbage', date: '2026-07-06', start: '09:00', end: '10:30', user: '伊藤 由紀', purpose: '面接', color: FACILITY_COLORS[3] },
      { id: 6, facilityId: 'cabbage', date: '2026-07-08', start: '13:00', end: '17:00', user: '佐藤 花子', purpose: '顧客打合せ', color: FACILITY_COLORS[1] },
      { id: 7, facilityId: 'pumpkin', date: '2026-07-03', start: '11:00', end: '12:00', user: '高橋 美咲', purpose: '1on1', color: FACILITY_COLORS[2] },
      { id: 8, facilityId: 'pumpkin', date: '2026-07-07', start: '15:00', end: '16:00', user: '渡辺 誠', purpose: '報告会', color: FACILITY_COLORS[0] },
      { id: 9, facilityId: 'kiwi', date: '2026-07-06', start: '10:00', end: '12:00', user: '鈴木 一郎', purpose: 'デモ', color: FACILITY_COLORS[4] },
      { id: 10, facilityId: 'kiwi', date: '2026-07-09', start: '14:00', end: '17:00', user: '山田 太郎', purpose: '展示会', color: FACILITY_COLORS[1] }
    ];
  }

  function dateOnly(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

  let scheduleWeekStart = dateOnly(DEMO_TODAY);
  let scheduleMonthStart = startOfMonth(DEMO_TODAY);
  let scheduleMonthlyUser = null;
  let facilityWeekStart = dateOnly(DEMO_TODAY);
  let facilityMonthStart = startOfMonth(DEMO_TODAY);
  let facilityMonthlyId = null;
  let schedules = getSampleSchedules();
  let facilityBookings = getSampleFacilityBookings();
  let scheduleView = 'org-week';
  let scheduleDeptFilter = 'all';
  let scheduleCompanyFilter = 'all';
  let facilityView = 'group-week';
  let facilityAvailDate = fmtDate(DEMO_TODAY);
  const FAC_AVAIL_DAY_START = 0;
  const FAC_AVAIL_DAY_END = 24 * 60;
  const FAC_AVAIL_HOURS = 24;
  let scheduleNextId = 100;
  let facilityNextId = 100;
  let scheduleFormOpen = false;
  let facilityFormOpen = false;
  let scheduleTargetUsers = [];
  let facilityTargetUsers = [];
  let scheduleTargetChecked = new Set();
  let scheduleTargetTreeNode = 'all';
  let scheduleTargetOrgExpanded = new Set(['shinko']);
  let scheduleFacilitySelection = null;
  let scheduleIrregularDates = [];
  let facilityIrregularDates = [];
  let facilityGroupFilter = 'all';

  let irregularContext = null; // 'schedule' | 'facility'
  let irregularBaseMonth = null; // Date (1st of month)
  let irregularSelected = new Set(); // 'YYYY-MM-DD'

  function currentUser() {
    if (global.EVAL_CONFIG && global.EVAL_CONFIG.userName) return global.EVAL_CONFIG.userName;
    return global.QM_CURRENT_USER || '山田 太郎';
  }

  function getScheduleUsersAll() {
    if (global.QM_ORG_USERS && global.QM_ORG_USERS.length) {
      return global.QM_ORG_USERS.map(u => u.name);
    }
    return SCHEDULE_USERS.slice();
  }

  function getScheduleUserOrg(name) {
    if (global.QM_ORG_USERS) {
      const u = global.QM_ORG_USERS.find(x => x.name === name);
      if (u && u.company && u.dept) return { company: u.company, dept: u.dept };
      if (u && u.dept && SCHEDULE_USER_ORG_FALLBACK[name]) return SCHEDULE_USER_ORG_FALLBACK[name];
      if (u && u.dept) return { company: '', dept: u.dept };
    }
    if (SCHEDULE_USER_ORG_FALLBACK[name]) return SCHEDULE_USER_ORG_FALLBACK[name];
    const dept = SCHEDULE_USER_DEPT_FALLBACK[name] || '';
    return { company: '', dept: dept };
  }

  function getScheduleUserCompany(name) {
    return getScheduleUserOrg(name).company;
  }

  function getScheduleUserDept(name) {
    if (typeof global.getUserDept === 'function') {
      const org = getScheduleUserOrg(name);
      if (org.dept) return org.dept;
      const d = global.getUserDept(name);
      if (d) return d;
    }
    return getScheduleUserOrg(name).dept;
  }

  function getScheduleUserRole(name) {
    if (global.QM_ORG_USERS) {
      const u = global.QM_ORG_USERS.find(x => x.name === name);
      if (u && u.role) return u.role;
    }
    return SCHEDULE_USER_ROLE_FALLBACK[name] || '';
  }

  function scheduleUserCellHtml(user) {
    const dept = getScheduleUserDept(user);
    const role = getScheduleUserRole(user);
    const sub = [dept, role].filter(Boolean).join(' / ');
    return '<div class="jm-user-cell">' +
      '<span class="jm-user-avatar">' + initials(user) + '</span>' +
      '<div class="jm-user-info">' +
        '<span class="jm-user-name">' + user + '</span>' +
        (sub ? '<span class="jm-user-sub">' + sub + '</span>' : '') +
      '</div>' +
      '<span class="jm-user-icons">📅</span>' +
    '</div>';
  }

  function getScheduleDepartments(companyId) {
    if (companyId && companyId !== 'all') {
      const co = SCHEDULE_ORG.find(c => c.id === companyId);
      return co ? co.depts.slice() : [];
    }
    const set = new Set();
    getScheduleUsersAll().forEach(name => {
      const d = getScheduleUserDept(name);
      if (d) set.add(d);
    });
    return Array.from(set).sort();
  }

  function pinCurrentScheduleUser(users) {
    const me = currentUser();
    if (!me) return users;
    return [me].concat(users.filter(u => u !== me));
  }

  function getDisplayUsers() {
    if (scheduleView === 'personal-week') return [currentUser()];
    let users = getScheduleUsersAll();
    if (scheduleCompanyFilter !== 'all') {
      users = users.filter(u => getScheduleUserCompany(u) === scheduleCompanyFilter);
    }
    if (scheduleDeptFilter !== 'all') {
      users = users.filter(u => getScheduleUserDept(u) === scheduleDeptFilter);
    }
    return pinCurrentScheduleUser(users);
  }

  function updateScheduleNavLabel(root) {
    const label = root.querySelector('.jm-nav-label');
    if (label) {
      label.textContent = (scheduleView === 'personal-month' || scheduleMonthlyUser) ? '月間' : '一週間';
    }
  }

  function updateScheduleFilterBar(root) {
    const companySel = root.querySelector('#sch-company-filter');
    const sel = root.querySelector('#sch-dept-filter');
    const backBtn = root.querySelector('#sch-back-btn');
    const isPersonal = scheduleView === 'personal-week' || scheduleView === 'personal-month';
    const isDrillMonth = !!scheduleMonthlyUser && scheduleView === 'org-week';
    const showOrgFilter = scheduleView === 'org-week' && !scheduleMonthlyUser;
    if (companySel) companySel.style.display = showOrgFilter ? '' : 'none';
    if (sel) sel.style.display = showOrgFilter ? '' : 'none';
    if (backBtn) backBtn.style.display = (isPersonal || isDrillMonth) ? 'inline-block' : 'none';
  }

  function scheduleRootFrom(el) {
    if (el && el.id === 'sub-schedule') return el;
    if (el && el.closest) {
      const sub = el.closest('#sub-schedule');
      if (sub) return sub;
    }
    return document.getElementById('sub-schedule');
  }

  function scheduleAppFrom(el) {
    const sub = scheduleRootFrom(el);
    return (sub && sub.querySelector('#schedule-app')) || (el && el.id === 'schedule-app' ? el : null);
  }

  function goBackToOrgWeek(fromEl) {
    const sub = scheduleRootFrom(fromEl);
    const app = scheduleAppFrom(fromEl);
    if (!app) return;
    scheduleMonthlyUser = null;
    scheduleCompanyFilter = 'all';
    scheduleDeptFilter = 'all';
    const companySel = app.querySelector('#sch-company-filter');
    const deptSel = app.querySelector('#sch-dept-filter');
    if (companySel) companySel.value = 'all';
    if (deptSel) deptSel.value = 'all';
    populateCompanyFilter(app);
    populateDeptFilter(app);
    applyScheduleView(sub || fromEl, 'org-week');
  }

  function onScheduleBackClick(fromEl) {
    if (scheduleView === 'personal-week' || scheduleView === 'personal-month') {
      goBackToOrgWeek(fromEl);
      return;
    }
    if (scheduleMonthlyUser) hideMonthlySchedule(scheduleRootFrom(fromEl) || fromEl);
  }

  function populateCompanyFilter(root) {
    const sel = root.querySelector('#sch-company-filter');
    if (!sel) return;
    const prev = scheduleCompanyFilter;
    sel.innerHTML = '<option value="all">すべて</option>' +
      SCHEDULE_ORG.map(c => '<option value="' + c.id + '">' + c.name + '</option>').join('');
    sel.value = SCHEDULE_ORG.some(c => c.id === prev) ? prev : 'all';
    scheduleCompanyFilter = sel.value;
  }

  function populateDeptFilter(root) {
    const sel = root.querySelector('#sch-dept-filter');
    if (!sel) return;
    const prev = scheduleDeptFilter;
    const depts = getScheduleDepartments(scheduleCompanyFilter);
    sel.innerHTML = '<option value="all">すべて</option>' +
      depts.map(d => '<option value="' + d + '">' + d + '</option>').join('');
    sel.value = (prev === 'all' || depts.indexOf(prev) >= 0) ? prev : 'all';
    scheduleDeptFilter = sel.value;
  }

  function onScheduleCompanyFilterChange(app) {
    const companySel = app.querySelector('#sch-company-filter');
    if (!companySel) return;
    scheduleCompanyFilter = companySel.value;
    populateDeptFilter(app);
    if (scheduleView === 'org-week' && !scheduleMonthlyUser) renderScheduleGrid(app);
  }

  function onScheduleDeptFilterChange(app) {
    const deptSel = app.querySelector('#sch-dept-filter');
    if (!deptSel) return;
    scheduleDeptFilter = deptSel.value;
    if (scheduleView === 'org-week' && !scheduleMonthlyUser) renderScheduleGrid(app);
  }

  function applyScheduleView(root, view) {
    scheduleView = view;
    const sub = root.id === 'sub-schedule' ? root : (root.closest && root.closest('#sub-schedule')) || document.getElementById('sub-schedule') || root;
    const app = sub.querySelector ? (sub.querySelector('#schedule-app') || sub) : root;
    if (!app) return;
    bindViewTabs(app, 'sch', scheduleView, v => applyScheduleView(sub, v));
    updateScheduleFilterBar(app);
    updateScheduleNavLabel(app);

    if (view === 'personal-month') {
      scheduleMonthlyUser = currentUser();
      scheduleMonthStart = startOfMonth(scheduleWeekStart);
      app.querySelector('#sch-grid-wrap').style.display = 'none';
      app.querySelector('#sch-month-wrap').style.display = 'block';
      renderScheduleMonth(app);
      return;
    }

    scheduleMonthlyUser = null;
    app.querySelector('#sch-grid-wrap').style.display = 'block';
    app.querySelector('#sch-month-wrap').style.display = 'none';
    renderScheduleGrid(app);
  }

  function weekDays(weekStart) {
    return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  }

  function monthGridDays(monthStart) {
    const first = startOfMonth(monthStart);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
    const pad = first.getDay(); /* 日曜始まり（日=0, 月=1, …） */
    const days = [];
    for (let i = pad; i > 0; i--) days.push(addDays(first, -i));
    for (let d = 1; d <= last.getDate(); d++) days.push(new Date(first.getFullYear(), first.getMonth(), d));
    while (days.length % 7 !== 0) days.push(addDays(days[days.length - 1], 1));
    return days;
  }

  function appendScheduleEvents(container, events) {
    events.forEach(ev => {
      if (ev.off) {
        appendScheduleOff(container);
      } else {
        const block = document.createElement('div');
        block.className = 'jm-event';
        block.style.background = ev.color || SCHEDULE_COLORS[0];
        block.innerHTML = '<span class="jm-ev-time">' + ev.start + ' - ' + ev.end + '</span>' +
          '<span class="jm-ev-title">' + ev.title + '</span>';
        block.title = ev.title + (ev.location ? ' @ ' + ev.location : '');
        container.appendChild(block);
      }
    });
  }

  function isWeekendDay(d) {
    const day = d.getDay();
    return day === 0 || day === 6;
  }

  function appendScheduleOff(container) {
    const off = document.createElement('div');
    off.className = 'jm-event jm-off';
    off.textContent = '公休';
    container.appendChild(off);
  }

  function updateScheduleNav(root) {
    const rangeEl = root.querySelector('#sch-date-range');
    if (!rangeEl) return;
    if (scheduleMonthlyUser) {
      rangeEl.textContent = fmtJpMonth(scheduleMonthStart);
    }
  }

  function showMonthlySchedule(root, user) {
    const app = root.id === 'schedule-app' ? root : (root.querySelector('#schedule-app') || root);
    scheduleMonthlyUser = user;
    scheduleMonthStart = startOfMonth(scheduleWeekStart);
    scheduleView = 'org-week';
    bindViewTabs(app, 'sch', scheduleView, v => applyScheduleView(scheduleRootFrom(root) || root, v));
    app.querySelector('#sch-grid-wrap').style.display = 'none';
    app.querySelector('#sch-month-wrap').style.display = 'block';
    updateScheduleNavLabel(app);
    updateScheduleFilterBar(app);
    renderScheduleMonth(app);
  }

  function hideMonthlySchedule(root) {
    const sub = scheduleRootFrom(root);
    scheduleMonthlyUser = null;
    const app = scheduleAppFrom(root);
    if (!app) return;
    app.querySelector('#sch-grid-wrap').style.display = 'block';
    app.querySelector('#sch-month-wrap').style.display = 'none';
    updateScheduleNavLabel(app);
    updateScheduleFilterBar(app);
    if (scheduleView === 'personal-month') {
      applyScheduleView(sub, 'personal-month');
    } else {
      renderScheduleGrid(app);
    }
  }

  function renderScheduleMonth(root) {
    const user = scheduleMonthlyUser;
    if (!user) return;
    updateScheduleNavLabel(root);
    updateScheduleNav(root);

    const head = root.querySelector('#sch-month-head');
    if (head) {
      head.innerHTML = '<span class="jm-month-user" id="sch-month-user-name" title="予定の追加（登録先を設定）">' + user + '</span>';
      const nameEl = head.querySelector('#sch-month-user-name');
      if (nameEl) nameEl.onclick = () => openScheduleForm(root, { user });
    }

    const headRow = root.querySelector('#sch-month-head-row');
    if (headRow) {
      headRow.innerHTML = DAY_NAMES.map((name, i) => {
        const cls = i === 0 ? 'jm-sun' : i === 6 ? 'jm-sat' : '';
        return '<th class="' + cls + '">' + name + '</th>';
      }).join('');
    }

    const days = monthGridDays(scheduleMonthStart);
    const tbody = root.querySelector('#sch-month-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    for (let r = 0; r < days.length / 7; r++) {
      const tr = document.createElement('tr');
      for (let c = 0; c < 7; c++) {
        const day = days[r * 7 + c];
        const ds = fmtDate(day);
        const inMonth = day.getMonth() === scheduleMonthStart.getMonth();
        const td = document.createElement('td');
        td.className = 'jm-cell jm-month-day ' + dayCellClass(day) + (inMonth ? '' : ' jm-other-month');
        td.innerHTML = '<div class="jm-month-date">' + day.getDate() + '</div>';
        const body = document.createElement('div');
        body.className = 'jm-month-events';
        const events = schedules.filter(e => e.user === user && e.date === ds);
        if (events.length) {
          appendScheduleEvents(body, events);
        } else if (inMonth && isWeekendDay(day)) {
          appendScheduleOff(body);
        }
        td.appendChild(body);
        td.addEventListener('click', ev => {
          if (ev.target.closest('.jm-event')) return;
          openScheduleForm(root, { user, date: ds, start: '09:00', end: '18:00' });
        });
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
  }

  function isSameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function dayCellClass(d) {
    const classes = [];
    const day = d.getDay();
    if (day === 0) classes.push('jm-sun');
    else if (day === 6) classes.push('jm-sat');
    if (isSameDay(d, DEMO_TODAY)) classes.push('jm-today');
    return classes.join(' ');
  }

  function renderScheduleGrid(root) {
    updateScheduleNavLabel(root);
    const days = weekDays(scheduleWeekStart);
    const endDay = days[6];
    const rangeEl = root.querySelector('#sch-date-range');
    if (rangeEl) rangeEl.textContent = fmtJpDate(days[0]) + ' ～ ' + fmtJpDate(endDay);

    const tbody = root.querySelector('#sch-grid-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    const users = getDisplayUsers();

    users.forEach(user => {
      const tr = document.createElement('tr');
      tr.innerHTML =
        '<td class="jm-row-label">' + scheduleUserCellHtml(user) + '</td>';

      days.forEach(day => {
        const ds = fmtDate(day);
        const td = document.createElement('td');
        td.className = 'jm-cell jm-sch-cell ' + dayCellClass(day);
        td.style.cursor = 'pointer';
        const events = schedules.filter(e => e.user === user && e.date === ds);
        if (events.length) {
          appendScheduleEvents(td, events);
        } else if (isWeekendDay(day)) {
          appendScheduleOff(td);
        }
        td.addEventListener('click', () => openScheduleForm(root, { user, date: ds, start: '09:00', end: '18:00' }));
        tr.appendChild(td);
      });
      tbody.appendChild(tr);

      const calIcon = tr.querySelector('.jm-user-icons');
      const nameEl = tr.querySelector('.jm-user-name');
      if (calIcon) {
        calIcon.style.cursor = 'pointer';
        calIcon.title = '月間スケジュール';
        calIcon.onclick = e => { e.stopPropagation(); showMonthlySchedule(root, user); };
      }
      if (nameEl) {
        nameEl.style.cursor = 'pointer';
        nameEl.title = '予定の追加（登録先を設定）';
        nameEl.onclick = e => { e.stopPropagation(); openScheduleForm(root, { user }); };
      }
    });

    const headRow = root.querySelector('#sch-grid-head');
    if (headRow) {
      headRow.innerHTML = '<th class="jm-corner">氏名</th>';
      days.forEach(day => {
        const th = document.createElement('th');
        th.className = dayCellClass(day);
        th.textContent = fmtJpShort(day);
        headRow.appendChild(th);
      });
    }
  }

  function renderFacilityGrid(root) {
    updateFacilityNavLabel(root);
    const days = weekDays(facilityWeekStart);
    const rangeEl = root.querySelector('#fac-date-range');
    if (rangeEl) rangeEl.textContent = fmtJpDate(days[0]) + ' ～ ' + fmtJpDate(days[6]);

    const headRow = root.querySelector('#fac-grid-head');
    if (headRow) {
      headRow.innerHTML = '<th class="jm-corner">設備名</th>';
      days.forEach(day => {
        const th = document.createElement('th');
        th.className = dayCellClass(day);
        th.textContent = fmtJpShort(day);
        headRow.appendChild(th);
      });
    }

    const tbody = root.querySelector('#fac-grid-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    getVisibleFacilities().forEach(fac => {
      const tr = document.createElement('tr');
      tr.innerHTML =
        '<td class="jm-row-label">' +
          '<div class="jm-fac-cell">' +
            '<span class="jm-fac-icon">🏢</span>' +
            '<div class="jm-fac-info"><div class="jm-fac-name">' + fac.name + '</div>' +
            '<div class="jm-fac-sub">' + fac.sub + ' · ' + fac.floor + '</div></div>' +
            '<span class="jm-user-icons jm-fac-cal" title="月間予約">📅</span>' +
          '</div>' +
        '</td>';

      days.forEach(day => {
        const ds = fmtDate(day);
        const td = document.createElement('td');
        td.className = 'jm-cell jm-fac-empty ' + dayCellClass(day);
        const bookings = facilityBookings.filter(b => b.facilityId === fac.id && b.date === ds);
        bookings.forEach(bk => {
          const block = document.createElement('div');
          block.className = 'jm-event';
          block.style.background = bk.color || FACILITY_COLORS[0];
          block.innerHTML = '<span class="jm-ev-time">' + bk.start + ' - ' + bk.end + '</span>' +
            '<span class="jm-ev-title">' + bk.user + '</span>';
          block.title = bk.purpose + ' — ' + bk.user;
          td.appendChild(block);
        });
        td.addEventListener('click', ev => {
          if (ev.target.closest('.jm-event')) return;
          openFacilityForm(root, { facilityId: fac.id, date: ds });
        });
        td.style.cursor = 'pointer';
        tr.appendChild(td);
      });
      const calIcon = tr.querySelector('.jm-fac-cal');
      if (calIcon) {
        calIcon.onclick = e => { e.stopPropagation(); showMonthlyFacility(root, fac.id); };
      }
      tbody.appendChild(tr);
    });
  }

  function timeToMinutes(t) {
    if (!t || t === '終日') return null;
    const p = String(t).split(':');
    return parseInt(p[0], 10) * 60 + parseInt(p[1] || '0', 10);
  }

  function minutesToTime(m) {
    return pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  }

  function rangesOverlap(s1, e1, s2, e2) {
    const a = timeToMinutes(s1);
    const b = timeToMinutes(e1);
    const c = timeToMinutes(s2);
    const d = timeToMinutes(e2);
    if (a == null || b == null || c == null || d == null) return true;
    return a < d && c < b;
  }

  function getFacilityDayBookings(facilityId, date) {
    return facilityBookings
      .filter(b => b.facilityId === facilityId && b.date === date)
      .sort((a, b) => (timeToMinutes(a.start) || 0) - (timeToMinutes(b.start) || 0));
  }

  function buildFacilityDaySegments(facilityId, date) {
    const bookings = getFacilityDayBookings(facilityId, date);
    const segments = [];
    let cursor = FAC_AVAIL_DAY_START;
    bookings.forEach(bk => {
      const bs = timeToMinutes(bk.start);
      const be = timeToMinutes(bk.end);
      if (bs == null || be == null) {
        segments.length = 0;
        segments.push({ type: 'busy', start: FAC_AVAIL_DAY_START, end: FAC_AVAIL_DAY_END, booking: bk, allDay: true });
        cursor = FAC_AVAIL_DAY_END;
        return;
      }
      const start = Math.max(FAC_AVAIL_DAY_START, bs);
      const end = Math.min(FAC_AVAIL_DAY_END, be);
      if (end <= start) return;
      if (cursor < start) segments.push({ type: 'free', start: cursor, end: start });
      segments.push({ type: 'busy', start: start, end: end, booking: bk });
      cursor = Math.max(cursor, end);
    });
    if (cursor < FAC_AVAIL_DAY_END) segments.push({ type: 'free', start: cursor, end: FAC_AVAIL_DAY_END });
    return segments;
  }

  function hourBlockMinutes(h) {
    return { start: h * 60, end: (h + 1) * 60 };
  }

  function segmentOverlapsHour(seg, h) {
    const block = hourBlockMinutes(h);
    return seg.start < block.end && block.start < seg.end;
  }

  function hourInTimeRange(h, startStr, endStr) {
    const ss = timeToMinutes(startStr);
    const se = timeToMinutes(endStr);
    if (ss == null || se == null) return false;
    const block = hourBlockMinutes(h);
    return block.start < se && ss < block.end;
  }

  function busySegmentAtHour(segments, h) {
    return segments.find(seg => seg.type === 'busy' && segmentOverlapsHour(seg, h));
  }

  function isHourBlockStart(seg, h) {
    const block = hourBlockMinutes(h);
    return seg.start >= block.start && seg.start < block.end;
  }

  function buildFacAvailHourGrid(segments, searchStart, searchEnd, handlers) {
    const grid = document.createElement('div');
    grid.className = 'fac-avail-hour-grid';
    const scheduleMode = handlers && handlers.schedulePeriodOnly;
    const periodFree = scheduleMode && handlers.isPeriodFree && handlers.isPeriodFree();

    for (let h = 0; h < FAC_AVAIL_HOURS; h++) {
      const cell = document.createElement('div');
      cell.className = 'fac-avail-hour-cell';
      const busy = busySegmentAtHour(segments, h);

      if (busy) {
        cell.classList.add('fac-avail-hour-busy');
        if (isHourBlockStart(busy, h)) {
          const flag = document.createElement('i');
          flag.className = 'fac-avail-hour-flag';
          flag.setAttribute('aria-hidden', 'true');
          cell.appendChild(flag);
        }
        if (busy.allDay) {
          cell.title = '終日 — ' + busy.booking.user + '（' + busy.booking.purpose + '）';
        } else {
          cell.title = busy.booking.start + ' - ' + busy.booking.end + ' ' + busy.booking.user +
            '（' + busy.booking.purpose + '）';
        }
      } else if (scheduleMode && hourInTimeRange(h, searchStart, searchEnd)) {
        cell.classList.add('fac-avail-hour-period-free');
        if (periodFree) {
          cell.style.cursor = 'pointer';
          cell.title = handlers.selectTitle || (searchStart + ' - ' + searchEnd + ' で利用可能（クリックで選択）');
          cell.onclick = () => { if (handlers.onPeriodClick) handlers.onPeriodClick(); };
        } else {
          const block = hourBlockMinutes(h);
          cell.title = minutesToTime(block.start) + ' - ' + minutesToTime(block.end) + ' 空き（予定時間全体では利用不可）';
        }
      } else if (!scheduleMode) {
        cell.classList.add('fac-avail-hour-empty');
        cell.style.cursor = 'pointer';
        const block = hourBlockMinutes(h);
        cell.title = minutesToTime(block.start) + ' - ' + minutesToTime(block.end) + ' 空き（クリックで予約）';
        cell.onclick = () => { if (handlers.onHourClick) handlers.onHourClick(h); };
      } else {
        cell.classList.add('fac-avail-hour-empty');
      }
      grid.appendChild(cell);
    }
    return grid;
  }

  function renderFacAvailHourHead(root, selector) {
    const el = root.querySelector(selector);
    if (!el) return;
    if (el.childElementCount === FAC_AVAIL_HOURS) return;
    let html = '';
    for (let h = 0; h < FAC_AVAIL_HOURS; h++) html += '<span>' + pad(h) + '</span>';
    el.innerHTML = html;
  }

  function facAvailFacilityLabelTd(fac) {
    const labelTd = document.createElement('td');
    labelTd.className = 'jm-row-label fac-avail-label-cell';
    labelTd.innerHTML =
      '<div class="jm-fac-cell">' +
        '<span class="jm-fac-icon">🏢</span>' +
        '<div><div class="jm-fac-name">' + fac.name + '</div>' +
        '<div class="jm-fac-sub">' + fac.sub + ' · ' + fac.floor + '</div></div>' +
      '</div>';
    return labelTd;
  }

  function paintFacAvailRows(tbody, date, searchStart, searchEnd, makeHandlers) {
    if (!tbody) return;
    tbody.innerHTML = '';
    getVisibleFacilities().forEach(fac => {
      const segments = buildFacilityDaySegments(fac.id, date);
      const handlers = typeof makeHandlers === 'function' ? makeHandlers(fac) : makeHandlers;
      const tr = document.createElement('tr');
      tr.appendChild(facAvailFacilityLabelTd(fac));
      const timelineTd = document.createElement('td');
      timelineTd.className = 'jm-cell fac-avail-timeline-cell';
      timelineTd.appendChild(buildFacAvailHourGrid(segments, searchStart, searchEnd, handlers));
      tr.appendChild(timelineTd);
      tbody.appendChild(tr);
    });
  }

  function facilityFreeInRange(facilityId, date, start, end) {
    return !getFacilityDayBookings(facilityId, date).some(bk =>
      rangesOverlap(start, end, bk.start, bk.end || bk.start)
    );
  }

  function segmentOverlapsSearch(seg, searchStart, searchEnd) {
    const ss = timeToMinutes(searchStart);
    const se = timeToMinutes(searchEnd);
    if (ss == null || se == null) return false;
    return seg.start < se && ss < seg.end;
  }

  function segmentContainsSearch(seg, searchStart, searchEnd) {
    const ss = timeToMinutes(searchStart);
    const se = timeToMinutes(searchEnd);
    if (ss == null || se == null) return false;
    return seg.start <= ss && seg.end >= se;
  }

  function getScheduleFacilityPeriod(root) {
    const dateEl = root.querySelector('#sch-f-date');
    const startEl = root.querySelector('#sch-f-start');
    const endEl = root.querySelector('#sch-f-end');
    return {
      date: dateEl && dateEl.value ? dateEl.value : fmtDate(DEMO_TODAY),
      start: startEl && startEl.value ? startEl.value : '09:00',
      end: endEl && endEl.value ? endEl.value : '10:00'
    };
  }

  function getFacilityById(id) {
    return getFacilityList().find(f => f.id === id);
  }

  function updateFacilityNavLabel(root) {
    const label = root.querySelector('#fac-date-nav .jm-nav-label');
    if (label) label.textContent = facilityMonthlyId ? '月間' : '一週間';
  }

  function updateFacilityNav(root) {
    const rangeEl = root.querySelector('#fac-date-range');
    if (!rangeEl) return;
    if (facilityMonthlyId) {
      const fac = getFacilityById(facilityMonthlyId);
      rangeEl.textContent = (fac ? fac.name + ' — ' : '') + fmtJpMonth(facilityMonthStart);
    }
  }

  function facilityRootFrom(el) {
    if (el && el.id === 'sub-facility') return el;
    if (el && el.closest) {
      const sub = el.closest('#sub-facility');
      if (sub) return sub;
    }
    return document.getElementById('sub-facility');
  }

  function facilityAppFrom(el) {
    const sub = facilityRootFrom(el);
    return (sub && sub.querySelector('#facility-app')) || (el && el.id === 'facility-app' ? el : null);
  }

  function appendFacilityBookings(container, bookings) {
    bookings.forEach(bk => {
      const block = document.createElement('div');
      block.className = 'jm-event';
      block.style.background = bk.color || FACILITY_COLORS[0];
      block.innerHTML = '<span class="jm-ev-time">' + bk.start + ' - ' + bk.end + '</span>' +
        '<span class="jm-ev-title">' + bk.user + '</span>';
      block.title = (bk.purpose || '予約') + ' — ' + bk.user;
      container.appendChild(block);
    });
  }

  function showMonthlyFacility(root, facilityId) {
    const app = facilityAppFrom(root);
    if (!app) return;
    facilityMonthlyId = facilityId;
    facilityMonthStart = startOfMonth(facilityWeekStart);
    facilityView = 'group-week';
    app.querySelector('#fac-grid-wrap').style.display = 'none';
    app.querySelector('#fac-month-wrap').style.display = 'block';
    const avail = app.querySelector('#fac-avail-wrap');
    if (avail) avail.style.display = 'none';
    updateFacilityNavLabel(app);
    updateFacilityNavBar(app);
    renderFacilityMonth(app);
  }

  function hideMonthlyFacility(root) {
    const app = facilityAppFrom(root);
    if (facilityFormOpen && app) closeFacilityForm(app);
    facilityMonthlyId = null;
    if (!app) return;
    app.querySelector('#fac-grid-wrap').style.display = 'block';
    app.querySelector('#fac-month-wrap').style.display = 'none';
    updateFacilityNavLabel(app);
    updateFacilityNavBar(app);
    renderFacilityGrid(app);
  }

  function onFacilityBackClick(fromEl) {
    const root = facilityRootFrom(fromEl) || fromEl;
    const app = facilityAppFrom(root);
    if (facilityFormOpen && app) closeFacilityForm(app);
    if (facilityView === 'availability') {
      applyFacilityView(root, 'group-week');
      return;
    }
    if (facilityMonthlyId) hideMonthlyFacility(root);
  }

  function renderFacilityMonth(root) {
    const fac = getFacilityById(facilityMonthlyId);
    if (!fac) return;
    updateFacilityNavLabel(root);
    updateFacilityNav(root);

    const head = root.querySelector('#fac-month-head');
    if (head) {
      head.innerHTML = '<span class="jm-month-user" id="fac-month-facility-name" title="予定の追加">' +
        fac.name + '（' + fac.sub + '）</span>';
      const nameEl = head.querySelector('#fac-month-facility-name');
      if (nameEl) nameEl.onclick = () => openFacilityForm(root, { facilityId: fac.id });
    }

    const headRow = root.querySelector('#fac-month-head-row');
    if (headRow) {
      headRow.innerHTML = DAY_NAMES.map((name, i) => {
        const cls = i === 0 ? 'jm-sun' : i === 6 ? 'jm-sat' : '';
        return '<th class="' + cls + '">' + name + '</th>';
      }).join('');
    }

    const days = monthGridDays(facilityMonthStart);
    const tbody = root.querySelector('#fac-month-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    for (let r = 0; r < days.length / 7; r++) {
      const tr = document.createElement('tr');
      for (let c = 0; c < 7; c++) {
        const day = days[r * 7 + c];
        const ds = fmtDate(day);
        const inMonth = day.getMonth() === facilityMonthStart.getMonth();
        const td = document.createElement('td');
        td.className = 'jm-cell jm-month-day ' + dayCellClass(day) + (inMonth ? '' : ' jm-other-month');
        td.innerHTML = '<div class="jm-month-date">' + day.getDate() + '</div>';
        const body = document.createElement('div');
        body.className = 'jm-month-events';
        appendFacilityBookings(body, facilityBookings.filter(b => b.facilityId === fac.id && b.date === ds));
        td.appendChild(body);
        td.addEventListener('click', ev => {
          if (ev.target.closest('.jm-event')) return;
          openFacilityForm(root, { facilityId: fac.id, date: ds });
        });
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
  }

  function updateFacilityNavBar(root) {
    const backBtn = root.querySelector('#fac-back-btn');
    const searchLink = root.querySelector('#fac-search-link');
    const dateNav = root.querySelector('#fac-date-nav');
    const navBar = root.querySelector('.jm-nav-bar');
    const isAvail = facilityView === 'availability';
    const isDrillMonth = !!facilityMonthlyId && facilityView === 'group-week';
    if (backBtn) backBtn.style.display = (isAvail || isDrillMonth) ? 'inline-block' : 'none';
    if (searchLink) searchLink.style.display = (isAvail || isDrillMonth) ? 'none' : '';
    if (dateNav) dateNav.style.display = isAvail ? 'none' : '';
    if (navBar) navBar.style.display = isAvail ? 'none' : '';
  }

  function bindFacAvailNav(root) {
    const app = facilityAppFrom(root);
    if (!app) return;
    const prev = app.querySelector('#fac-avail-prev-day');
    const next = app.querySelector('#fac-avail-next-day');
    const todayBtn = app.querySelector('#fac-avail-today');
    if (prev && !prev._bound) {
      prev._bound = true;
      prev.onclick = () => {
        facilityAvailDate = fmtDate(addDays(parseDate(facilityAvailDate), -1));
        renderFacilityAvailability(app);
      };
    }
    if (next && !next._bound) {
      next._bound = true;
      next.onclick = () => {
        facilityAvailDate = fmtDate(addDays(parseDate(facilityAvailDate), 1));
        renderFacilityAvailability(app);
      };
    }
    if (todayBtn && !todayBtn._bound) {
      todayBtn._bound = true;
      todayBtn.onclick = () => {
        facilityAvailDate = fmtDate(DEMO_TODAY);
        renderFacilityAvailability(app);
      };
    }
  }

  function applyFacilityView(root, view) {
    const sub = root.id === 'sub-facility' ? root : (root.closest && root.closest('#sub-facility')) || document.getElementById('sub-facility') || root;
    const app = sub.querySelector ? (sub.querySelector('#facility-app') || sub) : root;
    if (facilityFormOpen && app) closeFacilityForm(app);
    facilityView = view === 'availability' ? 'availability' : 'group-week';
    if (view === 'availability') facilityMonthlyId = null;
    if (!app) return;
    updateFacilityNavBar(app);
    updateFacilityNavLabel(app);
    const gridWrap = app.querySelector('#fac-grid-wrap');
    const monthWrap = app.querySelector('#fac-month-wrap');
    const availWrap = app.querySelector('#fac-avail-wrap');
    if (view === 'availability') {
      facilityAvailDate = facilityAvailDate || fmtDate(DEMO_TODAY);
      if (gridWrap) gridWrap.style.display = 'none';
      if (monthWrap) monthWrap.style.display = 'none';
      if (availWrap) availWrap.style.display = 'block';
      bindFacAvailNav(sub);
      renderFacilityAvailability(app);
      return;
    }
    if (availWrap) availWrap.style.display = 'none';
    if (facilityMonthlyId) {
      if (gridWrap) gridWrap.style.display = 'none';
      if (monthWrap) monthWrap.style.display = 'block';
      renderFacilityMonth(app);
      return;
    }
    if (gridWrap) gridWrap.style.display = 'block';
    if (monthWrap) monthWrap.style.display = 'none';
    renderFacilityGrid(app);
  }

  function renderFacilityAvailability(root) {
    const labelEl = root.querySelector('#fac-avail-date-label');
    if (labelEl) labelEl.textContent = fmtJpDate(parseDate(facilityAvailDate));

    renderFacAvailHourHead(root, '#fac-avail-hour-head');
    paintFacAvailRows(root.querySelector('#fac-avail-body'), facilityAvailDate, null, null, fac => ({
      onHourClick: h => {
        const block = hourBlockMinutes(h);
        openFacilityForm(root, {
          facilityId: fac.id,
          date: facilityAvailDate,
          start: minutesToTime(block.start),
          end: minutesToTime(block.end)
        });
      }
    }));
  }

  function bindViewTabs(root, prefix, current, onChange) {
    root.querySelectorAll('[data-' + prefix + '-view]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset[prefix + 'View'] === current);
      btn.onclick = () => onChange(btn.dataset[prefix + 'View']);
    });
  }

  function bindWeekNav(root, prefix, getStart, setStart, render) {
    const prev = root.querySelector('#' + prefix + '-prev-week');
    const next = root.querySelector('#' + prefix + '-next-week');
    const today = root.querySelector('#' + prefix + '-today');
    if (prev) prev.onclick = () => {
      const isSchMonthNav = prefix === 'sch' && (scheduleMonthlyUser || scheduleView === 'personal-month');
      const isFacMonthNav = prefix === 'fac' && facilityMonthlyId;
      if (isSchMonthNav) {
        scheduleMonthStart = addMonths(scheduleMonthStart, -1);
        render();
      } else if (isFacMonthNav) {
        facilityMonthStart = addMonths(facilityMonthStart, -1);
        render();
      } else {
        setStart(addDays(getStart(), -7));
        render();
      }
    };
    if (next) next.onclick = () => {
      const isSchMonthNav = prefix === 'sch' && (scheduleMonthlyUser || scheduleView === 'personal-month');
      const isFacMonthNav = prefix === 'fac' && facilityMonthlyId;
      if (isSchMonthNav) {
        scheduleMonthStart = addMonths(scheduleMonthStart, 1);
        render();
      } else if (isFacMonthNav) {
        facilityMonthStart = addMonths(facilityMonthStart, 1);
        render();
      } else {
        setStart(addDays(getStart(), 7));
        render();
      }
    };
    if (today) today.onclick = () => {
      const isSchMonthNav = prefix === 'sch' && (scheduleMonthlyUser || scheduleView === 'personal-month');
      const isFacMonthNav = prefix === 'fac' && facilityMonthlyId;
      if (isSchMonthNav) {
        scheduleMonthStart = startOfMonth(DEMO_TODAY);
        render();
      } else if (isFacMonthNav) {
        facilityMonthStart = startOfMonth(DEMO_TODAY);
        render();
      } else {
        setStart(startOfWeek(DEMO_TODAY));
        render();
      }
    };
  }

  function getScheduleOrgUsersForPicker() {
    if (global.QM_ORG_USERS && global.QM_ORG_USERS.length) {
      return global.QM_ORG_USERS.map(u => ({
        name: u.name,
        dept: u.dept || getScheduleUserDept(u.name)
      }));
    }
    return getScheduleUsersAll().map(name => ({
      name: name,
      dept: getScheduleUserDept(name)
    }));
  }

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function ensureIrregularModal() {
    if (document.getElementById('jm-irregular-modal')) return;
    document.body.insertAdjacentHTML('beforeend',
      '<div class="jm-irregular-modal" id="jm-irregular-modal" style="display:none">' +
        '<div class="jm-irregular-backdrop" id="jm-irregular-backdrop"></div>' +
        '<div class="jm-irregular-card" role="dialog" aria-modal="true" aria-label="不定期な予定">' +
          '<div class="jm-irregular-head">' +
            '<div class="jm-irregular-title">不定期な予定</div>' +
            '<button type="button" class="jm-irregular-close" id="jm-irregular-close" aria-label="閉じる">×</button>' +
          '</div>' +
          '<div class="jm-irregular-body">' +
            '<div class="jm-irregular-nav">' +
              '<button type="button" class="jm-irregular-navbtn" id="jm-irregular-prev" aria-label="前へ">◀</button>' +
              '<button type="button" class="jm-irregular-now" id="jm-irregular-now">今月</button>' +
              '<button type="button" class="jm-irregular-navbtn" id="jm-irregular-next" aria-label="次へ">▶</button>' +
            '</div>' +
            '<div class="jm-irregular-months" id="jm-irregular-months"></div>' +
            '<div class="jm-irregular-picked">' +
              '<div class="jm-irregular-picked-label">選択した年月日</div>' +
              '<div class="jm-irregular-chips" id="jm-irregular-chips"></div>' +
            '</div>' +
          '</div>' +
          '<div class="jm-irregular-foot">' +
            '<button type="button" class="btn-outline" id="jm-irregular-cancel">キャンセル</button>' +
            '<button type="button" class="btn-save" id="jm-irregular-ok">OK</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );

    const close = () => closeIrregularModal(false);
    document.getElementById('jm-irregular-close')?.addEventListener('click', close);
    document.getElementById('jm-irregular-backdrop')?.addEventListener('click', close);
    document.getElementById('jm-irregular-cancel')?.addEventListener('click', close);
    document.getElementById('jm-irregular-ok')?.addEventListener('click', () => closeIrregularModal(true));
    document.getElementById('jm-irregular-prev')?.addEventListener('click', () => shiftIrregularMonths(-1));
    document.getElementById('jm-irregular-next')?.addEventListener('click', () => shiftIrregularMonths(1));
    document.getElementById('jm-irregular-now')?.addEventListener('click', () => {
      irregularBaseMonth = startOfMonth(DEMO_TODAY);
      renderIrregularMonths();
    });
  }

  function openIrregularModal(context, root) {
    ensureScheduleExtraStyles();
    ensureIrregularModal();
    irregularContext = context;
    const dateInputSel = context === 'facility' ? '#fac-f-date' : '#sch-f-date';
    const dateStr = root && root.querySelector ? (root.querySelector(dateInputSel)?.value || fmtDate(DEMO_TODAY)) : fmtDate(DEMO_TODAY);
    irregularBaseMonth = startOfMonth(parseDate(dateStr) || DEMO_TODAY);
    irregularSelected = new Set((context === 'facility' ? facilityIrregularDates : scheduleIrregularDates) || []);
    renderIrregularMonths();
    renderIrregularChips();
    const modal = document.getElementById('jm-irregular-modal');
    if (modal) modal.style.display = 'flex';
  }

  function closeIrregularModal(save) {
    if (save) {
      const list = Array.from(irregularSelected).sort();
      if (irregularContext === 'facility') facilityIrregularDates = list;
      if (irregularContext === 'schedule') scheduleIrregularDates = list;

      const first = list[0];
      if (first) {
        const scheduleRoot = document.getElementById('schedule-app');
        const facilityRoot = document.getElementById('facility-app');
        if (irregularContext === 'schedule' && scheduleRoot) {
          const d1 = scheduleRoot.querySelector('#sch-f-date');
          const d2 = scheduleRoot.querySelector('#sch-f-end-date');
          if (d1) d1.value = first;
          if (d2) d2.value = first;
          renderIrregularInlineList('schedule', scheduleRoot);
        }
        if (irregularContext === 'facility' && facilityRoot) {
          const d1 = facilityRoot.querySelector('#fac-f-date');
          const d2 = facilityRoot.querySelector('#fac-f-end-date');
          if (d1) d1.value = first;
          if (d2) d2.value = first;
          renderIrregularInlineList('facility', facilityRoot);
        }
      }
    }
    const modal = document.getElementById('jm-irregular-modal');
    if (modal) modal.style.display = 'none';
    irregularContext = null;
  }

  function shiftIrregularMonths(delta) {
    irregularBaseMonth = addMonths(irregularBaseMonth || startOfMonth(DEMO_TODAY), delta);
    renderIrregularMonths();
  }

  function fmtYm(d) {
    return d.getFullYear() + '年 ' + (d.getMonth() + 1) + '月';
  }

  function renderIrregularMonths() {
    const host = document.getElementById('jm-irregular-months');
    if (!host) return;
    const base = irregularBaseMonth || startOfMonth(DEMO_TODAY);
    const months = [0,1,2,3,4,5].map(i => addMonths(base, i));
    host.innerHTML = months.map(m => renderOneMonth(m)).join('');
    host.querySelectorAll('[data-ir-date]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ds = btn.getAttribute('data-ir-date');
        if (!ds) return;
        if (irregularSelected.has(ds)) irregularSelected.delete(ds);
        else irregularSelected.add(ds);
        renderIrregularMonths();
        renderIrregularChips();
      });
    });
  }

  function renderOneMonth(monthStart) {
    const year = monthStart.getFullYear();
    const month = monthStart.getMonth();
    const first = new Date(year, month, 1);
    const firstDow = first.getDay(); // 0 Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    while (cells.length % 7 !== 0) cells.push(null);
    const weeks = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

    const head = '<div class="jm-ir-month-title">' + fmtYm(monthStart) + '</div>';
    const dow = '<div class="jm-ir-dow"><span>日</span><span>月</span><span>火</span><span>水</span><span>木</span><span>金</span><span>土</span></div>';
    const grid = '<div class="jm-ir-grid">' + weeks.map(w =>
      w.map(d => {
        if (!d) return '<span class="jm-ir-day jm-ir-empty"></span>';
        const ds = fmtDate(d);
        const sel = irregularSelected.has(ds) ? ' jm-ir-sel' : '';
        const clsSun = d.getDay() === 0 ? ' jm-ir-sun' : '';
        const clsSat = d.getDay() === 6 ? ' jm-ir-sat' : '';
        return '<button type="button" class="jm-ir-day' + sel + clsSun + clsSat + '" data-ir-date="' + ds + '">' + d.getDate() + '</button>';
      }).join('')
    ).join('') + '</div>';
    return '<div class="jm-ir-month">' + head + dow + grid + '</div>';
  }

  function renderIrregularChips() {
    const el = document.getElementById('jm-irregular-chips');
    if (!el) return;
    const list = Array.from(irregularSelected).sort();
    if (!list.length) {
      el.innerHTML = '<div class="jm-ir-chips-empty">（未選択）</div>';
      return;
    }
    el.innerHTML = list.map(ds =>
      '<span class="jm-ir-chip">' +
        '<span class="jm-ir-chip-date">' + ds.replace(/-/g,'/') + '</span>' +
        '<button type="button" class="jm-ir-chip-x" data-ir-del="' + ds + '" aria-label="削除">×</button>' +
      '</span>'
    ).join('');
    el.querySelectorAll('[data-ir-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ds = btn.getAttribute('data-ir-del');
        if (!ds) return;
        irregularSelected.delete(ds);
        renderIrregularMonths();
        renderIrregularChips();
      });
    });
  }

  function renderIrregularInlineList(context, root) {
    const list = (context === 'facility' ? facilityIrregularDates : scheduleIrregularDates) || [];
    const el = root && root.querySelector
      ? root.querySelector(context === 'facility' ? '#fac-irregular-inline' : '#sch-irregular-inline')
      : null;
    if (!el) return;
    if (!list.length) {
      el.style.display = 'none';
      el.innerHTML = '';
      return;
    }
    el.style.display = '';
    el.innerHTML =
      '<div class="jm-ir-inline-head">不定期な予定（選択日）</div>' +
      '<div class="jm-ir-inline-list">' +
        list.slice().sort().map(ds =>
          '<div class="jm-ir-inline-row">' +
            '<span class="jm-ir-inline-date">' + ds.replace(/-/g,'/') + '</span>' +
            '<button type="button" class="jm-ir-inline-del" data-ir-inline-del="' + ds + '" aria-label="削除">×</button>' +
          '</div>'
        ).join('') +
      '</div>';
    el.querySelectorAll('[data-ir-inline-del]').forEach(btn => {
      btn.onclick = () => {
        const ds = btn.getAttribute('data-ir-inline-del');
        if (!ds) return;
        if (context === 'facility') facilityIrregularDates = facilityIrregularDates.filter(x => x !== ds);
        else scheduleIrregularDates = scheduleIrregularDates.filter(x => x !== ds);
        renderIrregularInlineList(context, root);
      };
    });
  }

  function updateScheduleFormSummary(root) {
    const targetEl = root.querySelector('#sch-summary-target');
    const locEl = root.querySelector('#sch-summary-location');
    const names = scheduleTargetUsers.filter(u => u.name).map(u => u.name);
    if (targetEl) {
      targetEl.textContent = names.length ? names.join(' , ') : '—';
      targetEl.dataset.empty = names.length ? '0' : '1';
    }
    if (locEl) {
      const loc = scheduleFacilitySelection ? scheduleFacilitySelection.facilityName : '—';
      locEl.textContent = loc;
      locEl.dataset.empty = scheduleFacilitySelection ? '0' : '1';
    }
  }

  function updateScheduleFacilityTabLabel(root) {
    const btn = root.querySelector('#sch-ftab-facility');
    if (!btn) return;
    btn.textContent = '＋ 🏢 利用設備';
    btn.classList.toggle('has-selection', !!scheduleFacilitySelection);
  }

  function selectScheduleFacility(root, sel) {
    const fac = getFacilityById(sel.facilityId);
    scheduleFacilitySelection = {
      facilityId: sel.facilityId,
      facilityName: fac ? fac.name : sel.facilityId,
      date: sel.date,
      start: sel.start,
      end: sel.end
    };
    const dateEl = root.querySelector('#sch-f-date');
    const endDateEl = root.querySelector('#sch-f-end-date');
    const startEl = root.querySelector('#sch-f-start');
    const endEl = root.querySelector('#sch-f-end');
    if (dateEl) dateEl.value = sel.date;
    if (endDateEl) endDateEl.value = sel.date;
    if (startEl) startEl.value = sel.start;
    if (endEl) endEl.value = sel.end;
    updateScheduleFacilityTabLabel(root);
    updateScheduleFormSummary(root);
    closeScheduleFacilityModal(root);
  }

  function renderScheduleFacilityAvailability(root) {
    const period = getScheduleFacilityPeriod(root);
    const availDate = period.date;
    const availStart = period.start;
    const availEnd = period.end;

    const summaryEl = root.querySelector('#sch-fac-avail-summary');
    if (summaryEl) {
      summaryEl.textContent = fmtJpDate(parseDate(availDate)) + ' の空き状況';
    }

    renderFacAvailHourHead(root, '#sch-fac-avail-hour-head');
    paintFacAvailRows(root.querySelector('#sch-fac-avail-body'), availDate, availStart, availEnd, fac => ({
      schedulePeriodOnly: true,
      isPeriodFree: () => facilityFreeInRange(fac.id, availDate, availStart, availEnd),
      selectTitle: availStart + ' - ' + availEnd + ' で利用可能（クリックで選択）',
      onPeriodClick: () => selectScheduleFacility(root, {
        facilityId: fac.id,
        date: availDate,
        start: availStart,
        end: availEnd
      })
    }));
  }

  function openScheduleFacilityModal(root) {
    const app = scheduleAppFromEl(root);
    const panel = app.querySelector('#sch-form-panel');
    const avail = app.querySelector('#sch-fac-avail-wrap');
    if (panel) panel.style.display = 'none';
    if (avail) avail.style.display = 'flex';
    renderScheduleFacilityAvailability(app);
  }

  function closeScheduleFacilityModal(root) {
    const app = scheduleAppFromEl(root);
    const panel = app.querySelector('#sch-form-panel');
    const avail = app.querySelector('#sch-fac-avail-wrap');
    if (avail) avail.style.display = 'none';
    if (panel && scheduleFormOpen) panel.style.display = '';
  }

  function bindScheduleFacilityModal(app) {
    const tab = app.querySelector('#sch-ftab-facility');
    if (tab) tab.onclick = () => openScheduleFacilityModal(app);
    const backBtn = app.querySelector('#sch-fac-avail-back');
    if (backBtn) backBtn.onclick = () => closeScheduleFacilityModal(app);
  }

  function targetContextPrefix(context) {
    return context === 'facility' ? 'fac' : 'sch';
  }

  function targetUsersFor(context) {
    return context === 'facility' ? facilityTargetUsers : scheduleTargetUsers;
  }

  function setTargetUsersFor(context, users) {
    if (context === 'facility') facilityTargetUsers = users;
    else scheduleTargetUsers = users;
  }

  function updateTargetTabLabel(root, context) {
    const btn = root.querySelector('#' + targetContextPrefix(context) + '-ftab-target');
    if (!btn) return;
    const hasUsers = targetUsersFor(context).some(u => u.name);
    btn.textContent = '＋ 👥 登録先';
    btn.classList.toggle('has-selection', hasUsers);
  }

  function updateScheduleTargetTabLabel(root) {
    updateTargetTabLabel(root, 'schedule');
  }

  function updateFacilityFormSummary(root) {
    const targetEl = root.querySelector('#fac-summary-target');
    const names = facilityTargetUsers.filter(u => u.name).map(u => u.name);
    if (targetEl) {
      targetEl.textContent = names.length ? names.join(' , ') : '—';
      targetEl.dataset.empty = names.length ? '0' : '1';
    }
  }

  function getEnrichedOrgUsers() {
    return getScheduleOrgUsersForPicker().map(u => {
      const org = getScheduleUserOrg(u.name);
      const co = SCHEDULE_ORG.find(c => c.id === org.company);
      return {
        name: u.name,
        dept: org.dept || u.dept || '',
        companyId: org.company || '',
        companyName: co ? co.name : ''
      };
    });
  }

  function usersForTargetTreeNode(nodeId) {
    const users = getEnrichedOrgUsers();
    if (!nodeId || nodeId === 'all' || nodeId === 'root') return users;
    if (nodeId === 'unassigned') return users.filter(u => !u.companyId);
    if (nodeId.indexOf('co:') === 0) {
      const coId = nodeId.slice(3);
      return users.filter(u => u.companyId === coId);
    }
    const deptMatch = nodeId.match(/^dept:([^:]+):(.+)$/);
    if (deptMatch) {
      return users.filter(u => u.companyId === deptMatch[1] && u.dept === deptMatch[2]);
    }
    return users;
  }

  function renderTargetOrgTree(root, context) {
    const el = root.querySelector('#' + targetContextPrefix(context) + '-target-org-tree');
    if (!el) return;

    function row(nodeId, label, depth, expandable, expanded) {
      const active = scheduleTargetTreeNode === nodeId ? ' sch-target-tree-item-active' : '';
      const indent = depth * 14;
      const toggle = expandable
        ? '<button type="button" class="sch-target-tree-toggle" data-expand="' + escHtml(nodeId) + '" aria-label="展開">' +
          (expanded ? '−' : '+') + '</button>'
        : '<span class="sch-target-tree-toggle-spacer"></span>';
      return '<div class="sch-target-tree-item' + active + '" data-node="' + escHtml(nodeId) + '" style="padding-left:' + indent + 'px">' +
        toggle +
        '<span class="sch-target-tree-icon">📁</span>' +
        '<span class="sch-target-tree-label">' + escHtml(label) + '</span>' +
      '</div>';
    }

    let html = row('root', 'ルート', 0, false, false);
    html += row('all', '(すべてのユーザー)', 0, false, false);
    SCHEDULE_ORG.forEach(co => {
      const expanded = scheduleTargetOrgExpanded.has(co.id);
      html += row('co:' + co.id, co.name, 0, co.depts.length > 0, expanded);
      if (expanded) {
        co.depts.forEach(dept => {
          html += row('dept:' + co.id + ':' + dept, dept, 1, false, false);
        });
      }
    });
    html += row('unassigned', '(組織に属さない)', 0, false, false);
    el.innerHTML = html;

    el.querySelectorAll('.sch-target-tree-item').forEach(item => {
      item.onclick = e => {
        if (e.target.closest('.sch-target-tree-toggle')) return;
        scheduleTargetTreeNode = item.getAttribute('data-node');
        renderTargetOrgTree(root, context);
        renderTargetUserList(root, context);
      };
    });
    el.querySelectorAll('.sch-target-tree-toggle').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const nodeId = btn.getAttribute('data-expand');
        if (!nodeId || nodeId.indexOf('co:') !== 0) return;
        const coId = nodeId.slice(3);
        if (scheduleTargetOrgExpanded.has(coId)) scheduleTargetOrgExpanded.delete(coId);
        else scheduleTargetOrgExpanded.add(coId);
        renderTargetOrgTree(root, context);
      };
    });
  }

  function renderScheduleTargetOrgTree(root) {
    renderTargetOrgTree(root, 'schedule');
  }

  function renderTargetUserList(root, context) {
    const el = root.querySelector('#' + targetContextPrefix(context) + '-target-user-list');
    if (!el) return;
    const users = usersForTargetTreeNode(scheduleTargetTreeNode);
    if (!users.length) {
      el.innerHTML = '<div class="sch-target-user-empty">該当するユーザーがいません</div>';
      return;
    }
    el.innerHTML = users.map(u => {
      const checked = scheduleTargetChecked.has(u.name) ? ' checked' : '';
      const orgLabel = u.companyName
        ? '<span class="sch-target-user-org">' + escHtml(u.companyName) + '</span>'
        : (u.dept ? '<span class="sch-target-user-org sch-target-user-dept">' + escHtml(u.dept) + '</span>' : '');
      return '<label class="sch-target-user-row">' +
        '<input type="checkbox" class="sch-target-user-cb" data-name="' + escHtml(u.name) + '"' + checked + '>' +
        '<span class="sch-target-user-icon" aria-hidden="true">👤</span>' +
        '<span class="sch-target-user-name">' + escHtml(u.name) + '</span>' +
        orgLabel +
      '</label>';
    }).join('');

    el.querySelectorAll('.sch-target-user-cb').forEach(cb => {
      cb.onchange = () => {
        const name = cb.getAttribute('data-name');
        if (!name) return;
        if (cb.checked) scheduleTargetChecked.add(name);
        else scheduleTargetChecked.delete(name);
      };
    });
  }

  function renderScheduleTargetUserList(root) {
    renderTargetUserList(root, 'schedule');
  }

  function openTargetModal(root, context) {
    scheduleTargetChecked = new Set(
      targetUsersFor(context).filter(u => u.name).map(u => u.name)
    );
    if (!scheduleTargetChecked.size) {
      scheduleTargetChecked.add(currentUser());
    }
    scheduleTargetTreeNode = 'all';
    const modal = root.querySelector('#' + targetContextPrefix(context) + '-target-modal');
    if (modal) modal.style.display = 'flex';
    renderTargetOrgTree(root, context);
    renderTargetUserList(root, context);
  }

  function openScheduleTargetModal(root) {
    openTargetModal(root, 'schedule');
  }

  function closeTargetModal(root, context, save) {
    if (save) {
      setTargetUsersFor(context, Array.from(scheduleTargetChecked).map(name => ({
        name: name,
        dept: getScheduleUserDept(name)
      })));
      updateTargetTabLabel(root, context);
      if (context === 'schedule') updateScheduleFormSummary(root);
      else updateFacilityFormSummary(root);
    }
    const modal = root.querySelector('#' + targetContextPrefix(context) + '-target-modal');
    if (modal) modal.style.display = 'none';
  }

  function closeScheduleTargetModal(root, save) {
    closeTargetModal(root, 'schedule', save);
  }

  function bindTargetModal(app, context) {
    const prefix = targetContextPrefix(context);
    const tab = app.querySelector('#' + prefix + '-ftab-target');
    if (tab) tab.onclick = () => openTargetModal(app, context);
    const closeBtn = app.querySelector('#' + prefix + '-target-modal-close');
    const cancelBtn = app.querySelector('#' + prefix + '-target-cancel');
    const okBtn = app.querySelector('#' + prefix + '-target-ok');
    const backdrop = app.querySelector('#' + prefix + '-target-modal-backdrop');
    if (closeBtn) closeBtn.onclick = () => closeTargetModal(app, context, false);
    if (cancelBtn) cancelBtn.onclick = () => closeTargetModal(app, context, false);
    if (okBtn) okBtn.onclick = () => closeTargetModal(app, context, true);
    if (backdrop) backdrop.onclick = () => closeTargetModal(app, context, false);
  }

  function bindScheduleTargetModal(app) {
    bindTargetModal(app, 'schedule');
  }

  function bindFacilityTargetModal(app) {
    bindTargetModal(app, 'facility');
  }

  function scheduleAppFromEl(root) {
    if (root && root.id === 'schedule-app') return root;
    if (root && root.querySelector) return root.querySelector('#schedule-app') || root;
    return document.getElementById('schedule-app');
  }

  function setScheduleListChrome(app, visible) {
    if (!app) return;
    const display = visible ? '' : 'none';
    const toolbar = app.querySelector(':scope > .jm-toolbar');
    const navBar = app.querySelector(':scope > .jm-nav-bar');
    if (toolbar) toolbar.style.display = display;
    if (navBar) navBar.style.display = display;
  }

  function setFacilityListChrome(app, visible) {
    if (!app) return;
    const display = visible ? '' : 'none';
    const toolbar = app.querySelector(':scope > .jm-toolbar');
    const navBar = app.querySelector(':scope > .jm-nav-bar');
    if (toolbar) toolbar.style.display = display;
    if (navBar) navBar.style.display = display;
  }

  function openScheduleForm(root, preset) {
    scheduleFormOpen = true;
    const app = scheduleAppFromEl(root);
    setScheduleListChrome(app, false);
    const overlay = app.querySelector('#sch-form-overlay');
    const grid = app.querySelector('#sch-grid-wrap');
    const month = app.querySelector('#sch-month-wrap');
    if (overlay) overlay.style.display = 'flex';
    if (grid) grid.style.display = 'none';
    if (month) month.style.display = 'none';
    const panel = app.querySelector('#sch-form-panel');
    const avail = app.querySelector('#sch-fac-avail-wrap');
    if (panel) panel.style.display = '';
    if (avail) avail.style.display = 'none';
    const d = preset && preset.date ? preset.date : fmtDate(DEMO_TODAY);
    const user = preset && preset.user ? preset.user : currentUser();
    const start = preset && preset.start !== undefined ? preset.start : '09:00';
    const end = preset && preset.end !== undefined ? preset.end : '10:00';
    app.querySelector('#sch-f-date').value = d;
    app.querySelector('#sch-f-end-date').value = d;
    app.querySelector('#sch-f-start').value = start;
    app.querySelector('#sch-f-end').value = end;
    scheduleTargetUsers = [{ name: user, dept: getScheduleUserDept(user) }];
    scheduleFacilitySelection = null;
    scheduleIrregularDates = [];
    updateScheduleTargetTabLabel(app);
    updateScheduleFacilityTabLabel(app);
    updateScheduleFormSummary(app);
    renderIrregularInlineList('schedule', app);
    closeScheduleTargetModal(app, false);
    closeScheduleFacilityModal(app);
    app.querySelector('#sch-f-title').value = '';
    app.querySelector('#sch-f-content').value = '';
  }

  function closeScheduleForm(root) {
    scheduleFormOpen = false;
    const app = scheduleAppFromEl(root);
    closeScheduleTargetModal(app, false);
    closeScheduleFacilityModal(app);
    scheduleIrregularDates = [];
    const overlay = app.querySelector('#sch-form-overlay');
    if (overlay) overlay.style.display = 'none';
    setScheduleListChrome(app, true);
    if (overlay) overlay.style.display = 'none';
    if (scheduleView === 'personal-month' || scheduleMonthlyUser) {
      app.querySelector('#sch-grid-wrap').style.display = 'none';
      app.querySelector('#sch-month-wrap').style.display = 'block';
    } else {
      app.querySelector('#sch-grid-wrap').style.display = 'block';
      app.querySelector('#sch-month-wrap').style.display = 'none';
    }
  }

  function saveScheduleForm(root) {
    const title = root.querySelector('#sch-f-title').value.trim();
    if (!title) { root.querySelector('#sch-f-title').focus(); return; }
    const users = scheduleTargetUsers.filter(u => u.name);
    if (!users.length) { openScheduleTargetModal(root); return; }
    const date = root.querySelector('#sch-f-date').value;
    const start = root.querySelector('#sch-f-start').value;
    const end = root.querySelector('#sch-f-end').value;
    const location = scheduleFacilitySelection ? scheduleFacilitySelection.facilityName : '';
    const targetDates = (scheduleIrregularDates && scheduleIrregularDates.length) ? scheduleIrregularDates.slice() : [date];
    targetDates.forEach((d, di) => {
      users.forEach((u, ui) => {
        schedules.push({
          id: scheduleNextId++,
          user: u.name,
          date: d,
          start,
          end,
          title,
          location,
          color: SCHEDULE_COLORS[(schedules.length + di + ui) % SCHEDULE_COLORS.length]
        });
      });
    });
    closeScheduleForm(root);
    const app = root.querySelector('#schedule-app') || root;
    if (scheduleView === 'personal-month' || scheduleMonthlyUser) renderScheduleMonth(app);
    else renderScheduleGrid(app);
    scheduleIrregularDates = [];
    alert('予定を追加しました。（デモ）');
  }

  function openFacilityForm(root, preset) {
    facilityFormOpen = true;
    const app = facilityAppFrom(root) || root;
    setFacilityListChrome(app, false);
    const overlay = app.querySelector('#fac-form-overlay');
    const grid = app.querySelector('#fac-grid-wrap');
    const avail = app.querySelector('#fac-avail-wrap');
    const month = app.querySelector('#fac-month-wrap');
    if (overlay) overlay.style.display = 'flex';
    if (grid) grid.style.display = 'none';
    if (avail) avail.style.display = 'none';
    if (month) month.style.display = 'none';
    const d = preset && preset.date ? preset.date : fmtDate(DEMO_TODAY);
    app.querySelector('#fac-f-date').value = d;
    app.querySelector('#fac-f-end-date').value = d;
    if (preset && preset.facilityId) app.querySelector('#fac-f-room').value = preset.facilityId;
    if (preset && preset.start) app.querySelector('#fac-f-start').value = preset.start;
    if (preset && preset.end) app.querySelector('#fac-f-end').value = preset.end;
    app.querySelector('#fac-f-purpose').value = '';
    app.querySelector('#fac-f-content').value = '';
    const user = preset && preset.user ? preset.user : currentUser();
    facilityTargetUsers = [{ name: user, dept: getScheduleUserDept(user) }];
    updateTargetTabLabel(app, 'facility');
    updateFacilityFormSummary(app);
    closeTargetModal(app, 'facility', false);
    facilityIrregularDates = [];
    renderIrregularInlineList('facility', app);
  }

  function closeFacilityForm(root) {
    facilityFormOpen = false;
    const app = facilityAppFrom(root) || root;
    closeTargetModal(app, 'facility', false);
    facilityIrregularDates = [];
    const overlay = app.querySelector('#fac-form-overlay');
    if (overlay) overlay.style.display = 'none';
    setFacilityListChrome(app, true);
    if (facilityView === 'availability') {
      const avail = app.querySelector('#fac-avail-wrap');
      if (avail) avail.style.display = 'block';
      renderFacilityAvailability(app);
    } else if (facilityMonthlyId) {
      const month = app.querySelector('#fac-month-wrap');
      if (month) month.style.display = 'block';
      renderFacilityMonth(app);
    } else {
      const grid = app.querySelector('#fac-grid-wrap');
      if (grid) grid.style.display = 'block';
      renderFacilityGrid(app);
    }
  }

  function saveFacilityForm(root) {
    const purpose = root.querySelector('#fac-f-purpose').value;
    const facilityId = root.querySelector('#fac-f-room').value;
    const date = root.querySelector('#fac-f-date').value;
    const start = root.querySelector('#fac-f-start').value;
    const end = root.querySelector('#fac-f-end').value;
    const users = facilityTargetUsers.filter(u => u.name);
    if (!users.length) { openTargetModal(root, 'facility'); return; }
    const targetDates = (facilityIrregularDates && facilityIrregularDates.length) ? facilityIrregularDates.slice() : [date];
    targetDates.forEach((d, idx) => {
      users.forEach((u, ui) => {
        facilityBookings.push({
          id: facilityNextId++,
          facilityId, date: d,
          start: start,
          end: end,
          user: u.name,
          purpose: purpose || '会議',
          color: FACILITY_COLORS[(facilityBookings.length + idx + ui) % FACILITY_COLORS.length]
        });
      });
    });
    closeFacilityForm(root);
    facilityIrregularDates = [];
    alert('設備予約を追加しました。（デモ）');
  }

  function scheduleMarkup() {
  return '<div class="jm-module" id="schedule-app">' +
    '<div class="jm-toolbar qm-panel-head">' +
      '<div class="panel-title" style="margin:0"><span class="jm-module-icon" aria-hidden="true">📅</span>スケジュール</div>' +
    '</div>' +
    '<div class="jm-nav-bar">' +
      '<div class="jm-date-nav">' +
        '<button type="button" class="jm-nav-btn" id="sch-prev-week">◀</button>' +
        '<label class="jm-nav-label">一週間</label>' +
        '<button type="button" class="jm-nav-btn" id="sch-next-week">▶</button>' +
        '<span class="jm-date-range" id="sch-date-range"></span>' +
        '<span class="sch-filter-area">' +
          '<button type="button" class="jm-nav-btn sch-back-btn" id="sch-back-btn" style="display:none">戻る</button>' +
          '<select id="sch-company-filter" class="jm-dept-filter jm-company-filter" title="株式会社で絞り込み">' +
            '<option value="all">すべて</option>' +
          '</select>' +
          '<select id="sch-dept-filter" class="jm-dept-filter" title="部署で絞り込み">' +
            '<option value="all">すべて</option>' +
          '</select>' +
        '</span>' +
      '</div>' +
    '</div>' +
    '<div class="jm-grid-wrap" id="sch-grid-wrap">' +
      '<table class="jm-grid"><thead><tr id="sch-grid-head"></tr></thead><tbody id="sch-grid-body"></tbody></table>' +
    '</div>' +
    '<div class="jm-grid-wrap" id="sch-month-wrap" style="display:none">' +
      '<div class="jm-month-head" id="sch-month-head"></div>' +
      '<table class="jm-grid jm-month-grid"><thead><tr id="sch-month-head-row"></tr></thead><tbody id="sch-month-body"></tbody></table>' +
    '</div>' +
    '<div class="jm-form-overlay" id="sch-form-overlay" style="display:none">' +
      '<div class="jm-form-panel" id="sch-form-panel">' +
        '<div class="jm-form-head jm-form-head--actions">' +
          '<span>予定の追加</span>' +
          '<div class="jm-form-actions">' +
            '<button type="button" class="jm-btn-save" id="sch-form-save">追加</button>' +
            '<button type="button" class="jm-btn-cancel" id="sch-form-cancel">戻る</button>' +
          '</div>' +
        '</div>' +
        '<div class="jm-form-toolbar sch-form-toolbar">' +
          '<button type="button" class="sch-form-action-btn" id="sch-ftab-target">＋ 👥 登録先</button>' +
          '<button type="button" class="sch-form-action-btn" id="sch-ftab-facility">＋ 🏢 利用設備</button>' +
          '<button type="button" class="sch-form-action-btn" id="sch-ftab-irregular">＋ 📅 不定期な予定</button>' +
        '</div>' +
        '<table class="jm-form-table">' +
          '<tr><th>日時</th><td>' +
            '<div class="jm-dt-row"><input type="date" id="sch-f-date"><input type="time" id="sch-f-start" value="09:00">' +
            '<span>〜</span><input type="date" id="sch-f-end-date"><input type="time" id="sch-f-end" value="10:00"></div>' +
            '<div class="jm-irregular-inline" id="sch-irregular-inline" style="display:none"></div>' +
          '</td></tr>' +
          '<tr><th>登録先</th><td><span class="sch-form-display-val" id="sch-summary-target">—</span></td></tr>' +
          '<tr><th>場所</th><td><span class="sch-form-display-val" id="sch-summary-location">—</span></td></tr>' +
          '<tr><th>予定</th><td><input type="text" id="sch-f-title" class="jm-input-wide" placeholder="予定名を入力"></td></tr>' +
          '<tr><th>内容</th><td><textarea id="sch-f-content" rows="4" placeholder="内容を入力"></textarea></td></tr>' +
        '</table>' +
      '</div>' +
      '<div class="jm-grid-wrap fac-avail-wrap sch-fac-avail-wrap" id="sch-fac-avail-wrap" style="display:none">' +
        '<div class="jm-nav-bar sch-fac-avail-nav">' +
          '<button type="button" class="jm-nav-btn sch-fac-avail-back" id="sch-fac-avail-back">戻る</button>' +
          '<span class="sch-fac-avail-title">利用設備 — 空き状況検索</span>' +
        '</div>' +
        '<div class="fac-avail-summary" id="sch-fac-avail-summary"></div>' +
        '<table class="jm-grid fac-avail-grid">' +
          '<thead><tr>' +
            '<th class="jm-corner fac-avail-label-head">設備名</th>' +
            '<th class="fac-avail-th-timeline">' +
              '<div class="fac-avail-hour-head" id="sch-fac-avail-hour-head"></div>' +
            '</th>' +
          '</tr></thead>' +
          '<tbody id="sch-fac-avail-body"></tbody>' +
        '</table>' +
      '</div>' +
      '<div class="sch-target-modal" id="sch-target-modal" style="display:none">' +
        '<div class="sch-target-modal-backdrop" id="sch-target-modal-backdrop"></div>' +
        '<div class="sch-target-modal-card sch-target-org-card">' +
          '<div class="sch-target-modal-head">' +
            '<span>登録先</span>' +
            '<button type="button" class="sch-target-modal-close" id="sch-target-modal-close" aria-label="閉じる">×</button>' +
          '</div>' +
          '<div class="sch-target-modal-body sch-target-org-body">' +
            '<div class="sch-target-org-layout">' +
              '<div class="sch-target-org-tree-pane">' +
                '<div class="sch-target-org-tree" id="sch-target-org-tree"></div>' +
              '</div>' +
              '<div class="sch-target-org-users-pane">' +
                '<div class="sch-target-org-users-head">名称</div>' +
                '<div class="sch-target-org-users-list" id="sch-target-user-list"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="sch-target-modal-foot">' +
            '<button type="button" class="jm-btn-save" id="sch-target-ok">保存</button>' +
            '<button type="button" class="jm-btn-cancel" id="sch-target-cancel">戻る</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';
  }

  function facilityMarkup() {
    const roomOpts = getFacilityList().map(f =>
      '<option value="' + f.id + '">' + f.name + '（' + f.sub + '）</option>'
    ).join('');
    return '<div class="jm-module" id="facility-app">' +
      '<div class="jm-toolbar qm-panel-head">' +
        '<div class="panel-title" style="margin:0"><span class="jm-module-icon" aria-hidden="true">🏢</span>設備予約</div>' +
        '<button type="button" class="jm-nav-btn fac-back-btn" id="fac-back-btn" style="display:none">戻る</button>' +
      '</div>' +
      '<div class="jm-nav-bar">' +
        '<div class="jm-date-nav" id="fac-date-nav">' +
          '<button type="button" class="jm-nav-btn" id="fac-prev-week">◀</button>' +
          '<label class="jm-nav-label">一週間</label>' +
          '<button type="button" class="jm-nav-btn" id="fac-next-week">▶</button>' +
          '<span class="jm-date-range" id="fac-date-range"></span>' +
          '<select id="fac-group-filter" class="jm-dept-filter fac-group-filter" title="グループで絞り込み">' +
            '<option value="all">すべて</option>' +
          '</select>' +
          '<button type="button" class="jm-nav-btn fac-search-btn" id="fac-search-link">空き状況検索</button>' +
        '</div>' +
      '</div>' +
      '<div class="jm-grid-wrap" id="fac-grid-wrap">' +
        '<table class="jm-grid"><thead><tr id="fac-grid-head"></tr></thead><tbody id="fac-grid-body"></tbody></table>' +
      '</div>' +
      '<div class="jm-grid-wrap" id="fac-month-wrap" style="display:none">' +
        '<div class="jm-month-head" id="fac-month-head"></div>' +
        '<table class="jm-grid jm-month-grid"><thead><tr id="fac-month-head-row"></tr></thead><tbody id="fac-month-body"></tbody></table>' +
      '</div>' +
      '<div class="jm-grid-wrap fac-avail-wrap" id="fac-avail-wrap" style="display:none">' +
        '<div class="fac-avail-toolbar">' +
          '<div class="fac-avail-date-nav">' +
            '<button type="button" class="jm-nav-btn" id="fac-avail-prev-day" aria-label="前日">◀</button>' +
            '<span class="fac-avail-date-label" id="fac-avail-date-label"></span>' +
            '<button type="button" class="jm-nav-btn" id="fac-avail-next-day" aria-label="翌日">▶</button>' +
            '<button type="button" class="jm-nav-btn" id="fac-avail-today">今日</button>' +
          '</div>' +
        '</div>' +
        '<table class="jm-grid fac-avail-grid">' +
          '<thead><tr>' +
            '<th class="jm-corner fac-avail-label-head">設備名</th>' +
            '<th class="fac-avail-th-timeline">' +
              '<div class="fac-avail-hour-head" id="fac-avail-hour-head"></div>' +
            '</th>' +
          '</tr></thead>' +
          '<tbody id="fac-avail-body"></tbody>' +
        '</table>' +
      '</div>' +
      '<div class="jm-form-overlay" id="fac-form-overlay" style="display:none">' +
        '<div class="jm-form-panel">' +
          '<div class="jm-form-head jm-form-head--actions">' +
            '<span>予定の追加</span>' +
            '<div class="jm-form-actions">' +
              '<button type="button" class="jm-btn-save" id="fac-form-save">追加</button>' +
              '<button type="button" class="jm-btn-cancel" id="fac-form-cancel">戻る</button>' +
            '</div>' +
          '</div>' +
          '<div class="jm-form-toolbar sch-form-toolbar">' +
            '<button type="button" class="sch-form-action-btn" id="fac-ftab-target">＋ 👥 登録先</button>' +
            '<button type="button" class="sch-form-action-btn" id="fac-ftab-irregular">＋ 📅 不定期な予定</button>' +
          '</div>' +
          '<table class="jm-form-table">' +
            '<tr><th>日時</th><td>' +
              '<div class="jm-dt-row"><input type="date" id="fac-f-date"><input type="time" id="fac-f-start" value="09:00">' +
              '<span>〜</span><input type="date" id="fac-f-end-date"><input type="time" id="fac-f-end" value="11:00"></div>' +
              '<div class="jm-irregular-inline" id="fac-irregular-inline" style="display:none"></div>' +
            '</td></tr>' +
            '<tr><th>登録先</th><td><span class="sch-form-display-val" id="fac-summary-target">—</span></td></tr>' +
            '<tr><th>利用目的</th><td><select id="fac-f-purpose"><option value="">選択</option>' +
              '<option>社内会議</option><option>顧客打合せ</option><option>研修</option><option>面接</option><option>その他</option>' +
            '</select></td></tr>' +
            '<tr><th>内容</th><td><textarea id="fac-f-content" rows="4" placeholder="内容を入力"></textarea></td></tr>' +
            '<tr><th>利用設備</th><td><select id="fac-f-room">' + roomOpts + '</select></td></tr>' +
          '</table>' +
        '</div>' +
        '<div class="sch-target-modal" id="fac-target-modal" style="display:none">' +
          '<div class="sch-target-modal-backdrop" id="fac-target-modal-backdrop"></div>' +
          '<div class="sch-target-modal-card sch-target-org-card">' +
            '<div class="sch-target-modal-head">' +
              '<span>登録先</span>' +
              '<button type="button" class="sch-target-modal-close" id="fac-target-modal-close" aria-label="閉じる">×</button>' +
            '</div>' +
            '<div class="sch-target-modal-body sch-target-org-body">' +
              '<div class="sch-target-org-layout">' +
                '<div class="sch-target-org-tree-pane">' +
                  '<div class="sch-target-org-tree" id="fac-target-org-tree"></div>' +
                '</div>' +
                '<div class="sch-target-org-users-pane">' +
                  '<div class="sch-target-org-users-head">名称</div>' +
                  '<div class="sch-target-org-users-list" id="fac-target-user-list"></div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="sch-target-modal-foot">' +
              '<button type="button" class="jm-btn-save" id="fac-target-ok">保存</button>' +
              '<button type="button" class="jm-btn-cancel" id="fac-target-cancel">戻る</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function ensureScheduleExtraStyles() {
    const JM_SCHEDULE_CSS_VER = '32';
    let style = document.getElementById('jm-schedule-extra-css');
    if (style && style.dataset.ver === JM_SCHEDULE_CSS_VER) return;
    if (!style) {
      style = document.createElement('style');
      style.id = 'jm-schedule-extra-css';
      document.head.appendChild(style);
    }
    style.dataset.ver = JM_SCHEDULE_CSS_VER;
    style.textContent =
      '.jm-user-icons { cursor:pointer; display:inline-flex; align-items:center; justify-content:center; width:32px; height:32px; min-width:32px; font-size:18px; line-height:1; border-radius:6px; }' +
      '.jm-user-cell { display:flex; align-items:center; gap:8px; width:100%; }' +
      '.jm-user-info { display:flex; flex-direction:column; min-width:0; flex:1; }' +
      '.jm-user-sub { font-size:10px; color:#6b7280; line-height:1.3; margin-top:1px; }' +
      '.jm-user-name { cursor:pointer; }' +
      '.jm-user-name:hover { opacity:0.75; }' +
      '.jm-user-icons:hover { background:#f0f9ec; }' +
      '.jm-fac-cell { width:100%; }' +
      '.jm-fac-cell .jm-fac-info { flex:1; min-width:0; }' +
      '.jm-fac-cell .jm-fac-cal { margin-left:auto; }' +
      '.jm-module .jm-grid .jm-cell { min-height:68px; height:68px; }' +
      '.jm-grid th.jm-sat, .jm-grid th.jm-sun { background:#fef2f2; color:#b91c1c; }' +
      '.jm-cell.jm-sat, .jm-cell.jm-sun { background:#fffbfb; }' +
      '.jm-grid th.jm-today { background:#dcfce7 !important; color:#166534 !important; font-weight:700; }' +
      '.jm-cell.jm-today { background:#f0fdf4 !important; }' +
      '.jm-month-grid .jm-month-day.jm-today { background:#f0fdf4 !important; }' +
      '.jm-month-grid .jm-month-day.jm-today .jm-month-date { color:#166534; font-weight:700; }' +
      '.jm-month-head { padding:12px 20px; background:#f9fafb; border-bottom:1px solid #e5e7eb; }' +
      '.jm-month-user { font-size:14px; font-weight:700; color:#1a2a6c; cursor:pointer; }' +
      '.jm-month-user:hover { color:#2563eb; text-decoration:underline; }' +
      '.jm-month-grid .jm-month-day { min-height:104px; height:auto; vertical-align:top; cursor:pointer; }' +
      '.jm-month-grid .jm-month-day:hover { outline:2px solid #93c5fd; outline-offset:-2px; }' +
      '.jm-month-date { font-weight:700; font-size:12px; color:#374151; padding:4px 6px 2px; }' +
      '.jm-month-events { padding:0 3px 4px; }' +
      '.jm-month-grid .jm-other-month { opacity:0.45; }' +
      '.sch-filter-area { display:inline-flex; align-items:center; gap:8px; margin-left:12px; vertical-align:middle; }' +
      '#facility-app > .jm-toolbar.qm-panel-head { display:flex; align-items:center; justify-content:space-between; gap:12px; }' +
      '#sch-back-btn.sch-back-btn, #fac-back-btn.fac-back-btn { font-weight:600; color:#374151; }' +
      '.jm-dept-filter { padding:6px 10px; border:1.5px solid #d1d5db; border-radius:8px; font-size:12px; font-family:inherit; background:#fff; color:#374151; min-width:120px; max-width:200px; }' +
      '.jm-company-filter { min-width:180px; max-width:240px; }' +
      '.fac-group-filter { min-width:180px; max-width:260px; }' +
      '.jm-dept-filter:focus { border-color:#45B035; outline:none; }' +
      '.fac-nav-tools { display:inline-flex; align-items:center; gap:10px; margin-left:auto; margin-right:12px; }' +
      '#fac-back-btn.fac-back-btn { min-width:64px; flex-shrink:0; }' +
      '#fac-search-link.fac-search-btn { font-weight:600; color:#374151; white-space:nowrap; }' +
      '.fac-avail-wrap { padding:0; overflow-x:auto; }' +
      '.fac-avail-toolbar { display:flex; align-items:center; gap:12px; padding:10px 20px; background:#f9fafb; border-bottom:1px solid #e5e7eb; flex-shrink:0; }' +
      '.fac-avail-date-nav { display:inline-flex; align-items:center; gap:8px; flex-wrap:wrap; }' +
      '.fac-avail-date-label { font-size:14px; font-weight:700; color:#1a2a6c; min-width:168px; text-align:center; }' +
      '.fac-avail-summary { padding:10px 14px; font-size:12.5px; font-weight:600; color:#1a2a6c; background:#fff; border-bottom:1px solid #e5e7eb; }' +
      '.fac-avail-grid { min-width:100%; }' +
      '.fac-avail-wrap .qm-table-wrap { overflow-x:auto; }' +
      '.fac-avail-label-head { width:168px; min-width:168px; vertical-align:bottom; }' +
      '.fac-avail-label-cell { width:168px; min-width:168px; vertical-align:middle; }' +
      '.fac-avail-th-timeline { padding:0 !important; min-width:840px; vertical-align:bottom; }' +
      '.fac-avail-hour-head { display:grid; grid-template-columns:repeat(24,minmax(32px,1fr)); background:#f9fafb; border-bottom:1px solid #d1d5db; }' +
      '.fac-avail-hour-head span { font-size:10px; color:#6b7280; text-align:center; padding:5px 0; border-right:1px solid #e5e7eb; line-height:1; }' +
      '.fac-avail-hour-head span:last-child { border-right:none; }' +
      '.fac-avail-grid .jm-cell { height:auto; min-height:52px; vertical-align:middle; }' +
      '.fac-avail-timeline-cell { padding:6px 8px !important; min-width:840px; }' +
      '.fac-avail-hour-grid { display:grid; grid-template-columns:repeat(24,minmax(32px,1fr)); height:44px; border:1px solid #c5c9d0; background:#fff; box-sizing:border-box; }' +
      '.fac-avail-hour-cell { position:relative; border-right:1px solid #e5e7eb; min-height:44px; box-sizing:border-box; }' +
      '.fac-avail-hour-cell:last-child { border-right:none; }' +
      '.fac-avail-hour-empty { background:#fff; }' +
      '.fac-avail-hour-empty:hover { background:#f3f4f6; }' +
      '.fac-avail-hour-busy { background:repeating-linear-gradient(-45deg,#bdbdbd,#bdbdbd 4px,#e8e8e8 4px,#e8e8e8 8px); }' +
      '.fac-avail-hour-busy + .fac-avail-hour-busy { border-left-color:#d1d5db; }' +
      '.fac-avail-hour-flag { position:absolute; left:0; top:0; width:0; height:0; border-style:solid; border-width:7px 7px 0 0; border-color:#dc2626 transparent transparent transparent; pointer-events:none; }' +
      '.fac-avail-hour-period-free { background:#dcfce7; cursor:pointer; border-right-color:#dcfce7; }' +
      '.fac-avail-hour-period-free + .fac-avail-hour-period-free { border-left:none; }' +
      '.fac-avail-hour-period-free:hover { background:#bbf7d0; border-right-color:#bbf7d0; }' +
      '.jm-module .jm-grid .jm-cell.jm-fac-empty:hover, .jm-module .jm-grid .jm-cell.jm-sch-cell:hover { outline:2px solid #93c5fd; outline-offset:-2px; }' +
      '.jm-ftab-btn { cursor:pointer; font-family:inherit; }' +
      '#sch-form-overlay.jm-form-overlay, #fac-form-overlay.jm-form-overlay { flex:1; min-height:0; padding:0; justify-content:stretch; align-items:stretch; background:#fff; }' +
      '#sch-form-overlay .jm-form-panel, #fac-form-overlay .jm-form-panel { max-width:none; width:100%; min-height:100%; border-radius:0; border:none; box-shadow:none; display:flex; flex-direction:column; }' +
      '#sch-form-overlay .jm-form-table, #fac-form-overlay .jm-form-table { flex:0 0 auto; width:100%; max-width:680px; margin:16px 20px 24px; table-layout:fixed; align-self:flex-start; }' +
      '#sch-form-overlay .jm-form-table th, #fac-form-overlay .jm-form-table th { width:108px; min-width:108px; max-width:108px; text-align:left; padding:12px 8px 12px 20px; white-space:nowrap; vertical-align:middle; border-right:1px solid #eef2f7; }' +
      '#sch-form-overlay .jm-form-table td, #fac-form-overlay .jm-form-table td { padding:10px 20px 10px 12px; vertical-align:middle; width:auto; }' +
      '#sch-form-overlay .jm-form-table input:not([type=checkbox]), #sch-form-overlay .jm-form-table select, #sch-form-overlay .jm-form-table textarea, #fac-form-overlay .jm-form-table input:not([type=checkbox]), #fac-form-overlay .jm-form-table select, #fac-form-overlay .jm-form-table textarea { width:100%; max-width:480px; min-width:0; box-sizing:border-box; }' +
      '#sch-form-overlay .jm-form-table .jm-input-wide, #fac-form-overlay .jm-form-table .jm-input-wide { max-width:480px; }' +
      '#sch-form-overlay .jm-form-table textarea, #fac-form-overlay .jm-form-table textarea { max-width:480px; min-height:96px; }' +
      '#sch-form-overlay .jm-form-table select, #fac-form-overlay .jm-form-table select { min-width:0; }' +
      '#sch-form-overlay .jm-form-table .jm-dt-row, #fac-form-overlay .jm-form-table .jm-dt-row { display:flex; flex-wrap:nowrap; align-items:center; gap:6px; max-width:none; width:100%; }' +
      '#sch-form-overlay .jm-form-table .jm-dt-row > span, #fac-form-overlay .jm-form-table .jm-dt-row > span { flex:0 0 auto; color:#6b7280; font-size:13px; padding:0 2px; }' +
      '#sch-form-overlay .jm-form-table .jm-dt-row input[type=date], #fac-form-overlay .jm-form-table .jm-dt-row input[type=date] { width:128px; min-width:128px; max-width:128px; flex:0 0 128px; }' +
      '#sch-form-overlay .jm-form-table .jm-dt-row input[type=time], #fac-form-overlay .jm-form-table .jm-dt-row input[type=time] { width:88px; min-width:88px; max-width:88px; flex:0 0 88px; }' +
      '#sch-form-overlay .jm-form-table .jm-dt-row .jm-check, #fac-form-overlay .jm-form-table .jm-dt-row .jm-check { flex:0 0 auto; white-space:nowrap; margin-left:4px; }' +
      '#sch-form-overlay .sch-form-display-val, #fac-form-overlay .sch-form-display-val { max-width:480px; }' +
      '.sch-form-toolbar, #fac-form-overlay .jm-form-toolbar { gap:10px; padding:12px 20px; background:#f9fafb; border-bottom:1px solid #e5e7eb; flex-shrink:0; }' +
      '.sch-form-toolbar .sch-form-action-btn { padding:8px 16px; font-size:13px; border:1.5px solid #d1d5db; border-radius:8px; background:#fff; color:#374151; font-weight:600; cursor:pointer; font-family:inherit; box-shadow:0 1px 2px rgba(0,0,0,0.05); }' +
      '.sch-form-toolbar .sch-form-action-btn:hover { border-color:#93c5fd; background:#eff6ff; color:#1d4ed8; }' +
      '.sch-form-toolbar .sch-form-action-btn.has-selection { border-color:#45B035; background:#f0fdf4; color:#166534; }' +
      '.sch-form-toolbar .sch-form-action-btn.has-selection:hover { border-color:#3a9a2c; background:#dcfce7; color:#14532d; }' +
      '.sch-form-display-val { display:block; min-height:20px; font-size:13px; color:#1a2a6c; line-height:1.6; word-break:break-word; }' +
      '.sch-form-display-val:empty::before, .sch-form-display-val[data-empty="1"]::before { content:"—"; color:#9ca3af; }' +
      '.sch-target-modal { position:absolute; inset:0; z-index:20; display:flex; align-items:center; justify-content:center; padding:16px; }' +
      '.sch-target-modal-backdrop { position:absolute; inset:0; background:rgba(0,0,0,0.45); }' +
      '.sch-target-modal-card { position:relative; background:#fff; border-radius:12px; width:min(520px,100%); max-height:calc(100% - 32px); display:flex; flex-direction:column; box-shadow:0 20px 50px rgba(0,0,0,0.22); overflow:hidden; }' +
      '.sch-target-modal-card.sch-target-org-card { width:min(760px,100%); height:min(520px,calc(100% - 32px)); max-height:calc(100% - 32px); }' +
      '.sch-target-modal-head { display:flex; align-items:center; justify-content:space-between; padding:14px 18px; border-bottom:1px solid #e5e7eb; font-weight:700; color:#1a2a6c; }' +
      '.sch-target-modal-close { background:none; border:none; font-size:22px; line-height:1; color:#6b7280; cursor:pointer; padding:0 4px; }' +
      '.sch-target-modal-body { padding:14px 18px; overflow-y:auto; }' +
      '.sch-target-org-body { padding:0; overflow:hidden; flex:1; min-height:0; display:flex; flex-direction:column; }' +
      '.sch-target-org-layout { display:flex; flex:1; min-height:0; border-top:1px solid #e5e7eb; }' +
      '.sch-target-org-tree-pane { width:42%; min-width:200px; border-right:1px solid #e5e7eb; overflow-y:auto; background:#fafafa; padding-left:10px; box-sizing:border-box; }' +
      '.sch-target-org-tree { padding:6px 8px 6px 4px; font-size:12.5px; }' +
      '.sch-target-tree-item { display:flex; align-items:center; gap:4px; padding:5px 8px; cursor:pointer; color:#1f2937; user-select:none; }' +
      '.sch-target-tree-item:hover { background:#f0f9ec; }' +
      '.sch-target-tree-item-active { background:#dcfce7 !important; font-weight:600; }' +
      '.sch-target-tree-toggle { width:18px; height:18px; padding:0; border:1px solid #d1d5db; border-radius:2px; background:#fff; font-size:12px; line-height:1; cursor:pointer; color:#374151; flex-shrink:0; }' +
      '.sch-target-tree-toggle-spacer { width:18px; flex-shrink:0; }' +
      '.sch-target-tree-icon { font-size:13px; flex-shrink:0; }' +
      '.sch-target-tree-label { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }' +
      '.sch-target-org-users-pane { flex:1; min-width:0; display:flex; flex-direction:column; overflow:hidden; }' +
      '.sch-target-org-users-head { padding:8px 12px; font-size:12px; font-weight:600; color:#374151; background:linear-gradient(#f3f4f6,#e5e7eb); border-bottom:1px solid #d1d5db; flex-shrink:0; }' +
      '.sch-target-org-users-list { flex:1; overflow-y:auto; }' +
      '.sch-target-user-row { display:flex; align-items:center; gap:8px; padding:7px 12px; border-bottom:1px solid #f3f4f6; cursor:pointer; font-size:12.5px; }' +
      '.sch-target-user-row:hover { background:#f9fafb; }' +
      '.sch-target-user-cb { flex-shrink:0; width:15px; height:15px; cursor:pointer; accent-color:#45B035; }' +
      '.sch-target-user-icon { font-size:14px; color:#2563eb; flex-shrink:0; }' +
      '.sch-target-user-name { flex:1; min-width:0; color:#111827; }' +
      '.sch-target-user-org { flex-shrink:0; font-size:11.5px; color:#dc2626; max-width:46%; padding-left:16px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }' +
      '.sch-target-user-dept { color:#6b7280; }' +
      '.sch-target-user-empty { padding:24px 12px; text-align:center; color:#9ca3af; font-size:12.5px; }' +
      '.sch-target-modal-foot { display:flex; justify-content:flex-end; gap:8px; padding:12px 18px; border-top:1px solid #e5e7eb; background:#f9fafb; flex-shrink:0; }' +
      '.jm-irregular-modal { position:fixed; inset:0; z-index:1400; display:flex; align-items:center; justify-content:center; padding:16px; }' +
      '.jm-irregular-backdrop { position:absolute; inset:0; background:rgba(0,0,0,0.45); }' +
      '.jm-irregular-card { position:relative; background:#fff; border-radius:12px; width:min(820px,100%); max-height:calc(100% - 32px); box-shadow:0 20px 50px rgba(0,0,0,0.22); overflow:hidden; display:flex; flex-direction:column; }' +
      '.jm-irregular-head { display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-bottom:1px solid #e5e7eb; font-weight:800; color:#111827; }' +
      '.jm-irregular-title { font-size:14px; }' +
      '.jm-irregular-close { background:none; border:none; font-size:22px; line-height:1; color:#6b7280; cursor:pointer; padding:0 6px; }' +
      '.jm-irregular-body { padding:12px 14px 14px; overflow:auto; }' +
      '.jm-irregular-nav { display:flex; align-items:center; justify-content:flex-end; gap:10px; margin-bottom:8px; }' +
      '.jm-irregular-navbtn { padding:6px 10px; border:1.5px solid #d1d5db; border-radius:8px; background:#fff; cursor:pointer; font-weight:700; }' +
      '.jm-irregular-now { padding:6px 10px; border:1.5px solid #d1d5db; border-radius:8px; background:#fff; cursor:pointer; font-weight:700; }' +
      '.jm-irregular-months { display:grid; grid-template-columns:repeat(3, minmax(220px, 1fr)); gap:12px; }' +
      '.jm-ir-month { border:1px solid #e5e7eb; border-radius:10px; padding:10px; background:#fff; }' +
      '.jm-ir-month-title { font-weight:800; color:#111827; margin-bottom:6px; }' +
      '.jm-ir-dow { display:grid; grid-template-columns:repeat(7,1fr); gap:2px; font-size:11px; color:#374151; font-weight:700; }' +
      '.jm-ir-dow span { text-align:center; padding:2px 0; }' +
      '.jm-ir-grid { display:grid; grid-template-columns:repeat(7,1fr); gap:2px; margin-top:4px; }' +
      '.jm-ir-day { border:1px solid transparent; border-radius:6px; padding:5px 0; background:#fff; cursor:pointer; font-size:12px; color:#111827; }' +
      '.jm-ir-day:hover { background:#f3f4f6; }' +
      '.jm-ir-empty { background:transparent; border:none; }' +
      '.jm-ir-sun { color:#dc2626; }' +
      '.jm-ir-sat { color:#2563eb; }' +
      '.jm-ir-sel { background:#dcfce7; border-color:#45B035; color:#166534; font-weight:800; }' +
      '.jm-irregular-picked { margin-top:12px; border-top:1px solid #e5e7eb; padding-top:10px; }' +
      '.jm-irregular-picked-label { font-size:12px; font-weight:800; color:#374151; margin-bottom:6px; }' +
      '.jm-irregular-chips { display:flex; flex-wrap:wrap; gap:8px; min-height:34px; padding:8px; border:1px solid #e5e7eb; border-radius:10px; background:#fff; }' +
      '.jm-ir-chips-empty { color:#9ca3af; font-size:12px; }' +
      '.jm-ir-chip { display:inline-flex; align-items:center; gap:10px; background:#f9fafb; border:1px solid #e5e7eb; border-radius:8px; padding:6px 10px; font-size:12px; }' +
      '.jm-ir-chip-x { border:none; background:none; cursor:pointer; color:#6b7280; font-size:16px; line-height:1; padding:0 2px; }' +
      '.jm-ir-chip-x:hover { color:#ef4444; }' +
      '.jm-irregular-foot { display:flex; justify-content:flex-end; gap:10px; padding:12px 16px; border-top:1px solid #e5e7eb; background:#f9fafb; flex-shrink:0; }' +
      '.jm-irregular-inline { margin-top:10px; padding:10px 12px; border:1px solid #e5e7eb; border-radius:10px; background:#fff; max-width:480px; }' +
      '.jm-ir-inline-head { font-size:12px; font-weight:800; color:#374151; margin-bottom:8px; }' +
      '.jm-ir-inline-list { display:flex; flex-direction:column; gap:6px; }' +
      '.jm-ir-inline-row { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:6px 10px; border:1px solid #eef2f7; border-radius:8px; background:#f9fafb; }' +
      '.jm-ir-inline-date { font-size:12px; font-weight:700; color:#111827; }' +
      '.jm-ir-inline-del { border:none; background:none; cursor:pointer; color:#6b7280; font-size:16px; line-height:1; padding:0 2px; }' +
      '.jm-ir-inline-del:hover { color:#ef4444; }' +
      '#sch-form-overlay { position:relative; }' +
      '#sch-fac-avail-wrap.sch-fac-avail-wrap { flex:1; min-height:0; padding:0; display:flex; flex-direction:column; background:#fff; overflow:auto; }' +
      '#sch-fac-avail-wrap .sch-fac-avail-nav { flex-shrink:0; padding:10px 20px; border-bottom:1px solid #e5e7eb; background:#f9fafb; }' +
      '#sch-fac-avail-wrap .sch-fac-avail-title { font-size:13px; font-weight:700; color:#1a2a6c; margin-left:8px; }' +
      '#sch-fac-avail-wrap .sch-fac-avail-back { min-width:64px; font-weight:600; }' +
      '#sch-fac-avail-wrap .fac-avail-summary { flex-shrink:0; }' +
      '#sch-fac-avail-wrap .fac-avail-grid { flex:1; }';
  }

  function initSchedulePage() {
    ensureScheduleExtraStyles();
    const root = document.getElementById('sub-schedule');
    if (!root) return;
    const JM_SCHEDULE_VER = '21';
    if (root.dataset.jmReady !== '1' || root.dataset.jmScheduleVer !== JM_SCHEDULE_VER) {
      root.innerHTML = scheduleMarkup();
      root.dataset.jmReady = '1';
      root.dataset.jmScheduleVer = JM_SCHEDULE_VER;
      const app = root.querySelector('#schedule-app');

      bindWeekNav(app, 'sch', () => scheduleWeekStart, v => { scheduleWeekStart = v; }, () => {
        if (scheduleView === 'personal-month' || scheduleMonthlyUser) renderScheduleMonth(app);
        else renderScheduleGrid(app);
      });

      populateCompanyFilter(app);
      populateDeptFilter(app);
      const companySel = app.querySelector('#sch-company-filter');
      if (companySel) companySel.onchange = () => onScheduleCompanyFilterChange(app);
      const deptSel = app.querySelector('#sch-dept-filter');
      if (deptSel) deptSel.onchange = () => onScheduleDeptFilterChange(app);

      const backBtn = app.querySelector('#sch-back-btn');
      if (backBtn) backBtn.onclick = () => onScheduleBackClick(root);

      ['#sch-form-cancel'].forEach(sel => {
        const el = app.querySelector(sel);
        if (el) el.onclick = () => closeScheduleForm(app);
      });
      ['#sch-form-save'].forEach(sel => {
        const el = app.querySelector(sel);
        if (el) el.onclick = () => saveScheduleForm(app);
      });

      bindScheduleTargetModal(app);
      bindScheduleFacilityModal(app);
      const irregularBtn = app.querySelector('#sch-ftab-irregular');
      if (irregularBtn) irregularBtn.onclick = () => openIrregularModal('schedule', app);

      applyScheduleView(root, scheduleView);
    }
    const app = root.querySelector('#schedule-app');
    if (app && !scheduleFormOpen) {
      populateCompanyFilter(app);
      populateDeptFilter(app);
      updateScheduleFilterBar(app);
      const backBtn = app.querySelector('#sch-back-btn');
      if (backBtn && !backBtn.onclick) backBtn.onclick = () => onScheduleBackClick(root);
      if (scheduleView === 'personal-month' || scheduleMonthlyUser) renderScheduleMonth(app);
      else renderScheduleGrid(app);
    }
  }

  function initFacilityPage() {
    ensureScheduleExtraStyles();
    const root = document.getElementById('sub-facility');
    if (!root) return;
    const JM_FACILITY_VER = '15';
    if (root.dataset.jmReady !== '1' || root.dataset.jmFacilityVer !== JM_FACILITY_VER) {
      root.innerHTML = facilityMarkup();
      root.dataset.jmReady = '1';
      root.dataset.jmFacilityVer = JM_FACILITY_VER;
      const app = root.querySelector('#facility-app');

      bindWeekNav(app, 'fac', () => facilityWeekStart, v => { facilityWeekStart = v; }, () => {
        if (facilityView === 'availability') renderFacilityAvailability(app);
        else if (facilityMonthlyId) renderFacilityMonth(app);
        else renderFacilityGrid(app);
      });

      ['#fac-form-cancel'].forEach(sel => {
        const el = app.querySelector(sel);
        if (el) el.onclick = () => closeFacilityForm(app);
      });
      ['#fac-form-save'].forEach(sel => {
        const el = app.querySelector(sel);
        if (el) el.onclick = () => saveFacilityForm(app);
      });
      bindFacilityTargetModal(app);
      const irregularBtn = app.querySelector('#fac-ftab-irregular');
      if (irregularBtn) irregularBtn.onclick = () => openIrregularModal('facility', app);

      const searchLink = app.querySelector('#fac-search-link');
      if (searchLink) searchLink.onclick = () => {
        facilityAvailDate = fmtDate(DEMO_TODAY);
        applyFacilityView(root, 'availability');
      };

      const groupSel = app.querySelector('#fac-group-filter');
      if (groupSel) {
        const opts = [{ id: 'all', name: 'すべて' }].concat(getFacilityGroupsForFilter());
        groupSel.innerHTML = opts.map(o => '<option value="' + escHtml(o.id) + '"' + (String(facilityGroupFilter) === String(o.id) ? ' selected' : '') + '>' + escHtml(o.name) + '</option>').join('');
        groupSel.onchange = () => {
          facilityGroupFilter = groupSel.value || 'all';
          if (facilityView === 'availability') renderFacilityAvailability(app);
          else if (facilityMonthlyId) renderFacilityMonth(app);
          else renderFacilityGrid(app);
        };
      }

      const backBtn = app.querySelector('#fac-back-btn');
      if (backBtn) backBtn.onclick = () => onFacilityBackClick(root);

      bindFacAvailNav(root);

      applyFacilityView(root, facilityView);
    }
    const app = root.querySelector('#facility-app');
    if (app && !facilityFormOpen) {
      const groupSel = app.querySelector('#fac-group-filter');
      if (groupSel && groupSel.value !== facilityGroupFilter) groupSel.value = facilityGroupFilter;
      if (facilityView === 'availability') renderFacilityAvailability(app);
      else if (facilityMonthlyId) renderFacilityMonth(app);
      else renderFacilityGrid(app);
    }
  }

  global.initSchedulePage = initSchedulePage;
  global.initFacilityPage = initFacilityPage;

  global.QmScheduleBridge = {
    addFromMeeting: function(opts) {
      if (!opts || !opts.date || !opts.start || !opts.end) return;
      const users = (opts.users && opts.users.length) ? opts.users.slice() : [currentUser()];
      const title = opts.title || '会議';
      const loc = opts.location || '';
      users.forEach((u, i) => {
        schedules.push({
          id: scheduleNextId++,
          user: u,
          date: opts.date,
          start: opts.start,
          end: opts.end,
          title: title,
          location: loc,
          color: SCHEDULE_COLORS[i % SCHEDULE_COLORS.length]
        });
      });
      if (opts.facilityId) {
        users.forEach((u, i) => {
          facilityBookings.push({
            id: facilityNextId++,
            facilityId: opts.facilityId,
            date: opts.date,
            start: opts.start,
            end: opts.end,
            user: u,
            purpose: title,
            color: FACILITY_COLORS[i % FACILITY_COLORS.length]
          });
        });
      }
    }
  };
})(typeof window !== 'undefined' ? window : this);
