/* 役職マスタ管理 — admin only */
(function(global) {
  'use strict';

  const ROLE_MASTER_KEY = 'shinko_role_master_v1';
  const ROLE_SAMPLE_VER = 1;

  const DEFAULT_ROLE_RECORDS = [
    { id: 1, code: '001', name: '社長', rank: 1, start: '2025-04-01', end: '2026-03-31' },
    { id: 2, code: '001', name: '代表取締役社長', rank: 1, start: '2026-04-01', end: '' },
    { id: 3, code: '002', name: '部長', rank: 2, start: '2025-04-01', end: '' },
    { id: 4, code: '003', name: '課長', rank: 3, start: '2025-04-01', end: '' },
    { id: 5, code: '004', name: '主任', rank: 4, start: '2025-04-01', end: '' },
    { id: 6, code: '005', name: '一般', rank: 5, start: '2025-04-01', end: '' }
  ];

  let roleRecords = [];
  let roleNextId = 7;
  let roleSampleLoadedVer = 0;
  let selectedRoleCode = null;
  let editingRoleRecordId = null;
  let roleIsNewCode = false;

  function esc(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtDate(d) {
    if (!d) return '';
    const p = String(d).split('-');
    if (p.length !== 3) return d;
    return p[0] + '/' + parseInt(p[1], 10) + '/' + parseInt(p[2], 10);
  }

  function dayBefore(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T12:00:00');
    d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function cloneDefaultRecords() {
    return DEFAULT_ROLE_RECORDS.map(function(r) {
      return { id: r.id, code: r.code, name: r.name, rank: r.rank, start: r.start, end: r.end };
    });
  }

  function loadRoleRecords() {
    try {
      const raw = localStorage.getItem(ROLE_MASTER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.records)) {
          roleRecords = parsed.records;
          roleNextId = parsed.nextId || (Math.max.apply(null, roleRecords.map(function(r) { return r.id; })) + 1);
          roleSampleLoadedVer = parsed.sampleVer || 0;
          return;
        }
      }
    } catch (e) { /* ignore */ }
    roleRecords = cloneDefaultRecords();
    roleNextId = 7;
    roleSampleLoadedVer = ROLE_SAMPLE_VER;
    saveRoleRecords();
  }

  function saveRoleRecords() {
    try {
      localStorage.setItem(ROLE_MASTER_KEY, JSON.stringify({
        records: roleRecords,
        nextId: roleNextId,
        sampleVer: roleSampleLoadedVer
      }));
    } catch (e) { /* ignore */ }
  }

  function recordsByCode(code) {
    return roleRecords
      .filter(function(r) { return r.code === code; })
      .sort(function(a, b) { return a.start.localeCompare(b.start); });
  }

  function currentRecordForCode(code) {
    const rows = recordsByCode(code);
    const open = rows.filter(function(r) { return !r.end; });
    if (open.length) return open[open.length - 1];
    return rows[rows.length - 1] || null;
  }

  function uniqueCodes() {
    const map = {};
    roleRecords.forEach(function(r) {
      if (!map[r.code]) {
        map[r.code] = { code: r.code, current: currentRecordForCode(r.code) };
      }
    });
    return Object.keys(map).sort(function(a, b) {
      const ra = map[a].current ? map[a].current.rank : 999;
      const rb = map[b].current ? map[b].current.rank : 999;
      if (ra !== rb) return ra - rb;
      return a.localeCompare(b);
    }).map(function(code) { return map[code]; });
  }

  function ensureRoleRankOptions() {
    const rankEl = document.getElementById('role-f-rank');
    if (!rankEl) return;
    let maxRank = 10;
    roleRecords.forEach(function(r) {
      if (r.rank > maxRank) maxRank = r.rank;
    });
    maxRank = Math.max(maxRank + 2, 10);
    if (rankEl.options.length === maxRank + 1) return;
    const cur = rankEl.value;
    let html = '<option value="">選択</option>';
    for (let i = 1; i <= maxRank; i++) {
      html += '<option value="' + i + '">' + i + '</option>';
    }
    rankEl.innerHTML = html;
    if (cur) rankEl.value = cur;
  }

  function roleShowListView() {
    const layout = document.getElementById('role-master-layout');
    if (layout) layout.classList.remove('role-master-layout--detail-view', 'qm-layout--detail-view');
    selectedRoleCode = null;
    editingRoleRecordId = null;
    roleIsNewCode = false;
    renderRoleMasterList();
  }

  function roleShowDetailView() {
    const layout = document.getElementById('role-master-layout');
    if (layout) layout.classList.add('role-master-layout--detail-view', 'qm-layout--detail-view');
    const histSection = document.getElementById('role-hist-section');
    if (histSection) histSection.style.display = roleIsNewCode ? 'none' : '';
  }

  function renderRoleMasterList() {
    const tbody = document.getElementById('role-master-tbody');
    const countEl = document.getElementById('role-master-pager-count');
    if (!tbody) return;
    const codes = uniqueCodes();
    tbody.innerHTML = codes.map(function(item) {
      const cur = item.current;
      if (!cur) return '';
      const codeAttr = esc(item.code).replace(/'/g, "\\'");
      return '<tr onclick="roleSelectCode(\'' + codeAttr + '\')">' +
        '<td class="col-code">' + esc(item.code) + '</td>' +
        '<td>' + esc(cur.name) + '</td>' +
        '<td class="col-rank">' + esc(cur.rank) + '</td>' +
        '<td class="col-start">' + esc(fmtDate(cur.start)) + '</td>' +
        '<td class="col-action"><button type="button" class="qm-link-btn" onclick="event.stopPropagation();roleSelectCode(\'' + codeAttr + '\')">詳細</button></td>' +
        '</tr>';
    }).join('');
    if (countEl) countEl.textContent = '全 ' + codes.length + ' 件';
  }

  function fillRoleForm(record, codeReadonly) {
    ensureRoleRankOptions();
    const codeEl = document.getElementById('role-f-code');
    const nameEl = document.getElementById('role-f-name');
    const rankEl = document.getElementById('role-f-rank');
    const startEl = document.getElementById('role-f-start');
    const endEl = document.getElementById('role-f-end');
    const titleEl = document.getElementById('role-form-title');
    const deleteBtn = document.getElementById('role-btn-delete');
    if (!codeEl) return;

    if (record) {
      codeEl.value = record.code;
      nameEl.value = record.name;
      rankEl.value = record.rank != null ? String(record.rank) : '';
      startEl.value = record.start;
      endEl.value = record.end || '';
      if (titleEl) {
        titleEl.textContent = roleIsNewCode ? '役職マスタ管理 — 新規登録' : '役職マスタ管理 — コード ' + record.code;
      }
    } else {
      codeEl.value = '';
      nameEl.value = '';
      rankEl.value = '';
      startEl.value = '';
      endEl.value = '';
      if (titleEl) titleEl.textContent = '役職マスタ管理 — 新規登録';
    }
    codeEl.readOnly = !!codeReadonly;
    if (deleteBtn) deleteBtn.style.display = roleIsNewCode ? 'none' : '';
  }

  function renderRoleHistory(code) {
    const tbody = document.getElementById('role-hist-tbody');
    if (!tbody) return;
    const rows = recordsByCode(code).slice().sort(function(a, b) { return b.start.localeCompare(a.start); });
    tbody.innerHTML = rows.map(function(r) {
      const isCurrent = !r.end;
      const rowClass = isCurrent ? ' class="emp-hist-current"' : '';
      return '<tr' + rowClass + ' onclick="roleSelectHistory(' + r.id + ')">' +
        '<td>' + esc(fmtDate(r.start)) + '</td>' +
        '<td>' + esc(fmtDate(r.end)) + '</td>' +
        '<td>' + esc(r.code) + '</td>' +
        '<td>' + esc(r.name) + '</td>' +
        '<td>' + esc(r.rank) + '</td>' +
        '</tr>';
    }).join('');
  }

  function roleSelectCode(code) {
    selectedRoleCode = code;
    roleIsNewCode = false;
    editingRoleRecordId = null;
    const cur = currentRecordForCode(code);
    fillRoleForm(cur, true);
    renderRoleHistory(code);
    roleShowDetailView();
  }

  function roleSelectHistory(id) {
    const rec = roleRecords.find(function(r) { return r.id === id; });
    if (!rec) return;
    selectedRoleCode = rec.code;
    roleIsNewCode = false;
    editingRoleRecordId = id;
    fillRoleForm(rec, true);
    renderRoleHistory(rec.code);
    roleShowDetailView();
  }

  function roleNewCode() {
    selectedRoleCode = null;
    roleIsNewCode = true;
    editingRoleRecordId = null;
    fillRoleForm(null, false);
    roleShowDetailView();
  }

  function roleAddHistory() {
    if (!selectedRoleCode) return;
    editingRoleRecordId = null;
    const cur = currentRecordForCode(selectedRoleCode);
    fillRoleForm({
      code: selectedRoleCode,
      name: cur ? cur.name : '',
      rank: cur ? cur.rank : '',
      start: '',
      end: ''
    }, true);
  }

  function closePreviousOnNewStart(code, newStart, excludeId) {
    recordsByCode(code).forEach(function(r) {
      if (excludeId && r.id === excludeId) return;
      if (!r.end && r.start < newStart) {
        r.end = dayBefore(newStart);
      }
    });
  }

  function roleSaveRecord() {
    const codeEl = document.getElementById('role-f-code');
    const nameEl = document.getElementById('role-f-name');
    const rankEl = document.getElementById('role-f-rank');
    const startEl = document.getElementById('role-f-start');
    const endEl = document.getElementById('role-f-end');
    if (!codeEl || !nameEl || !rankEl || !startEl) return;

    const code = codeEl.value.trim();
    const name = nameEl.value.trim();
    const rank = parseInt(rankEl.value, 10);
    const start = startEl.value;
    const end = endEl.value.trim();

    if (!code) { alert('コードを入力してください。'); return; }
    if (!name) { alert('名称を入力してください。'); return; }
    if (!rankEl.value || !rank || rank < 1) { alert('順位を選択してください。'); return; }
    if (!start) { alert('開始日を入力してください。'); return; }

    if (roleIsNewCode) {
      if (roleRecords.some(function(r) { return r.code === code; })) {
        alert('このコードは既に登録されています。');
        return;
      }
      roleRecords.push({
        id: roleNextId++,
        code: code,
        name: name,
        rank: rank,
        start: start,
        end: end
      });
      selectedRoleCode = code;
      roleIsNewCode = false;
    } else if (editingRoleRecordId) {
      const rec = roleRecords.find(function(r) { return r.id === editingRoleRecordId; });
      if (!rec) return;
      const startChanged = rec.start !== start;
      rec.name = name;
      rec.rank = rank;
      rec.start = start;
      rec.end = end;
      if (startChanged) {
        closePreviousOnNewStart(code, start, rec.id);
      }
    } else {
      const dup = recordsByCode(code).find(function(r) { return r.start === start; });
      if (dup) {
        dup.name = name;
        dup.rank = rank;
        dup.end = end;
      } else {
        closePreviousOnNewStart(code, start);
        roleRecords.push({
          id: roleNextId++,
          code: code,
          name: name,
          rank: rank,
          start: start,
          end: end
        });
      }
    }

    saveRoleRecords();
    fillRoleForm(currentRecordForCode(code), true);
    editingRoleRecordId = null;
    renderRoleHistory(code);
    renderRoleMasterList();
    const histSection = document.getElementById('role-hist-section');
    if (histSection) histSection.style.display = '';
    alert('保存しました。');
  }

  function roleDeleteCode() {
    if (!selectedRoleCode || roleIsNewCode) return;
    if (!confirm('コード「' + selectedRoleCode + '」の全履歴を削除しますか？')) return;
    roleRecords = roleRecords.filter(function(r) { return r.code !== selectedRoleCode; });
    saveRoleRecords();
    roleShowListView();
  }

  function initRoleMasterPage() {
    ensureRoleRankOptions();
    if (!roleRecords.length || roleSampleLoadedVer !== ROLE_SAMPLE_VER) {
      roleRecords = cloneDefaultRecords();
      roleNextId = 7;
      roleSampleLoadedVer = ROLE_SAMPLE_VER;
      saveRoleRecords();
    }
    if (roleIsNewCode || selectedRoleCode) {
      renderRoleMasterList();
      if (selectedRoleCode) {
        fillRoleForm(
          editingRoleRecordId
            ? roleRecords.find(function(r) { return r.id === editingRoleRecordId; })
            : currentRecordForCode(selectedRoleCode),
          !roleIsNewCode
        );
        if (selectedRoleCode) renderRoleHistory(selectedRoleCode);
      } else {
        fillRoleForm(null, false);
      }
      roleShowDetailView();
      return;
    }
    roleShowListView();
  }

  loadRoleRecords();

  global.roleShowListView = roleShowListView;
  global.roleSelectCode = roleSelectCode;
  global.roleSelectHistory = roleSelectHistory;
  global.roleNewCode = roleNewCode;
  global.roleAddHistory = roleAddHistory;
  global.roleSaveRecord = roleSaveRecord;
  global.roleDeleteCode = roleDeleteCode;
  global.initRoleMasterPage = initRoleMasterPage;
})(window);
