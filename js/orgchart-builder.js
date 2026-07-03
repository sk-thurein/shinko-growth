/* Org chart builder — admin / manager / owner (edit) · employee (view only) */
(function(global) {
  'use strict';

  const COLORS = ['#45B035','#2f7a24','#3a9a2c','#10b981','#059669','#84cc16','#22c55e','#64748b'];
  const NODE_W = 190;

  function getNodeWidth(p) {
    if (!p) return NODE_W;
    const k = p.kind || 'person';
    if (k === 'company' || k === 'group') {
      const len = (p.name || '').length;
      return Math.max(NODE_W, Math.min(300, len * 15 + 44));
    }
    return NODE_W;
  }
  const SNAP_THRESHOLD = 16;
  const STORAGE_KEY = 'shinko_orgcharts_v2';
  const DEFAULT_CHART_ID = 'sample-default';
  const DEFAULT_CHART_MIGRATION_KEY = 'shinko_orgcharts_default_migrated';

  /** Same structure as 登録先 (quick-schedule SCHEDULE_ORG) */
  const ORG_COMPANIES = [
    { id: 'holdings', name: '心幸ホールディングス株式会社', depts: ['顧問', '人事総務部', '社長室', '管理会計', '法人営業部', '広報'] },
    { id: 'shinko', name: '心幸株式会社', depts: ['営業部', '経営企画部', '総務部'] },
    { id: 'service', name: '心幸サービス株式会社', depts: ['サービス部', 'カスタマー部'] },
    { id: 'create', name: '心幸クリエイト株式会社', depts: ['開発部', 'デザイン部'] },
    { id: 'support', name: '心幸サポートシステム株式会社', depts: ['システム部', 'サポート部'] },
    { id: 'wellness', name: '心幸ウェルネス株式会社', depts: ['ウェルネス部', '店舗運営部'] }
  ];

  const SAMPLE_STAFF = [
    { name: '山田 太郎', title: '部長', company: 'shinko', dept: '営業部' },
    { name: '佐藤 花子', title: '課長', company: 'shinko', dept: '営業部' },
    { name: '田中 健一', title: '主任', company: 'shinko', dept: '営業部' },
    { name: '高橋 美咲', title: '一般', company: 'shinko', dept: '営業部' },
    { name: '渡辺 誠', title: '一般', company: 'shinko', dept: '営業部' },
    { name: '佐藤 健', title: '課長', company: 'create', dept: '開発部' },
    { name: '鈴木 一郎', title: '主任', company: 'create', dept: '開発部' },
    { name: '伊藤 由紀', title: '課長', company: 'holdings', dept: '人事総務部' }
  ];

  function injectOrgChartStyles() {
    if (document.getElementById('oc-builder-extra-styles')) return;
    const style = document.createElement('style');
    style.id = 'oc-builder-extra-styles';
    style.textContent =
      '.oc-chart-select{padding:6px 10px;border:1px solid #c5cbdc;border-radius:7px;font-size:12px;min-width:220px;max-width:320px;font-family:inherit;background:#fff;color:#374151}' +
      '.oc-header-title-row{display:flex;align-items:center;gap:12px;flex-shrink:0;min-width:0}' +
      '.oc-header-title-row h2{margin:0;white-space:nowrap}' +
      '.oc-header-chart-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
      '.oc-header-mode-row{display:flex;align-items:center;gap:6px;flex-shrink:0}' +
      '.oc-btn.oc-mode-btn{min-width:108px;justify-content:center}' +
      '.oc-btn.oc-mode-btn:not(.active){background:#f3f4f6;border-color:#d1d5db;color:#6b7280}' +
      '.oc-btn.oc-mode-btn:not(.active):hover{background:#e5e7eb;border-color:#9ca3af;color:#374151}' +
      '.oc-btn.oc-mode-btn.active{background:#45B035;border-color:#45B035;color:#fff}' +
      '.oc-form-group select{width:100%;padding:7px 9px;background:#f5f6fa;border:1px solid #dde1ec;border-radius:6px;font-size:12px;box-sizing:border-box;outline:none;font-family:inherit}' +
      '.oc-form-group select:focus{border-color:#45B035}' +
      '.oc-org-node-company{background:#eef2ff;border-color:#93c5fd}' +
      '.oc-org-node-dept{background:#f8fafc;border-style:dashed;border-color:#94a3b8}' +
      '.oc-org-node-group{background:#f0fdf4;border-color:#45B035}' +
      '.oc-org-node-company .oc-node-avatar,.oc-org-node-dept .oc-node-avatar,.oc-org-node-group .oc-node-avatar{font-size:16px}' +
      '.oc-org-node-company .oc-node-name,.oc-org-node-group .oc-node-name{white-space:nowrap}' +
      '.oc-person-kind{font-size:9px;color:#9ca3af;margin-top:2px}' +
      '.oc-sidebar-note{font-size:10px;color:#9ca3af;line-height:1.45;margin:0 0 8px}' +
      '.oc-sidebar-tabs{display:flex;gap:0;border-bottom:2px solid #e5e7eb;margin:0 0 0}' +
      '.oc-sidebar-tab{flex:1;padding:10px 6px;font-size:12px;font-weight:600;color:#6b7280;background:none;border:none;border-bottom:2px solid transparent;margin-bottom:-2px;cursor:pointer;font-family:inherit}' +
      '.oc-sidebar-tab:hover{color:#374151}' +
      '.oc-sidebar-tab.active{color:#45B035;border-bottom-color:#45B035}' +
      '.oc-sidebar-tab-panel{display:none;padding:12px 14px 14px;box-sizing:border-box;flex-shrink:0}' +
      '.oc-sidebar-tab-panel.active{display:block}' +
      '.oc-panel-title{font-size:13px;font-weight:700;color:#1a2a6c;margin:0 0 6px}' +
      '.oc-sidebar-tab-panel .oc-btn.primary.full{width:100%;margin-top:4px;margin-bottom:0}' +
      '.oc-list-head{display:flex;align-items:center;justify-content:space-between;padding:8px 2px 6px;font-size:11px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:.04em;border-top:1px solid #e5e7eb;margin-top:4px}' +
      '.oc-person-actions{display:flex;gap:2px;opacity:1}' +
      '.oc-icon-btn.add{color:#45B035;font-weight:700;font-size:14px}' +
      '.oc-icon-btn.add:hover{background:#dcfce7;color:#166534}' +
      '.oc-icon-btn.add.is-done{opacity:.35;cursor:default;pointer-events:none}' +
      '.oc-person-role.on-chart{color:#45B035}' +
      '.oc-org-divider{font-size:10px;font-weight:700;color:#7b829e;text-transform:uppercase;letter-spacing:.06em;margin:12px 0 8px;padding-top:10px;border-top:1px solid #e5e7eb}' +
      '.oc-modal-save-note{font-size:12px;color:#6b7280;margin:0 0 12px;line-height:1.5}' +
      '.oc-modal-msg{font-size:13px;color:#374151;margin:0 0 16px;line-height:1.55}' +
      '.oc-btn.danger{background:#ef4444;border-color:#ef4444;color:#fff}' +
      '.oc-btn.danger:hover{background:#dc2626;border-color:#dc2626;color:#fff}';
    document.head.appendChild(style);
  }

  function buildShinkoSampleOrg() {
    let id = 1;
    const people = [];
    const links = [];
    const rootId = id++;
    people.push({
      id: rootId, kind: 'group', name: '心幸グループ', title: 'ホールディングス',
      dept: '', company: '', color: '#45B035', x: 0, y: 0
    });

    ORG_COMPANIES.forEach((co, coIdx) => {
      const coColor = COLORS[coIdx % COLORS.length];
      const coId = id++;
      people.push({
        id: coId, kind: 'company', name: co.name, title: '会社',
        dept: '', company: co.name, color: coColor, x: 0, y: 0
      });
      links.push({ from: rootId, to: coId });

      co.depts.forEach((dept, deptIdx) => {
        const deptColor = COLORS[(coIdx + deptIdx + 1) % COLORS.length];
        const deptId = id++;
        people.push({
          id: deptId, kind: 'dept', name: dept, title: co.name,
          dept: dept, company: co.name, color: deptColor, x: 0, y: 0
        });
        links.push({ from: coId, to: deptId });

        SAMPLE_STAFF.filter(s => s.company === co.id && s.dept === dept).forEach(s => {
          const personId = id++;
          people.push({
            id: personId, kind: 'person', name: s.name, title: s.title,
            dept: dept, company: co.name, color: deptColor, x: 0, y: 0
          });
          links.push({ from: deptId, to: personId });
        });
      });
    });

    return { people, links, nextId: id, orgRegistry: buildDefaultOrgRegistry() };
  }

  function buildDefaultOrgRegistry() {
    return ORG_COMPANIES.map(co => ({
      id: co.id,
      name: co.name,
      depts: (co.depts || []).slice()
    }));
  }

  /** Small sample — one company, two depts, few staff (easy to read) */
  function buildCompactSampleOrg() {
    let id = 1;
    const people = [];
    const links = [];
    const coName = '心幸サポートシステム';

    const rootId = id++;
    people.push({
      id: rootId, kind: 'group', name: '心幸グループ', title: 'ホールディングス',
      dept: '', company: '', color: '#45B035', x: 0, y: 0
    });
    const coId = id++;
    people.push({
      id: coId, kind: 'company', name: coName, title: '会社',
      dept: '', company: coName, color: COLORS[1], x: 0, y: 0
    });
    links.push({ from: rootId, to: coId });

    const devId = id++;
    people.push({
      id: devId, kind: 'dept', name: '開発', title: coName,
      dept: '開発', company: coName, color: COLORS[2], x: 0, y: 0
    });
    links.push({ from: coId, to: devId });
    [
      { name: '山田 太郎', title: '部長' },
      { name: '佐藤 花子', title: '課長' },
      { name: '田中 健一', title: '主任' }
    ].forEach(s => {
      const personId = id++;
      people.push({
        id: personId, kind: 'person', name: s.name, title: s.title,
        dept: '開発', company: coName, color: COLORS[2], x: 0, y: 0
      });
      links.push({ from: devId, to: personId });
    });

    const mgmtId = id++;
    people.push({
      id: mgmtId, kind: 'dept', name: '管理', title: coName,
      dept: '管理', company: coName, color: COLORS[3], x: 0, y: 0
    });
    links.push({ from: coId, to: mgmtId });
    const mgmtPersonId = id++;
    people.push({
      id: mgmtPersonId, kind: 'person', name: '高橋 美咲', title: '一般',
      dept: '管理', company: coName, color: COLORS[3], x: 0, y: 0
    });
    links.push({ from: mgmtId, to: mgmtPersonId });

    const orgRegistry = [{
      id: 'support',
      name: coName,
      depts: ['開発', '管理']
    }];

    return { people, links, nextId: id, orgRegistry };
  }

  function chartEntry(id, name, data) {
    return {
      id: id,
      name: name,
      updatedAt: new Date().toISOString(),
      people: data.people,
      links: data.links,
      nextId: data.nextId,
      orgRegistry: data.orgRegistry
    };
  }

  function preferredActiveChartId(lib) {
    if (lib.charts.some(c => c.id === DEFAULT_CHART_ID)) return DEFAULT_CHART_ID;
    return lib.charts[0] ? lib.charts[0].id : null;
  }

  function buildDefaultLibrary() {
    const compact = buildCompactSampleOrg();
    const full = buildShinkoSampleOrg();
    return {
      activeId: DEFAULT_CHART_ID,
      charts: [
        chartEntry('sample-compact', 'サンプル組織図（コンパクト）', compact),
        chartEntry('sample-default', 'サンプル組織図（全社・部署別）', full)
      ]
    };
  }

  function ensureBuiltInSamples(lib) {
    if (!lib || !Array.isArray(lib.charts)) lib = buildDefaultLibrary();
    let changed = false;
    const compact = buildCompactSampleOrg();
    const compactEntry = chartEntry('sample-compact', 'サンプル組織図（コンパクト）', compact);
    const compactIdx = lib.charts.findIndex(c => c.id === 'sample-compact');
    if (compactIdx >= 0) {
      lib.charts[compactIdx] = compactEntry;
      changed = true;
    } else {
      lib.charts.unshift(compactEntry);
      changed = true;
    }
    if (!lib.charts.some(c => c.id === 'sample-default')) {
      const full = buildShinkoSampleOrg();
      lib.charts.push(chartEntry('sample-default', 'サンプル組織図（全社・部署別）', full));
      changed = true;
    }
    if (!lib.activeId || !lib.charts.some(c => c.id === lib.activeId)) {
      lib.activeId = preferredActiveChartId(lib);
      changed = true;
    } else if (!localStorage.getItem(DEFAULT_CHART_MIGRATION_KEY) && lib.activeId === 'sample-compact') {
      lib.activeId = DEFAULT_CHART_ID;
      changed = true;
      localStorage.setItem(DEFAULT_CHART_MIGRATION_KEY, '1');
    }
    if (changed) saveChartLibrary(lib);
    return lib;
  }

  function loadChartLibrary() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.charts) && parsed.charts.length) {
          return ensureBuiltInSamples(parsed);
        }
      }
    } catch (e) { /* ignore */ }
    const lib = buildDefaultLibrary();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lib));
    return lib;
  }

  function saveChartLibrary(lib) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lib));
  }

  function initOrgChartBuilder(root, options) {
    if (!root) return;
    injectOrgChartStyles();
    const opts = options || {};
    const readOnly = opts.readOnly === true || root.dataset.ocReadonly === '1';
    if (root.dataset.ocReady === '1') {
      if (root._ocRelayout) root._ocRelayout();
      if (root._ocRefreshChartSelect) root._ocRefreshChartSelect();
      if (root._ocRefreshRegistry) root._ocRefreshRegistry();
      return;
    }
    root.dataset.ocReady = '1';
    if (readOnly) root.classList.add('oc-readonly');

    let people = [], links = [], nextId = 1;
    let orgRegistry = [], nextRegistryId = 100;
    let activeChartId = null;
    let sidebarTab = 'person';
    let selectedPerson = null, editingId = null;
    let selectedColor = COLORS[0], editSelectedColor = COLORS[0];
    let coSelectedColor = COLORS[1], deptSelectedColor = COLORS[2];
    let linkMode = false, linkFrom = null;
    let lineEditMode = false;
    let saveNameMode = null;
    let draggingHandle = null;
    let zoom = 1, panX = 0, panY = 0;
    let isPanning = false, dragging = null, dragOffset = { x: 0, y: 0 };

    const $ = sel => root.querySelector(sel);
    const canvas = $('#oc-canvas');
    const container = $('#oc-chart-container');
    const svg = $('#oc-lines');

    function nodeKind(p) {
      return p.kind || 'person';
    }
    function isPersonNode(p) {
      return nodeKind(p) === 'person';
    }
    function initials(name) {
      return [...(name || '')][0] || '?';
    }
    function nodeAvatar(p) {
      const k = nodeKind(p);
      if (k === 'dept') return '🏬';
      if (k === 'company') return '🏢';
      if (k === 'group') return '★';
      return initials(p.name);
    }
    function kindLabel(p) {
      const k = nodeKind(p);
      if (k === 'dept') return '部署';
      if (k === 'company') return '会社';
      if (k === 'group') return 'グループ';
      return p.title || '社員';
    }
    function getNodeHeight(p) {
      const k = nodeKind(p);
      if (k === 'group' || k === 'company') return 98;
      if (k === 'dept') return 112;
      return p.dept ? 118 : 105;
    }

    function computeBusY(fy, childTops, storedMidY) {
      const minTop = Math.min.apply(null, childTops);
      const minStem = 14;
      const minBus = fy + minStem;
      const maxBus = minTop - minStem;
      if (maxBus <= minBus) return fy + minStem;
      const ideal = fy + Math.max(minStem, (minTop - fy) * 0.5);
      if (storedMidY != null && storedMidY >= minBus && storedMidY <= maxBus) return storedMidY;
      return Math.min(maxBus, Math.max(minBus, ideal));
    }
    function getEffectiveMidY(link) {
      return link._snapY !== undefined ? link._snapY : link.midY;
    }
    function applySnap(draggedIdx) {
      const dragged = links[draggedIdx];
      let best = null, bestDist = SNAP_THRESHOLD;
      links.forEach((l, i) => {
        if (i === draggedIdx) return;
        const dist = Math.abs(dragged.midY - getEffectiveMidY(l));
        if (dist < bestDist) { bestDist = dist; best = { idx: i, y: getEffectiveMidY(l) }; }
      });
      if (best) { dragged._snapY = best.y; dragged._snappedTo = best.idx; }
      else { delete dragged._snapY; delete dragged._snappedTo; }
    }
    function getChartBounds() {
      if (!people.length) return null;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      people.forEach(p => {
        const h = getNodeHeight(p);
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x + getNodeWidth(p));
        maxY = Math.max(maxY, p.y + h);
      });
      return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
    }
    function fitChartToView(padding) {
      const pad = padding == null ? 32 : padding;
      const bounds = getChartBounds();
      if (!bounds || !canvas) return;
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (cw < 20 || ch < 20) return;
      if (bounds.width < 1 || bounds.height < 1) return;
      const scaleX = (cw - pad * 2) / bounds.width;
      const scaleY = (ch - pad * 2) / bounds.height;
      /* Prefer readable zoom: fit width when chart is tall, cap at 100%, floor at 55% */
      if (scaleY < scaleX * 0.85) {
        zoom = Math.min(1, Math.max(0.55, scaleX));
        panX = cw / 2 - (bounds.minX + bounds.width / 2) * zoom;
        panY = pad - bounds.minY * zoom;
      } else {
        zoom = Math.min(1, Math.max(0.55, Math.min(scaleX, scaleY)));
        panX = cw / 2 - (bounds.minX + bounds.width / 2) * zoom;
        panY = ch / 2 - (bounds.minY + bounds.height / 2) * zoom;
      }
      applyTransform();
      updateStats();
    }
    function canvasReady() {
      return canvas && canvas.clientWidth >= 80 && canvas.clientHeight >= 80 &&
        canvas.offsetParent !== null;
    }
    function runWhenCanvasReady(fn, tries) {
      const n = tries || 0;
      if (canvasReady()) {
        requestAnimationFrame(() => requestAnimationFrame(fn));
        return;
      }
      if (n >= 40) { fn(); return; }
      requestAnimationFrame(() => runWhenCanvasReady(fn, n + 1));
    }
    function applyTransform() {
      container.style.transform = 'translate(' + panX + 'px,' + panY + 'px) scale(' + zoom + ')';
      const z = $('#oc-stat-zoom');
      if (z) z.textContent = Math.round(zoom * 100) + '%';
    }
    function updateStats() {
      const personCount = people.filter(isPersonNode).length;
      const sp = $('#oc-stat-people');
      const sl = $('#oc-stat-links');
      if (sp) sp.textContent = personCount;
      if (sl) sl.textContent = links.length;
      const pc = $('#oc-people-count');
      if (pc) pc.textContent = personCount;
    }
    function buildColorPicker(id, onSelect, initial) {
      const el = $(id);
      if (!el) return;
      el.innerHTML = '';
      COLORS.forEach(c => {
        const d = document.createElement('div');
        d.className = 'oc-color-dot' + (c === initial ? ' selected' : '');
        d.style.background = c;
        d.addEventListener('click', () => {
          el.querySelectorAll('.oc-color-dot').forEach(x => x.classList.remove('selected'));
          d.classList.add('selected');
          onSelect(c);
        });
        el.appendChild(d);
      });
    }
    function populateCompanySelect(selectEl, selectedId) {
      if (!selectEl) return;
      if (!orgRegistry.length) {
        selectEl.innerHTML = '<option value="">（会社を登録してください）</option>';
        return;
      }
      selectEl.innerHTML = orgRegistry.map(co =>
        '<option value="' + co.id + '">' + co.name + '</option>'
      ).join('');
      if (selectedId && orgRegistry.some(c => c.id === selectedId)) selectEl.value = selectedId;
      else if (orgRegistry.length) selectEl.value = orgRegistry[0].id;
    }
    function populateDeptSelect(selectEl, companyId, selectedDept) {
      if (!selectEl) return;
      const co = orgRegistry.find(c => c.id === companyId) || orgRegistry[0];
      if (!co || !(co.depts || []).length) {
        selectEl.innerHTML = '<option value="">（部署を登録してください）</option>';
        return;
      }
      selectEl.innerHTML = co.depts.map(dept =>
        '<option value="' + dept + '">' + dept + '</option>'
      ).join('');
      if (selectedDept && (co.depts || []).includes(selectedDept)) selectEl.value = selectedDept;
    }
    function refreshRegistrySelects() {
      populateCompanySelect($('#oc-input-company'), $('#oc-input-company')?.value);
      populateDeptSelect($('#oc-input-dept'), $('#oc-input-company')?.value);
      populateCompanySelect($('#oc-input-dept-co'), $('#oc-input-dept-co')?.value);
    }
    function initDeptPickers() {
      const coSel = $('#oc-input-company');
      const deptSel = $('#oc-input-dept');
      const editCoSel = $('#oc-edit-company');
      const editDeptSel = $('#oc-edit-dept');
      const deptCoSel = $('#oc-input-dept-co');
      refreshRegistrySelects();
      if (coSel && deptSel) {
        coSel.addEventListener('change', () => populateDeptSelect(deptSel, coSel.value));
      }
      if (editCoSel && editDeptSel) {
        editCoSel.addEventListener('change', () => populateDeptSelect(editDeptSel, editCoSel.value));
      }
      if (deptCoSel) deptCoSel.addEventListener('change', () => {});
    }
    function getSelectedCompanyName(selectEl) {
      if (!selectEl) return '';
      const co = orgRegistry.find(c => c.id === selectEl.value);
      return co ? co.name : '';
    }
    function getCompanyById(id) {
      return orgRegistry.find(c => c.id === id);
    }
    function switchSidebarTab(tab) {
      sidebarTab = tab;
      root.querySelectorAll('.oc-sidebar-tab').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-oc-tab') === tab);
      });
      ['person', 'company', 'dept'].forEach(t => {
        const panel = $('#oc-panel-' + t);
        if (panel) panel.classList.toggle('active', tab === t);
      });
      renderSidebar();
      updateOrgCount();
    }
    function updateOrgCount() {
      const oc = $('#oc-org-count');
      let deptTotal = 0;
      orgRegistry.forEach(co => { deptTotal += (co.depts || []).length; });
      if (oc) oc.textContent = orgRegistry.length + '社 · ' + deptTotal + '部署';
    }
    function renderRegistryList() {
      updateOrgCount();
    }
    function deleteCompanyFromRegistry(coId) {
      const co = getCompanyById(coId);
      if (!co) return;
      openConfirmModal({
        title: '会社を削除',
        message: '「' + co.name + '」と登録済み部署を削除します。よろしいですか？',
        okLabel: '削除',
        danger: true,
        onConfirm: () => {
          const coName = co.name;
          orgRegistry = orgRegistry.filter(c => c.id !== coId);
          people = people.filter(p => {
            if (nodeKind(p) === 'company' && p.name === coName) return false;
            if (nodeKind(p) === 'dept' && p.company === coName) return false;
            if (nodeKind(p) === 'person' && p.company === coName) return false;
            return true;
          });
          links = links.filter(l => people.some(p => p.id === l.from) && people.some(p => p.id === l.to));
          refreshRegistrySelects();
          renderAll();
        }
      });
    }
    function deleteDeptFromRegistry(coId, deptName) {
      const co = getCompanyById(coId);
      if (!co) return;
      openConfirmModal({
        title: '部署を削除',
        message: '部署「' + deptName + '」を削除します。よろしいですか？',
        okLabel: '削除',
        danger: true,
        onConfirm: () => {
          co.depts = (co.depts || []).filter(d => d !== deptName);
          people = people.filter(p => {
            if (nodeKind(p) === 'dept' && p.name === deptName && p.company === co.name) return false;
            if (nodeKind(p) === 'person' && p.dept === deptName && p.company === co.name) return false;
            return true;
          });
          links = links.filter(l => people.some(p => p.id === l.from) && people.some(p => p.id === l.to));
          refreshRegistrySelects();
          renderAll();
        }
      });
    }
    function registerCompany() {
      const name = ($('#oc-input-co-name')?.value || '').trim();
      if (!name) { $('#oc-input-co-name')?.focus(); return; }
      if (orgRegistry.some(c => c.name === name)) {
        alert('同じ会社名が既に登録されています。');
        return;
      }
      const id = 'reg-co-' + (nextRegistryId++);
      orgRegistry.push({ id: id, name: name, depts: [] });
      $('#oc-input-co-name').value = '';
      refreshRegistrySelects();
      renderSidebar();
      updateOrgCount();
    }
    function registerDept() {
      const coSel = $('#oc-input-dept-co');
      const deptName = ($('#oc-input-dept-name')?.value || '').trim();
      const co = coSel ? getCompanyById(coSel.value) : null;
      if (!co) { alert('会社を選択してください。'); return; }
      if (!deptName) { $('#oc-input-dept-name')?.focus(); return; }
      if ((co.depts || []).includes(deptName)) {
        alert('同じ部署名が既に登録されています。');
        return;
      }
      if (!co.depts) co.depts = [];
      co.depts.push(deptName);
      $('#oc-input-dept-name').value = '';
      refreshRegistrySelects();
      renderSidebar();
      updateOrgCount();
    }
    function findGroupRoot() {
      return people.find(p => nodeKind(p) === 'group') || null;
    }
    function findCompanyNode(companyName) {
      return people.find(p => nodeKind(p) === 'company' && p.name === companyName);
    }
    function findDeptNode(companyName, deptName) {
      return people.find(p => nodeKind(p) === 'dept' && p.name === deptName && p.company === companyName);
    }
    function addCompanyNodeToChart(coOrId) {
      const co = typeof coOrId === 'string' ? getCompanyById(coOrId) : coOrId;
      if (!co) { alert('会社を選択してください。'); return; }
      if (findCompanyNode(co.name)) {
        alert('この会社は既に組織図に追加されています。');
        return;
      }
      const cx = (canvas.clientWidth / 2 - panX) / zoom - NODE_W / 2;
      const cy = (canvas.clientHeight / 2 - panY) / zoom - 60;
      const node = {
        id: nextId++, kind: 'company', name: co.name, title: '会社',
        dept: '', company: co.name, color: coSelectedColor, x: cx, y: cy
      };
      people.push(node);
      const root = findGroupRoot();
      if (root && !links.some(l => l.from === root.id && l.to === node.id)) {
        links.push({ from: root.id, to: node.id });
      }
      renderAll();
    }
    function addDeptNodeToChart(coOrId, deptNameArg) {
      const co = typeof coOrId === 'string' ? getCompanyById(coOrId) : coOrId;
      const deptSel = $('#oc-add-dept-select');
      const deptName = deptNameArg || (deptSel ? deptSel.value : '');
      if (!co || !deptName) { alert('会社と部署を選択してください。'); return; }
      const parent = findCompanyNode(co.name);
      if (!parent) {
        alert('先に会社を組織図に追加してください（一覧の＋）。');
        return;
      }
      if (findDeptNode(co.name, deptName)) {
        alert('この部署は既に組織図に追加されています。');
        return;
      }
      const cx = parent.x;
      const cy = parent.y + getNodeHeight(parent) + 40;
      const node = {
        id: nextId++, kind: 'dept', name: deptName, title: co.name,
        dept: deptName, company: co.name, color: deptSelectedColor, x: cx, y: cy
      };
      people.push(node);
      links.push({ from: parent.id, to: node.id });
      renderAll();
    }
    function refreshChartSelect() {
      const sel = $('#oc-chart-select');
      if (!sel) return;
      const lib = loadChartLibrary();
      sel.innerHTML = lib.charts.map(c =>
        '<option value="' + c.id + '">' + c.name + '</option>'
      ).join('');
      sel.value = activeChartId || lib.activeId || preferredActiveChartId(lib);
    }
    function applyChartData(chart) {
      people = (chart.people || []).map(p => ({ ...p }));
      links = (chart.links || []).map(l => ({ ...l }));
      nextId = chart.nextId || (people.reduce((m, p) => Math.max(m, p.id), 0) + 1);
      orgRegistry = (chart.orgRegistry && chart.orgRegistry.length)
        ? chart.orgRegistry.map(c => ({ id: c.id, name: c.name, depts: (c.depts || []).slice() }))
        : buildDefaultOrgRegistry();
      nextRegistryId = chart.nextRegistryId || (orgRegistry.reduce((m, c) => {
        const n = parseInt(String(c.id).replace(/\D/g, ''), 10);
        return isNaN(n) ? m : Math.max(m, n);
      }, 100) + 1);
      activeChartId = chart.id;
      selectedPerson = null;
      setLinkMode(false);
      setLineEditMode(false);
      refreshRegistrySelects();
      renderRegistryList();
      runWhenCanvasReady(() => autoLayout(true));
    }
    function loadChartById(id) {
      const lib = loadChartLibrary();
      const chart = lib.charts.find(c => c.id === id);
      if (!chart) return;
      lib.activeId = id;
      saveChartLibrary(lib);
      applyChartData(chart);
    }
    function snapshotCurrentChart() {
      return {
        people: people.map(p => ({ ...p })),
        links: links.map(l => {
          const copy = { ...l };
          delete copy._snapY;
          delete copy._snappedTo;
          return copy;
        }),
        nextId: nextId,
        orgRegistry: orgRegistry.map(c => ({ id: c.id, name: c.name, depts: (c.depts || []).slice() })),
        nextRegistryId: nextRegistryId
      };
    }
    function suggestCopyName(baseName) {
      const lib = loadChartLibrary();
      let candidate = (baseName || '新しい組織図') + ' のコピー';
      let n = 2;
      while (lib.charts.some(c => c.name === candidate)) {
        candidate = (baseName || '新しい組織図') + ' のコピー (' + n + ')';
        n++;
      }
      return candidate;
    }

    function ensureSaveNameModal() {
      if ($('#oc-modal-save-name')) return;
      const overlay = document.createElement('div');
      overlay.className = 'oc-modal-overlay';
      overlay.id = 'oc-modal-save-name';
      overlay.innerHTML =
        '<div class="oc-modal">' +
          '<h3 id="oc-modal-save-title">組織図を保存</h3>' +
          '<p class="oc-modal-save-note" id="oc-modal-save-note">組織図の名称を入力してください</p>' +
          '<div class="oc-form-group"><label for="oc-save-name-input">名称</label>' +
          '<input type="text" id="oc-save-name-input" placeholder="例：2026年度 組織図" autocomplete="off"></div>' +
          '<div class="oc-modal-actions">' +
            '<button type="button" class="oc-btn" id="oc-btn-save-name-cancel">キャンセル</button>' +
            '<button type="button" class="oc-btn primary" id="oc-btn-save-name-ok">保存</button>' +
          '</div>' +
        '</div>';
      root.appendChild(overlay);
    }

    function openSaveNameModal(mode) {
      ensureSaveNameModal();
      saveNameMode = mode;
      const lib = loadChartLibrary();
      const existing = lib.charts.find(c => c.id === activeChartId);
      const baseName = existing ? existing.name : '新しい組織図';
      const titleEl = $('#oc-modal-save-title');
      const noteEl = $('#oc-modal-save-note');
      const inputEl = $('#oc-save-name-input');
      const okBtn = $('#oc-btn-save-name-ok');
      if (mode === 'copy') {
        if (titleEl) titleEl.textContent = '組織図をコピー';
        if (noteEl) noteEl.textContent = 'コピー先の名称を入力してください。保存すると新しい組織図として追加されます。';
        if (okBtn) okBtn.textContent = '保存';
        if (inputEl) inputEl.value = suggestCopyName(baseName);
      } else {
        if (titleEl) titleEl.textContent = '組織図を保存';
        if (noteEl) noteEl.textContent = '組織図の名称を入力してください';
        if (okBtn) okBtn.textContent = '保存';
        if (inputEl) inputEl.value = baseName;
      }
      $('#oc-modal-save-name').classList.add('open');
      if (inputEl) {
        inputEl.focus();
        inputEl.select();
      }
    }

    function closeSaveNameModal() {
      const modal = $('#oc-modal-save-name');
      if (modal) modal.classList.remove('open');
      saveNameMode = null;
    }

    let inputModalCallback = null;
    let confirmModalCallback = null;

    function ensureInputModal() {
      if ($('#oc-modal-input')) return;
      const overlay = document.createElement('div');
      overlay.className = 'oc-modal-overlay';
      overlay.id = 'oc-modal-input';
      overlay.innerHTML =
        '<div class="oc-modal">' +
          '<h3 id="oc-modal-input-title">入力</h3>' +
          '<div class="oc-form-group"><label for="oc-modal-input-field" id="oc-modal-input-label">名称</label>' +
          '<input type="text" id="oc-modal-input-field" autocomplete="off"></div>' +
          '<div class="oc-modal-actions">' +
            '<button type="button" class="oc-btn" id="oc-btn-input-cancel">キャンセル</button>' +
            '<button type="button" class="oc-btn primary" id="oc-btn-input-ok">OK</button>' +
          '</div>' +
        '</div>';
      root.appendChild(overlay);
    }

    function openInputModal(opts) {
      ensureInputModal();
      inputModalCallback = opts.onSubmit || null;
      const titleEl = $('#oc-modal-input-title');
      const labelEl = $('#oc-modal-input-label');
      const inputEl = $('#oc-modal-input-field');
      const okBtn = $('#oc-btn-input-ok');
      if (titleEl) titleEl.textContent = opts.title || '入力';
      if (labelEl) labelEl.textContent = opts.label || '名称';
      if (inputEl) {
        inputEl.value = opts.value || '';
        inputEl.placeholder = opts.placeholder || '';
      }
      if (okBtn) okBtn.textContent = opts.okLabel || 'OK';
      $('#oc-modal-input').classList.add('open');
      if (inputEl) {
        inputEl.focus();
        inputEl.select();
      }
    }

    function closeInputModal() {
      const modal = $('#oc-modal-input');
      if (modal) modal.classList.remove('open');
      inputModalCallback = null;
    }

    function commitInputModal() {
      const inputEl = $('#oc-modal-input-field');
      const val = (inputEl?.value || '').trim();
      if (!val) { inputEl?.focus(); return; }
      const cb = inputModalCallback;
      closeInputModal();
      if (cb) cb(val);
    }

    function ensureConfirmModal() {
      if ($('#oc-modal-confirm')) return;
      const overlay = document.createElement('div');
      overlay.className = 'oc-modal-overlay';
      overlay.id = 'oc-modal-confirm';
      overlay.innerHTML =
        '<div class="oc-modal">' +
          '<h3 id="oc-modal-confirm-title">確認</h3>' +
          '<p class="oc-modal-msg" id="oc-modal-confirm-msg"></p>' +
          '<div class="oc-modal-actions">' +
            '<button type="button" class="oc-btn" id="oc-btn-confirm-cancel">キャンセル</button>' +
            '<button type="button" class="oc-btn primary" id="oc-btn-confirm-ok">OK</button>' +
          '</div>' +
        '</div>';
      root.appendChild(overlay);
    }

    function openConfirmModal(opts) {
      ensureConfirmModal();
      confirmModalCallback = opts.onConfirm || null;
      const titleEl = $('#oc-modal-confirm-title');
      const msgEl = $('#oc-modal-confirm-msg');
      const okBtn = $('#oc-btn-confirm-ok');
      if (titleEl) titleEl.textContent = opts.title || '確認';
      if (msgEl) msgEl.textContent = opts.message || '';
      if (okBtn) {
        okBtn.textContent = opts.okLabel || 'OK';
        okBtn.classList.toggle('danger', opts.danger === true);
        okBtn.classList.toggle('primary', opts.danger !== true);
      }
      $('#oc-modal-confirm').classList.add('open');
    }

    function closeConfirmModal() {
      const modal = $('#oc-modal-confirm');
      if (modal) modal.classList.remove('open');
      confirmModalCallback = null;
    }

    function commitConfirmModal() {
      const cb = confirmModalCallback;
      closeConfirmModal();
      if (cb) cb();
    }

    function commitSaveName() {
      const inputEl = $('#oc-save-name-input');
      const name = (inputEl?.value || '').trim();
      if (!name) {
        inputEl?.focus();
        return;
      }
      const mode = saveNameMode;
      closeSaveNameModal();
      if (mode === 'copy') persistChartCopy(name);
      else persistChartSave(name);
    }

    function persistChartSave(name) {
      const lib = loadChartLibrary();
      const data = snapshotCurrentChart();
      data.updatedAt = new Date().toISOString();
      const existing = lib.charts.find(c => c.id === activeChartId);
      if (existing) {
        existing.name = name;
        Object.assign(existing, data);
      } else {
        activeChartId = 'oc-' + Date.now();
        lib.charts.push({ id: activeChartId, name: name, ...data });
      }
      lib.activeId = activeChartId;
      saveChartLibrary(lib);
      refreshChartSelect();
    }

    function persistChartCopy(name) {
      const lib = loadChartLibrary();
      const data = snapshotCurrentChart();
      data.updatedAt = new Date().toISOString();
      const newId = 'oc-' + Date.now();
      lib.charts.push({ id: newId, name: name, ...data });
      lib.activeId = newId;
      activeChartId = newId;
      saveChartLibrary(lib);
      refreshChartSelect();
      const chart = lib.charts.find(c => c.id === newId);
      if (chart) applyChartData(chart);
    }

    function saveCurrentChart() {
      openSaveNameModal('save');
    }

    function copyCurrentChart() {
      openSaveNameModal('copy');
    }
    function createNewChart() {
      openConfirmModal({
        title: '新しい組織図',
        message: '新しい組織図を作成します。現在の内容は保存されていない場合、失われます。よろしいですか？',
        okLabel: '作成',
        onConfirm: () => {
          activeChartId = null;
          people = [];
          links = [];
          nextId = 1;
          orgRegistry = [];
          nextRegistryId = 100;
          selectedPerson = null;
          refreshRegistrySelects();
          renderRegistryList();
          renderAll();
          applyTransform();
        }
      });
    }
    function deleteCurrentChart() {
      const lib = loadChartLibrary();
      if (lib.charts.length <= 1) {
        alert('最後の1件は削除できません。');
        return;
      }
      const chart = lib.charts.find(c => c.id === activeChartId);
      if (!chart) return;
      openConfirmModal({
        title: '組織図を削除',
        message: '「' + chart.name + '」を削除します。よろしいですか？',
        okLabel: '削除',
        danger: true,
        onConfirm: () => {
          lib.charts = lib.charts.filter(c => c.id !== activeChartId);
          lib.activeId = lib.charts[0].id;
          saveChartLibrary(lib);
          applyChartData(lib.charts[0]);
          refreshChartSelect();
        }
      });
    }
    function renderSidebar() {
      const list = $('#oc-people-list');
      if (!list) return;
      list.innerHTML = '';
      updateOrgCount();

      if (sidebarTab === 'company') {
        if (!orgRegistry.length) {
          list.innerHTML = '<div class="oc-empty-people">会社が未登録です</div>';
          return;
        }
        orgRegistry.forEach(co => {
          const deptCount = (co.depts || []).length;
          const sub = deptCount ? deptCount + '部署' : '部署なし';
          const item = document.createElement('div');
          item.className = 'oc-person-item';
          item.innerHTML =
            '<div class="oc-person-avatar" style="background:#3955e2">🏢</div>' +
            '<div class="oc-person-info"><div class="oc-person-name">' + co.name + '</div><div class="oc-person-role">' + sub + '</div></div>' +
            (readOnly ? '' :
              '<div class="oc-person-actions">' +
              '<button type="button" class="oc-icon-btn" title="名前変更">✎</button>' +
              '<button type="button" class="oc-icon-btn del" title="削除">✕</button></div>');
          if (!readOnly) {
            item.querySelector('[title="名前変更"]').addEventListener('click', e => {
              e.stopPropagation();
              openInputModal({
                title: '会社名を変更',
                label: '会社名',
                value: co.name,
                okLabel: 'OK',
                onSubmit: next => {
                  if (next === co.name) return;
                  if (orgRegistry.some(c => c.id !== co.id && c.name === next)) {
                    alert('同じ会社名が既に登録されています。');
                    return;
                  }
                  co.name = next;
                  refreshRegistrySelects();
                  renderSidebar();
                }
              });
            });
            item.querySelector('.oc-icon-btn.del').addEventListener('click', e => { e.stopPropagation(); deleteCompanyFromRegistry(co.id); });
          }
          list.appendChild(item);
        });
        return;
      }

      if (sidebarTab === 'dept') {
        const deptRows = [];
        orgRegistry.forEach(co => {
          (co.depts || []).forEach(dept => deptRows.push({ co: co, dept: dept }));
        });
        if (!deptRows.length) {
          list.innerHTML = '<div class="oc-empty-people">部署が未登録です</div>';
          return;
        }
        deptRows.forEach(row => {
          const item = document.createElement('div');
          item.className = 'oc-person-item';
          item.innerHTML =
            '<div class="oc-person-avatar" style="background:#64748b">🏬</div>' +
            '<div class="oc-person-info"><div class="oc-person-name">' + row.dept + '</div><div class="oc-person-role">' + row.co.name + '</div></div>' +
            (readOnly ? '' :
              '<div class="oc-person-actions">' +
              '<button type="button" class="oc-icon-btn" title="名前変更">✎</button>' +
              '<button type="button" class="oc-icon-btn del" title="削除">✕</button></div>');
          if (!readOnly) {
            item.querySelector('[title="名前変更"]').addEventListener('click', e => {
              e.stopPropagation();
              openInputModal({
                title: '部署名を変更',
                label: '部署名',
                value: row.dept,
                okLabel: 'OK',
                onSubmit: next => {
                  if (next === row.dept) return;
                  if ((row.co.depts || []).includes(next)) {
                    alert('同じ部署名が既に登録されています。');
                    return;
                  }
                  row.co.depts = row.co.depts.map(d => d === row.dept ? next : d);
                  refreshRegistrySelects();
                  renderSidebar();
                }
              });
            });
            item.querySelector('.oc-icon-btn.del').addEventListener('click', e => { e.stopPropagation(); deleteDeptFromRegistry(row.co.id, row.dept); });
          }
          list.appendChild(item);
        });
        return;
      }

      const filtered = people.filter(p => nodeKind(p) === 'person');
      if (!filtered.length) {
        list.innerHTML = '<div class="oc-empty-people">社員が登録されていません</div>';
        return;
      }
      filtered.forEach(p => {
        const item = document.createElement('div');
        item.className = 'oc-person-item' + (selectedPerson === p.id ? ' selected' : '');
        const sub = kindLabel(p) + (p.dept ? ' · ' + p.dept : '');
        if (readOnly) {
          item.innerHTML =
            '<input type="checkbox" class="oc-person-check" onclick="event.stopPropagation()">' +
            '<div class="oc-person-avatar" style="background:' + p.color + '">' + nodeAvatar(p) + '</div>' +
            '<div class="oc-person-info"><div class="oc-person-name">' + p.name + '</div><div class="oc-person-role">' + sub + '</div></div>';
          item.addEventListener('click', () => focusPerson(p.id));
        } else {
          item.innerHTML =
            '<input type="checkbox" class="oc-person-check" onclick="event.stopPropagation()">' +
            '<div class="oc-person-avatar" style="background:' + p.color + '">' + nodeAvatar(p) + '</div>' +
            '<div class="oc-person-info"><div class="oc-person-name">' + p.name + '</div><div class="oc-person-role">' + sub + '</div></div>' +
            '<div class="oc-person-actions">' +
            '<button type="button" class="oc-icon-btn" data-edit="' + p.id + '" title="編集">✎</button>' +
            '<button type="button" class="oc-icon-btn del" data-del="' + p.id + '" title="削除">✕</button></div>';
          item.querySelector('[data-edit]').addEventListener('click', e => { e.stopPropagation(); openEdit(p.id); });
          item.querySelector('[data-del]').addEventListener('click', e => { e.stopPropagation(); deletePerson(p.id); });
          item.addEventListener('click', () => focusPerson(p.id));
        }
        list.appendChild(item);
      });
    }
    function renderNodes() {
      root.querySelectorAll('.oc-org-node').forEach(n => n.remove());
      people.forEach(p => {
        const node = document.createElement('div');
        const k = nodeKind(p);
        node.className = 'oc-org-node' +
          (selectedPerson === p.id ? ' selected' : '') +
          (k === 'company' ? ' oc-org-node-company' : '') +
          (k === 'dept' ? ' oc-org-node-dept' : '') +
          (k === 'group' ? ' oc-org-node-group' : '');
        node.id = 'oc-node-' + p.id;
        node.style.left = p.x + 'px';
        node.style.top = p.y + 'px';
        node.style.width = getNodeWidth(p) + 'px';
        const deptBadge = p.dept
          ? '<div class="oc-node-dept" style="background:' + p.color + '22;color:' + p.color + '">' + p.dept + '</div>'
          : (p.company && k === 'person'
            ? '<div class="oc-node-dept" style="background:' + p.color + '22;color:' + p.color + '">' + p.company + '</div>'
            : '');
        node.innerHTML =
          '<div class="oc-node-avatar" style="background:' + p.color + '">' + nodeAvatar(p) + '</div>' +
          '<div class="oc-node-name">' + p.name + '</div>' +
          '<div class="oc-node-title">' + (k === 'person' ? p.title : kindLabel(p)) + '</div>' +
          deptBadge;
        if (!readOnly) {
          node.addEventListener('mousedown', e => {
            if (linkMode) { handleLinkClick(p.id); return; }
            if (e.button !== 0) return;
            dragging = p.id;
            const cRect = container.getBoundingClientRect();
            dragOffset.x = (e.clientX - cRect.left) / zoom - p.x;
            dragOffset.y = (e.clientY - cRect.top) / zoom - p.y;
            selectedPerson = p.id;
            renderSidebar();
            root.querySelectorAll('.oc-org-node').forEach(n => n.classList.remove('selected'));
            node.classList.add('selected');
            e.preventDefault();
          });
        }
        container.appendChild(node);
      });
    }
    function linkEndpoints(fromP, toP) {
      const fromH = getNodeHeight(fromP);
      const fromW = getNodeWidth(fromP);
      const toW = getNodeWidth(toP);
      return {
        fx: fromP.x + fromW / 2,
        fy: fromP.y + fromH,
        tx: toP.x + toW / 2,
        ty: toP.y
      };
    }

    function siblingLinks(fromId) {
      return links
        .map((link, idx) => ({ link, idx }))
        .filter(item => item.link.from === fromId);
    }

    function syncSiblingMidY(items, busY) {
      items.forEach(item => { item.link.midY = busY; });
    }

    function appendLinkPath(d, style, onClick) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      path.setAttribute('stroke', style.strokeColor);
      path.setAttribute('stroke-width', style.strokeW);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(path);
      if (!readOnly && onClick) {
        const hit = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        hit.setAttribute('d', d);
        hit.setAttribute('stroke', 'transparent');
        hit.setAttribute('stroke-width', '14');
        hit.setAttribute('fill', 'none');
        hit.style.pointerEvents = 'stroke';
        hit.addEventListener('click', onClick);
        svg.appendChild(hit);
      }
      return path;
    }

    function linkStrokeStyle(link) {
      const isSnapped = link._snapY !== undefined;
      return {
        strokeColor: readOnly ? '#9ca3c0' : (isSnapped ? '#10b981' : '#9ca3c0'),
        strokeW: readOnly ? '1.8' : (isSnapped ? '3' : (lineEditMode ? '2.5' : '1.8'))
      };
    }

    function deleteLink(link) {
      if (lineEditMode) return;
      openConfirmModal({
        title: 'リンクを削除',
        message: 'このリンクを削除しますか？',
        okLabel: '削除',
        danger: true,
        onConfirm: () => {
          links = links.filter(l => !(l.from === link.from && l.to === link.to));
          renderLinks();
          updateStats();
        }
      });
    }

    function renderSingleLink(item) {
      const fromP = people.find(p => p.id === item.link.from);
      const toP = people.find(p => p.id === item.link.to);
      if (!fromP || !toP) return;
      const ep = linkEndpoints(fromP, toP);
      const style = linkStrokeStyle(item.link);
      const defaultMidY = computeBusY(ep.fy, [ep.ty], item.link.midY);
      if (item.link.midY === undefined) item.link.midY = defaultMidY;
      const midY = item.link._snapY !== undefined ? item.link._snapY : item.link.midY;
      let d;
      if (Math.abs(ep.fx - ep.tx) < 4) d = 'M' + ep.fx + ',' + ep.fy + ' L' + ep.tx + ',' + ep.ty;
      else d = 'M' + ep.fx + ',' + ep.fy + ' L' + ep.fx + ',' + midY + ' L' + ep.tx + ',' + midY + ' L' + ep.tx + ',' + ep.ty;
      appendLinkPath(d, style, () => deleteLink(item.link));
      if (!readOnly && lineEditMode && Math.abs(ep.fx - ep.tx) >= 4) {
        const hx = (ep.fx + ep.tx) / 2;
        const handle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        handle.setAttribute('cx', hx);
        handle.setAttribute('cy', midY);
        handle.setAttribute('r', item.link._snapY !== undefined ? '7' : '6');
        handle.setAttribute('fill', item.link._snapY !== undefined ? '#10b981' : '#ffffff');
        handle.setAttribute('stroke', item.link._snapY !== undefined ? '#059669' : '#45B035');
        handle.setAttribute('stroke-width', '2');
        handle.style.pointerEvents = 'all';
        handle.style.cursor = 'ns-resize';
        handle.addEventListener('mousedown', e => {
          e.stopPropagation();
          e.preventDefault();
          draggingHandle = { linkIndex: item.idx, startClientY: e.clientY, startMidY: item.link.midY };
        });
        svg.appendChild(handle);
      }
    }

    function renderSiblingBus(items) {
      const fromP = people.find(p => p.id === items[0].link.from);
      if (!fromP) return;
      const childData = items.map(item => {
        const toP = people.find(p => p.id === item.link.to);
        if (!toP) return null;
        return Object.assign({ item: item, toP: toP }, linkEndpoints(fromP, toP));
      }).filter(Boolean);
      if (!childData.length) return;
      if (childData.length === 1) {
        renderSingleLink(childData[0].item);
        return;
      }

      const fx = childData[0].fx;
      const fy = childData[0].fy;
      const childTops = childData.map(c => c.ty);
      const xs = childData.map(c => c.tx).concat([fx]);
      const minX = Math.min.apply(null, xs);
      const maxX = Math.max.apply(null, xs);
      const leadLink = childData[0].item.link;
      const storedMidY = leadLink._snapY !== undefined ? leadLink._snapY : leadLink.midY;
      const midValues = items.map(entry => entry.link.midY).filter(v => v != null);
      const midSpread = midValues.length > 1
        ? Math.max.apply(null, midValues) - Math.min.apply(null, midValues)
        : 0;
      const busY = computeBusY(fy, childTops, midSpread > 3 ? null : storedMidY);
      syncSiblingMidY(items, busY);
      items.forEach(entry => { delete entry.link._snapY; delete entry.link._snappedTo; });
      const style = linkStrokeStyle(leadLink);

      appendLinkPath(
        'M' + fx + ',' + fy + ' L' + fx + ',' + busY + ' L' + minX + ',' + busY + ' L' + maxX + ',' + busY,
        style
      );
      childData.forEach(c => {
        appendLinkPath('M' + c.tx + ',' + busY + ' L' + c.tx + ',' + c.ty, style, () => deleteLink(c.item.link));
      });

      if (!readOnly && lineEditMode) {
        const hx = (minX + maxX) / 2;
        const handle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        handle.setAttribute('cx', hx);
        handle.setAttribute('cy', busY);
        handle.setAttribute('r', '6');
        handle.setAttribute('fill', '#ffffff');
        handle.setAttribute('stroke', '#45B035');
        handle.setAttribute('stroke-width', '2');
        handle.style.pointerEvents = 'all';
        handle.style.cursor = 'ns-resize';
        handle.addEventListener('mousedown', e => {
          e.stopPropagation();
          e.preventDefault();
          draggingHandle = {
            linkIndex: childData[0].item.idx,
            siblingFrom: fromP.id,
            startClientY: e.clientY,
            startMidY: busY
          };
        });
        svg.appendChild(handle);
      }
    }

    function renderLinks() {
      if (!svg) return;
      svg.innerHTML = '';
      const grouped = {};
      links.forEach((link, idx) => {
        if (!grouped[link.from]) grouped[link.from] = [];
        grouped[link.from].push({ link: link, idx: idx });
      });
      Object.keys(grouped).forEach(fromKey => {
        const items = grouped[fromKey];
        if (items.length > 1) renderSiblingBus(items);
        else renderSingleLink(items[0]);
      });
    }
    function renderAll() {
      renderSidebar();
      renderNodes();
      renderLinks();
      updateStats();
    }
    function addPerson() {
      const name = $('#oc-input-name').value.trim();
      const title = $('#oc-input-title').value.trim();
      const deptSel = $('#oc-input-dept');
      const coSel = $('#oc-input-company');
      const dept = deptSel ? deptSel.value : '';
      const company = getSelectedCompanyName(coSel);
      if (!name) { $('#oc-input-name').focus(); return; }
      const cx = (canvas.clientWidth / 2 - panX) / zoom - NODE_W / 2;
      const cy = (canvas.clientHeight / 2 - panY) / zoom - 60;
      people.push({
        id: nextId++, kind: 'person', name,
        title: title || 'メンバー', dept, company,
        color: selectedColor, x: cx, y: cy
      });
      $('#oc-input-name').value = '';
      $('#oc-input-title').value = '';
      renderAll();
    }
    function deletePerson(id) {
      people = people.filter(p => p.id !== id);
      links = links.filter(l => l.from !== id && l.to !== id);
      if (selectedPerson === id) selectedPerson = null;
      renderAll();
    }
    function focusPerson(id) {
      selectedPerson = id;
      const p = people.find(x => x.id === id);
      if (!p) return;
      panX = canvas.clientWidth / 2 - (p.x + getNodeWidth(p) / 2) * zoom;
      panY = canvas.clientHeight / 2 - (p.y + 60) * zoom;
      applyTransform();
      renderSidebar();
      root.querySelectorAll('.oc-org-node').forEach(n => n.classList.remove('selected'));
      const node = $('#oc-node-' + id);
      if (node) node.classList.add('selected');
    }
    function openEdit(id) {
      editingId = id;
      const p = people.find(x => x.id === id);
      if (!p) return;
      const k = nodeKind(p);
      const personFields = $('#oc-edit-person-fields');
      const orgFields = $('#oc-edit-org-fields');
      const titleEl = $('#oc-modal-edit-title');
      if (personFields) personFields.style.display = k === 'person' ? 'block' : 'none';
      if (orgFields) orgFields.style.display = k === 'person' ? 'none' : 'block';
      if (titleEl) titleEl.textContent = k === 'person' ? '社員を編集' : (k === 'company' ? '会社を編集' : '部署を編集');
      $('#oc-edit-name').value = p.name;
      if (k === 'person') {
        $('#oc-edit-title').value = p.title;
        const coSel = $('#oc-edit-company');
        const deptSel = $('#oc-edit-dept');
        const co = orgRegistry.find(c => c.name === p.company || (p.dept && (c.depts || []).includes(p.dept)));
        populateCompanySelect(coSel, co ? co.id : (orgRegistry[0] ? orgRegistry[0].id : ''));
        populateDeptSelect(deptSel, coSel ? coSel.value : '', p.dept || '');
      }
      editSelectedColor = p.color;
      buildColorPicker('#oc-edit-color-picker', c => { editSelectedColor = c; }, p.color);
      $('#oc-modal-edit').classList.add('open');
    }
    function setLinkMode(on) {
      if (on && lineEditMode) setLineEditMode(false);
      linkMode = on;
      linkFrom = null;
      canvas.classList.toggle('oc-link-mode', on);
      const bar = $('#oc-link-bar');
      if (bar) bar.classList.toggle('visible', on);
      const btn = $('#oc-btn-link-mode');
      if (btn) {
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      const status = $('#oc-link-status');
      if (status && on) status.innerHTML = '<b>親</b>ノードをクリック…';
    }
    function handleLinkClick(id) {
      if (!linkFrom) {
        linkFrom = id;
        const nm = people.find(p => p.id === id)?.name || '';
        const status = $('#oc-link-status');
        if (status) status.innerHTML = '<b>' + nm + '</b> → <b>子</b>ノードをクリック…';
        $('#oc-node-' + id)?.classList.add('selected');
      } else {
        if (linkFrom !== id && !links.some(l => l.from === linkFrom && l.to === id)) {
          links.push({ from: linkFrom, to: id });
          renderLinks();
          updateStats();
        }
        linkFrom = null;
        setLinkMode(true);
      }
    }
    function setLineEditMode(on) {
      lineEditMode = on;
      if (on) setLinkMode(false);
      canvas.classList.toggle('oc-line-edit-mode', on);
      const bar = $('#oc-line-edit-bar');
      if (bar) bar.classList.toggle('visible', on);
      const btn = $('#oc-btn-line-edit-mode');
      if (btn) {
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      if (svg) svg.style.pointerEvents = on ? 'all' : 'none';
      renderLinks();
    }
    function autoLayout(shouldFit) {
      if (!people.length) return;
      const children = {}, hasParent = {};
      people.forEach(p => { children[p.id] = []; });
      links.forEach(l => {
        (children[l.from] = children[l.from] || []).push(l.to);
        hasParent[l.to] = true;
      });
      const roots = people.filter(p => !hasParent[p.id]).map(p => p.id);
      if (!roots.length) roots.push(people[0].id);

      const GAP_X = 24;
      const GAP_Y = 56;
      const GRID_GAP_X = 40;
      const GRID_GAP_Y = 48;
      const COMPANY_COLS = 3;

      function measureHorizontal(ch) {
        const sizes = ch.map(c => measureSubtree(c));
        const totalW = sizes.reduce((s, sz) => s + sz.w, 0) + (ch.length - 1) * GAP_X;
        const maxChildH = Math.max.apply(null, sizes.map(s => s.h));
        return { sizes, totalW, maxChildH };
      }

      function measureSubtree(id) {
        const p = people.find(pp => pp.id === id);
        const nodeW = getNodeWidth(p);
        if (!p) return { w: NODE_W, h: 0 };
        const ch = children[id] || [];
        const selfH = getNodeHeight(p);
        if (!ch.length) return { w: nodeW, h: selfH };
        const k = nodeKind(p);

        /* Top-level group: grid only when many companies, else single row */
        if (k === 'group' && ch.length > 4) {
          const cols = Math.min(COMPANY_COLS, ch.length);
          const rows = Math.ceil(ch.length / cols);
          const sizes = ch.map(c => measureSubtree(c));
          let totalH = selfH + GAP_Y;
          let maxRowW = nodeW;
          for (let r = 0; r < rows; r++) {
            let rowW = 0;
            let rowH = 0;
            for (let c = 0; c < cols; c++) {
              const idx = r * cols + c;
              if (idx >= ch.length) break;
              rowW += sizes[idx].w + (c > 0 ? GRID_GAP_X : 0);
              rowH = Math.max(rowH, sizes[idx].h);
            }
            maxRowW = Math.max(maxRowW, rowW);
            totalH += rowH + (r > 0 ? GRID_GAP_Y : 0);
          }
          return { w: maxRowW, h: totalH };
        }

        /* Classic tree: children in a horizontal row beneath parent */
        const hm = measureHorizontal(ch);
        return { w: Math.max(nodeW, hm.totalW), h: selfH + GAP_Y + hm.maxChildH };
      }

      function placeHorizontalChildren(id, x, y, size) {
        const p = people.find(pp => pp.id === id);
        const ch = children[id] || [];
        if (!ch.length) return;
        const selfH = getNodeHeight(p);
        const hm = measureHorizontal(ch);
        let cx = x + (size.w - hm.totalW) / 2;
        ch.forEach((c, i) => {
          placeSubtree(c, cx, y + selfH + GAP_Y);
          cx += hm.sizes[i].w + GAP_X;
        });
      }

      function placeSubtree(id, x, y) {
        const p = people.find(pp => pp.id === id);
        if (!p) return;
        const size = measureSubtree(id);
        p.x = x + (size.w - getNodeWidth(p)) / 2;
        p.y = y;
        const ch = children[id] || [];
        if (!ch.length) return;
        const k = nodeKind(p);
        const selfH = getNodeHeight(p);

        if (k === 'group' && ch.length > 4) {
          const cols = Math.min(COMPANY_COLS, ch.length);
          const rows = Math.ceil(ch.length / cols);
          const sizes = ch.map(c => measureSubtree(c));
          let rowY = y + selfH + GAP_Y;
          for (let r = 0; r < rows; r++) {
            const rowItems = [];
            for (let c = 0; c < cols; c++) {
              const idx = r * cols + c;
              if (idx >= ch.length) break;
              rowItems.push({ id: ch[idx], size: sizes[idx] });
            }
            const rowW = rowItems.reduce((s, item, i) => s + item.size.w + (i > 0 ? GRID_GAP_X : 0), 0);
            let cx = x + (size.w - rowW) / 2;
            rowItems.forEach(item => {
              placeSubtree(item.id, cx, rowY);
              cx += item.size.w + GRID_GAP_X;
            });
            const rowH = Math.max.apply(null, rowItems.map(i => i.size.h));
            rowY += rowH + GRID_GAP_Y;
          }
          return;
        }

        placeHorizontalChildren(id, x, y, size);
      }

      const canvasW = canvas && canvas.clientWidth > 80 ? canvas.clientWidth : 900;
      roots.forEach(r => {
        const sz = measureSubtree(r);
        placeSubtree(r, Math.max(24, canvasW / 2 - sz.w / 2), 32);
      });

      links.forEach(l => { delete l.midY; delete l._snapY; delete l._snappedTo; });
      renderAll();
      if (shouldFit) {
        runWhenCanvasReady(() => fitChartToView());
      } else {
        panX = 0; panY = 0; zoom = 1;
        applyTransform();
      }
    }
    function exportJson() {
      if (!people.length) { alert('データがありません。'); return; }
      const data = { exported_at: new Date().toISOString(), people, links };
      const json = JSON.stringify(data, null, 2);
      $('#oc-modal-export-title').textContent = 'JSON出力プレビュー';
      $('#oc-export-preview').textContent = json;
      $('#oc-export-filename-label').textContent = 'ファイル名: orgchart.json';
      root._exportJson = json;
      $('#oc-modal-export').classList.add('open');
    }

    function on(sel, event, fn) {
      const el = $(sel);
      if (el) el.addEventListener(event, fn);
    }

    if (!readOnly) initDeptPickers();

    root.querySelectorAll('.oc-sidebar-tab').forEach(btn => {
      btn.addEventListener('click', () => switchSidebarTab(btn.getAttribute('data-oc-tab')));
    });

    on('#oc-chart-select', 'change', e => loadChartById(e.target.value));

    if (!readOnly) {
      ensureSaveNameModal();
      ensureInputModal();
      ensureConfirmModal();
      on('#oc-btn-save-name-cancel', 'click', closeSaveNameModal);
      on('#oc-btn-save-name-ok', 'click', commitSaveName);
      on('#oc-save-name-input', 'keydown', e => {
        if (e.key === 'Enter') commitSaveName();
        if (e.key === 'Escape') closeSaveNameModal();
      });
      $('#oc-modal-save-name')?.addEventListener('click', e => {
        if (e.target.id === 'oc-modal-save-name') closeSaveNameModal();
      });
      on('#oc-btn-input-cancel', 'click', closeInputModal);
      on('#oc-btn-input-ok', 'click', commitInputModal);
      on('#oc-modal-input-field', 'keydown', e => {
        if (e.key === 'Enter') commitInputModal();
        if (e.key === 'Escape') closeInputModal();
      });
      $('#oc-modal-input')?.addEventListener('click', e => {
        if (e.target.id === 'oc-modal-input') closeInputModal();
      });
      on('#oc-btn-confirm-cancel', 'click', closeConfirmModal);
      on('#oc-btn-confirm-ok', 'click', commitConfirmModal);
      $('#oc-modal-confirm')?.addEventListener('click', e => {
        if (e.target.id === 'oc-modal-confirm') closeConfirmModal();
      });
      buildColorPicker('#oc-color-picker', c => { selectedColor = c; }, selectedColor);
      buildColorPicker('#oc-co-color-picker', c => { coSelectedColor = c; }, coSelectedColor);
      buildColorPicker('#oc-dept-color-picker', c => { deptSelectedColor = c; }, deptSelectedColor);
      on('#oc-btn-save-chart', 'click', saveCurrentChart);
      on('#oc-btn-new-chart', 'click', createNewChart);
      on('#oc-btn-copy', 'click', copyCurrentChart);
      on('#oc-btn-delete-chart', 'click', deleteCurrentChart);
      on('#oc-btn-save-person', 'click', addPerson);
      on('#oc-btn-reg-company', 'click', registerCompany);
      on('#oc-btn-reg-dept', 'click', registerDept);
      on('#oc-input-name', 'keydown', e => { if (e.key === 'Enter') addPerson(); });
      on('#oc-btn-auto-layout', 'click', () => autoLayout(true));
      on('#oc-btn-link-mode', 'click', () => setLinkMode(!linkMode));
      on('#oc-btn-cancel-link', 'click', () => setLinkMode(false));
      on('#oc-btn-line-edit-mode', 'click', () => setLineEditMode(!lineEditMode));
      on('#oc-btn-cancel-line-edit', 'click', () => setLineEditMode(false));
      on('#oc-btn-reset-lines', 'click', () => {
        links.forEach(l => { delete l.midY; delete l._snapY; delete l._snappedTo; });
        renderLinks();
      });
      on('#oc-btn-export-json', 'click', exportJson);
      on('#oc-btn-export-excel', 'click', () => alert('Excel出力はデモのため省略しています。JSON出力をご利用ください。'));
      on('#oc-btn-edit-cancel', 'click', () => $('#oc-modal-edit').classList.remove('open'));
      on('#oc-btn-edit-save', 'click', () => {
        const p = people.find(x => x.id === editingId);
        if (p) {
          p.name = $('#oc-edit-name').value.trim() || p.name;
          if (nodeKind(p) === 'person') {
            p.title = $('#oc-edit-title').value.trim() || p.title;
            const deptSel = $('#oc-edit-dept');
            const coSel = $('#oc-edit-company');
            p.dept = deptSel ? deptSel.value : p.dept;
            p.company = getSelectedCompanyName(coSel);
          }
          p.color = editSelectedColor;
        }
        $('#oc-modal-edit').classList.remove('open');
        renderAll();
      });
      on('#oc-btn-export-cancel', 'click', () => $('#oc-modal-export').classList.remove('open'));
      on('#oc-btn-export-download', 'click', () => {
        if (!root._exportJson) return;
        const blob = new Blob([root._exportJson], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'orgchart.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        $('#oc-modal-export').classList.remove('open');
      });
    }

    on('#oc-zoom-in', 'click', () => { zoom = Math.min(3, zoom * 1.2); applyTransform(); updateStats(); });
    on('#oc-zoom-out', 'click', () => { zoom = Math.max(0.2, zoom / 1.2); applyTransform(); updateStats(); });
    on('#oc-zoom-reset', 'click', () => { fitChartToView(); });

    canvas.addEventListener('mousemove', e => {
      if (draggingHandle) {
        const dy = (e.clientY - draggingHandle.startClientY) / zoom;
        const nextMidY = draggingHandle.startMidY + dy;
        if (draggingHandle.siblingFrom != null) {
          const siblings = siblingLinks(draggingHandle.siblingFrom);
          siblings.forEach(item => { item.link.midY = nextMidY; });
          applySnap(draggingHandle.linkIndex);
          const snapY = links[draggingHandle.linkIndex]._snapY;
          siblings.forEach(item => {
            if (snapY !== undefined) item.link._snapY = snapY;
            else { delete item.link._snapY; delete item.link._snappedTo; }
          });
        } else {
          links[draggingHandle.linkIndex].midY = nextMidY;
          applySnap(draggingHandle.linkIndex);
        }
        renderLinks();
        return;
      }
      if (dragging) {
        const cRect = container.getBoundingClientRect();
        const p = people.find(x => x.id === dragging);
        if (p) {
          p.x = (e.clientX - cRect.left) / zoom - dragOffset.x;
          p.y = (e.clientY - cRect.top) / zoom - dragOffset.y;
          const node = $('#oc-node-' + p.id);
          if (node) { node.style.left = p.x + 'px'; node.style.top = p.y + 'px'; }
          renderLinks();
        }
        return;
      }
      if (isPanning) { panX += e.movementX; panY += e.movementY; applyTransform(); }
    });
    canvas.addEventListener('mouseup', () => {
      if (draggingHandle) {
        if (draggingHandle.siblingFrom != null) {
          siblingLinks(draggingHandle.siblingFrom).forEach(item => {
            if (item.link._snapY !== undefined) item.link.midY = item.link._snapY;
            delete item.link._snapY;
            delete item.link._snappedTo;
          });
        } else {
          const link = links[draggingHandle.linkIndex];
          if (link._snapY !== undefined) link.midY = link._snapY;
          delete link._snapY;
          delete link._snappedTo;
        }
        draggingHandle = null;
        renderLinks();
      }
      dragging = null;
      isPanning = false;
    });
    canvas.addEventListener('mouseleave', () => {
      dragging = null;
      isPanning = false;
      draggingHandle = null;
    });
    canvas.addEventListener('mousedown', e => {
      if (e.target === canvas || e.target === container || e.target === svg) {
        if (readOnly || !linkMode) { isPanning = true; e.preventDefault(); }
      }
    });
    canvas.addEventListener('wheel', e => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const d = e.deltaY < 0 ? 1.1 : 0.9;
        panX = mx - (mx - panX) * d;
        panY = my - (my - panY) * d;
        zoom = Math.min(3, Math.max(0.2, zoom * d));
        applyTransform();
        updateStats();
      }
    }, { passive: false });

    root._ocRelayout = function() {
      runWhenCanvasReady(() => autoLayout(true));
    };
    root._ocRefreshChartSelect = refreshChartSelect;
    root._ocRefreshRegistry = function() {
      refreshRegistrySelects();
      renderRegistryList();
    };

    const lib = loadChartLibrary();
    refreshChartSelect();
    const initial = lib.charts.find(c => c.id === lib.activeId)
      || lib.charts.find(c => c.id === DEFAULT_CHART_ID)
      || lib.charts[0];
    applyChartData(initial);
  }

  global.initOrgChartBuilder = initOrgChartBuilder;
  global.buildShinkoSampleOrg = buildShinkoSampleOrg;
  global.buildCompactSampleOrg = buildCompactSampleOrg;
  global.SHINKO_ORG_COMPANIES = ORG_COMPANIES;
})(typeof window !== 'undefined' ? window : this);
