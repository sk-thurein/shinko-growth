/* 評価 — 対象者割当（登録先と同じ組織ツリー + チェックリスト） */
(function(global) {
  'use strict';

  const PICKER_ORG = [
    { id: 'holdings', name: '心幸ホールディングス株式会社', depts: ['顧問', '人事総務部', '社長室', '管理会計', '法人営業部', '広報'] },
    { id: 'shinko', name: '心幸株式会社', depts: ['営業部', '経営企画部', '総務部', '人事部'] },
    { id: 'service', name: '心幸サービス株式会社', depts: ['サービス部', 'カスタマー部'] },
    { id: 'create', name: '心幸クリエイト株式会社', depts: ['開発部', 'デザイン部'] },
    { id: 'support', name: '心幸サポートシステム株式会社', depts: ['システム部', 'サポート部'] },
    { id: 'wellness', name: '心幸ウェルネス株式会社', depts: ['ウェルネス部', '店舗運営部'] }
  ];

  const EVAL_PICKER_USERS = [
    { name: '山田 太郎', company: 'shinko', dept: '営業部', empNo: '1001' },
    { name: '佐藤 花子', company: 'shinko', dept: '営業部', empNo: '1002' },
    { name: '田中 健一', company: 'shinko', dept: '営業部', empNo: '1004' },
    { name: '伊藤 誠', company: 'shinko', dept: '営業部', empNo: '1005' },
    { name: '渡辺 誠', company: 'shinko', dept: '営業部', empNo: '1005' },
    { name: '木村 優', company: 'shinko', dept: '営業部', empNo: '1009' },
    { name: '前田 亮', company: 'shinko', dept: '経営企画部', empNo: '1010' },
    { name: '後藤 麻衣', company: 'shinko', dept: '総務部', empNo: '1011' },
    { name: '伊藤 由紀', company: 'shinko', dept: '人事部', empNo: '1007' },
    { name: '中村 美穂', company: 'shinko', dept: '人事部', empNo: '1008' },
    { name: '高橋 美咲', company: 'create', dept: '開発部', empNo: '1003' },
    { name: '渡辺 翔', company: 'create', dept: '開発部', empNo: '1006' },
    { name: '鈴木 一郎', company: 'create', dept: '開発部', empNo: '1003' },
    { name: '阿部 翔太', company: 'create', dept: 'デザイン部', empNo: '3003' },
    { name: '吉田 顾问', company: 'holdings', dept: '顧問', empNo: '2001' },
    { name: '小林 顾问', company: 'holdings', dept: '顧問', empNo: '2002' },
    { name: '斎藤 恵', company: 'holdings', dept: '人事総務部', empNo: '2003' },
    { name: '松本 直人', company: 'holdings', dept: '社長室', empNo: '2004' },
    { name: '井上 真理', company: 'holdings', dept: '管理会計', empNo: '2005' },
    { name: '石川 大輔', company: 'holdings', dept: '法人営業部', empNo: '2006' },
    { name: '清水 奈々', company: 'holdings', dept: '広報', empNo: '2007' },
    { name: '森 健太', company: 'service', dept: 'サービス部', empNo: '3001' },
    { name: '池田 美香', company: 'service', dept: 'カスタマー部', empNo: '3002' },
    { name: '山口 智', company: 'support', dept: 'システム部', empNo: '4001' },
    { name: '藤田 彩', company: 'support', dept: 'サポート部', empNo: '4002' },
    { name: '岡田 優子', company: 'wellness', dept: 'ウェルネス部', empNo: '5001' },
    { name: '村上 拓', company: 'wellness', dept: '店舗運営部', empNo: '5002' }
  ];

  let pickerPeriodId = null;
  let pickerAssigned = new Set();
  let pickerTreeNode = 'all';
  let pickerExpanded = new Set(['holdings', 'shinko', 'create']);
  let pickerChecked = new Set();

  function escHtml(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function ensureStyles() {
    if (document.getElementById('eval-assign-picker-styles')) return;
    const style = document.createElement('style');
    style.id = 'eval-assign-picker-styles';
    style.textContent =
      '.mtg-participant-modal { position:fixed; inset:0; z-index:1200; display:flex; align-items:center; justify-content:center; padding:16px; }' +
      '.mtg-participant-modal-backdrop { position:absolute; inset:0; background:rgba(0,0,0,0.45); }' +
      '.mtg-participant-modal-card { position:relative; background:#fff; border-radius:12px; width:min(760px,100%); height:min(560px,calc(100% - 32px)); max-height:calc(100% - 32px); display:flex; flex-direction:column; box-shadow:0 20px 50px rgba(0,0,0,0.22); overflow:hidden; }' +
      '.mtg-participant-modal-head { display:flex; align-items:center; justify-content:space-between; padding:14px 18px; border-bottom:1px solid #e5e7eb; font-weight:700; color:#1a2a6c; flex-shrink:0; }' +
      '.mtg-participant-modal-close { background:none; border:none; font-size:22px; line-height:1; color:#6b7280; cursor:pointer; padding:0 4px; }' +
      '.mtg-participant-modal-body { padding:0; overflow:hidden; flex:1; min-height:0; display:flex; flex-direction:column; }' +
      '.mtg-participant-org-layout { display:flex; flex:1; min-height:0; border-top:1px solid #e5e7eb; }' +
      '.mtg-participant-tree-pane { width:42%; min-width:200px; border-right:1px solid #e5e7eb; overflow-y:auto; background:#fafafa; padding-left:10px; box-sizing:border-box; }' +
      '.mtg-participant-tree { padding:6px 8px 6px 4px; font-size:12.5px; }' +
      '.mtg-participant-tree-item { display:flex; align-items:center; gap:4px; padding:5px 8px; cursor:pointer; color:#1f2937; user-select:none; }' +
      '.mtg-participant-tree-item:hover { background:#f0f9ec; }' +
      '.mtg-participant-tree-item-active { background:#dcfce7 !important; font-weight:600; }' +
      '.mtg-participant-tree-toggle { width:18px; height:18px; padding:0; border:1px solid #d1d5db; border-radius:2px; background:#fff; font-size:12px; line-height:1; cursor:pointer; color:#374151; flex-shrink:0; }' +
      '.mtg-participant-tree-toggle-spacer { width:18px; flex-shrink:0; }' +
      '.mtg-participant-tree-icon { font-size:13px; flex-shrink:0; }' +
      '.mtg-participant-tree-label { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }' +
      '.mtg-participant-users-pane { flex:1; min-width:0; display:flex; flex-direction:column; overflow:hidden; }' +
      '.mtg-participant-users-head { padding:8px 12px; font-size:12px; font-weight:600; color:#374151; background:linear-gradient(#f3f4f6,#e5e7eb); border-bottom:1px solid #d1d5db; flex-shrink:0; }' +
      '.mtg-participant-users-list { flex:1; overflow-y:auto; }' +
      '.mtg-participant-user-row { display:flex; align-items:center; gap:8px; padding:7px 12px; border-bottom:1px solid #f3f4f6; cursor:pointer; font-size:12.5px; margin:0; }' +
      '.mtg-participant-user-row:hover { background:#f9fafb; }' +
      '.mtg-participant-user-cb { flex-shrink:0; width:15px; height:15px; cursor:pointer; accent-color:#45B035; }' +
      '.mtg-participant-user-icon { font-size:14px; color:#2563eb; flex-shrink:0; }' +
      '.mtg-participant-user-name { flex:1; min-width:0; color:#111827; }' +
      '.mtg-participant-user-org { flex-shrink:0; font-size:11.5px; color:#dc2626; max-width:46%; padding-left:16px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }' +
      '.mtg-participant-user-dept { color:#6b7280; }' +
      '.mtg-participant-user-empty { padding:24px 12px; text-align:center; color:#9ca3af; font-size:12.5px; }' +
      '.mtg-participant-modal-foot { display:flex; justify-content:flex-end; gap:8px; padding:12px 18px; border-top:1px solid #e5e7eb; background:#f9fafb; flex-shrink:0; }' +
      '.mtg-participant-modal-foot .btn-save, .mtg-participant-modal-foot .btn-outline { padding:8px 16px; font-size:13px; border-radius:8px; cursor:pointer; font-family:inherit; }' +
      '.mtg-participant-modal-foot .btn-save { background:#45B035; color:#fff; border:none; font-weight:600; }' +
      '.mtg-participant-modal-foot .btn-outline { background:#fff; border:1px solid #d1d5db; color:#374151; }' +
      '.eval-assign-modal-hint { margin:0; padding:10px 18px 0; font-size:12px; color:#6b7280; flex-shrink:0; }' +
      '.eval-assign-manager-row { display:flex; align-items:flex-start; gap:10px; padding:10px 18px 12px; border-bottom:1px solid #e5e7eb; flex-shrink:0; }' +
      '.eval-assign-manager-row:last-of-type { border-bottom:none; }' +
      '.eval-assign-manager-label { font-size:12.5px; font-weight:600; color:#374151; white-space:nowrap; min-width:96px; padding-top:8px; }' +
      '.eval-assign-manager-select { flex:1; min-width:0; padding:7px 10px; border:1.5px solid #d1d5db; border-radius:8px; font-size:13px; background:#fff; }' +
      '.eval-assign-selected-box { flex:1; min-width:0; min-height:38px; padding:6px 10px; border:1.5px solid #d1d5db; border-radius:8px; font-size:13px; background:#fff; display:flex; flex-wrap:wrap; gap:6px; align-items:center; align-content:flex-start; }' +
      '.eval-assign-selected-empty { color:#9ca3af; font-size:12.5px; line-height:1.5; }' +
      '.eval-assign-selected-chip { display:inline-flex; align-items:center; gap:4px; padding:3px 8px; background:#eff6ff; border:1px solid #bfdbfe; border-radius:6px; font-size:12px; color:#1e40af; line-height:1.4; }' +
      '.eval-assign-chip-remove { border:none; background:none; color:#6b7280; cursor:pointer; font-size:14px; line-height:1; padding:0 2px; }' +
      '.eval-assign-chip-remove:hover { color:#dc2626; }' +
      '.eval-assign-already { font-size:11px; color:#9ca3af; margin-left:4px; }' +
      '.eval-assign-user-disabled { opacity:0.55; cursor:default; }';
    document.head.appendChild(style);
  }

  let pickerModalBound = false;

  function patchExistingModal() {
    if (document.getElementById('eval-assign-selected')) return;
    const layout = document.querySelector('#eval-assign-modal .mtg-participant-org-layout');
    if (!layout || !layout.parentNode) return;
    layout.insertAdjacentHTML('beforebegin',
      '<div class="eval-assign-manager-row eval-assign-target-row">' +
        '<label class="eval-assign-manager-label">対象者</label>' +
        '<div class="eval-assign-selected-box" id="eval-assign-selected"></div>' +
      '</div>'
    );
  }

  function ensureModal() {
    ensureStyles();
    if (document.getElementById('eval-assign-modal')) {
      patchExistingModal();
      if (!pickerModalBound) bindModalEvents();
      return;
    }
    const host = document.getElementById('sub-evaluationmng') || document.getElementById('sub-evaluation');
    if (!host) return;
    host.insertAdjacentHTML('beforeend',
      '<div class="mtg-participant-modal" id="eval-assign-modal" style="display:none">' +
        '<div class="mtg-participant-modal-backdrop" id="eval-assign-modal-backdrop"></div>' +
        '<div class="mtg-participant-modal-card">' +
          '<div class="mtg-participant-modal-head">' +
            '<span>対象者を選択</span>' +
            '<button type="button" class="mtg-participant-modal-close" id="eval-assign-modal-close" aria-label="閉じる">×</button>' +
          '</div>' +
          '<div class="mtg-participant-modal-body">' +
            '<p class="eval-assign-modal-hint">下のリストから対象者を選択し、上司1（部署）と上司2（社長）を指定してください。</p>' +
            '<div class="eval-assign-manager-row">' +
              '<label class="eval-assign-manager-label" for="eval-assign-manager1">上司1（部署）</label>' +
              '<select id="eval-assign-manager1" class="eval-assign-manager-select"><option value="">選択してください</option></select>' +
            '</div>' +
            '<div class="eval-assign-manager-row">' +
              '<label class="eval-assign-manager-label" for="eval-assign-manager2">上司2（社長）</label>' +
              '<select id="eval-assign-manager2" class="eval-assign-manager-select"><option value="">選択してください</option></select>' +
            '</div>' +
            '<div class="eval-assign-manager-row eval-assign-target-row">' +
              '<label class="eval-assign-manager-label">対象者</label>' +
              '<div class="eval-assign-selected-box" id="eval-assign-selected"></div>' +
            '</div>' +
            '<div class="mtg-participant-org-layout">' +
              '<div class="mtg-participant-tree-pane">' +
                '<div class="mtg-participant-tree" id="eval-assign-org-tree"></div>' +
              '</div>' +
              '<div class="mtg-participant-users-pane">' +
                '<div class="mtg-participant-users-head">名称</div>' +
                '<div class="mtg-participant-users-list" id="eval-assign-user-list"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="mtg-participant-modal-foot">' +
            '<button type="button" class="btn-save" id="eval-assign-ok">割当する</button>' +
            '<button type="button" class="btn-outline" id="eval-assign-cancel">キャンセル</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
    bindModalEvents();
  }

  function bindModalEvents() {
    if (pickerModalBound) return;
    pickerModalBound = true;
    document.getElementById('eval-assign-modal-close')?.addEventListener('click', closeEvalEmployeePicker);
    document.getElementById('eval-assign-cancel')?.addEventListener('click', closeEvalEmployeePicker);
    document.getElementById('eval-assign-modal-backdrop')?.addEventListener('click', closeEvalEmployeePicker);
    document.getElementById('eval-assign-ok')?.addEventListener('click', applyEvalEmployeePicker);
  }

  function getEnrichedUsers() {
    return EVAL_PICKER_USERS.map(function(u) {
      const co = PICKER_ORG.find(function(c) { return c.id === u.company; });
      return {
        name: u.name,
        dept: u.dept || '',
        empNo: u.empNo || '',
        companyId: u.company || '',
        companyName: co ? co.name : ''
      };
    });
  }

  function usersForTreeNode(nodeId) {
    const users = getEnrichedUsers();
    if (!nodeId || nodeId === 'all' || nodeId === 'root') return users;
    if (nodeId === 'unassigned') return users.filter(function(u) { return !u.companyId; });
    if (nodeId.indexOf('co:') === 0) {
      const coId = nodeId.slice(3);
      return users.filter(function(u) { return u.companyId === coId; });
    }
    const deptMatch = nodeId.match(/^dept:([^:]+):(.+)$/);
    if (deptMatch) {
      return users.filter(function(u) {
        return u.companyId === deptMatch[1] && u.dept === deptMatch[2];
      });
    }
    return users;
  }

  function renderSelectedEmployees() {
    const el = document.getElementById('eval-assign-selected');
    if (!el) return;
    const names = Array.from(pickerChecked);
    if (!names.length) {
      el.innerHTML = '<span class="eval-assign-selected-empty">下のリストから対象者を選択してください</span>';
      return;
    }
    el.innerHTML = names.map(function(name) {
      return '<span class="eval-assign-selected-chip" data-name="' + escHtml(name) + '">' +
        escHtml(name) +
        '<button type="button" class="eval-assign-chip-remove" aria-label="解除">×</button>' +
      '</span>';
    }).join('');

    el.querySelectorAll('.eval-assign-chip-remove').forEach(function(btn) {
      btn.onclick = function(e) {
        e.stopPropagation();
        const chip = btn.closest('.eval-assign-selected-chip');
        const name = chip && chip.getAttribute('data-name');
        if (name) pickerChecked.delete(name);
        renderPickerUserList();
        renderSelectedEmployees();
      };
    });
  }

  function renderPickerOrgTree() {
    const el = document.getElementById('eval-assign-org-tree');
    if (!el) return;

    function row(nodeId, label, depth, expandable, expanded) {
      const active = pickerTreeNode === nodeId ? ' mtg-participant-tree-item-active' : '';
      const indent = depth * 14;
      const toggle = expandable
        ? '<button type="button" class="mtg-participant-tree-toggle" data-expand="' + escHtml(nodeId) + '" aria-label="展開">' +
          (expanded ? '−' : '+') + '</button>'
        : '<span class="mtg-participant-tree-toggle-spacer"></span>';
      return '<div class="mtg-participant-tree-item' + active + '" data-node="' + escHtml(nodeId) + '" style="padding-left:' + indent + 'px">' +
        toggle +
        '<span class="mtg-participant-tree-icon">📁</span>' +
        '<span class="mtg-participant-tree-label">' + escHtml(label) + '</span>' +
      '</div>';
    }

    let html = row('root', 'ルート', 0, false, false);
    html += row('all', '(すべてのユーザー)', 0, false, false);
    PICKER_ORG.forEach(function(co) {
      const expanded = pickerExpanded.has(co.id);
      html += row('co:' + co.id, co.name, 0, co.depts.length > 0, expanded);
      if (expanded) {
        co.depts.forEach(function(dept) {
          html += row('dept:' + co.id + ':' + dept, dept, 1, false, false);
        });
      }
    });
    html += row('unassigned', '(組織に属さない)', 0, false, false);
    el.innerHTML = html;

    el.querySelectorAll('.mtg-participant-tree-item').forEach(function(item) {
      item.onclick = function(e) {
        if (e.target.closest('.mtg-participant-tree-toggle')) return;
        pickerTreeNode = item.getAttribute('data-node');
        renderPickerOrgTree();
        renderPickerUserList();
      };
    });
    el.querySelectorAll('.mtg-participant-tree-toggle').forEach(function(btn) {
      btn.onclick = function(e) {
        e.stopPropagation();
        const nodeId = btn.getAttribute('data-expand');
        if (!nodeId || nodeId.indexOf('co:') !== 0) return;
        const coId = nodeId.slice(3);
        if (pickerExpanded.has(coId)) pickerExpanded.delete(coId);
        else pickerExpanded.add(coId);
        renderPickerOrgTree();
      };
    });
  }

  function renderPickerUserList() {
    const el = document.getElementById('eval-assign-user-list');
    if (!el) return;
    const users = usersForTreeNode(pickerTreeNode);
    if (!users.length) {
      el.innerHTML = '<div class="mtg-participant-user-empty">該当するユーザーがいません</div>';
      return;
    }
    el.innerHTML = users.map(function(u) {
      const already = pickerAssigned.has(u.name);
      const checked = pickerChecked.has(u.name) ? ' checked' : '';
      const disabled = already ? ' disabled' : '';
      const note = already ? ' <span class="eval-assign-already">割当済</span>' : '';
      const orgLabel = u.companyName
        ? '<span class="mtg-participant-user-org">' + escHtml(u.companyName) + '</span>'
        : (u.dept ? '<span class="mtg-participant-user-org mtg-participant-user-dept">' + escHtml(u.dept) + '</span>' : '');
      return '<label class="mtg-participant-user-row' + (already ? ' eval-assign-user-disabled' : '') + '">' +
        '<input type="checkbox" class="mtg-participant-user-cb" data-name="' + escHtml(u.name) + '"' + checked + disabled + '>' +
        '<span class="mtg-participant-user-icon">👤</span>' +
        '<span class="mtg-participant-user-name">' + escHtml(u.name) + note + '</span>' +
        orgLabel +
      '</label>';
    }).join('');

    el.querySelectorAll('.mtg-participant-user-cb').forEach(function(cb) {
      cb.onchange = function() {
        const name = cb.getAttribute('data-name');
        if (!name || cb.disabled) return;
        if (cb.checked) pickerChecked.add(name);
        else pickerChecked.delete(name);
        renderSelectedEmployees();
      };
    });
  }

  function closeEvalEmployeePicker() {
    const modal = document.getElementById('eval-assign-modal');
    if (modal) modal.style.display = 'none';
    pickerPeriodId = null;
    pickerChecked.clear();
  }

  function populateEvaluatorSelect(el, candidates, labelFn, defaultValue) {
    if (!el) return;
    el.innerHTML = '<option value="">選択してください</option>' + candidates.map(function(m) {
      const label = labelFn(m);
      return '<option value="' + escHtml(m.name) + '">' + escHtml(label) + '</option>';
    }).join('');
    el.value = defaultValue || '';
  }

  function applyEvalEmployeePicker() {
    const names = Array.from(pickerChecked);
    if (!names.length) {
      alert('対象者を1名以上選択してください。');
      return;
    }
    const manager1El = document.getElementById('eval-assign-manager1');
    const manager2El = document.getElementById('eval-assign-manager2');
    const manager1Name = manager1El ? manager1El.value : '';
    const manager2Name = manager2El ? manager2El.value : '';
    if (!manager1Name) {
      alert('上司1（部署）を選択してください。');
      return;
    }
    if (!manager2Name) {
      alert('上司2（社長）を選択してください。');
      return;
    }
    if (typeof global.evalApplyEmployeeAssignments === 'function' && global.__evalActiveTab !== 'bonus') {
      global.evalApplyEmployeeAssignments(pickerPeriodId, names, manager1Name, manager2Name);
    } else if (typeof global.bonusApplyEmployeeAssignments === 'function') {
      global.bonusApplyEmployeeAssignments(pickerPeriodId, names, manager1Name, manager2Name);
    }
    closeEvalEmployeePicker();
  }

  function openEvalEmployeePicker(periodId, assignedNames) {
    ensureModal();
    pickerPeriodId = periodId;
    pickerAssigned = new Set(assignedNames || []);
    pickerChecked = new Set();
    pickerTreeNode = 'all';
    renderPickerOrgTree();
    renderPickerUserList();
    renderSelectedEmployees();
    const manager1El = document.getElementById('eval-assign-manager1');
    const manager2El = document.getElementById('eval-assign-manager2');
    const managerCandidates = typeof global.getEvalManagerCandidates === 'function'
      ? global.getEvalManagerCandidates()
      : [];
    const ownerCandidates = typeof global.getEvalOwnerCandidates === 'function'
      ? global.getEvalOwnerCandidates()
      : [];
    populateEvaluatorSelect(manager1El, managerCandidates, function(m) {
      return m.name + '（' + (m.dept || '') + '）';
    });
    populateEvaluatorSelect(manager2El, ownerCandidates, function(m) {
      return m.name + '（' + (m.title || '社長') + '）';
    }, ownerCandidates[0] && ownerCandidates[0].name);
    const modal = document.getElementById('eval-assign-modal');
    if (modal) modal.style.display = 'flex';
  }

  function findPickerUser(name) {
    return EVAL_PICKER_USERS.find(function(u) { return u.name === name; });
  }

  global.openEvalEmployeePicker = openEvalEmployeePicker;
  global.closeEvalEmployeePicker = closeEvalEmployeePicker;
  global.getEvalEmpNoByName = function(name) {
    const u = findPickerUser(name);
    return u ? u.empNo : '';
  };
  global.getEvalUserDept = function(name) {
    const u = findPickerUser(name);
    if (u && u.dept) return u.dept;
    const qm = (global.QM_ORG_USERS || []).find(function(x) { return x.name === name; });
    return qm ? qm.dept : '';
  };

})(window);
