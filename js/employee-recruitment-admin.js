/* 社員管理 & 採用管理 — admin only */
(function(global) {
  'use strict';

  const EMP_DEPTS = ['経営企画部', '営業部', '人事部', '開発部', '総務部', '経理部'];
  const EMP_ROLES = ['社長', '部長', '課長', '主任', '一般'];
  const EMP_GRADES = ['等級1 / P1', '等級2 / P2', '等級3 / P3', '等級4 / P4', '等級5 / P5'];
  const EMP_AUTH = ['管理者', '役員', '部長', '一般社員'];
  const REC_STAGES = ['書類選考', '1次', '2次', '最終'];
  const REC_STATUS = ['選考中', '採用', '不採用'];
  const REC_SITES = ['リクナビ', 'マイナビ', 'doda', '社員紹介', 'その他'];

  function mkHist(type, start, value, end, note) {
    const row = { start: start || '2015-04-01', end: end || '', note: note || '' };
    if (type === 'role') row.role = value;
    if (type === 'dept') row.dept = value;
    if (type === 'grade') row.grade = value;
    return row;
  }

  /** Build chronological history: each step [開始日, 値, 終了日?] — last step has no end (現職) */
  function histChain(type, steps) {
    return steps.map(([start, value, end]) => mkHist(type, start, value, end || ''));
  }

  const EMP_SAMPLE_VER = 4;

  const DEFAULT_EMPLOYEES = [
    { id:9, empNo:'0001', name:'佐藤 社長', nameKana:'サトウ シャチョ', password:'0001', hireDate:'2010-04-01', retireDate:'', auth:'役員',
      roleHistory: histChain('role', [['2010-04-01','社長']]),
      deptHistory: histChain('dept', [['2010-04-01','経営企画部']]),
      gradeHistory: histChain('grade', [['2010-04-01','等級5 / P5']]) },
    { id:10, empNo:'2001', name:'鈴木 部長', nameKana:'スズキ ブチョウ', password:'2001', hireDate:'2012-04-01', retireDate:'', auth:'部長',
      roleHistory: histChain('role', [
        ['2012-04-01','一般','2015-03-31'],
        ['2015-04-01','主任','2018-03-31'],
        ['2018-04-01','課長','2020-03-31'],
        ['2020-04-01','部長']
      ]),
      deptHistory: histChain('dept', [['2012-04-01','営業部']]),
      gradeHistory: histChain('grade', [
        ['2012-04-01','等級2 / P2','2015-03-31'],
        ['2015-04-01','等級3 / P3','2018-03-31'],
        ['2018-04-01','等級4 / P4','2020-03-31'],
        ['2020-04-01','等級5 / P5']
      ]) },
    { id:1, empNo:'1001', name:'山田 太郎', nameKana:'ヤマダ タロウ', password:'1001', hireDate:'2015-04-01', retireDate:'', auth:'一般社員',
      roleHistory: histChain('role', [
        ['2015-04-01','一般','2016-03-31'],
        ['2016-04-01','主任','2019-03-31'],
        ['2019-04-01','課長','2022-03-31'],
        ['2022-04-01','部長']
      ]),
      deptHistory: histChain('dept', [
        ['2015-04-01','営業部','2019-03-31'],
        ['2019-04-01','経営企画部']
      ]),
      gradeHistory: histChain('grade', [
        ['2015-04-01','等級2 / P2','2016-03-31'],
        ['2016-04-01','等級3 / P3','2019-03-31'],
        ['2019-04-01','等級4 / P4','2022-03-31'],
        ['2022-04-01','等級5 / P5']
      ]) },
    { id:2, empNo:'1002', name:'佐藤 花子', nameKana:'サトウ ハナコ', password:'1002', hireDate:'2018-04-01', retireDate:'', auth:'一般社員',
      roleHistory: histChain('role', [
        ['2018-04-01','一般','2020-03-31'],
        ['2020-04-01','主任','2022-03-31'],
        ['2022-04-01','課長']
      ]),
      deptHistory: histChain('dept', [
        ['2018-04-01','営業部','2020-03-31'],
        ['2020-04-01','人事部']
      ]),
      gradeHistory: histChain('grade', [
        ['2018-04-01','等級2 / P2','2019-03-31'],
        ['2019-04-01','等級3 / P3','2021-03-31'],
        ['2021-04-01','等級4 / P4']
      ]) },
    { id:3, empNo:'1003', name:'鈴木 一郎', nameKana:'スズキ イチロウ', password:'1003', hireDate:'2019-04-01', retireDate:'', auth:'一般社員',
      roleHistory: histChain('role', [
        ['2019-04-01','一般','2022-03-31'],
        ['2022-04-01','主任']
      ]),
      deptHistory: histChain('dept', [['2019-04-01','営業部']]),
      gradeHistory: histChain('grade', [
        ['2019-04-01','等級1 / P1','2020-03-31'],
        ['2020-04-01','等級2 / P2','2022-03-31'],
        ['2022-04-01','等級3 / P3']
      ]) },
    { id:4, empNo:'1004', name:'高橋 美咲', nameKana:'タカハシ ミサキ', password:'1004', hireDate:'2020-04-01', retireDate:'', auth:'一般社員',
      roleHistory: histChain('role', [['2020-04-01','一般']]),
      deptHistory: histChain('dept', [['2020-04-01','営業部']]),
      gradeHistory: histChain('grade', [
        ['2020-04-01','等級1 / P1','2021-03-31'],
        ['2021-04-01','等級2 / P2']
      ]) },
    { id:5, empNo:'1005', name:'渡辺 誠', nameKana:'ワタナベ マコト', password:'1005', hireDate:'2021-04-01', retireDate:'', auth:'一般社員',
      roleHistory: histChain('role', [['2021-04-01','一般']]),
      deptHistory: histChain('dept', [['2021-04-01','営業部']]),
      gradeHistory: histChain('grade', [['2021-04-01','等級2 / P2']]) },
    { id:6, empNo:'1006', name:'佐藤 健', nameKana:'サトウ ケン', password:'1006', hireDate:'2017-04-01', retireDate:'', auth:'部長',
      roleHistory: histChain('role', [
        ['2017-04-01','一般','2018-03-31'],
        ['2018-04-01','主任','2020-03-31'],
        ['2020-04-01','課長']
      ]),
      deptHistory: histChain('dept', [['2017-04-01','開発部']]),
      gradeHistory: histChain('grade', [
        ['2017-04-01','等級2 / P2','2018-03-31'],
        ['2018-04-01','等級3 / P3','2020-03-31'],
        ['2020-04-01','等級4 / P4']
      ]) },
    { id:7, empNo:'1007', name:'伊藤 由紀', nameKana:'イトウ ユキ', password:'1007', hireDate:'2016-04-01', retireDate:'', auth:'管理者',
      roleHistory: histChain('role', [
        ['2016-04-01','一般','2017-03-31'],
        ['2017-04-01','主任','2020-03-31'],
        ['2020-04-01','課長']
      ]),
      deptHistory: histChain('dept', [['2016-04-01','人事部']]),
      gradeHistory: histChain('grade', [
        ['2016-04-01','等級2 / P2','2017-03-31'],
        ['2017-04-01','等級3 / P3','2020-03-31'],
        ['2020-04-01','等級4 / P4']
      ]) },
    { id:8, empNo:'1008', name:'中村 美穂', nameKana:'ナカムラ ミホ', password:'1008', hireDate:'2022-04-01', retireDate:'', auth:'一般社員',
      roleHistory: histChain('role', [['2022-04-01','課長']]),
      deptHistory: histChain('dept', [['2022-04-01','経理部']]),
      gradeHistory: histChain('grade', [['2022-04-01','等級4 / P4']]) }
  ];

  const REC_SAMPLE_VER = 3;

  const DEFAULT_RECRUITMENTS = [
    { id:1, regNo:'26061501', applyDate:'2026-06-15', name:'木村 翔太', nameKana:'キムラ ショウタ', applyDept:'営業部', jobSite:'リクナビ', hireStatus:'選考中', stage:'1次', reason:'', attach:'', empId:null },
    { id:2, regNo:'26061502', applyDate:'2026-06-15', name:'加藤 亮', nameKana:'カトウ リョウ', applyDept:'営業部', jobSite:'リクナビ', hireStatus:'選考中', stage:'書類選考', reason:'', attach:'', empId:null },
    { id:3, regNo:'26061503', applyDate:'2026-06-15', name:'藤田 あかり', nameKana:'フジタ アカリ', applyDept:'経営企画部', jobSite:'マイナビ', hireStatus:'選考中', stage:'2次', reason:'', attach:'職務経歴書.pdf', empId:null },
    { id:4, regNo:'26062001', applyDate:'2026-06-20', name:'林 美優', nameKana:'ハヤシ ミユ', applyDept:'開発部', jobSite:'マイナビ', hireStatus:'採用', stage:'最終', reason:'', attach:'履歴書.pdf', empId:null },
    { id:5, regNo:'26062002', applyDate:'2026-06-20', name:'松本 さくら', nameKana:'マツモト サクラ', applyDept:'総務部', jobSite:'社員紹介', hireStatus:'採用', stage:'最終', reason:'', attach:'推薦状.pdf', empId:null },
    { id:6, regNo:'26062003', applyDate:'2026-06-20', name:'井上 健', nameKana:'イノウエ ケン', applyDept:'開発部', jobSite:'doda', hireStatus:'選考中', stage:'1次', reason:'', attach:'', empId:null },
    { id:7, regNo:'26062501', applyDate:'2026-06-25', name:'中村 大輔', nameKana:'ナカムラ ダイスケ', applyDept:'人事部', jobSite:'doda', hireStatus:'不採用', stage:'書類選考', reason:'経験不足', attach:'', empId:null },
    { id:8, regNo:'26062502', applyDate:'2026-06-25', name:'石川 真由', nameKana:'イシカワ マユ', applyDept:'経理部', jobSite:'リクナビ', hireStatus:'不採用', stage:'1次', reason:'面接結果', attach:'', empId:null },
    { id:9, regNo:'26062503', applyDate:'2026-06-25', name:'清水 悠斗', nameKana:'シミズ ユウト', applyDept:'人事部', jobSite:'その他', hireStatus:'選考中', stage:'最終', reason:'', attach:'ポートフォリオ.zip', empId:null }
  ];

  let employees = [];
  let recruitments = [];
  let selectedEmpId = null;
  let empIsCreating = false;
  let empNextId = 20;
  let selectedRecId = null;
  let recIsCreating = false;
  let recNextId = 20;
  let pendingRecruitId = null;
  let empActiveHistTab = 'role';
  let empHistEditType = null;
  let empHistEditIndex = null;
  let empSampleLoadedVer = 0;
  let recSampleLoadedVer = 0;

  function esc(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function fmtHistDate(d) {
    if (!d) return '';
    return String(d).replace(/-/g, '/');
  }

  function cloneDefaultEmployees() {
    return DEFAULT_EMPLOYEES.map(e => ({
      ...e,
      roleHistory: e.roleHistory.map(h => ({ ...h })),
      deptHistory: e.deptHistory.map(h => ({ ...h })),
      gradeHistory: e.gradeHistory.map(h => ({ ...h }))
    }));
  }

  function getOpenHist(history) {
    if (!history || !history.length) return null;
    return history.find(h => !h.end) || history[history.length - 1];
  }

  function histCurrentValue(history, key) {
    const open = getOpenHist(history);
    return open && open[key] ? open[key] : '';
  }

  function histDisplayValue(history, key) {
    const v = histCurrentValue(history, key);
    return v || '—';
  }

  function ensureEmpSelectOptions() {
    const authSel = document.getElementById('emp-f-auth');
    if (authSel && authSel.dataset.populated !== '1') {
      authSel.innerHTML = EMP_AUTH.map(o => '<option value="' + esc(o) + '">' + esc(o) + '</option>').join('');
      authSel.dataset.populated = '1';
    }
  }

  function histOptionsForType(type) {
    if (type === 'role') return EMP_ROLES;
    if (type === 'dept') return EMP_DEPTS;
    return EMP_GRADES;
  }

  function histValueLabel(type) {
    if (type === 'role') return '役職';
    if (type === 'dept') return '部署';
    return '等級・ピッチ';
  }

  function histKeyForType(type) {
    return type === 'role' ? 'roleHistory' : type === 'dept' ? 'deptHistory' : 'gradeHistory';
  }

  function histValKeyForType(type) {
    return type === 'role' ? 'role' : type === 'dept' ? 'dept' : 'grade';
  }

  function populateHistValueSelect(type, value) {
    const sel = document.getElementById('emp-hist-f-value');
    if (!sel) return;
    const opts = histOptionsForType(type);
    sel.innerHTML = '<option value="">選択</option>' +
      opts.map(o => '<option value="' + esc(o) + '">' + esc(o) + '</option>').join('');
    if (value && !opts.includes(value)) {
      const opt = document.createElement('option');
      opt.value = value;
      opt.textContent = value;
      sel.appendChild(opt);
    }
    sel.value = value || '';
  }

  function setSelectValue(id, value, fallback) {
    const sel = document.getElementById(id);
    if (!sel) return;
    const v = value || fallback;
    if (v && ![...sel.options].some(o => o.value === v)) {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      sel.appendChild(opt);
    }
    sel.value = v || fallback || '';
  }

  function empSwitchHistTab(tab) {
    empActiveHistTab = tab;
    document.querySelectorAll('.emp-hist-tab').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('.emp-hist-tab-panel').forEach(panel => {
      panel.classList.toggle('active', panel.id === 'emp-hist-panel-' + tab);
    });
  }

  function currentHistValue(history, key) {
    return histDisplayValue(history, key);
  }

  function empDisplayDept(emp) { return histDisplayValue(emp.deptHistory, 'dept'); }
  function empDisplayRole(emp) { return histDisplayValue(emp.roleHistory, 'role'); }

  function todayStr() {
    const d = new Date(2026, 5, 30);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function dayBefore(dateStr) {
    if (!dateStr) return '';
    const p = dateStr.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2]);
    d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function closeOpenHistory(history, endDate) {
    if (!history || !history.length || !endDate) return;
    const open = history.find(h => !h.end);
    if (open) open.end = endDate;
  }

  function applyRetireDateToHistories(emp, retireDate) {
    if (!retireDate) return;
    closeOpenHistory(emp.roleHistory, retireDate);
    closeOpenHistory(emp.deptHistory, retireDate);
    closeOpenHistory(emp.gradeHistory, retireDate);
  }

  function bindEmpHistModal() {
    const modal = document.getElementById('emp-hist-modal');
    if (!modal || modal.dataset.bound === '1') return;
    modal.dataset.bound = '1';
    modal.addEventListener('click', e => {
      if (e.target === modal) empCloseHistCard();
    });
    const closeBtn = document.getElementById('emp-hist-modal-close');
    if (closeBtn) closeBtn.onclick = empCloseHistCard;
  }

  function empCloseHistCard() {
    empHistEditType = null;
    empHistEditIndex = null;
    const modal = document.getElementById('emp-hist-modal');
    if (modal) modal.classList.remove('open');
  }

  function empOpenHistCard(type, index) {
    const emp = getCurrentEmployee();
    if (!emp) return;
    empHistEditType = type;
    empHistEditIndex = index == null ? null : index;
    empSwitchHistTab(type);

    const valKey = histValKeyForType(type);
    const key = histKeyForType(type);
    const hire = document.getElementById('emp-f-hire').value || (emp.hireDate || todayStr());
    const defaults = { role: '一般', dept: '営業部', grade: '等級1 / P1' };
    const row = empHistEditIndex != null ? emp[key][empHistEditIndex] : null;

    const titleEl = document.getElementById('emp-hist-edit-title');
    const labelEl = document.getElementById('emp-hist-f-value-label');
    if (titleEl) {
      titleEl.textContent = (empHistEditIndex == null ? '履歴を追加 — ' : '履歴を編集 — ') + histValueLabel(type);
    }
    if (labelEl) labelEl.innerHTML = histValueLabel(type) + '<span class="req">必須</span>';

    populateHistValueSelect(type, row ? row[valKey] : defaults[type]);
    document.getElementById('emp-hist-f-start').value = row ? (row.start || '') : hire;
    document.getElementById('emp-hist-f-end').value = row ? (row.end || '') : '';
    document.getElementById('emp-hist-f-note').value = row ? (row.note || '') : '';

    const delBtn = document.getElementById('emp-hist-edit-delete');
    if (delBtn) delBtn.style.display = empHistEditIndex == null ? 'none' : 'inline-block';

    const modal = document.getElementById('emp-hist-modal');
    if (modal) modal.classList.add('open');
  }

  function empSaveHistCard() {
    const emp = getCurrentEmployee();
    if (!emp || !empHistEditType) return;
    const type = empHistEditType;
    const key = histKeyForType(type);
    const valKey = histValKeyForType(type);
    const start = document.getElementById('emp-hist-f-start').value;
    const end = document.getElementById('emp-hist-f-end').value;
    const value = document.getElementById('emp-hist-f-value').value;
    const note = document.getElementById('emp-hist-f-note').value.trim();

    if (!start) { alert('開始日を入力してください。'); return; }
    if (!value) { alert(histValueLabel(type) + 'を選択してください。'); return; }
    if (end && end < start) { alert('終了日は開始日以降の日付を指定してください。'); return; }

    if (!emp[key]) emp[key] = [];

    if (empHistEditIndex == null) {
      closeOpenHistory(emp[key], dayBefore(start));
      emp[key].push(mkHist(type, start, value, end, note));
    } else {
      const row = emp[key][empHistEditIndex];
      if (!row) return;
      const startChanged = row.start !== start;
      row.start = start;
      row.end = end;
      row[valKey] = value;
      row.note = note;
      if (startChanged) {
        emp[key].forEach((h, i) => {
          if (i === empHistEditIndex || h.end) return;
          if (h.start < start) h.end = dayBefore(start);
        });
      }
    }

    empCloseHistCard();
    fillEmployeeForm(emp);
  }

  function empDeleteHistFromCard() {
    if (empHistEditIndex == null || !empHistEditType) return;
    empDeleteHistory(empHistEditType, empHistEditIndex);
    empCloseHistCard();
  }

  function regNoBaseFromDate(dateStr) {
    const p = String(dateStr || todayStr()).split('-');
    return String(p[0]).slice(2) + p[1] + p[2];
  }

  function genRegNo(applyDate) {
    const base = regNoBaseFromDate(applyDate);
    const n = recruitments.filter(r => r.regNo && r.regNo.startsWith(base)).length + 1;
    return base + String(n).padStart(2, '0');
  }

  function nextEmpNo() {
    const nums = employees.map(e => parseInt(e.empNo, 10)).filter(n => !isNaN(n));
    return String((nums.length ? Math.max(...nums) : 1000) + 1);
  }

  function statusBadge(status) {
    const cls = status === '採用' ? 'rec-badge-hired' : status === '不採用' ? 'rec-badge-reject' : 'rec-badge-pending';
    return '<span class="rec-status-badge ' + cls + '">' + esc(status) + '</span>';
  }

  /* ===== 社員管理 ===== */
  function empShowListView() {
    const layout = document.getElementById('emp-admin-layout');
    if (layout) {
      layout.classList.remove('emp-admin-layout--detail-view', 'qm-layout--detail-view');
    }
    empCloseHistCard();
    empIsCreating = false;
    selectedEmpId = null;
    pendingRecruitId = null;
    renderEmployeeList();
  }

  function empShowDetailView() {
    const layout = document.getElementById('emp-admin-layout');
    if (layout) {
      layout.classList.add('emp-admin-layout--detail-view', 'qm-layout--detail-view');
    }
  }

  function renderEmployeeList() {
    const tbody = document.getElementById('emp-admin-tbody');
    const countEl = document.getElementById('emp-pager-count');
    if (!tbody) return;
    tbody.innerHTML = employees.map(e =>
      '<tr onclick="empSelectEmployee(' + e.id + ')">' +
      '<td>' + esc(e.empNo) + '</td>' +
      '<td>' + esc(e.name) + '</td>' +
      '<td>' + esc(empDisplayDept(e)) + '</td>' +
      '<td>' + esc(empDisplayRole(e)) + '</td>' +
      '<td class="col-action"><button type="button" class="qm-link-btn" onclick="event.stopPropagation();empOpenEmployee(' + e.id + ')">詳細</button></td></tr>'
    ).join('');
    if (countEl) countEl.textContent = '全 ' + employees.length + ' 件';
  }

  function renderHistoryTable(tbodyId, history, type) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    const valueKey = type === 'role' ? 'role' : type === 'dept' ? 'dept' : 'grade';
    const rows = (history || []).map((h, i) => ({ h, i }))
      .sort((a, b) => (b.h.start || '').localeCompare(a.h.start || ''));
    tbody.innerHTML = rows.map(({ h, i }) => {
      const isCurrent = !h.end;
      return '<tr' + (isCurrent ? ' class="emp-hist-current"' : '') + '>' +
      '<td>' + fmtHistDate(h.start) + '</td><td>' + fmtHistDate(h.end) + '</td><td>' + esc(h[valueKey]) + '</td><td>' + esc(h.note || '') + '</td>' +
      '<td class="col-hist-action"><button type="button" class="qm-link-btn" onclick="empEditHistory(\'' + type + '\',' + i + ')">編集</button> ' +
      '<button type="button" class="emp-hist-del" onclick="empDeleteHistory(\'' + type + '\',' + i + ')">削除</button></td></tr>';
    }).join('') || '<tr><td colspan="5" style="text-align:center;color:#9ca3af;padding:16px;">履歴がありません</td></tr>';
  }

  function getCurrentEmployee() {
    if (empIsCreating) return employees._draft || null;
    return employees.find(e => e.id === selectedEmpId) || null;
  }

  function fillEmployeeForm(emp) {
    ensureEmpSelectOptions();
    document.getElementById('emp-form-title').textContent = empIsCreating ? '社員新規登録' : '社員情報編集';
    document.getElementById('emp-f-no').value = emp ? emp.empNo : '';
    document.getElementById('emp-f-name').value = emp ? emp.name : '';
    document.getElementById('emp-f-kana').value = emp ? emp.nameKana : '';
    document.getElementById('emp-f-hire').value = emp ? emp.hireDate : '';
    document.getElementById('emp-f-retire').value = emp && emp.retireDate ? emp.retireDate : '';
    setSelectValue('emp-f-auth', emp ? emp.auth : '', '一般社員');
    document.getElementById('emp-f-password').value = emp ? (emp.password || '') : '';
    const delBtn = document.getElementById('emp-btn-delete');
    if (delBtn) delBtn.style.display = empIsCreating ? 'none' : 'inline-block';
    if (emp) {
      if (!emp.roleHistory) emp.roleHistory = [];
      if (!emp.deptHistory) emp.deptHistory = [];
      if (!emp.gradeHistory) emp.gradeHistory = [];
      renderHistoryTable('emp-role-history', emp.roleHistory, 'role');
      renderHistoryTable('emp-dept-history', emp.deptHistory, 'dept');
      renderHistoryTable('emp-grade-history', emp.gradeHistory, 'grade');
      empSwitchHistTab(empActiveHistTab || 'role');
    }
    if (!empHistEditType) empCloseHistCard();
  }

  function empOpenEmployee(id) {
    selectedEmpId = id;
    empIsCreating = false;
    empActiveHistTab = 'role';
    empCloseHistCard();
    fillEmployeeForm(getCurrentEmployee());
    empShowDetailView();
  }

  function empSelectEmployee(id) {
    empOpenEmployee(id);
  }

  function empNewEmployee() {
    empIsCreating = true;
    selectedEmpId = null;
    empActiveHistTab = 'role';
    employees._draft = {
      empNo: nextEmpNo(),
      name: '', nameKana: '', hireDate: todayStr(), retireDate: '',
      auth: '一般社員',
      password: '',
      roleHistory: [],
      deptHistory: [],
      gradeHistory: []
    };
    fillEmployeeForm(employees._draft);
    empShowDetailView();
  }

  function empReadFormInto(target) {
    target.empNo = document.getElementById('emp-f-no').value.trim();
    target.name = document.getElementById('emp-f-name').value.trim();
    target.nameKana = document.getElementById('emp-f-kana').value.trim();
    target.hireDate = document.getElementById('emp-f-hire').value;
    target.retireDate = document.getElementById('emp-f-retire').value;
    target.auth = document.getElementById('emp-f-auth').value;
    target.password = document.getElementById('emp-f-password').value;
  }

  function empValidateHistories(emp) {
    if (!histCurrentValue(emp.roleHistory, 'role')) {
      alert('役職の履歴を登録してください。（役職（履歴）タブで「履歴を追加」）');
      empSwitchHistTab('role');
      return false;
    }
    if (!histCurrentValue(emp.deptHistory, 'dept')) {
      alert('部署の履歴を登録してください。（部署（履歴）タブで「履歴を追加」）');
      empSwitchHistTab('dept');
      return false;
    }
    if (!histCurrentValue(emp.gradeHistory, 'grade')) {
      alert('等級・ピッチの履歴を登録してください。（等級・ピッチ（履歴）タブで「履歴を追加」）');
      empSwitchHistTab('grade');
      return false;
    }
    return true;
  }

  function empValidateForm() {
    const no = document.getElementById('emp-f-no').value.trim();
    const name = document.getElementById('emp-f-name').value.trim();
    const kana = document.getElementById('emp-f-kana').value.trim();
    const hire = document.getElementById('emp-f-hire').value;
    const auth = document.getElementById('emp-f-auth').value;
    const password = document.getElementById('emp-f-password').value;
    if (!no) { alert('社員番号を入力してください。'); return false; }
    if (!name) { alert('氏名を入力してください。'); return false; }
    if (!kana) { alert('氏名カナを入力してください。'); return false; }
    if (!hire) { alert('入社日を入力してください。'); return false; }
    if (!auth) { alert('権限を選択してください。'); return false; }
    if (!password) { alert('パスワードを入力してください。'); return false; }
    const retire = document.getElementById('emp-f-retire').value;
    if (retire && retire < hire) {
      alert('退職日は入社日以降の日付を指定してください。');
      return false;
    }
    const emp = getCurrentEmployee();
    if (emp && !empValidateHistories(emp)) return false;
    return true;
  }

  function empApplySaveHistories(draft, prevRetire) {
    const newRetire = draft.retireDate || '';
    const retireChanged = prevRetire !== newRetire;
    if (retireChanged && newRetire) {
      applyRetireDateToHistories(draft, newRetire);
    }
    return { retireChanged };
  }

  function empSaveEmployee() {
    if (!empValidateForm()) return;
    const draft = empIsCreating ? employees._draft : getCurrentEmployee();
    if (!draft) return;
    const prevRetire = empIsCreating ? '' : (draft.retireDate || '');
    empReadFormInto(draft);
    const saveMeta = empApplySaveHistories(draft, prevRetire);

    if (empIsCreating) {
      const rec = { id: empNextId++, ...draft };
      delete rec._isDraft;
      employees.push(rec);
      selectedEmpId = rec.id;
      empIsCreating = false;
      delete employees._draft;
      if (pendingRecruitId) {
        const r = recruitments.find(x => x.id === pendingRecruitId);
        if (r) { r.empId = rec.id; r.registered = true; }
        pendingRecruitId = null;
        alert('社員として登録しました。');
      } else {
        alert('社員を登録しました。');
      }
    } else {
      let msg = '社員情報を保存しました。';
      if (saveMeta.retireChanged) {
        msg += draft.retireDate ? '\n退職日を更新し、現行の履歴に終了日を設定しました。' : '\n退職日を更新しました。';
      }
      alert(msg);
    }
    renderEmployeeList();
    fillEmployeeForm(getCurrentEmployee());
  }

  function empDeleteEmployee() {
    if (!selectedEmpId || !confirm('この社員を削除します。よろしいですか？')) return;
    employees = employees.filter(e => e.id !== selectedEmpId);
    empShowListView();
  }

  function empAddHistory(type) {
    empOpenHistCard(type, null);
  }

  function empEditHistory(type, index) {
    empOpenHistCard(type, index);
  }

  function empDeleteHistory(type, index) {
    const emp = getCurrentEmployee();
    if (!emp || !confirm('この履歴を削除しますか？')) return;
    const key = type === 'role' ? 'roleHistory' : type === 'dept' ? 'deptHistory' : 'gradeHistory';
    emp[key].splice(index, 1);
    fillEmployeeForm(emp);
  }

  function empRegisterFromRecruitment(recruitId) {
    const r = recruitments.find(x => x.id === recruitId);
    if (!r) return;
    if (r.empId) { alert('既に社員登録済みです。'); empOpenEmployee(r.empId); return; }
    pendingRecruitId = recruitId;
    empIsCreating = true;
    selectedEmpId = null;
    employees._draft = {
      empNo: nextEmpNo(),
      name: r.name,
      nameKana: r.nameKana,
      hireDate: todayStr(),
      retireDate: '',
      auth: '一般社員',
      password: '',
      roleHistory: [],
      deptHistory: [],
      gradeHistory: []
    };
    fillEmployeeForm(employees._draft);
    empShowDetailView();
  }

  function initEmployeeAdminPage() {
    ensureEmpSelectOptions();
    bindEmpHistModal();
    if (!employees.length || empSampleLoadedVer !== EMP_SAMPLE_VER) {
      employees = cloneDefaultEmployees();
      empSampleLoadedVer = EMP_SAMPLE_VER;
    }
    if (empIsCreating || selectedEmpId) {
      renderEmployeeList();
      fillEmployeeForm(getCurrentEmployee());
      empShowDetailView();
      return;
    }
    empShowListView();
  }

  /* ===== 採用管理 ===== */
  function recShowListView() {
    const layout = document.getElementById('rec-admin-layout');
    if (layout) {
      layout.classList.remove('rec-admin-layout--detail-view', 'qm-layout--detail-view');
    }
    recIsCreating = false;
    selectedRecId = null;
    renderRecruitmentList();
  }

  function recShowDetailView() {
    const layout = document.getElementById('rec-admin-layout');
    if (layout) {
      layout.classList.add('rec-admin-layout--detail-view', 'qm-layout--detail-view');
    }
  }

  function filteredRecruitments() {
    const q = (document.getElementById('rec-search') || {}).value || '';
    const statusF = (document.getElementById('rec-filter-status') || {}).value || 'all';
    return recruitments.filter(r => {
      if (q && !(r.regNo.includes(q) || r.name.includes(q))) return false;
      if (statusF !== 'all' && r.hireStatus !== statusF) return false;
      return true;
    });
  }

  function renderRecruitmentList() {
    const tbody = document.getElementById('rec-admin-tbody');
    const countEl = document.getElementById('rec-pager-count');
    if (!tbody) return;
    const list = filteredRecruitments();
    tbody.innerHTML = list.map(r =>
      '<tr onclick="recOpenRecruitment(' + r.id + ')">' +
      '<td>' + esc(r.regNo) + '</td>' +
      '<td class="qm-row-datetime">' + esc(r.applyDate.replace(/-/g, '/')) + '</td>' +
      '<td>' + esc(r.name) + '</td>' +
      '<td>' + statusBadge(r.hireStatus) + (r.registered || r.empId ? ' <span class="rec-registered-tag">登録済</span>' : '') + '</td>' +
      '<td class="col-action">' +
      '<button type="button" class="qm-link-btn" onclick="event.stopPropagation();recOpenRecruitment(' + r.id + ')">詳細</button> ' +
      '<button type="button" class="emp-hist-del" onclick="event.stopPropagation();recDeleteRecruitment(' + r.id + ')">削除</button></td></tr>'
    ).join('');
    if (countEl) countEl.textContent = '全 ' + list.length + ' 件';
  }

  function fillRecruitmentForm(rec) {
    document.getElementById('rec-form-title').textContent = recIsCreating ? '応募者新規登録' : '応募者詳細';
    document.getElementById('rec-f-regno').value = rec ? rec.regNo : '';
    document.getElementById('rec-f-apply').value = rec ? rec.applyDate : '';
    document.getElementById('rec-f-name').value = rec ? rec.name : '';
    document.getElementById('rec-f-kana').value = rec ? rec.nameKana : '';
    document.getElementById('rec-f-dept').value = rec ? rec.applyDept : '';
    document.getElementById('rec-f-site').value = rec ? rec.jobSite : '';
    document.getElementById('rec-f-status').value = rec ? rec.hireStatus : '選考中';
    document.getElementById('rec-f-stage').value = rec ? rec.stage : '書類選考';
    document.getElementById('rec-f-reason').value = rec ? rec.reason : '';
    document.getElementById('rec-f-attach-label').textContent = rec && rec.attach ? rec.attach : '選択されていません';
    const regBtn = document.getElementById('rec-btn-emp-register');
    const delBtn = document.getElementById('rec-btn-delete');
    if (regBtn) {
      const show = rec && rec.hireStatus === '採用' && !rec.empId && !rec.registered;
      regBtn.style.display = show ? 'inline-block' : 'none';
    }
    if (delBtn) delBtn.style.display = recIsCreating ? 'none' : 'inline-block';
  }

  function recOpenRecruitment(id) {
    selectedRecId = id;
    recIsCreating = false;
    fillRecruitmentForm(recruitments.find(r => r.id === id));
    recShowDetailView();
  }

  function recNewRecruitment() {
    recIsCreating = true;
    selectedRecId = null;
    recruitments._draft = {
      regNo: genRegNo(todayStr()),
      applyDate: todayStr(),
      name: '', nameKana: '', applyDept: '営業部', jobSite: 'リクナビ',
      hireStatus: '選考中', stage: '書類選考', reason: '', attach: '', empId: null
    };
    fillRecruitmentForm(recruitments._draft);
    recShowDetailView();
  }

  function getCurrentRecruitment() {
    if (recIsCreating) return recruitments._draft || null;
    return recruitments.find(r => r.id === selectedRecId) || null;
  }

  function recReadFormInto(target) {
    target.applyDate = document.getElementById('rec-f-apply').value;
    target.name = document.getElementById('rec-f-name').value.trim();
    target.nameKana = document.getElementById('rec-f-kana').value.trim();
    target.applyDept = document.getElementById('rec-f-dept').value;
    target.jobSite = document.getElementById('rec-f-site').value;
    target.hireStatus = document.getElementById('rec-f-status').value;
    target.stage = document.getElementById('rec-f-stage').value;
    target.reason = document.getElementById('rec-f-reason').value.trim();
  }

  function recValidateForm() {
    const apply = document.getElementById('rec-f-apply').value;
    const name = document.getElementById('rec-f-name').value.trim();
    const kana = document.getElementById('rec-f-kana').value.trim();
    const dept = document.getElementById('rec-f-dept').value;
    const site = document.getElementById('rec-f-site').value;
    const status = document.getElementById('rec-f-status').value;
    const stage = document.getElementById('rec-f-stage').value;
    if (!apply) { alert('応募日を入力してください。'); document.getElementById('rec-f-apply').focus(); return false; }
    if (!name) { alert('氏名を入力してください。'); document.getElementById('rec-f-name').focus(); return false; }
    if (!kana) { alert('氏名カナを入力してください。'); document.getElementById('rec-f-kana').focus(); return false; }
    if (!dept) { alert('応募会社・部署を選択してください。'); document.getElementById('rec-f-dept').focus(); return false; }
    if (!site) { alert('求人サイトを選択してください。'); document.getElementById('rec-f-site').focus(); return false; }
    if (!status) { alert('採用・不採用を選択してください。'); document.getElementById('rec-f-status').focus(); return false; }
    if (!stage) { alert('選考段階を選択してください。'); document.getElementById('rec-f-stage').focus(); return false; }
    return true;
  }

  function recSaveRecruitment() {
    if (!recValidateForm()) return;
    const draft = getCurrentRecruitment();
    if (!draft) return;
    recReadFormInto(draft);
    if (recIsCreating) {
      recruitments.unshift({ id: recNextId++, ...draft });
      recIsCreating = false;
      delete recruitments._draft;
      alert('応募者を登録しました。');
      recShowListView();
    } else {
      alert('保存しました。');
      fillRecruitmentForm(draft);
    }
    renderRecruitmentList();
  }

  function recDeleteRecruitment(id) {
    if (!confirm('この応募者を削除します。よろしいですか？')) return;
    recruitments = recruitments.filter(r => r.id !== id);
    if (selectedRecId === id) recShowListView();
    else renderRecruitmentList();
  }

  function recDoEmpRegister() {
    const r = getCurrentRecruitment();
    if (!r) return;
    if (!recValidateForm()) return;
    recReadFormInto(r);
    if (r.hireStatus !== '採用') {
      alert('社員登録は「採用」の場合のみ可能です。');
      return;
    }
    empRegisterFromRecruitment(r.id);
    if (typeof global.showPage === 'function') {
      const nav = document.getElementById('nav-employees');
      global.showPage('employees', nav);
    }
  }

  function recDeleteCurrent() {
    if (!selectedRecId) return;
    recDeleteRecruitment(selectedRecId);
  }

  function recOnStatusChange() {
    const rec = getCurrentRecruitment();
    if (!rec) return;
    rec.hireStatus = document.getElementById('rec-f-status').value;
    fillRecruitmentForm(rec);
  }

  function initRecruitmentAdminPage() {
    if (!recruitments.length || recSampleLoadedVer !== REC_SAMPLE_VER) {
      recruitments = DEFAULT_RECRUITMENTS.map(r => ({ ...r }));
      recSampleLoadedVer = REC_SAMPLE_VER;
    }
    const statusEl = document.getElementById('rec-f-status');
    if (statusEl && !statusEl._bound) {
      statusEl.addEventListener('change', recOnStatusChange);
      statusEl._bound = true;
    }
    recShowListView();
  }

  global.initEmployeeAdminPage = initEmployeeAdminPage;
  global.initRecruitmentAdminPage = initRecruitmentAdminPage;
  global.empOpenEmployee = empOpenEmployee;
  global.empSelectEmployee = empSelectEmployee;
  global.empNewEmployee = empNewEmployee;
  global.empShowListView = empShowListView;
  global.empSaveEmployee = empSaveEmployee;
  global.empDeleteEmployee = empDeleteEmployee;
  global.empAddHistory = empAddHistory;
  global.empEditHistory = empEditHistory;
  global.empDeleteHistory = empDeleteHistory;
  global.empSaveHistCard = empSaveHistCard;
  global.empCloseHistCard = empCloseHistCard;
  global.empDeleteHistFromCard = empDeleteHistFromCard;
  global.empRegisterFromRecruitment = empRegisterFromRecruitment;
  global.empSwitchHistTab = empSwitchHistTab;
  global.recOpenRecruitment = recOpenRecruitment;
  global.recNewRecruitment = recNewRecruitment;
  global.recShowListView = recShowListView;
  global.recSaveRecruitment = recSaveRecruitment;
  global.recDeleteRecruitment = recDeleteRecruitment;
  global.recDeleteCurrent = recDeleteCurrent;
  global.recDoEmpRegister = recDoEmpRegister;
  global.renderRecruitmentList = renderRecruitmentList;
})(typeof window !== 'undefined' ? window : this);
