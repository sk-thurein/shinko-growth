/* 会議議事録 — 参加者選択（登録先と同じ組織ツリー + チェックリスト） */
(function(global) {
  'use strict';

  const MEETING_ORG = [
    { id: 'holdings', name: '心幸ホールディングス株式会社', depts: ['顧問', '人事総務部', '社長室', '管理会計', '法人営業部', '広報'] },
    { id: 'shinko', name: '心幸株式会社', depts: ['営業部', '経営企画部', '総務部'] },
    { id: 'service', name: '心幸サービス株式会社', depts: ['サービス部', 'カスタマー部'] },
    { id: 'create', name: '心幸クリエイト株式会社', depts: ['開発部', 'デザイン部'] },
    { id: 'support', name: '心幸サポートシステム株式会社', depts: ['システム部', 'サポート部'] },
    { id: 'wellness', name: '心幸ウェルネス株式会社', depts: ['ウェルネス部', '店舗運営部'] }
  ];

  const USER_ORG_MAP = {
    '山田 太郎': { company: 'shinko', dept: '営業部' },
    '佐藤 花子': { company: 'shinko', dept: '営業部' },
    '田中 健一': { company: 'shinko', dept: '営業部' },
    '高橋 美咲': { company: 'shinko', dept: '営業部' },
    '渡辺 誠': { company: 'shinko', dept: '営業部' },
    '佐藤 健': { company: 'create', dept: '開発部' },
    '鈴木 一郎': { company: 'create', dept: '開発部' },
    '伊藤 由紀': { company: 'shinko', dept: '人事部' }
  };

  let pickerTreeNode = 'all';
  let pickerExpanded = new Set(['shinko']);
  let pickerChecked = new Set();

  function escHtml(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeParticipantRole(role) {
    return role === '司会' ? '司会' : '参加者';
  }

  function ensureStyles() {
    if (document.getElementById('mtg-picker-styles')) return;
    const style = document.createElement('style');
    style.id = 'mtg-picker-styles';
    style.textContent =
      '.mtg-participant-modal { position:fixed; inset:0; z-index:1200; display:flex; align-items:center; justify-content:center; padding:16px; }' +
      '.mtg-participant-modal-backdrop { position:absolute; inset:0; background:rgba(0,0,0,0.45); }' +
      '.mtg-participant-modal-card { position:relative; background:#fff; border-radius:12px; width:min(760px,100%); height:min(520px,calc(100% - 32px)); max-height:calc(100% - 32px); display:flex; flex-direction:column; box-shadow:0 20px 50px rgba(0,0,0,0.22); overflow:hidden; }' +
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
      '.mtg-participant-modal-foot .btn-outline { background:#fff; border:1px solid #d1d5db; color:#374151; }';
    document.head.appendChild(style);
  }

  function ensureModal() {
    if (document.getElementById('mtg-participant-modal')) return;
    const host = document.getElementById('sub-meetings');
    if (!host) return;
    host.insertAdjacentHTML('beforeend',
      '<div class="mtg-participant-modal" id="mtg-participant-modal" style="display:none">' +
        '<div class="mtg-participant-modal-backdrop" id="mtg-participant-modal-backdrop"></div>' +
        '<div class="mtg-participant-modal-card">' +
          '<div class="mtg-participant-modal-head">' +
            '<span>参加者を選択</span>' +
            '<button type="button" class="mtg-participant-modal-close" id="mtg-participant-modal-close" aria-label="閉じる">×</button>' +
          '</div>' +
          '<div class="mtg-participant-modal-body">' +
            '<div class="mtg-participant-org-layout">' +
              '<div class="mtg-participant-tree-pane">' +
                '<div class="mtg-participant-tree" id="mtg-participant-org-tree"></div>' +
              '</div>' +
              '<div class="mtg-participant-users-pane">' +
                '<div class="mtg-participant-users-head">名称</div>' +
                '<div class="mtg-participant-users-list" id="mtg-participant-user-list"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="mtg-participant-modal-foot">' +
            '<button type="button" class="btn-save" id="mtg-participant-ok">OK</button>' +
            '<button type="button" class="btn-outline" id="mtg-participant-cancel">キャンセル</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
    bindModal();
  }

  function bindModal() {
    const close = () => closeMeetingParticipantPicker();
    document.getElementById('mtg-participant-modal-close')?.addEventListener('click', close);
    document.getElementById('mtg-participant-cancel')?.addEventListener('click', close);
    document.getElementById('mtg-participant-modal-backdrop')?.addEventListener('click', close);
    document.getElementById('mtg-participant-ok')?.addEventListener('click', applyMeetingParticipantPicker);
  }

  function getOrgUsersBase() {
    if (global.QM_ORG_USERS && global.QM_ORG_USERS.length) return global.QM_ORG_USERS;
    return Object.keys(USER_ORG_MAP).map(function(name) {
      const org = USER_ORG_MAP[name];
      return { name: name, dept: org.dept || '' };
    });
  }

  function getEnrichedUsers() {
    const base = getOrgUsersBase();
    return base.map(function(u) {
      const org = USER_ORG_MAP[u.name] || { dept: u.dept };
      const co = MEETING_ORG.find(function(c) { return c.id === org.company; });
      return {
        name: u.name,
        dept: org.dept || u.dept || '',
        companyId: org.company || '',
        companyName: co ? co.name : ''
      };
    });
  }

  function usersForPickerTreeNode(nodeId) {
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

  function renderPickerOrgTree() {
    const el = document.getElementById('mtg-participant-org-tree');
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
    MEETING_ORG.forEach(function(co) {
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
    const el = document.getElementById('mtg-participant-user-list');
    if (!el) return;
    const users = usersForPickerTreeNode(pickerTreeNode);
    const chairName = getChairName();
    if (!users.length) {
      el.innerHTML = '<div class="mtg-participant-user-empty">該当するユーザーがいません</div>';
      return;
    }
    el.innerHTML = users.map(function(u) {
      if (u.name === chairName) return '';
      const checked = pickerChecked.has(u.name) ? ' checked' : '';
      const orgLabel = u.companyName
        ? '<span class="mtg-participant-user-org">' + escHtml(u.companyName) + '</span>'
        : (u.dept ? '<span class="mtg-participant-user-org mtg-participant-user-dept">' + escHtml(u.dept) + '</span>' : '');
      return '<label class="mtg-participant-user-row">' +
        '<input type="checkbox" class="mtg-participant-user-cb" data-name="' + escHtml(u.name) + '"' + checked + '>' +
        '<span class="mtg-participant-user-icon" aria-hidden="true">👤</span>' +
        '<span class="mtg-participant-user-name">' + escHtml(u.name) + '</span>' +
        orgLabel +
      '</label>';
    }).join('');

    el.querySelectorAll('.mtg-participant-user-cb').forEach(function(cb) {
      cb.onchange = function() {
        const name = cb.getAttribute('data-name');
        if (!name) return;
        if (cb.checked) pickerChecked.add(name);
        else pickerChecked.delete(name);
      };
    });
  }

  function getChairName() {
    const m = global.getCurrentMeeting && global.getCurrentMeeting();
    const chair = m && m.participants ? m.participants.find(function(p) {
      return normalizeParticipantRole(p.role) === '司会' && p.name;
    }) : null;
    return chair ? chair.name : (global.QM_CURRENT_USER || '');
  }

  function getChairParticipant() {
    const m = global.getCurrentMeeting && global.getCurrentMeeting();
    if (m && m.participants) {
      const chair = m.participants.find(function(p) {
        return normalizeParticipantRole(p.role) === '司会' && p.name;
      });
      if (chair) {
        return {
          name: chair.name,
          dept: chair.dept || (global.getUserDept ? global.getUserDept(chair.name) : ''),
          role: '司会'
        };
      }
    }
    const user = global.QM_CURRENT_USER || '';
    return {
      name: user,
      dept: global.getUserDept ? global.getUserDept(user) : '',
      role: '司会'
    };
  }

  function openMeetingParticipantPicker() {
    const m = global.getCurrentMeeting && global.getCurrentMeeting();
    if (!m) return;
    ensureStyles();
    ensureModal();
    pickerChecked = new Set(
      (m.participants || [])
        .filter(function(p) { return p.name && normalizeParticipantRole(p.role) === '参加者'; })
        .map(function(p) { return p.name; })
    );
    pickerTreeNode = 'all';
    renderPickerOrgTree();
    renderPickerUserList();
    const modal = document.getElementById('mtg-participant-modal');
    if (modal) modal.style.display = 'flex';
  }

  function closeMeetingParticipantPicker() {
    const modal = document.getElementById('mtg-participant-modal');
    if (modal) modal.style.display = 'none';
  }

  function applyMeetingParticipantPicker() {
    const m = global.getCurrentMeeting && global.getCurrentMeeting();
    if (!m) return;
    const chair = getChairParticipant();
    const participants = [chair];
    pickerChecked.forEach(function(name) {
      if (name === chair.name) return;
      participants.push({
        name: name,
        dept: global.getUserDept ? global.getUserDept(name) : '',
        role: '参加者'
      });
    });
    m.participants = participants;
    closeMeetingParticipantPicker();
    global.renderMeetingParticipants(participants);
  }

  function renderMeetingParticipants(rows) {
    const tbody = document.getElementById('mtg-participants-tbody');
    if (!tbody) return;
    const edit = global.__meetingEditMode === true;
    const list = (rows || []).map(function(p) {
      return {
        name: p.name,
        dept: p.dept || (p.name && global.getUserDept ? global.getUserDept(p.name) : ''),
        role: normalizeParticipantRole(p.role)
      };
    });
    tbody.innerHTML = list.map(function(p, i) {
      const isChair = p.role === '司会';
      if (edit) {
        return '<tr>' +
          '<td>' + escHtml(p.name) + '</td>' +
          '<td>' + escHtml(p.dept || '—') + '</td>' +
          '<td>' + escHtml(p.role) + '</td>' +
          '<td>' + (isChair ? '' : '<button type="button" class="qm-part-del" title="削除" onclick="meetingRemoveParticipant(' + i + ')">×</button>') + '</td>' +
        '</tr>';
      }
      return '<tr><td>' + escHtml(p.name) + '</td><td>' + escHtml(p.dept || '—') + '</td><td>' + escHtml(p.role) + '</td><td></td></tr>';
    }).join('');
  }

  global.openMeetingParticipantPicker = openMeetingParticipantPicker;
  global.closeMeetingParticipantPicker = closeMeetingParticipantPicker;
  global.renderMeetingParticipants = renderMeetingParticipants;
  global.meetingAddParticipant = openMeetingParticipantPicker;
})(window);
