/* 設備マスタ管理 — admin only（設備グループ / 設備情報） */
(function(global) {
  'use strict';

  const STORAGE_KEY = 'shinko_facility_master_v1';
  const SAMPLE_VER = 2;

  const DEFAULT_GROUPS = [
    { id: 1, name: '会議室', sortOrder: 1 },
    { id: 2, name: 'ショールーム', sortOrder: 2 }
  ];

  const DEFAULT_FACILITIES = [
    { id: 'moroh', groupId: 1, name: 'モロヘイヤ', sub: '大会議室', floor: '3F', note: '' },
    { id: 'cabbage', groupId: 1, name: 'キャベツ', sub: '中会議室', floor: '2F', note: '' },
    { id: 'pumpkin', groupId: 1, name: 'パンプキン', sub: '小会議室', floor: '2F', note: '' },
    { id: 'kiwi', groupId: 2, name: 'キウイ', sub: 'ショールーム', floor: '1F', note: '' }
  ];

  let groups = [];
  let facilities = [];
  let nextGroupId = 3;
  let sampleLoadedVer = 0;
  let activeTab = 'group';
  let selectedGroupId = null;
  let selectedFacilityId = null;
  let groupIsNew = false;
  let facilityIsNew = false;

  function esc(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cloneDefaults() {
    groups = DEFAULT_GROUPS.map(function(g) {
      return { id: g.id, name: g.name, sortOrder: g.sortOrder };
    });
    facilities = DEFAULT_FACILITIES.map(function(f) {
      return {
        id: f.id,
        groupId: f.groupId,
        name: f.name,
        sub: f.sub,
        floor: f.floor,
        note: f.note || ''
      };
    });
    nextGroupId = 3;
    sampleLoadedVer = SAMPLE_VER;
  }

  function migrateLegacyData(parsed) {
    const codeToId = {};
    const migratedGroups = (parsed.groups || []).map(function(g, i) {
      const id = g.id != null ? g.id : i + 1;
      if (g.code) codeToId[g.code] = id;
      return {
        id: id,
        name: g.name || g.code || ('グループ' + id),
        sortOrder: g.sortOrder != null ? g.sortOrder : null
      };
    });
    const maxGid = migratedGroups.reduce(function(m, g) { return Math.max(m, g.id); }, 0);
    const migratedFacilities = (parsed.facilities || []).map(function(f) {
      let groupId = f.groupId != null ? f.groupId : null;
      if (groupId == null && f.groupCode && codeToId[f.groupCode] != null) {
        groupId = codeToId[f.groupCode];
      }
      return {
        id: f.id,
        groupId: groupId,
        name: f.name,
        sub: f.sub || '',
        floor: f.floor || '',
        note: f.note || ''
      };
    });
    groups = migratedGroups;
    facilities = migratedFacilities;
    nextGroupId = parsed.nextGroupId || maxGid + 1;
    sampleLoadedVer = SAMPLE_VER;
    saveData();
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.groups) && Array.isArray(parsed.facilities)) {
          if (parsed.sampleVer === SAMPLE_VER && parsed.groups[0] && !parsed.groups[0].code) {
            groups = parsed.groups;
            facilities = parsed.facilities;
            nextGroupId = parsed.nextGroupId || (Math.max.apply(null, groups.map(function(g) { return g.id; })) + 1);
            sampleLoadedVer = parsed.sampleVer;
            return;
          }
          migrateLegacyData(parsed);
          return;
        }
      }
    } catch (e) { /* ignore */ }
    cloneDefaults();
    saveData();
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        groups: groups,
        facilities: facilities,
        nextGroupId: nextGroupId,
        sampleVer: sampleLoadedVer
      }));
    } catch (e) { /* ignore */ }
  }

  function sortedGroups() {
    return groups.slice().sort(function(a, b) {
      const sa = a.sortOrder != null ? a.sortOrder : 999;
      const sb = b.sortOrder != null ? b.sortOrder : 999;
      if (sa !== sb) return sa - sb;
      return a.name.localeCompare(b.name);
    });
  }

  function groupById(id) {
    return groups.find(function(g) { return g.id === id; });
  }

  function facilityById(id) {
    return facilities.find(function(f) { return f.id === id; });
  }

  function facilitiesInGroup(groupId) {
    return facilities.filter(function(f) { return f.groupId === groupId; });
  }

  function groupNameById(groupId) {
    const g = groupById(groupId);
    return g ? g.name : '—';
  }

  function makeFacilityId(name) {
    let base = name.trim().toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9_-]/g, '');
    if (!base) base = 'fac';
    let id = base;
    let n = 1;
    while (facilityById(id)) {
      id = base + '-' + (++n);
    }
    return id;
  }

  function getFacilitiesForSchedule() {
    const ordered = [];
    sortedGroups().forEach(function(g) {
      facilities
        .filter(function(f) { return f.groupId === g.id; })
        .sort(function(a, b) { return a.name.localeCompare(b.name); })
        .forEach(function(f) {
          ordered.push({
            id: f.id,
            name: f.name,
            sub: f.sub || '',
            floor: f.floor || '',
            groupId: f.groupId,
            groupName: g.name
          });
        });
    });
    facilities
      .filter(function(f) { return f.groupId == null || !groupById(f.groupId); })
      .sort(function(a, b) { return a.name.localeCompare(b.name); })
      .forEach(function(f) {
        ordered.push({
          id: f.id,
          name: f.name,
          sub: f.sub || '',
          floor: f.floor || '',
          groupId: f.groupId,
          groupName: f.groupId ? groupNameById(f.groupId) : ''
        });
      });
    return ordered;
  }

  function facMasterSwitchTab(tab) {
    activeTab = tab === 'facility' ? 'facility' : 'group';
    document.querySelectorAll('.fac-master-tab').forEach(function(btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === activeTab);
    });
    document.querySelectorAll('.fac-master-tab-panel').forEach(function(panel) {
      panel.classList.toggle('active', panel.id === 'fac-master-panel-' + activeTab);
    });
    if (activeTab === 'group') renderGroupList();
    else renderFacilityList();
  }

  function groupShowListView() {
    const layout = document.getElementById('fac-group-layout');
    if (layout) layout.classList.remove('fac-group-layout--detail-view', 'qm-layout--detail-view');
    selectedGroupId = null;
    groupIsNew = false;
    renderGroupList();
  }

  function groupShowDetailView() {
    const layout = document.getElementById('fac-group-layout');
    if (layout) layout.classList.add('fac-group-layout--detail-view', 'qm-layout--detail-view');
  }

  function renderGroupList() {
    const tbody = document.getElementById('fac-group-tbody');
    const countEl = document.getElementById('fac-group-pager-count');
    if (!tbody) return;
    const rows = sortedGroups();
    tbody.innerHTML = rows.map(function(g) {
      const count = facilitiesInGroup(g.id).length;
      return '<tr onclick="facGroupSelect(' + g.id + ')">' +
        '<td>' + esc(g.name) + '</td>' +
        '<td class="col-count">' + count + ' 件</td>' +
        '<td class="col-action"><button type="button" class="qm-link-btn" onclick="event.stopPropagation();facGroupSelect(' + g.id + ')">詳細</button></td>' +
        '</tr>';
    }).join('');
    if (countEl) countEl.textContent = '全 ' + rows.length + ' 件';
  }

  function renderGroupMemberList(groupId) {
    const el = document.getElementById('fac-group-member-list');
    if (!el) return;
    const sorted = facilities.slice().sort(function(a, b) { return a.name.localeCompare(b.name); });
    if (!sorted.length) {
      el.innerHTML = '<div class="fac-group-member-empty">設備情報タブで設備を登録してください。</div>';
      return;
    }
    el.innerHTML = sorted.map(function(f) {
      const checked = f.groupId === groupId ? ' checked' : '';
      const meta = [f.sub, f.floor].filter(Boolean).join(' · ');
      return '<label class="fac-group-member-row">' +
        '<input type="checkbox" class="fac-group-member-cb" value="' + esc(f.id) + '"' + checked + '>' +
        '<span class="fac-group-member-name">' + esc(f.name) + '</span>' +
        (meta ? '<span class="fac-group-member-meta">' + esc(meta) + '</span>' : '') +
        '</label>';
    }).join('');
  }

  function getSelectedGroupMemberIds() {
    const el = document.getElementById('fac-group-member-list');
    if (!el) return [];
    return Array.from(el.querySelectorAll('.fac-group-member-cb:checked')).map(function(cb) { return cb.value; });
  }

  function fillGroupForm(group) {
    const nameEl = document.getElementById('fac-group-f-name');
    const titleEl = document.getElementById('fac-group-form-title');
    const deleteBtn = document.getElementById('fac-group-btn-delete');
    if (!nameEl) return;

    if (group) {
      nameEl.value = group.name;
      if (titleEl) titleEl.textContent = groupIsNew ? '設備グループ — 新規登録' : '設備グループ — ' + group.name;
      renderGroupMemberList(group.id);
    } else {
      nameEl.value = '';
      if (titleEl) titleEl.textContent = '設備グループ — 新規登録';
      renderGroupMemberList(null);
    }
    if (deleteBtn) deleteBtn.style.display = groupIsNew ? 'none' : '';
  }

  function applyGroupMembers(groupId, memberIds) {
    const idSet = {};
    memberIds.forEach(function(id) { idSet[id] = true; });
    facilities.forEach(function(f) {
      if (f.groupId === groupId && !idSet[f.id]) f.groupId = null;
    });
    memberIds.forEach(function(id) {
      const f = facilityById(id);
      if (f) f.groupId = groupId;
    });
  }

  function facGroupSelect(id) {
    const g = groupById(id);
    if (!g) return;
    selectedGroupId = id;
    groupIsNew = false;
    fillGroupForm(g);
    groupShowDetailView();
  }

  function facGroupNew() {
    activeTab = 'group';
    facMasterSwitchTab('group');
    selectedGroupId = null;
    groupIsNew = true;
    fillGroupForm(null);
    groupShowDetailView();
  }

  function facGroupSave() {
    const nameEl = document.getElementById('fac-group-f-name');
    if (!nameEl) return;

    const name = nameEl.value.trim();

    if (!name) { alert('グループ名を入力してください。'); return; }
    const dup = groups.find(function(g) {
      return g.name === name && (groupIsNew || g.id !== selectedGroupId);
    });
    if (dup) {
      alert('このグループ名は既に登録されています。');
      return;
    }

    let groupId = selectedGroupId;
    if (groupIsNew) {
      groupId = nextGroupId++;
      groups.push({ id: groupId, name: name, sortOrder: null });
      selectedGroupId = groupId;
      groupIsNew = false;
    } else {
      const g = groupById(selectedGroupId);
      if (!g) return;
      g.name = name;
    }

    applyGroupMembers(groupId, getSelectedGroupMemberIds());
    saveData();
    fillGroupForm(groupById(groupId));
    renderGroupList();
    alert('保存しました。');
  }

  function facGroupDelete() {
    if (selectedGroupId == null || groupIsNew) return;
    const g = groupById(selectedGroupId);
    if (!g) return;
    if (!confirm('グループ「' + g.name + '」を削除しますか？\n所属設備のグループ割当は解除されます。')) return;
    facilities.forEach(function(f) {
      if (f.groupId === selectedGroupId) f.groupId = null;
    });
    groups = groups.filter(function(gr) { return gr.id !== selectedGroupId; });
    saveData();
    groupShowListView();
  }

  function facilityShowListView() {
    const layout = document.getElementById('fac-facility-layout');
    if (layout) layout.classList.remove('fac-facility-layout--detail-view', 'qm-layout--detail-view');
    selectedFacilityId = null;
    facilityIsNew = false;
    renderFacilityList();
  }

  function facilityShowDetailView() {
    const layout = document.getElementById('fac-facility-layout');
    if (layout) layout.classList.add('fac-facility-layout--detail-view', 'qm-layout--detail-view');
  }

  function renderFacilityList() {
    const tbody = document.getElementById('fac-facility-tbody');
    const countEl = document.getElementById('fac-facility-pager-count');
    if (!tbody) return;
    const rows = facilities.slice().sort(function(a, b) { return a.name.localeCompare(b.name); });
    tbody.innerHTML = rows.map(function(f) {
      const idAttr = esc(f.id).replace(/'/g, "\\'");
      return '<tr onclick="facFacilitySelect(\'' + idAttr + '\')">' +
        '<td>' + esc(f.name) + '</td>' +
        '<td>' + esc(f.sub) + '</td>' +
        '<td class="col-floor">' + esc(f.floor) + '</td>' +
        '<td class="col-action"><button type="button" class="qm-link-btn" onclick="event.stopPropagation();facFacilitySelect(\'' + idAttr + '\')">詳細</button></td>' +
        '</tr>';
    }).join('');
    if (countEl) countEl.textContent = '全 ' + rows.length + ' 件';
  }

  function fillFacilityForm(facility) {
    const nameEl = document.getElementById('fac-facility-f-name');
    const subEl = document.getElementById('fac-facility-f-sub');
    const floorEl = document.getElementById('fac-facility-f-floor');
    const noteEl = document.getElementById('fac-facility-f-note');
    const titleEl = document.getElementById('fac-facility-form-title');
    const deleteBtn = document.getElementById('fac-facility-btn-delete');
    if (!nameEl) return;

    if (facility) {
      nameEl.value = facility.name;
      subEl.value = facility.sub || '';
      floorEl.value = facility.floor || '';
      noteEl.value = facility.note || '';
      if (titleEl) titleEl.textContent = '設備情報 — ' + facility.name;
    } else {
      nameEl.value = '';
      subEl.value = '';
      floorEl.value = '';
      noteEl.value = '';
      if (titleEl) titleEl.textContent = '設備情報 — 新規登録';
    }
    if (deleteBtn) deleteBtn.style.display = facilityIsNew ? 'none' : '';
  }

  function facFacilitySelect(id) {
    const f = facilityById(id);
    if (!f) return;
    selectedFacilityId = id;
    facilityIsNew = false;
    fillFacilityForm(f);
    facilityShowDetailView();
  }

  function facFacilityNew() {
    activeTab = 'facility';
    facMasterSwitchTab('facility');
    selectedFacilityId = null;
    facilityIsNew = true;
    fillFacilityForm(null);
    facilityShowDetailView();
  }

  function facFacilitySave() {
    const nameEl = document.getElementById('fac-facility-f-name');
    const subEl = document.getElementById('fac-facility-f-sub');
    const floorEl = document.getElementById('fac-facility-f-floor');
    const noteEl = document.getElementById('fac-facility-f-note');
    if (!nameEl) return;

    const name = nameEl.value.trim();
    const sub = subEl.value.trim();
    const floor = floorEl.value.trim();
    const note = noteEl.value.trim();

    if (!name) { alert('名称を入力してください。'); return; }

    if (facilityIsNew) {
      facilities.push({
        id: makeFacilityId(name),
        groupId: null,
        name: name,
        sub: sub,
        floor: floor,
        note: note
      });
      selectedFacilityId = facilities[facilities.length - 1].id;
      facilityIsNew = false;
    } else {
      const f = facilityById(selectedFacilityId);
      if (!f) return;
      f.name = name;
      f.sub = sub;
      f.floor = floor;
      f.note = note;
    }

    saveData();
    fillFacilityForm(facilityById(selectedFacilityId));
    renderFacilityList();
    alert('保存しました。');
  }

  function facFacilityDelete() {
    if (!selectedFacilityId || facilityIsNew) return;
    const f = facilityById(selectedFacilityId);
    if (!f) return;
    if (!confirm('設備「' + f.name + '」を削除しますか？')) return;
    facilities = facilities.filter(function(x) { return x.id !== selectedFacilityId; });
    saveData();
    facilityShowListView();
  }

  function initFacilityMasterPage() {
    if (!groups.length || sampleLoadedVer !== SAMPLE_VER) {
      cloneDefaults();
      saveData();
    }
    facMasterSwitchTab(activeTab);
    if (activeTab === 'group') {
      if (groupIsNew || selectedGroupId != null) {
        renderGroupList();
        fillGroupForm(groupIsNew ? null : groupById(selectedGroupId));
        groupShowDetailView();
      } else {
        groupShowListView();
      }
    } else if (facilityIsNew || selectedFacilityId) {
      renderFacilityList();
      fillFacilityForm(facilityIsNew ? null : facilityById(selectedFacilityId));
      facilityShowDetailView();
    } else {
      facilityShowListView();
    }
  }

  loadData();

  global.facMasterSwitchTab = facMasterSwitchTab;
  global.facGroupSelect = facGroupSelect;
  global.facGroupNew = facGroupNew;
  global.facGroupSave = facGroupSave;
  global.facGroupDelete = facGroupDelete;
  global.groupShowListView = groupShowListView;
  global.facFacilitySelect = facFacilitySelect;
  global.facFacilityNew = facFacilityNew;
  global.facFacilitySave = facFacilitySave;
  global.facFacilityDelete = facFacilityDelete;
  global.facilityShowListView = facilityShowListView;
  global.initFacilityMasterPage = initFacilityMasterPage;
  global.ShinkoFacilityMaster = {
    getGroups: function() { return sortedGroups(); },
    getFacilities: getFacilitiesForSchedule,
    getGroupName: groupNameById
  };
})(window);
