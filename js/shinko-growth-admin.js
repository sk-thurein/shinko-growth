// Extracted from shinko-growth-admin.html
function doLogin() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app-screen').classList.add('visible');
}

function doLogout() {
  document.getElementById('app-screen').classList.remove('visible');
  document.getElementById('login-screen').style.display = 'flex';
}

function expandQuickMenuNav() {
  const group = document.getElementById('nav-qm-group');
  if (group) group.classList.add('open');
}
function collapseQuickMenuNav() {
  const group = document.getElementById('nav-qm-group');
  if (group) group.classList.remove('open');
  document.querySelectorAll('#nav-qm-dropdown .nav-item').forEach(n => n.classList.remove('active'));
}
function toggleQuickMenuDropdown() {
  const group = document.getElementById('nav-qm-group');
  if (!group) return;
  if (group.classList.contains('open')) collapseQuickMenuNav();
  else expandQuickMenuNav();
}

function expandMasterNav() {
  const group = document.getElementById('nav-master-group');
  if (group) group.classList.add('open');
}
function collapseMasterNav() {
  const group = document.getElementById('nav-master-group');
  if (group) group.classList.remove('open');
  document.querySelectorAll('#nav-master-dropdown .nav-item').forEach(n => n.classList.remove('active'));
}
function toggleMasterNavDropdown() {
  const group = document.getElementById('nav-master-group');
  if (!group) return;
  if (group.classList.contains('open')) collapseMasterNav();
  else expandMasterNav();
}

function showPage(pageId, el) {
  if (pageId !== 'quickmenu') collapseQuickMenuNav();
  const masterPages = ['roleMaster', 'facilityMaster'];
  if (!masterPages.includes(pageId)) collapseMasterNav();
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('#sidebar-main-nav .nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('#nav-qm-dropdown .nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('#nav-master-dropdown .nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + pageId).classList.add('active');
  if (masterPages.includes(pageId)) {
    expandMasterNav();
    const trigger = document.getElementById('nav-master-trigger');
    if (trigger) trigger.classList.add('active');
  if (el) el.classList.add('active');
  } else if (el) {
    el.classList.add('active');
  }
  const titles = {
    dashboard: 'ダッシュボード',
    kpi: 'KGI・KPI',
    inbox: 'お知らせ',
    notices: 'お知らせ管理',
    employees: '社員管理',
    recruitment: '採用管理',
    roleMaster: '役職',
    facilityMaster: '設備',
    tasks: 'タスク管理',
    quickmenu: 'クイックメニュー',
    ai: '心幸AIアシスタント',
    settings: '設定'
  };
  document.getElementById('page-title').textContent = titles[pageId] || '';
  if (pageId === 'kpi' && document.getElementById('kgi-period-filter')) renderAdminKpiPeriodFilter();
  if (pageId === 'notices') initNoticeAdminPage();
  if (pageId === 'employees') initEmployeeAdminPage();
  if (pageId === 'recruitment') initRecruitmentAdminPage();
  if (pageId === 'roleMaster') initRoleMasterPage();
  if (pageId === 'facilityMaster') initFacilityMasterPage();
  if (pageId === 'tasks') initTaskMngPage();
}

function showSubPage(sub, el, options) {
  const fromManage = options && options.fromManage;
  if (fromManage) collapseQuickMenuNav();
  else expandQuickMenuNav();
  collapseMasterNav();
  document.querySelectorAll('#sidebar-main-nav .nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('#nav-qm-dropdown .nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('#nav-master-dropdown .nav-item').forEach(n => n.classList.remove('active'));
  const trigger = document.getElementById('nav-qm-trigger');
  if (fromManage) {
    if (el) el.classList.add('active');
  } else {
    if (trigger) trigger.classList.add('active');
    if (el) el.classList.add('active');
  }
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-quickmenu').classList.add('active');
  ['schedule','facility','meetings','webvideo','webvideomng','oneonone','documents','orgchart','evaluation','evaluationmng'].forEach(s => {
    const subEl = document.getElementById('sub-' + s);
    if (subEl) subEl.style.display = s === sub ? 'block' : 'none';
  });
  const labels = {
    schedule: 'スケジュール',
    facility: '設備予約',
    meetings: '会議議事録',
    documents: '文書管理',
    webvideo: 'Web動画',
    webvideomng: 'Web動画管理',
    oneonone: '1on1',
    orgchart: '組織図',
    evaluation: '評価',
    evaluationmng: '評価管理'
  };
  const label = labels[sub] || 'クイックメニュー';
  document.getElementById('page-title').textContent = label;
  if (sub === 'schedule') initSchedulePage();
  if (sub === 'facility') initFacilityPage();
  if (sub === 'meetings') initMeetingsPage();
  if (sub === 'oneonone') initOneOnOnePage();
  if (sub === 'documents') initDocumentsPage();
  if (sub === 'webvideo') initWebVideoPage();
  if (sub === 'webvideomng') initWebVideoAdminPage();
  if (sub === 'orgchart') initOrgChartBuilder(document.getElementById('oc-builder'));
  if (sub === 'evaluation') initEvaluationPage('personal');
  if (sub === 'evaluationmng') initEvaluationPage('manage');
}

/* ===== Admin custom クイックメニュー ===== */
const QM_CUSTOM_KEY = 'shinko-admin-qm-custom';
let qmCustomItems = [];
let qmCustomIconDraft = '';

function loadQmCustomItems() {
  try {
    const saved = localStorage.getItem(QM_CUSTOM_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return [];
}
function persistQmCustomItems() {
  localStorage.setItem(QM_CUSTOM_KEY, JSON.stringify(qmCustomItems));
}
function qmEsc(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function qmNormalizeUrl(url) {
  const u = (url || '').trim();
  if (!u) return '';
  if (/^https?:\/\//i.test(u)) return u;
  return 'https://' + u;
}
function qmOpenCustomLink(url) {
  const target = qmNormalizeUrl(url);
  if (target) window.open(target, '_blank', 'noopener,noreferrer');
}
function renderAdminQmCustom() {
  const dash = document.getElementById('qm-custom-dashboard-items');
  const nav = document.getElementById('nav-qm-custom-items');
  qmCustomItems = loadQmCustomItems();
  const html = qmCustomItems.map(item =>
    '<div class="quick-btn qm-custom-item" onclick="qmOpenCustomLink(' + JSON.stringify(item.url) + ')" title="' + qmEsc(item.url) + '">' +
    '<button type="button" class="qm-custom-del" onclick="event.stopPropagation();qmDeleteCustomItem(' + item.id + ')" title="削除">×</button>' +
    '<img class="qb-icon-img" src="' + item.iconDataUrl + '" alt="">' +
    '<span class="qb-label">' + qmEsc(item.name) + '</span></div>'
  ).join('');
  if (dash) dash.innerHTML = html;
  if (nav) {
    nav.innerHTML = qmCustomItems.map(item =>
      '<div class="nav-item nav-sub nav-qm-custom" onclick="qmOpenCustomLink(' + JSON.stringify(item.url) + ')">' +
      '<img class="nav-icon-img" src="' + item.iconDataUrl + '" alt=""> ' + qmEsc(item.name) + '</div>'
    ).join('');
  }
}
function qmOpenAddModal() {
  qmCustomIconDraft = '';
  const preview = document.getElementById('qm-icon-preview');
  const hint = document.getElementById('qm-icon-hint');
  const name = document.getElementById('qm-custom-name');
  const url = document.getElementById('qm-custom-url');
  const file = document.getElementById('qm-icon-file');
  if (preview) { preview.src = ''; preview.classList.remove('visible'); }
  if (hint) hint.style.display = 'block';
  if (name) name.value = '';
  if (url) url.value = '';
  if (file) file.value = '';
  document.getElementById('qm-custom-modal').classList.add('open');
}
function qmCloseAddModal() {
  document.getElementById('qm-custom-modal').classList.remove('open');
}
function qmIconFileChanged(input) {
  const file = input.files && input.files[0];
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    qmCustomIconDraft = e.target.result;
    const preview = document.getElementById('qm-icon-preview');
    const hint = document.getElementById('qm-icon-hint');
    if (preview) { preview.src = qmCustomIconDraft; preview.classList.add('visible'); }
    if (hint) hint.style.display = 'none';
  };
  reader.readAsDataURL(file);
}
function qmSaveCustomItem() {
  const name = document.getElementById('qm-custom-name').value.trim();
  const url = document.getElementById('qm-custom-url').value.trim();
  if (!name) { document.getElementById('qm-custom-name').focus(); alert('表示名を入力してください。'); return; }
  if (!url) { document.getElementById('qm-custom-url').focus(); alert('リンクURLを入力してください。'); return; }
  if (!qmCustomIconDraft) { alert('アイコン画像をアップロードしてください。'); return; }
  qmCustomItems = loadQmCustomItems();
  const nextId = qmCustomItems.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1;
  qmCustomItems.push({ id: nextId, name, url: qmNormalizeUrl(url), iconDataUrl: qmCustomIconDraft });
  persistQmCustomItems();
  renderAdminQmCustom();
  qmCloseAddModal();
}
function qmDeleteCustomItem(id) {
  if (!confirm('このクイックメニューを削除しますか？')) return;
  qmCustomItems = loadQmCustomItems().filter(x => x.id !== id);
  persistQmCustomItems();
  renderAdminQmCustom();
}

/* ===== 会議議事録 / 1on1 ===== */
const QM_CAN_MANAGE = true;
const QM_OON_CAN_MANAGE = false;
const QM_CURRENT_USER = '山田 太郎';
window.QM_CURRENT_USER = QM_CURRENT_USER;
const QM_ORG_USERS = [
  { name:'山田 太郎', dept:'営業部' }, { name:'佐藤 花子', dept:'営業部' }, { name:'田中 健一', dept:'営業部' },
  { name:'高橋 美咲', dept:'営業部' }, { name:'渡辺 誠', dept:'営業部' }, { name:'佐藤 健', dept:'開発部' },
  { name:'鈴木 一郎', dept:'開発部' }, { name:'伊藤 由紀', dept:'人事部' }
];
function getUserDept(name) {
  const u = QM_ORG_USERS.find(x => x.name === name);
  return u ? u.dept : '';
}
function updateMeetingFormTitle() {
  const el = document.getElementById('mtg-form-title');
  if (el) el.textContent = meetingIsNew ? '議事録新規作成' : '議事録詳細';
}
const QM_OON_MEMBERS = ['佐藤 花子', '田中 健一', '高橋 美咲', '渡辺 誠'];
const QM_PARTICIPANT_ROLES = ['司会', '参加者'];
function normalizeParticipantRole(role) {
  return role === '司会' ? '司会' : '参加者';
}
let meetings = [
  { id:1, dateStart:'2026-05-20', timeStart:'10:00', dateEnd:'2026-05-20', timeEnd:'11:30', title:'2026年5月定例会議', summary:'月次の進捗共有と課題整理を実施。各部門から報告あり。', creator:'山田 太郎', updatedAt:'2026/05/20 12:00', updatedBy:'山田 太郎',
    participants:[{name:'山田 太郎',dept:'営業部',role:'司会'},{name:'佐藤 花子',dept:'営業部',role:'参加者'},{name:'田中 健一',dept:'営業部',role:'参加者'}],
    attachments:['定例議事録_0520.pdf','売上資料.xlsx'],
    agendaItems:[{topic:'前月実績の振り返り',response:'目標比92%で着地',owner:'山田 太郎'},{topic:'今月の重点施策',response:'新規開拓100社計画を確認',owner:'佐藤 花子'}] },
  { id:2, dateStart:'2026-05-07', timeStart:'14:00', dateEnd:'2026-05-07', timeEnd:'15:00', title:'プロジェクト進捗会議', summary:'新規システム導入プロジェクトの進捗確認。', creator:'佐藤 花子', updatedAt:'2026/05/07 15:30', updatedBy:'佐藤 花子',
    participants:[{name:'佐藤 花子',dept:'営業部',role:'司会'},{name:'山田 太郎',dept:'営業部',role:'参加者'}],
    attachments:['進捗報告.pptx'], agendaItems:[{topic:'マイルストーン確認',response:'設計フェーズ完了',owner:'佐藤 花子'}] },
  { id:3, dateStart:'2026-04-10', timeStart:'10:00', dateEnd:'2026-04-10', timeEnd:'11:00', title:'2026年4月定例会議', summary:'四半期の振り返りと次月の方針共有。', creator:'山田 太郎', updatedAt:'2026/04/10 11:30', updatedBy:'山田 太郎',
    participants:[{name:'山田 太郎',dept:'営業部',role:'司会'}], attachments:[], agendaItems:[{topic:'四半期レビュー',response:'目標達成',owner:'山田 太郎'}] },
  { id:4, dateStart:'2026-04-05', timeStart:'13:00', dateEnd:'2026-04-05', timeEnd:'14:30', title:'採用会議', summary:'新卒採用の面接結果と内定候補の選考。', creator:'伊藤 由紀', updatedAt:'2026/04/05 15:00', updatedBy:'伊藤 由紀',
    participants:[{name:'伊藤 由紀',dept:'人事部',role:'司会'},{name:'山田 太郎',dept:'営業部',role:'参加者'}], attachments:['面接評価シート.pdf'], agendaItems:[{topic:'候補者評価',response:'A候補を推薦',owner:'伊藤 由紀'}] }
];
let oneOnOnes = [
  { id:4, date:'2026-07-03', timeStart:'14:00', timeEnd:'14:30', boss:'鈴木 部長', member:'佐藤 花子', status:'予定', place:'会議室A',
    positive:'（記録未入力）', issues:'', nextSteps:'', progress:'', updatedAt:'2026/06/25 09:00', updatedBy:'鈴木 部長' },
  { id:5, date:'2026-07-10', timeStart:'11:00', timeEnd:'11:30', boss:'鈴木 部長', member:'田中 健一', status:'予定', place:'会議室B',
    positive:'（記録未入力）', issues:'', nextSteps:'', progress:'', updatedAt:'2026/06/26 11:00', updatedBy:'鈴木 部長' },
  { id:1, date:'2026-05-20', timeStart:'10:00', timeEnd:'10:30', boss:'鈴木 部長', member:'山田 太郎', status:'完了', place:'会議室B',
    positive:'新規顧客開拓で好調。チーム内での情報共有も良好。', issues:'既存顧客フォローの工数不足が課題。', nextSteps:'来月は既存顧客訪問を週2件確保する。', progress:'Q2個人KPIは達成見込み80%。',
    updatedAt:'2026/05/20 10:45', updatedBy:'鈴木 部長' },
  { id:2, date:'2026-05-08', timeStart:'11:00', timeEnd:'11:30', boss:'鈴木 部長', member:'山田 太郎', status:'完了', place:'会議室A',
    positive:'提案資料の質が向上。', issues:'大型案件のクロージングに時間がかかっている。', nextSteps:'次回までにA社提案の最終版を完成させる。', progress:'新規契約数は目標の80%。',
    updatedAt:'2026/05/08 11:35', updatedBy:'鈴木 部長' },
  { id:3, date:'2026-04-10', timeStart:'15:00', timeEnd:'15:30', boss:'鈴木 部長', member:'山田 太郎', status:'完了', place:'オンライン',
    positive:'スキルアップ研修への意欲が高い。', issues:'商談数は足りているが成約率に課題。', nextSteps:'ロールプレイ研修に参加する。', progress:'商談数は目標達成、成約率は改善中。',
    updatedAt:'2026/04/10 15:40', updatedBy:'鈴木 部長' }
];
let selectedMeetingId = null;
let meetingEditMode = false;
let meetingIsNew = false;
let selectedOneOnOneId = null;
let oneOnOneEditMode = false;
let meetingIdSeq = 5;
let oneOnOneIdSeq = 6;

const WEEKDAYS_JP = ['日','月','火','水','木','金','土'];
function qmFmtDatetime(dateStr, timeStart, timeEnd) {
  if (!dateStr) return '—';
  const p = dateStr.split('-');
  const d = new Date(parseInt(p[0]), parseInt(p[1]) - 1, parseInt(p[2]));
  const wd = WEEKDAYS_JP[d.getDay()];
  const base = p[0] + '/' + p[1] + '/' + p[2] + '（' + wd + '）';
  if (timeStart && timeEnd) return base + ' ' + timeStart + ' - ' + timeEnd;
  if (timeStart) return base + ' ' + timeStart;
  return base;
}
function applyQmManageVisibility() {
  document.querySelectorAll('.qm-manage-only').forEach(el => { el.style.display = QM_CAN_MANAGE ? '' : 'none'; });
  document.querySelectorAll('.qm-oon-manage-only').forEach(el => { el.style.display = QM_OON_CAN_MANAGE ? '' : 'none'; });
}
function initMeetingsPage() {
  applyQmManageVisibility();
  if (typeof MeetingFacilityPicker !== 'undefined') MeetingFacilityPicker.init();
  meetingShowListView();
}
function initOneOnOnePage() {
  applyQmManageVisibility();
  if (typeof MeetingFacilityPicker !== 'undefined') MeetingFacilityPicker.init();
  const sel = document.getElementById('oon-create-member');
  if (sel && !sel.options.length) {
    sel.innerHTML = QM_OON_MEMBERS.map(m => '<option value="' + m + '">' + m + '</option>').join('');
  }
  oneOnOneShowListView();
}
function getFilteredMeetings() {
  return meetings.slice();
}
function renderMeetingList() {
  const tbody = document.getElementById('mtg-list-tbody');
  const countEl = document.getElementById('mtg-count-label');
  if (!tbody) return;
  const list = getFilteredMeetings();
  if (countEl) countEl.textContent = '全 ' + list.length + ' 件';
  tbody.innerHTML = list.map(m => {
    const cls = selectedMeetingId === m.id ? 'active' : '';
    return `<tr class="${cls}" onclick="selectMeeting(${m.id})">
      <td class="qm-row-datetime col-datetime">${qmFmtDatetime(m.dateStart, m.timeStart, m.timeEnd)}</td>
      <td><div class="qm-row-title">${m.title}</div><div class="qm-row-sub">${m.summary}</div></td>
      <td class="col-author">${m.creator}</td>
      <td class="col-action"><button type="button" class="qm-link-btn" onclick="event.stopPropagation();selectMeeting(${m.id})">詳細</button></td>
    </tr>`;
  }).join('') || '<tr><td colspan="4" style="text-align:center;color:#9ca3af;padding:24px;">会議がありません</td></tr>';
}
function selectMeeting(id) {
  selectedMeetingId = id;
  meetingIsNew = false;
  meetingEditMode = false;
  renderMeetingList();
  renderMeetingDetail();
  meetingShowDetailView();
}
function meetingShowListView() {
  const layout = document.querySelector('#sub-meetings .qm-layout');
  if (layout) layout.classList.remove('qm-layout--detail-view');
  const backBtn = document.getElementById('mtg-back-list-btn');
  if (backBtn) backBtn.style.display = 'none';
  selectedMeetingId = null;
  meetingIsNew = false;
  meetingEditMode = false;
  renderMeetingList();
}
function meetingShowDetailView() {
  const layout = document.querySelector('#sub-meetings .qm-layout');
  if (layout) layout.classList.add('qm-layout--detail-view');
  const backBtn = document.getElementById('mtg-back-list-btn');
  if (backBtn) backBtn.style.display = '';
}
function meetingResetToNew() {
  meetingShowListView();
}
function meetingNew() {
  if (!QM_CAN_MANAGE) return;
  selectedMeetingId = null;
  meetingIsNew = true;
  meetingEditMode = true;
  const today = '2026-05-20';
  document.getElementById('mtg-d-start').value = today;
  document.getElementById('mtg-t-start').value = '10:00';
  document.getElementById('mtg-d-end').value = today;
  document.getElementById('mtg-t-end').value = '11:00';
  document.getElementById('mtg-title').value = '';
  document.getElementById('mtg-summary').value = '';
  const myDept = getUserDept(QM_CURRENT_USER) || '営業部';
  meetings._draft = { participants:[{name:QM_CURRENT_USER,dept:myDept,role:'司会'}], attachments:[], agendaItems:[{topic:'',response:'',owner:''}], place:'', facilityId:null };
  if (typeof MeetingFacilityPicker !== 'undefined') MeetingFacilityPicker.clearSelection('meeting');
  renderMeetingParticipants(meetings._draft.participants);
  renderMeetingAgenda(meetings._draft.agendaItems);
  renderMeetingFiles([]);
  document.getElementById('mtg-updated-at').textContent = '更新日：—';
  document.getElementById('mtg-updated-by').textContent = '更新者：—';
  updateMeetingFormTitle();
  meetingSetEditMode(true);
  meetingShowDetailView();
  renderMeetingList();
}
function getCurrentMeeting() {
  if (meetingIsNew) return meetings._draft || null;
  return meetings.find(m => m.id === selectedMeetingId) || null;
}
function renderMeetingDetail() {
  const m = meetings.find(x => x.id === selectedMeetingId);
  if (!m) { meetingShowListView(); return; }
  document.getElementById('mtg-d-start').value = m.dateStart;
  document.getElementById('mtg-t-start').value = m.timeStart;
  document.getElementById('mtg-d-end').value = m.dateEnd;
  document.getElementById('mtg-t-end').value = m.timeEnd;
  document.getElementById('mtg-title').value = m.title;
  document.getElementById('mtg-summary').value = m.summary;
  if (typeof MeetingFacilityPicker !== 'undefined') {
    MeetingFacilityPicker.setSelection('meeting', m.facilityId ? { facilityId: m.facilityId, displayName: m.place || '' } : null);
    if (!m.facilityId) {
      const placeLabel = document.getElementById('mtg-facility-label');
      if (placeLabel) {
        placeLabel.textContent = m.place || '—';
        placeLabel.classList.toggle('is-empty', !m.place);
      }
    }
  }
  if (typeof GrowTextarea !== 'undefined') GrowTextarea.collapse(document.getElementById('mtg-summary'));
  renderMeetingParticipants(m.participants);
  renderMeetingAgenda(m.agendaItems);
  renderMeetingFiles(m.attachments);
  document.getElementById('mtg-updated-at').textContent = '更新日：' + m.updatedAt;
  document.getElementById('mtg-updated-by').textContent = '更新者：' + m.updatedBy;
  updateMeetingFormTitle();
  meetingSetEditMode(meetingEditMode);
}
function meetingSetEditMode(edit) {
  if (!QM_CAN_MANAGE) edit = false;
  meetingEditMode = edit;
  window.__meetingEditMode = edit;
  const fields = ['mtg-d-start','mtg-t-start','mtg-d-end','mtg-t-end','mtg-title','mtg-summary'];
  fields.forEach(id => { const el = document.getElementById(id); if (el) el.disabled = !edit; });
  document.querySelectorAll('.qm-mtg-edit-only').forEach(el => { el.style.display = edit ? '' : 'none'; });
  document.getElementById('mtg-detail-actions-view').style.display = (edit || meetingIsNew || !QM_CAN_MANAGE) ? 'none' : 'flex';
  document.getElementById('mtg-detail-actions-edit').style.display = (edit || meetingIsNew) ? 'flex' : 'none';
  renderMeetingParticipants(getCurrentMeeting()?.participants || []);
  renderMeetingAgenda(getCurrentMeeting()?.agendaItems || []);
}
function meetingCancelEdit() {
  meetingShowListView();
}
function meetingRemoveParticipant(i) {
  const m = getCurrentMeeting();
  if (!m || !m.participants) return;
  if (normalizeParticipantRole(m.participants[i].role) === '司会') return;
  m.participants.splice(i, 1);
  renderMeetingParticipants(m.participants);
}
function renderMeetingAgenda(rows) {
  const tbody = document.getElementById('mtg-agenda-tbody');
  if (!tbody) return;
  const edit = meetingEditMode;
  tbody.innerHTML = (rows || []).map((a, i) => edit ? `<tr>
    <td class="mtg-col-num">${i + 1}</td>
    <td class="mtg-col-topic"><textarea class="grow-textarea" data-grow-min="80" rows="3" oninput="meetingUpdateAgenda(${i},'topic',this.value)">${a.topic}</textarea></td>
    <td class="mtg-col-response"><textarea class="grow-textarea" data-grow-min="80" rows="3" oninput="meetingUpdateAgenda(${i},'response',this.value)">${a.response}</textarea></td>
    <td class="mtg-col-owner"><input type="text" class="mtg-agenda-owner" value="${a.owner}" onchange="meetingUpdateAgenda(${i},'owner',this.value)"></td>
  </tr>` : `<tr><td class="mtg-col-num">${i + 1}</td><td class="mtg-col-topic">${a.topic}</td><td class="mtg-col-response">${a.response}</td><td class="mtg-col-owner">${a.owner}</td></tr>`).join('');
  if (edit && typeof GrowTextarea !== 'undefined') GrowTextarea.init(tbody);
}
function renderMeetingFiles(files) {
  const list = document.getElementById('mtg-file-list');
  if (!list) return;
  const edit = meetingEditMode;
  list.innerHTML = (files || []).map((f, i) => `<div class="qm-file-item"><span>📎 ${f}</span>${edit ? '<button type="button" class="qm-file-remove" onclick="meetingRemoveFile(' + i + ')">×</button>' : ''}</div>`).join('') || (edit ? '' : '<span style="font-size:12px;color:#9ca3af">添付ファイルはありません</span>');
}
function meetingUpdateAgenda(i, key, val) {
  const m = getCurrentMeeting(); if (!m || !m.agendaItems[i]) return;
  m.agendaItems[i][key] = val;
}
function meetingAddAgendaRow() {
  const m = getCurrentMeeting(); if (!m) return;
  if (!m.agendaItems) m.agendaItems = [];
  m.agendaItems.push({topic:'',response:'',owner:''});
  renderMeetingAgenda(m.agendaItems);
}
function meetingFileSelected() {
  const m = getCurrentMeeting(); if (!m) return;
  const input = document.getElementById('mtg-file-input');
  if (!input || !input.files) return;
  if (!m.attachments) m.attachments = [];
  [...input.files].forEach(f => m.attachments.push(f.name));
  input.value = '';
  renderMeetingFiles(m.attachments);
}
function meetingRemoveFile(i) {
  const m = getCurrentMeeting(); if (!m || !m.attachments) return;
  m.attachments.splice(i, 1);
  renderMeetingFiles(m.attachments);
}
function meetingSave() {
  const data = {
    dateStart: document.getElementById('mtg-d-start').value,
    timeStart: document.getElementById('mtg-t-start').value,
    dateEnd: document.getElementById('mtg-d-end').value,
    timeEnd: document.getElementById('mtg-t-end').value,
    title: document.getElementById('mtg-title').value.trim(),
    summary: document.getElementById('mtg-summary').value.trim()
  };
  if (!data.title || !data.dateStart) { alert('議題と開催日は必須です。'); return; }
  const facSel = typeof MeetingFacilityPicker !== 'undefined' ? MeetingFacilityPicker.getSelection('meeting') : null;
  const place = facSel ? facSel.displayName : '';
  const facilityId = facSel ? facSel.facilityId : null;
  const now = new Date();
  const updatedAt = now.getFullYear() + '/' + String(now.getMonth()+1).padStart(2,'0') + '/' + String(now.getDate()).padStart(2,'0') + ' ' + String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0');
  if (meetingIsNew) {
    const draft = meetings._draft || { participants:[], attachments:[], agendaItems:[] };
    meetings.push({ id: meetingIdSeq++, ...data, place, facilityId, creator: QM_CURRENT_USER, updatedAt, updatedBy: QM_CURRENT_USER, participants: draft.participants || [], attachments: draft.attachments || [], agendaItems: draft.agendaItems || [] });
    delete meetings._draft;
    selectedMeetingId = meetings[meetings.length - 1].id;
    meetingIsNew = false;
    if (typeof MeetingFacilityPicker !== 'undefined') {
      MeetingFacilityPicker.syncToSchedule({
        title: data.title,
        date: data.dateStart,
        start: data.timeStart,
        end: data.timeEnd,
        location: place,
        facilityId: facilityId,
        users: (draft.participants || []).map(p => p.name).filter(Boolean)
      });
    }
  } else {
    const m = meetings.find(x => x.id === selectedMeetingId);
    if (!m) return;
    Object.assign(m, data, { place, facilityId, updatedAt, updatedBy: QM_CURRENT_USER });
  }
  meetingEditMode = false;
  updateMeetingFormTitle();
  renderMeetingList();
  renderMeetingDetail();
  meetingShowDetailView();
  alert('議事録を保存しました');
}
function meetingDelete() {
  if (!selectedMeetingId) return;
  if (!confirm('この議事録を削除します。よろしいですか？')) return;
  meetings = meetings.filter(m => m.id !== selectedMeetingId);
  meetingResetToNew();
  renderMeetingList();
}
function getFilteredOneOnOnes() {
  const q = (document.getElementById('oon-search') || {}).value || '';
  return oneOnOnes.filter(o => !q || o.boss.includes(q) || o.member.includes(q));
}
function renderOneOnOneList() {
  const tbody = document.getElementById('oon-list-tbody');
  const countEl = document.getElementById('oon-count-label');
  if (!tbody) return;
  const list = getFilteredOneOnOnes();
  if (countEl) countEl.textContent = '全 ' + list.length + ' 件';
  tbody.innerHTML = list.map(o => {
    const stCls = o.status === '完了' ? 'qm-status-done' : 'qm-status-planned';
    return `<tr class="${selectedOneOnOneId === o.id ? 'active' : ''}" onclick="selectOneOnOne(${o.id})">
      <td class="qm-row-datetime col-datetime">${qmFmtDatetime(o.date, o.timeStart, o.timeEnd)}</td>
      <td class="col-person">${o.boss}</td>
      <td class="col-person">${o.member}</td>
      <td class="col-status"><span class="qm-status-badge ${stCls}">${o.status}</span></td>
      <td class="col-action"><button type="button" class="qm-link-btn" onclick="event.stopPropagation();selectOneOnOne(${o.id})">詳細</button></td>
    </tr>`;
  }).join('') || '<tr><td colspan="5" style="text-align:center;color:#9ca3af;padding:24px;">1on1記録がありません</td></tr>';
}
function selectOneOnOne(id, openEdit) {
  selectedOneOnOneId = id;
  oneOnOneEditMode = openEdit === true;
  renderOneOnOneList();
  renderOneOnOneDetail();
  oneOnOneShowDetailView();
}
function oneOnOneShowListView() {
  const layout = document.querySelector('#sub-oneonone .qm-layout');
  if (layout) layout.classList.remove('qm-layout--detail-view');
  selectedOneOnOneId = null;
  oneOnOneEditMode = false;
  const createPanel = document.getElementById('oon-create-panel');
  const detailContent = document.getElementById('oon-detail-content');
  const empty = document.getElementById('oon-detail-empty');
  if (createPanel) createPanel.style.display = 'none';
  if (detailContent) detailContent.style.display = 'none';
  if (empty) empty.style.display = 'none';
  renderOneOnOneList();
}
function oneOnOneShowDetailView() {
  const layout = document.querySelector('#sub-oneonone .qm-layout');
  if (layout) layout.classList.add('qm-layout--detail-view');
}
function oneOnOneResetToNew() {
  oneOnOneShowListView();
}
function oneOnOneNew() {
  if (!QM_OON_CAN_MANAGE) return;
  selectedOneOnOneId = null;
  oneOnOneEditMode = false;
  const dateEl = document.getElementById('oon-create-date');
  if (dateEl) dateEl.value = '';
  const startEl = document.getElementById('oon-create-t-start');
  const endEl = document.getElementById('oon-create-t-end');
  const placeEl = document.getElementById('oon-create-place');
  if (startEl) startEl.value = '10:00';
  if (endEl) endEl.value = '10:30';
  if (placeEl) placeEl.value = '';
  if (typeof MeetingFacilityPicker !== 'undefined') MeetingFacilityPicker.clearSelection('oon-create');
  const createPanel = document.getElementById('oon-create-panel');
  const detailContent = document.getElementById('oon-detail-content');
  const empty = document.getElementById('oon-detail-empty');
  if (createPanel) createPanel.style.display = '';
  if (detailContent) detailContent.style.display = 'none';
  if (empty) empty.style.display = 'none';
  oneOnOneShowDetailView();
  renderOneOnOneList();
}
function renderOneOnOneDetail() {
  const o = oneOnOnes.find(x => x.id === selectedOneOnOneId);
  if (!o) { oneOnOneShowListView(); return; }
  const createPanel = document.getElementById('oon-create-panel');
  const empty = document.getElementById('oon-detail-empty');
  if (createPanel) createPanel.style.display = 'none';
  if (empty) empty.style.display = 'none';
  document.getElementById('oon-detail-content').style.display = 'block';
  document.getElementById('oon-d-datetime').textContent = qmFmtDatetime(o.date, o.timeStart, o.timeEnd);
  document.getElementById('oon-d-place').textContent = o.place || '—';
  document.getElementById('oon-d-boss').textContent = o.boss;
  document.getElementById('oon-d-member').textContent = o.member;
  const positive = o.positive || '';
  const issues = o.issues || '';
  const nextSteps = o.nextSteps || '';
  const progress = o.progress || '';
  const other = o.other || '';
  document.getElementById('oon-d-positive').textContent = positive || '—';
  document.getElementById('oon-d-issues').textContent = issues || '—';
  document.getElementById('oon-d-next').textContent = nextSteps || '—';
  document.getElementById('oon-d-progress').textContent = progress || '—';
  document.getElementById('oon-d-other').textContent = other || '—';
  document.getElementById('oon-e-positive').value = positive;
  document.getElementById('oon-e-issues').value = issues;
  document.getElementById('oon-e-next').value = nextSteps;
  document.getElementById('oon-e-progress').value = progress;
  document.getElementById('oon-e-other').value = other;
  document.getElementById('oon-updated-at').textContent = '更新日：' + o.updatedAt;
  document.getElementById('oon-updated-by').textContent = '更新者：' + o.updatedBy;
  const tag = document.getElementById('oon-detail-tag');
  if (tag) tag.style.display = QM_OON_CAN_MANAGE ? 'none' : '';
  oneOnOneSetEditMode(oneOnOneEditMode);
}
function oneOnOneSetEditMode(edit) {
  if (!QM_OON_CAN_MANAGE) edit = false;
  oneOnOneEditMode = edit;
  document.querySelectorAll('#oon-detail-content .oon-view-field').forEach(el => { el.style.display = edit ? 'none' : ''; });
  document.querySelectorAll('#oon-detail-content .oon-edit-field').forEach(el => { el.style.display = edit ? '' : 'none'; });
  const viewActions = document.getElementById('oon-detail-actions-view');
  const editActions = document.getElementById('oon-detail-actions-edit');
  if (viewActions) viewActions.style.display = (edit || !QM_OON_CAN_MANAGE) ? 'none' : 'flex';
  if (editActions) editActions.style.display = (edit && QM_OON_CAN_MANAGE) ? 'flex' : 'none';
  if (edit && typeof GrowTextarea !== 'undefined') GrowTextarea.collapseAll(document.getElementById('oon-detail-content'));
}
function oneOnOneCancelEdit() {
  oneOnOneShowListView();
}
function oneOnOneSave() {
  if (!QM_OON_CAN_MANAGE) return;
  const o = oneOnOnes.find(x => x.id === selectedOneOnOneId);
  if (!o) return;
  o.positive = document.getElementById('oon-e-positive').value.trim();
  o.issues = document.getElementById('oon-e-issues').value.trim();
  o.nextSteps = document.getElementById('oon-e-next').value.trim();
  o.progress = document.getElementById('oon-e-progress').value.trim();
  o.other = document.getElementById('oon-e-other').value.trim();
  if (!o.other) { alert('「その他」は必須です。'); return; }
  const now = new Date();
  o.updatedAt = now.getFullYear() + '/' + String(now.getMonth() + 1).padStart(2, '0') + '/' + String(now.getDate()).padStart(2, '0') + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  o.updatedBy = QM_CURRENT_USER;
  if (o.positive && o.positive !== '（記録未入力）') o.status = '完了';
  oneOnOneEditMode = false;
  renderOneOnOneDetail();
  renderOneOnOneList();
}
function oneOnOneCreate() {
  if (!QM_OON_CAN_MANAGE) return;
  const member = document.getElementById('oon-create-member').value;
  const date = document.getElementById('oon-create-date').value;
  const timeStart = document.getElementById('oon-create-t-start').value;
  const timeEnd = document.getElementById('oon-create-t-end').value;
  if (!member || !date) { alert('部下と実施日は必須です。'); return; }
  const facSel = typeof MeetingFacilityPicker !== 'undefined' ? MeetingFacilityPicker.getSelection('oon-create') : null;
  const place = facSel ? facSel.displayName : '';
  const facilityId = facSel ? facSel.facilityId : null;
  const now = new Date();
  const updatedAt = now.getFullYear() + '/' + String(now.getMonth()+1).padStart(2,'0') + '/' + String(now.getDate()).padStart(2,'0') + ' ' + String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0');
  const rec = { id: oneOnOneIdSeq++, date, timeStart, timeEnd, boss: QM_CURRENT_USER, member, status:'予定', place, facilityId,
    positive:'（記録未入力）', issues:'', nextSteps:'', progress:'', other:'', updatedAt, updatedBy: QM_CURRENT_USER };
  oneOnOnes.unshift(rec);
  if (typeof MeetingFacilityPicker !== 'undefined') {
    MeetingFacilityPicker.syncToSchedule({
      title: '1on1（' + member + '）',
      date: date,
      start: timeStart,
      end: timeEnd,
      location: place,
      facilityId: facilityId,
      users: [QM_CURRENT_USER, member]
    });
  }
  selectOneOnOne(rec.id, true);
  alert('1on1を作成しました。');
}

/* ===== 文書管理 ===== */
let docFolders = [
  { id:'root', name:'ルートフォルダ', parentId:null },
  { id:'f1', name:'規程・社内ルール', parentId:'root' },
  { id:'f2', name:'社内申請・依頼書', parentId:'root' },
  { id:'f3', name:'各サービス規約・申込書', parentId:'root' },
  { id:'f4', name:'マニュアル その他', parentId:'root' },
  { id:'f5', name:'編集中の文書', parentId:'root' }
];
let docFiles = [
  { id:1, folderId:'f1', name:'2026 心幸カレンダー', owner:'林 智之', registeredBy:'林 智之', registeredAt:'2026年02月09日(月) 11:48', updatedAt:'2026年03月05日(木) 14:23', comment:'2026年度版の社内カレンダーです。', attachment:'2026年心幸カレンダー.xlsx', fileSize:'16 KB', fileBlob:null },
  { id:2, folderId:'f1', name:'ISO27701個人情報取扱規程', owner:'中村 有沙', registeredBy:'中村 有沙', registeredAt:'2025年06月20日(金) 10:30', updatedAt:'2025/06/24(火) 09:49', comment:'個人情報保護マネジメントシステム規程', attachment:'ISO27701.pdf', fileSize:'248 KB', fileBlob:null },
  { id:3, folderId:'f1', name:'2026 心幸カレンダー', owner:'林 智之', registeredBy:'林 智之', registeredAt:'2023年12月10日(日) 09:00', updatedAt:'2023/12/15(金) 15:06', comment:'', attachment:'2026年心幸カレンダー.xlsx', fileSize:'15 KB', fileBlob:null },
  { id:4, folderId:'f1', name:'2026ISO27001運用規定', owner:'林 智之', registeredBy:'林 智之', registeredAt:'2023年12月10日(日) 09:00', updatedAt:'2023/12/15(金) 15:06', comment:'', attachment:'2026ISO27001運用規定.pdf', fileSize:'320 KB', fileBlob:null },
  { id:5, folderId:'f1', name:'20260705 2026版 心幸カレンダー', owner:'林 智之', registeredBy:'林 智之', registeredAt:'2026年07月01日(月) 08:00', updatedAt:'2026/07/05(金) 08:59', comment:'', attachment:'2026版心幸カレンダー.xlsx', fileSize:'15 KB', fileBlob:null },
  { id:6, folderId:'f1', name:'コーポレート・コンプライアンス', owner:'林 智之', registeredBy:'林 智之', registeredAt:'2026年03月20日(水) 14:00', updatedAt:'2026/03/29(金) 09:26', comment:'', attachment:'コーポレートコンプライアンス.pdf', fileSize:'180 KB', fileBlob:null },
  { id:7, folderId:'f1', name:'コーポレート・コンプライアンス 20260401更新', owner:'林 智之', registeredBy:'林 智之', registeredAt:'2026年04月01日(月) 09:00', updatedAt:'2026/04/01(月) 19:18', comment:'2026年4月1日改定版', attachment:'コンプライアンス20260401.pdf', fileSize:'185 KB', fileBlob:null },
  { id:8, folderId:'f1', name:'コンプライアンス規程', owner:'林 智之', registeredBy:'林 智之', registeredAt:'2026年03月20日(水) 14:00', updatedAt:'2026/03/29(金) 08:52', comment:'', attachment:'コンプライアンス規程.pdf', fileSize:'120 KB', fileBlob:null },
  { id:9, folderId:'f1', name:'コンプライアンス規程 20260401更新', owner:'林 智之', registeredBy:'林 智之', registeredAt:'2026年04月01日(月) 09:00', updatedAt:'2026/04/01(月) 18:46', comment:'', attachment:'コンプライアンス規程20260401.pdf', fileSize:'122 KB', fileBlob:null },
  { id:10, folderId:'f1', name:'社内規定20250101', owner:'林 智之', registeredBy:'林 智之', registeredAt:'2026年12月01日(日) 10:00', updatedAt:'2026/12/13(金) 14:31', comment:'2025年1月1日施行版', attachment:'社内規定20250101.pdf', fileSize:'95 KB', fileBlob:null },
  { id:11, folderId:'f1', name:'就業規則', owner:'林 智之', registeredBy:'林 智之', registeredAt:'2025年03月01日(土) 09:00', updatedAt:'2025/03/25(火) 10:22', comment:'最新版就業規則', attachment:'就業規則.pdf', fileSize:'210 KB', fileBlob:null },
  { id:12, folderId:'f2', name:'休暇申請書', owner:'伊藤 由紀', registeredBy:'伊藤 由紀', registeredAt:'2025年04月01日(火) 09:00', updatedAt:'2025/04/01(火) 10:00', comment:'有給・特休用', attachment:'休暇申請.xlsx', fileSize:'22 KB', fileBlob:null },
  { id:13, folderId:'f2', name:'経費精算依頼書', owner:'伊藤 由紀', registeredBy:'伊藤 由紀', registeredAt:'2025年04月01日(火) 09:00', updatedAt:'2025/04/01(火) 10:00', comment:'', attachment:'経費精算.xlsx', fileSize:'24 KB', fileBlob:null },
  { id:14, folderId:'f3', name:'クラウドサービス利用規約', owner:'林 智之', registeredBy:'林 智之', registeredAt:'2026年06月01日(土) 09:00', updatedAt:'2026/06/01(土) 09:00', comment:'', attachment:'クラウド利用規約.pdf', fileSize:'88 KB', fileBlob:null },
  { id:15, folderId:'f4', name:'営業マニュアル', owner:'山田 太郎', registeredBy:'山田 太郎', registeredAt:'2025年01月10日(金) 11:00', updatedAt:'2025/01/15(水) 14:20', comment:'営業部向け基本マニュアル', attachment:'営業マニュアル.pdf', fileSize:'1.2 MB', fileBlob:null },
  { id:16, folderId:'f5', name:'就業規則（改訂案）', owner:'中村 有沙', registeredBy:'中村 有沙', registeredAt:'2026年06月15日(月) 10:00', updatedAt:'2026/06/20(金) 16:30', comment:'編集中', attachment:'就業規則改訂案.docx', fileSize:'156 KB', fileBlob:null }
];
let selectedDocFolderId = 'f1';
let selectedDocIds = new Set();
let docIdSeq = 100;
let docFolderIdSeq = 10;
let docViewMode = 'list';
let selectedDocId = null;
let docCreatePendingFile = null;

function docEsc(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function docNowStr() {
  const now = new Date();
  const wd = WEEKDAYS_JP[now.getDay()];
  return now.getFullYear() + '年' + String(now.getMonth() + 1).padStart(2, '0') + '月' + String(now.getDate()).padStart(2, '0') + '日(' + wd + ') ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
}
function docNowStrShort() {
  const now = new Date();
  const wd = WEEKDAYS_JP[now.getDay()];
  return now.getFullYear() + '/' + String(now.getMonth() + 1).padStart(2, '0') + '/' + String(now.getDate()).padStart(2, '0') + '(' + wd + ') ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
}
function docFmtSize(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}
function docFileExt(name) {
  const m = String(name || '').match(/\.([^.]+)$/);
  return m ? m[1].toLowerCase() : 'other';
}
function docFileIconClass(name) {
  const ext = docFileExt(name);
  if (['xlsx','xls','csv'].includes(ext)) return 'xlsx';
  if (ext === 'pdf') return 'pdf';
  if (['doc','docx'].includes(ext)) return 'docx';
  if (['ppt','pptx'].includes(ext)) return 'pptx';
  return 'other';
}
function getDocFolder(id) { return docFolders.find(f => f.id === id); }
function getDocFolderPath(folderId) {
  if (folderId === 'root') return '文書管理 > ルートフォルダ';
  const parts = [];
  let cur = getDocFolder(folderId);
  while (cur && cur.id !== 'root') { parts.unshift(cur.name); cur = cur.parentId ? getDocFolder(cur.parentId) : null; }
  return '文書管理 > ' + parts.join(' > ');
}
function docSetView(mode) {
  docViewMode = mode;
  const list = document.getElementById('doc-view-list');
  const create = document.getElementById('doc-view-create');
  const detail = document.getElementById('doc-view-detail');
  if (list) list.style.display = mode === 'list' ? 'flex' : 'none';
  if (create) create.style.display = mode === 'create' ? 'flex' : 'none';
  if (detail) detail.style.display = mode === 'detail' ? 'flex' : 'none';
  const bc = document.getElementById('doc-breadcrumb');
  if (!bc) return;
  if (mode === 'list') bc.textContent = getDocFolderPath(selectedDocFolderId);
  else if (mode === 'create') bc.textContent = '文書管理 > 文書の作成';
  else bc.textContent = '文書管理 > 文書の詳細';
}
function initDocumentsPage() {
  selectedDocIds.clear();
  selectedDocId = null;
  docCreatePendingFile = null;
  const allCb = document.getElementById('doc-select-all');
  if (allCb) allCb.checked = false;
  docSetView('list');
  renderDocFolderTree();
  renderDocList();
}
function docShowList() {
  selectedDocId = null;
  docCreatePendingFile = null;
  docSetView('list');
  renderDocList();
}
function docShowCreate() {
  if (selectedDocFolderId === 'root') { alert('文書を作成するフォルダを選択してください。'); return; }
  docCreatePendingFile = null;
  const nameEl = document.getElementById('doc-create-name');
  const commentEl = document.getElementById('doc-create-comment');
  const fileEl = document.getElementById('doc-create-file');
  const fileLabel = document.getElementById('doc-create-file-label');
  const folderEl = document.getElementById('doc-create-folder');
  if (nameEl) nameEl.value = '';
  if (commentEl) commentEl.value = '';
  if (fileEl) fileEl.value = '';
  if (fileLabel) fileLabel.textContent = '未選択';
  if (folderEl) {
    folderEl.innerHTML = docFolders.filter(f => f.id !== 'root').map(f =>
      '<option value="' + f.id + '"' + (f.id === selectedDocFolderId ? ' selected' : '') + '>' + docEsc(f.name) + '</option>'
    ).join('');
  }
  docSetView('create');
}
function docCreatePickFile() {
  const input = document.getElementById('doc-create-file');
  if (input) { input.value = ''; input.click(); }
}
function docCreateFileChanged(input) {
  const label = document.getElementById('doc-create-file-label');
  const nameEl = document.getElementById('doc-create-name');
  if (!input || !input.files || !input.files.length) {
    docCreatePendingFile = null;
    if (label) label.textContent = '未選択';
    return;
  }
  docCreatePendingFile = input.files[0];
  if (label) label.textContent = docCreatePendingFile.name + ' (' + docFmtSize(docCreatePendingFile.size) + ')';
  if (nameEl && !nameEl.value.trim()) {
    nameEl.value = docCreatePendingFile.name.replace(/\.[^.]+$/, '') || docCreatePendingFile.name;
  }
}
function docSubmitCreate() {
  const nameEl = document.getElementById('doc-create-name');
  const commentEl = document.getElementById('doc-create-comment');
  const folderEl = document.getElementById('doc-create-folder');
  const name = nameEl ? nameEl.value.trim() : '';
  const comment = commentEl ? commentEl.value.trim() : '';
  const folderId = folderEl ? folderEl.value : selectedDocFolderId;
  if (!name) { alert('文書名を入力してください。'); return; }
  if (!docCreatePendingFile) { alert('ファイルを選択してください。'); return; }
  const now = docNowStr();
  const file = docCreatePendingFile;
  const rec = {
    id: docIdSeq++,
    folderId,
    name,
    owner: QM_CURRENT_USER,
    registeredBy: QM_CURRENT_USER,
    registeredAt: now,
    updatedAt: now,
    comment,
    attachment: file.name,
    fileSize: docFmtSize(file.size),
    fileBlob: file
  };
  docFiles.unshift(rec);
  selectedDocFolderId = folderId;
  selectedDocIds.clear();
  docCreatePendingFile = null;
  docShowList();
  renderDocFolderTree();
  alert('文書を登録しました。');
}
function renderDocFolderTree() {
  const tree = document.getElementById('doc-folder-tree');
  if (!tree) return;
  let html = '<div class="doc-folder-item root' + (selectedDocFolderId === 'root' ? ' active' : '') + '" onclick="selectDocFolder(\'root\')">📂 ルートフォルダ</div>';
  docFolders.filter(f => f.parentId === 'root').forEach(f => {
    html += '<div class="doc-folder-item' + (selectedDocFolderId === f.id ? ' active' : '') + '" onclick="selectDocFolder(\'' + f.id + '\')">📁 ' + docEsc(f.name) + '</div>';
  });
  tree.innerHTML = html;
}
function selectDocFolder(id) {
  selectedDocFolderId = id;
  selectedDocIds.clear();
  selectedDocId = null;
  const allCb = document.getElementById('doc-select-all');
  if (allCb) allCb.checked = false;
  docSetView('list');
  renderDocFolderTree();
  renderDocList();
}
function docFilteredFiles() {
  const searchEl = document.getElementById('doc-search');
  const q = (searchEl ? searchEl.value : '').trim().toLowerCase();
  let files = docFiles.filter(d => selectedDocFolderId === 'root' ? docFolders.some(f => f.id === d.folderId) : d.folderId === selectedDocFolderId);
  if (q) {
    files = files.filter(d =>
      d.name.toLowerCase().includes(q) ||
      (d.comment || '').toLowerCase().includes(q) ||
      (d.attachment || '').toLowerCase().includes(q) ||
      d.owner.toLowerCase().includes(q)
    );
  }
  return files;
}
function renderDocList() {
  const tbody = document.getElementById('doc-list-tbody');
  const countEl = document.getElementById('doc-count-label');
  if (!tbody) return;
  if (docViewMode === 'list') {
    const bc = document.getElementById('doc-breadcrumb');
    if (bc) bc.textContent = getDocFolderPath(selectedDocFolderId);
  }
  const files = docFilteredFiles();
  tbody.innerHTML = files.map(d => {
    const checked = selectedDocIds.has(d.id) ? ' checked' : '';
    const tip = d.comment ? ' data-tip="' + docEsc(d.comment) + '"' : '';
    return '<tr><td><input type="checkbox"' + checked + ' onchange="docToggleSelect(' + d.id + ', this.checked)"></td>' +
      '<td><span class="doc-name-link"' + tip + ' onclick="docOpenDocument(' + d.id + ')">' + docEsc(d.name) + '</span></td>' +
      '<td>' + docEsc(d.owner) + '</td><td>' + docEsc(d.updatedAt) + '</td></tr>';
  }).join('');
  if (countEl) countEl.textContent = '全 ' + files.length + ' 件';
  const allCb = document.getElementById('doc-select-all');
  if (allCb) allCb.checked = files.length > 0 && files.every(d => selectedDocIds.has(d.id));
}
function docToggleSelect(id, checked) {
  if (checked) selectedDocIds.add(id); else selectedDocIds.delete(id);
  renderDocList();
}
function docToggleSelectAll(checked) {
  docFilteredFiles().forEach(d => { if (checked) selectedDocIds.add(d.id); else selectedDocIds.delete(d.id); });
  renderDocList();
}
function docOpenDocument(id) {
  const d = docFiles.find(x => x.id === id);
  if (!d) return;
  selectedDocId = id;
  const folder = getDocFolder(d.folderId);
  document.getElementById('doc-d-name').textContent = d.name;
  document.getElementById('doc-d-folder').textContent = folder ? folder.name : '—';
  document.getElementById('doc-d-comment').textContent = d.comment || '—';
  document.getElementById('doc-d-registered').textContent = d.registeredAt || '—';
  document.getElementById('doc-d-updated').textContent = d.updatedAt || '—';
  document.getElementById('doc-d-registrant').textContent = d.registeredBy || d.owner || '—';
  document.getElementById('doc-d-owner').textContent = d.owner || '—';
  const iconCls = docFileIconClass(d.attachment || d.name);
  const extLabel = docFileExt(d.attachment || d.name).toUpperCase();
  const fileBox = document.getElementById('doc-d-file-box');
  if (fileBox) {
    fileBox.innerHTML =
      '<div class="doc-file-icon ' + iconCls + '">' + docEsc(extLabel === 'OTHER' ? 'FILE' : extLabel) + '</div>' +
      '<div class="doc-file-info">' +
        '<div class="doc-file-name-link" onclick="docDownloadFile(' + d.id + ')">' + docEsc(d.attachment || d.name) + '</div>' +
        '<div class="doc-file-size">' + docEsc(d.fileSize || '—') + '</div>' +
      '</div>' +
      '<span class="doc-file-share" onclick="alert(\'共有（デモ）\')">🔗 共有</span>';
  }
  docSetView('detail');
}
function docDetailGoFolder() {
  const d = docFiles.find(x => x.id === selectedDocId);
  if (!d) return;
  selectedDocFolderId = d.folderId;
  docShowList();
  renderDocFolderTree();
}
function docDownloadFile(id) {
  const d = docFiles.find(x => x.id === id);
  if (!d) return;
  const filename = d.attachment || d.name + '.txt';
  if (d.fileBlob) {
    const url = URL.createObjectURL(d.fileBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return;
  }
  const blob = new Blob(['【デモ】' + d.name + '\n\nこのファイルはサンプルデータです。実際のファイル内容はバックエンド連携後にダウンロードできます。'], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
function docDownloadCurrent() {
  if (selectedDocId) docDownloadFile(selectedDocId);
}
function docCreateFolder() {
  docOpenFolderCreateModal(function(name) {
    const folder = { id:'f' + docFolderIdSeq++, name: name.trim(), parentId:'root' };
    docFolders.push(folder);
    selectDocFolder(folder.id);
  });
}
function docRenameFolder() {
  if (selectedDocFolderId === 'root') { alert('ルートフォルダ名は変更できません。'); return; }
  const folder = getDocFolder(selectedDocFolderId);
  if (!folder) return;
  docOpenFolderRenameModal(folder.name, function(name) {
    if (name.trim() === folder.name) return;
    folder.name = name.trim();
    renderDocFolderTree();
    renderDocList();
  });
}
function docDeleteFolder() {
  if (selectedDocFolderId === 'root') { alert('ルートフォルダは削除できません。'); return; }
  const folder = getDocFolder(selectedDocFolderId);
  if (!folder) return;
  docOpenFolderDeleteModal(folder.name, function() {
    docFiles = docFiles.filter(d => d.folderId !== folder.id);
    docFolders = docFolders.filter(f => f.id !== folder.id);
    selectedDocFolderId = 'f1';
    selectedDocIds.clear();
    renderDocFolderTree();
    renderDocList();
  });
}
function docDeleteSelected() {
  if (!selectedDocIds.size) { alert('削除する文書を選択してください。'); return; }
  if (!confirm('選択した ' + selectedDocIds.size + ' 件の文書を削除しますか？')) return;
  docFiles = docFiles.filter(d => !selectedDocIds.has(d.id));
  selectedDocIds.clear();
  renderDocList();
}

/* ===== Web動画 ===== */
const WEB_VIDEOS_KEY = 'shinko-web-videos';
const WV_DEMO_TODAY = '2026-06-29';
const WV_SAMPLE_VIDEO_SRC = 'videos/shinko-growth-sample.mp4';
const DEFAULT_WEB_VIDEOS = [
  { id:1, title:'KGI・KPIの設定方法（管理者向け）', duration:'0:10', src: WV_SAMPLE_VIDEO_SRC, fileName:'shinko-growth-sample.mp4', gradient:'linear-gradient(135deg,#1e3a6c,#3b82f6)', meta:'2026/04/15 ・ 経営企画 ・ 視聴 86回', targetMode:'all', targetUsers:[] },
  { id:2, title:'安全衛生・コンプライアンス基礎', duration:'5:45', gradient:'linear-gradient(135deg,#14532d,#22c55e)', meta:'2026/04/01 ・ 総務部 ・ 視聴 210回', fileName:'', targetMode:'select', targetUsers:['山田 太郎','伊藤 由紀'] },
  { id:3, title:'新入社員オリエンテーション 2026', duration:'15:02', gradient:'linear-gradient(135deg,#4c1d95,#8b5cf6)', meta:'2026/04/01 ・ 人事部 ・ 視聴 95回', fileName:'', targetMode:'select', targetUsers:['佐藤 花子','田中 健一'] }
];
let webVideos = [];
let selectedWebVideoId = null;
let webVideoIdSeq = 10;
let wvIsCreating = false;
let wvDraft = null;
const wvBlobStore = {};
const WV_DRAFT_KEY = '__draft__';

function normalizeWebVideo(v) {
  const copy = { ...v };
  if (!copy.targetMode && copy.viewers && copy.viewers.length) {
    copy.targetMode = 'select';
    copy.targetUsers = copy.viewers.map(x => x.person);
  }
  if (!copy.targetMode) copy.targetMode = 'all';
  if (!copy.targetUsers) copy.targetUsers = [];
  delete copy.viewers;
  return copy;
}
function loadWebVideos() {
  try {
    const saved = localStorage.getItem(WEB_VIDEOS_KEY);
    if (saved) {
      return wvMergeDefaultSrc(JSON.parse(saved).map(normalizeWebVideo).filter(v => v.title !== '新規動画'));
    }
  } catch (e) {}
  return DEFAULT_WEB_VIDEOS.map(v => normalizeWebVideo({ ...v, targetUsers: [...(v.targetUsers || [])] }));
}
function wvMergeDefaultSrc(list) {
  return list.map(v => {
    const def = DEFAULT_WEB_VIDEOS.find(d => d.id === v.id);
    if (def && def.src && !v.src && !v.fileName) {
      return { ...v, src: def.src, duration: v.duration || def.duration, fileName: v.fileName || def.fileName };
    }
    return v;
  });
}
function wvFormatDurationSec(sec) {
  const total = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(total / 60);
  const s = String(total % 60).padStart(2, '0');
  return m + ':' + s;
}
function persistWebVideos() {
  const payload = webVideos.map(v => {
    const { videoBlob, blobUrl, ...rest } = v;
    return rest;
  });
  localStorage.setItem(WEB_VIDEOS_KEY, JSON.stringify(payload));
}
function wvAllUsers() {
  return QM_ORG_USERS.map(u => u.name);
}
function canUserViewWebVideo(video, userName) {
  if (!video) return false;
  if (video.targetMode === 'all') return true;
  return (video.targetUsers || []).includes(userName);
}
function wvEsc(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function wvTargetLabel(v) {
  if (!v) return '';
  if (v.targetMode === 'all') return '全社員';
  const n = (v.targetUsers || []).length;
  return n ? '対象者 ' + n + ' 名' : '対象者未設定';
}
function wvResolveVideoSrc(v) {
  if (!v) return '';
  if (wvBlobStore[v.id]) return wvBlobStore[v.id];
  if (v.src) return v.src;
  return '';
}
function wvOpenPlayer(id) {
  const v = webVideos.find(x => x.id === id);
  if (!v) return;
  const src = wvResolveVideoSrc(v);
  if (!src) { alert('動画ファイルがありません'); return; }
  const titleEl = document.getElementById('wv-player-title');
  const video = document.getElementById('wv-player-video');
  if (!video) return;
  if (titleEl) titleEl.textContent = v.title;
  video.src = src;
  openModal('wv-player-modal');
  video.play().catch(function() {});
}
function wvClosePlayer() {
  const video = document.getElementById('wv-player-video');
  if (video) { video.pause(); video.removeAttribute('src'); video.load(); }
  closeModal('wv-player-modal');
}
function renderWebVideoCard(v) {
  const src = wvResolveVideoSrc(v);
  let thumbInner;
  let thumbStyle;
  if (src) {
    thumbStyle = '';
    thumbInner = '<video src="' + wvEsc(src) + '#t=0.5" class="video-thumb-media" muted preload="metadata" playsinline></video>';
  } else {
    thumbStyle = 'background:' + (v.gradient || 'linear-gradient(135deg,#1e3a6c,#3b82f6)') + ';';
    thumbInner = '';
  }
  const click = src ? 'wvOpenPlayer(' + v.id + ')' : "alert('動画ファイルがありません')";
  return '<div class="video-card" onclick="' + click + '">' +
    '<div class="video-thumb" style="' + thumbStyle + '">' + thumbInner +
    '<span class="video-duration">' + wvEsc(v.duration || '—') + '</span></div>' +
    '<div class="video-body"><div class="video-title">' + wvEsc(v.title) + '</div>' +
    '<div class="video-meta">' + wvEsc(v.meta || '') + '</div></div></div>';
}
function initWebVideoPage() {
  webVideos = loadWebVideos();
  const grid = document.getElementById('webvideo-view-grid');
  const empty = document.getElementById('webvideo-view-empty');
  if (!grid) return;
  const visible = webVideos.filter(v => canUserViewWebVideo(v, QM_CURRENT_USER));
  grid.innerHTML = visible.map(renderWebVideoCard).join('');
  if (empty) empty.style.display = visible.length ? 'none' : 'block';
  grid.style.display = visible.length ? 'grid' : 'none';
}
function initWebVideoAdminPage() {
  webVideos = loadWebVideos();
  persistWebVideos();
  wvIsCreating = false;
  wvDraft = null;
  if (!selectedWebVideoId && webVideos.length) selectedWebVideoId = webVideos[0].id;
  renderWebVideoAdminList();
  renderWebVideoAdminDetail();
}
function wvCurrentRecord() {
  if (wvIsCreating) return wvDraft;
  return webVideos.find(x => x.id === selectedWebVideoId) || null;
}
function wvBlobKey(v) {
  if (!v) return null;
  if (wvIsCreating) return WV_DRAFT_KEY;
  return v.id;
}
function renderWebVideoAdminList() {
  const el = document.getElementById('wv-admin-list');
  if (!el) return;
  el.innerHTML = webVideos.map(v =>
    '<div class="wv-list-item' + (selectedWebVideoId === v.id && !wvIsCreating ? ' active' : '') + '" onclick="wvSelectVideo(' + v.id + ')">' +
    '<div class="wv-list-item-title">' + wvEsc(v.title) + '</div>' +
    '<div class="wv-list-item-meta">' + wvEsc(v.duration) + ' ・ ' + wvTargetLabel(v) + '</div></div>'
  ).join('') || '<div class="wv-empty">動画がありません</div>';
}
function wvSelectVideo(id) {
  wvIsCreating = false;
  wvDraft = null;
  if (wvBlobStore[WV_DRAFT_KEY]) {
    URL.revokeObjectURL(wvBlobStore[WV_DRAFT_KEY]);
    delete wvBlobStore[WV_DRAFT_KEY];
  }
  selectedWebVideoId = id;
  renderWebVideoAdminList();
  renderWebVideoAdminDetail();
}
function wvRenderPreview(v) {
  const wrap = document.getElementById('wv-preview-wrap');
  const videoEl = document.getElementById('wv-preview-video');
  const placeholder = document.getElementById('wv-preview-placeholder');
  const uploadZone = document.getElementById('wv-upload-zone');
  const titleEl = document.getElementById('wv-preview-title');
  if (!videoEl || !placeholder || !uploadZone) return;
  const key = wvBlobKey(v);
  const playSrc = v && key && (wvBlobStore[key] || v.src);
  if (playSrc) {
    if (wrap) wrap.style.background = '#000';
    videoEl.src = playSrc;
    videoEl.style.display = 'block';
    placeholder.style.display = 'none';
    uploadZone.style.display = 'none';
    return;
  }
  videoEl.removeAttribute('src');
  videoEl.style.display = 'none';
  if (wvIsCreating) {
    if (wrap) wrap.style.background = '#f8fafc';
    placeholder.style.display = 'none';
    uploadZone.style.display = 'flex';
    return;
  }
  if (wrap) wrap.style.background = '#0f172a';
  uploadZone.style.display = 'none';
  placeholder.style.display = 'flex';
  if (titleEl) titleEl.textContent = v ? v.title : '動画プレビュー';
  if (v && v.gradient) placeholder.style.background = v.gradient;
  else placeholder.style.background = 'linear-gradient(135deg,#1e3a5f,#3b82f6)';
}
function wvSetTargetMode(mode) {
  const box = document.getElementById('wv-target-users');
  const summary = document.getElementById('wv-target-summary');
  if (box) box.style.display = mode === 'select' ? 'flex' : 'none';
  if (summary) summary.textContent = mode === 'all' ? '全社員が視聴できます' : '視聴できる対象者にチェックを入れてください';
}
function wvRenderTargetUsers(selected) {
  const box = document.getElementById('wv-target-users');
  if (!box) return;
  const sel = new Set(selected || []);
  box.innerHTML = wvAllUsers().map(name =>
    '<label class="wv-target-user"><input type="checkbox" value="' + wvEsc(name) + '"' + (sel.has(name) ? ' checked' : '') + '> ' + wvEsc(name) + '</label>'
  ).join('');
}
function wvCollectTargetUsers() {
  const box = document.getElementById('wv-target-users');
  if (!box) return [];
  return Array.from(box.querySelectorAll('input[type=checkbox]:checked')).map(cb => cb.value);
}
function wvGetTargetMode() {
  const checked = document.querySelector('input[name="wv-target"]:checked');
  return checked ? checked.value : 'all';
}
function renderWebVideoAdminDetail() {
  const empty = document.getElementById('wv-admin-empty');
  const form = document.getElementById('wv-admin-form');
  const btnCancel = document.getElementById('wv-btn-cancel');
  const btnDelete = document.getElementById('wv-btn-delete');
  const v = wvCurrentRecord();
  if (!v) {
    if (empty) empty.style.display = 'block';
    if (form) form.style.display = 'none';
    wvRenderPreview(null);
    return;
  }
  if (empty) empty.style.display = 'none';
  if (form) form.style.display = 'block';
  if (btnCancel) btnCancel.style.display = wvIsCreating ? 'inline-block' : 'none';
  if (btnDelete) btnDelete.style.display = wvIsCreating ? 'none' : 'inline-block';
  const fileRow = document.getElementById('wv-file-row');
  if (fileRow) fileRow.style.display = wvIsCreating ? 'none' : 'flex';
  document.getElementById('wv-edit-title').value = v.title || '';
  document.getElementById('wv-edit-meta').value = v.meta || '';
  const fileLabel = document.getElementById('wv-file-label');
  if (fileLabel) fileLabel.textContent = v.fileName || '選択されていません';
  const mode = v.targetMode || 'all';
  document.querySelectorAll('input[name="wv-target"]').forEach(r => { r.checked = r.value === mode; });
  wvSetTargetMode(mode);
  wvRenderTargetUsers(v.targetUsers || []);
  const summary = document.getElementById('wv-target-summary');
  if (summary) {
    if (mode === 'all') summary.textContent = '全社員が視聴できます';
    else summary.textContent = (v.targetUsers || []).length ? '選択中: ' + (v.targetUsers || []).join('、') : '対象者を選択してください';
  }
  wvRenderPreview(v);
}
function wvFileChanged(input) {
  const v = wvCurrentRecord();
  if (!v || !input || !input.files || !input.files.length) return;
  const file = input.files[0];
  const key = wvBlobKey(v);
  if (key && wvBlobStore[key]) URL.revokeObjectURL(wvBlobStore[key]);
  const url = URL.createObjectURL(file);
  if (key) wvBlobStore[key] = url;
  v.fileName = file.name;
  v.videoBlob = file;
  const label = document.getElementById('wv-file-label');
  if (label) label.textContent = file.name;
  if (!v.duration && file.type.startsWith('video/')) {
    const tmp = document.createElement('video');
    tmp.preload = 'metadata';
    tmp.onloadedmetadata = function() {
      v.duration = wvFormatDurationSec(tmp.duration || 0);
      URL.revokeObjectURL(tmp.src);
      renderWebVideoAdminList();
    };
    tmp.src = url;
  }
  wvRenderPreview(v);
}
function wvSaveVideo() {
  const v = wvCurrentRecord();
  if (!v) return;
  v.title = document.getElementById('wv-edit-title').value.trim();
  v.meta = document.getElementById('wv-edit-meta').value.trim();
  v.targetMode = wvGetTargetMode();
  v.targetUsers = v.targetMode === 'select' ? wvCollectTargetUsers() : [];
  if (!v.title) { alert('動画タイトルを入力してください。'); return; }
  if (wvIsCreating && !v.fileName && !wvBlobStore[WV_DRAFT_KEY]) { alert('動画ファイルを選択してください。'); return; }
  if (v.targetMode === 'select' && !v.targetUsers.length) { alert('対象者を1名以上選択してください。'); return; }
  if (wvIsCreating) {
    const rec = normalizeWebVideo({
      id: webVideoIdSeq++,
      title: v.title,
      duration: v.duration || '0:00',
      gradient: 'linear-gradient(135deg,#64748b,#475569)',
      meta: v.meta || '',
      fileName: v.fileName || '',
      targetMode: v.targetMode,
      targetUsers: [...v.targetUsers]
    });
    if (wvBlobStore[WV_DRAFT_KEY]) {
      wvBlobStore[rec.id] = wvBlobStore[WV_DRAFT_KEY];
      delete wvBlobStore[WV_DRAFT_KEY];
    }
    webVideos.unshift(rec);
    selectedWebVideoId = rec.id;
    wvIsCreating = false;
    wvDraft = null;
  }
  persistWebVideos();
  renderWebVideoAdminList();
  renderWebVideoAdminDetail();
  alert('保存しました。');
}
function wvDeleteVideo() {
  if (!selectedWebVideoId) return;
  if (!confirm('この動画を削除しますか？')) return;
  if (wvBlobStore[selectedWebVideoId]) {
    URL.revokeObjectURL(wvBlobStore[selectedWebVideoId]);
    delete wvBlobStore[selectedWebVideoId];
  }
  webVideos = webVideos.filter(v => v.id !== selectedWebVideoId);
  selectedWebVideoId = webVideos.length ? webVideos[0].id : null;
  persistWebVideos();
  renderWebVideoAdminList();
  renderWebVideoAdminDetail();
}
function wvCancelCreate() {
  if (wvBlobStore[WV_DRAFT_KEY]) {
    URL.revokeObjectURL(wvBlobStore[WV_DRAFT_KEY]);
    delete wvBlobStore[WV_DRAFT_KEY];
  }
  wvIsCreating = false;
  wvDraft = null;
  const fileInput = document.getElementById('wv-edit-file');
  if (fileInput) fileInput.value = '';
  selectedWebVideoId = webVideos.length ? webVideos[0].id : null;
  renderWebVideoAdminList();
  renderWebVideoAdminDetail();
}
function wvAdminNewVideo() {
  if (wvBlobStore[WV_DRAFT_KEY]) {
    URL.revokeObjectURL(wvBlobStore[WV_DRAFT_KEY]);
    delete wvBlobStore[WV_DRAFT_KEY];
  }
  wvIsCreating = true;
  selectedWebVideoId = null;
  wvDraft = {
    title: '',
    duration: '',
    meta: '',
    fileName: '',
    targetMode: 'all',
    targetUsers: []
  };
  const fileInput = document.getElementById('wv-edit-file');
  if (fileInput) fileInput.value = '';
  renderWebVideoAdminList();
  renderWebVideoAdminDetail();
}

/* ===== タスク管理 ===== */
let tasks = [
  { id:1, title:'七月営業報告の提出',    due:'2026-07-05', priority:'高', body:'毎月5日までに提出。', attach:'', completed:false, createdAt:'2026-06-20T09:00:00' },
  { id:2, title:'1on1実施・記録の登録',  due:'2026-07-03', priority:'中', body:'', attach:'', completed:false, createdAt:'2026-06-21T10:00:00' },
  { id:3, title:'下期KGI草案の確認',       due:'2026-07-10', priority:'高', body:'期末に向けた草案確認。', attach:'', completed:false, createdAt:'2026-06-22T11:00:00' },
  { id:4, title:'プロジェクト会議の準備', due:'2026-07-03', priority:'高', body:'', attach:'', completed:false, createdAt:'2026-06-23T08:00:00' },
  { id:5, title:'社内アンケートの回答',   due:'2026-07-15', priority:'低', body:'人事部からのアンケートに回答する。', attach:'', completed:false, createdAt:'2026-06-24T09:00:00' },
  { id:6, title:'顧客提案資料の作成',     due:'2026-07-07', priority:'中', body:'A社向け提案書。', attach:'', completed:false, createdAt:'2026-06-25T09:00:00' },
  { id:7, title:'備品発注リストの確認',   due:'2026-07-03', priority:'低', body:'', attach:'', completed:false, createdAt:'2026-06-26T09:00:00' }
];
let taskIdSeq = 8;
let taskDetailId = null;
let editingTaskId = null;

function priClass(p) {
  return p === '高' ? 'tmng-pri-high' : p === '低' ? 'tmng-pri-low' : 'tmng-pri-mid';
}
function priOrder(p) {
  if (p === '高') return 0;
  if (p === '低') return 2;
  return 1;
}
function compareTasksByDuePri(a, b) {
  const cmpDue = (a.due || '').localeCompare(b.due || '');
  if (cmpDue !== 0) return cmpDue;
  return priOrder(a.priority) - priOrder(b.priority);
}
function dashboardSortedTasks(list) {
  return list.slice().sort(compareTasksByDuePri);
}
function fmtDue(d) {
  if (!d) return '';
  const p = d.split('-');
  return p[1] + '/' + p[2];
}
function taskAttachIcon(attach) {
  if (!attach) return '';
  const safe = String(attach).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  return '<span class="task-attach-dl" title="添付ファイルをダウンロード" onclick="event.stopPropagation();downloadAttachment(\'' + safe + '\')">📥</span>';
}
function taskTitleHtml(t) {
  return '<div class="task-title-cell"><span class="qm-row-title">' + t.title + '</span>' + taskAttachIcon(t.attach) + '</div>';
}
function sortedTasks(list) {
  return list.slice().sort(compareTasksByDuePri);
}
function fillTaskForm(t) {
  document.getElementById('tf-title').value = t ? t.title : '';
  document.getElementById('tf-title-count').textContent = t ? t.title.length : '0';
  document.getElementById('tf-due').value = t ? t.due : '';
  document.getElementById('tf-body').value = t ? (t.body || '') : '';
  document.getElementById('tf-body-count').textContent = t ? (t.body || '').length : '0';
  document.getElementById('tf-file-label').textContent = t && t.attach ? t.attach : '選択されていません';
  document.getElementById('tf-file').value = '';
  document.querySelectorAll('input[name="tf-priority"]').forEach(r => r.checked = t ? r.value === t.priority : r.value === '中');
  document.getElementById('task-form-title').textContent = t ? 'タスク編集' : 'タスク新規作成';
}
function taskMngShowListView() {
  const layout = document.querySelector('#page-tasks .task-admin-layout');
  if (layout) layout.classList.remove('task-admin-layout--detail-view');
  editingTaskId = null;
  fillTaskForm(null);
  renderTaskList();
}
function taskMngShowDetailView() {
  const layout = document.querySelector('#page-tasks .task-admin-layout');
  if (layout) layout.classList.add('task-admin-layout--detail-view');
}
function initTaskMngPage() {
  taskMngShowListView();
}
function selectTask(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  editingTaskId = id;
  fillTaskForm(t);
  taskMngShowDetailView();
  renderTaskList();
}
function deleteTask(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  if (!confirm('「' + t.title + '」を削除します。よろしいですか？')) return;
  tasks = tasks.filter(x => x.id !== id);
  if (taskDetailId === id) {
    taskDetailId = null;
    closeModal('task-detail-modal');
  }
  if (editingTaskId === id) {
    taskMngShowListView();
    return;
  }
  renderTaskList();
}
function renderDashboardNotices() {
  const tbody = document.getElementById('dashboard-notice-list');
  if (!tbody) return;
  tbody.innerHTML = DASHBOARD_NOTICES.filter(d => !isDashboardNoticeConfirmed(d)).map(n =>
    '<tr onclick="openDashboardNoticeDetail(' + n.id + ')"><td class="qm-row-datetime">' + nfEsc(n.date) + '</td><td>' + nfCategoryBadge(n.category) + '</td>' +
    '<td><div class="qm-row-title">' + nfEsc(n.title) + '</div></td></tr>'
  ).join('');
}
function activeTasks(list) {
  return list.filter(t => !t.completed);
}
function toggleTaskComplete(id, checked) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.completed = !!checked;
  renderTaskList();
}
function renderDashboardTasks() {
  const tbody = document.getElementById('dashboard-task-list');
  if (!tbody) return;
  tbody.innerHTML = dashboardSortedTasks(activeTasks(tasks)).slice(0, 5).map(t => `
    <tr onclick="openTaskDetail(${t.id})">
      <td class="qm-row-datetime">${fmtDue(t.due)}</td>
      <td>${taskTitleHtml(t)}</td>
      <td><span class="tmng-pri ${priClass(t.priority)}">${t.priority}</span></td>
    </tr>`).join('');
}
function renderTaskList() {
  const tbody = document.getElementById('task-mng-list');
  if (!tbody) return;
  const list = sortedTasks(tasks);
  document.getElementById('task-count-label').textContent = '全 ' + list.length + ' 件';
  tbody.innerHTML = list.map(t => {
    const cls = ['task-mng-row', editingTaskId === t.id ? 'active' : '', t.completed ? 'completed' : ''].filter(Boolean).join(' ');
    return `<tr class="${cls}" data-id="${t.id}" onclick="selectTask(${t.id})">
      <td class="col-done" onclick="event.stopPropagation()"><input type="checkbox" class="task-done-chk" ${t.completed ? 'checked' : ''} onchange="toggleTaskComplete(${t.id}, this.checked)" title="完了"></td>
      <td class="qm-row-datetime col-due">${fmtDue(t.due)}</td>
      <td>${taskTitleHtml(t)}</td>
      <td class="col-pri"><span class="tmng-pri ${priClass(t.priority)}">${t.priority}</span></td>
      <td class="col-action"><button type="button" class="tmng-del" title="削除" onclick="event.stopPropagation(); deleteTask(${t.id})">🗑</button></td>
    </tr>`;
  }).join('');
  renderDashboardTasks();
}
function taskNewForm() {
  editingTaskId = null;
  fillTaskForm(null);
  taskMngShowDetailView();
  document.getElementById('tf-title').focus();
  renderTaskList();
}

function taskFileSelected() {
  const f = document.getElementById('tf-file').files[0];
  document.getElementById('tf-file-label').textContent = f ? f.name : '選択されていません';
}

function taskCancel() {
  if (confirm('入力内容を破棄してよろしいですか？')) taskMngShowListView();
}

function taskSave() {
  const title = document.getElementById('tf-title').value.trim();
  const due = document.getElementById('tf-due').value;
  if (!title) { alert('タイトルは必須です。'); return; }
  if (!due) { alert('期限日は必須です。'); return; }
  const priority = document.querySelector('input[name="tf-priority"]:checked')?.value || '中';
  const body = document.getElementById('tf-body').value.trim();
  const fileEl = document.getElementById('tf-file');
  const newAttach = fileEl.files[0] ? fileEl.files[0].name : '';
  if (editingTaskId) {
    const idx = tasks.findIndex(t => t.id === editingTaskId);
    if (idx >= 0) {
      const prev = tasks[idx];
      tasks[idx] = { ...prev, title, due, priority, body, attach: newAttach || prev.attach };
    }
    alert('タスクを更新しました。');
  } else {
    tasks.push({ id: taskIdSeq++, title, due, priority, body, attach: newAttach, completed: false, createdAt: new Date().toISOString() });
    alert('タスクを保存しました。');
  }
  taskMngShowListView();
}

function openTaskDetail(id) {
  const t = tasks.find(t => t.id === id);
  if (!t) return;
  taskDetailId = id;
  document.getElementById('td-title').textContent = t.title;
  document.getElementById('td-due-label').textContent = '期限：' + fmtDue(t.due);
  const badge = document.getElementById('td-pri-badge');
  badge.textContent = t.priority;
  badge.className = 'tmng-pri ' + priClass(t.priority);
  document.getElementById('td-body').textContent = t.body || '（内容なし）';
  const attRow = document.getElementById('td-attach');
  if (t.attach) {
    attRow.style.display = '';
    document.getElementById('td-attach-name').textContent = t.attach;
  } else {
    attRow.style.display = 'none';
  }
  openModal('task-detail-modal');
  const completeBtn = document.getElementById('td-complete-btn');
  if (completeBtn) completeBtn.style.display = t.completed ? 'none' : '';
}
function taskCompleteFromDetail() {
  if (!taskDetailId) return;
  toggleTaskComplete(taskDetailId, true);
  closeModal('task-detail-modal');
  taskDetailId = null;
}
function taskDownloadFromDetail() {
  const t = tasks.find(t => t.id === taskDetailId);
  if (!t || !t.attach) return;
  downloadAttachment(t.attach);
}

function taskDeleteFromDetail() {
  if (!taskDetailId) return;
  if (!confirm('このタスクを削除します。よろしいですか？')) return;
  tasks = tasks.filter(t => t.id !== taskDetailId);
  closeModal('task-detail-modal');
  if (editingTaskId === taskDetailId) taskMngShowListView();
  else renderTaskList();
}

document.addEventListener('DOMContentLoaded', function() {
  initTaskMngPage();
  renderInboxList();
  renderDashboardNotices();
});

const aiReplies = [
  '承知しました。詳細を確認してご案内します。',
  'ご質問ありがとうございます。関連する社内情報をお調べします。',
  '人事評価制度についての情報は「お知らせ」セクションでもご確認いただけます。',
  '現在のKGI進捗率は平均68.75%です。引き続きご尽力ください！',
  'タスクの追加・管理は「タスク」ページからできます。'
];
let aiIdx = 0;
function sendAI() {
  const input = document.getElementById('ai-input');
  const chat = document.getElementById('ai-chat');
  const text = input.value.trim();
  if (!text) return;
  chat.innerHTML += `<div style="margin-top:12px;text-align:right;"><span style="background:#2563eb;color:#fff;padding:6px 12px;border-radius:12px 12px 2px 12px;font-size:13px;display:inline-block;max-width:80%;">${text}</span></div>`;
  input.value = '';
  setTimeout(() => {
    const reply = aiReplies[aiIdx % aiReplies.length];
    aiIdx++;
    chat.innerHTML += `<div style="margin-top:12px;"><span style="background:#f3f4f6;color:#374151;padding:6px 12px;border-radius:12px 12px 12px 2px;font-size:13px;display:inline-block;max-width:80%;">🤖 ${reply}</span></div>`;
    chat.scrollTop = chat.scrollHeight;
  }, 600);
}

function openModal(id) {
  document.getElementById(id).classList.add('open');
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}
function calcRate(targetId, actualId, outId, barId) {
  const t = parseFloat(document.getElementById(targetId).value);
  const a = parseFloat(document.getElementById(actualId).value);
  let rate = 0;
  if (t > 0 && !isNaN(a)) rate = Math.round((a / t) * 100);
  document.getElementById(outId).textContent = rate + '%';
  if (barId) {
    const bar = document.getElementById(barId);
    if (bar) bar.style.width = Math.min(rate, 100) + '%';
  }
}
document.addEventListener('click', function(e) {
  if (e.target.classList && e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

/* ===== お知らせ管理 ===== */
const NF_BODY_MAX = 20000;
function nfBodyInput(el) { GrowTextarea.input(el, { countEl: '#nf-body-count' }); }
function nfBodyFocus(el) { GrowTextarea.focus(el); }
function nfBodyBlur(el) { GrowTextarea.blur(el); }
const DEFAULT_NOTICES = [
  { id:1, title:'システムメンテナンスのお知らせ', date:'2026/05/15', dateFrom:'2026-05-15', dateTo:'2026-05-31', expired:false, category:'会社',
    body:'2026年5月20日（月）午前2時〜5時にシステムメンテナンスを実施します。この間、本システムはご利用いただけません。ご不便をおかけして申し訳ありません。',
    targetMode:'all', targetUsers:[] },
  { id:2, title:'新入社員研修について', date:'2026/05/13', dateFrom:'2026-05-13', dateTo:'2026-05-20', expired:false, category:'人事',
    body:'5月後半に新入社員向け研修を実施します。対象者は各部署の新入社員です。詳細は添付資料をご確認ください。',
    targetMode:'select', targetUsers:['佐藤 花子','田中 健一','高橋 美咲','渡辺 誠'] },
  { id:3, title:'ゴールデンウィークの休業について', date:'2026/05/10', dateFrom:'2026-05-10', dateTo:'2026-05-31', expired:false, category:'会社',
    body:'ゴールデンウィーク期間中の休業日および出勤日についてお知らせします。',
    targetMode:'all', targetUsers:[] },
  { id:4, title:'人事評価制度の改定について', date:'2026/05/08', dateFrom:'2026-05-08', dateTo:'2026-06-30', expired:false, category:'人事',
    body:'2026年度より人事評価制度を改定します。管理職および人事担当者向けの説明会を開催します。',
    targetMode:'select', targetUsers:['山田 太郎','佐藤 健','鈴木 一郎','伊藤 由紀'] },
  { id:5, title:'健康診断の実施について', date:'2026/05/01', dateFrom:'2026-05-01', dateTo:'2026-06-15', expired:false, category:'人事',
    body:'定期健康診断の日程と受診方法についてご案内します。期限内の受診にご協力ください。',
    targetMode:'all', targetUsers:[] },
  { id:6, title:'情報セキュリティ研修のご案内', date:'2026/04/25', dateFrom:'2026-04-25', dateTo:'2026-05-31', expired:false, category:'会社',
    body:'全社員を対象とした情報セキュリティ研修を実施します。eラーニングにてご受講ください。',
    targetMode:'select', targetUsers:['山田 太郎','佐藤 花子','田中 健一','高橋 美咲','渡辺 誠','佐藤 健','鈴木 一郎','伊藤 由紀'] },
  { id:7, title:'社内表彰制度のご案内', date:'2026/04/20（表示終了）', dateFrom:'2026-04-01', dateTo:'2026-04-30', expired:true, category:'人事',
    body:'四半期表彰の対象者および表彰式の日程についてお知らせします。',
    targetMode:'select', targetUsers:['山田 太郎','佐藤 花子','田中 健一'] },
  { id:8, title:'オフィス移転のお知らせ', date:'2026/04/15（表示終了）', dateFrom:'2026-04-01', dateTo:'2026-04-14', expired:true, category:'会社',
    body:'本社オフィス移転に伴う変更事項についてお知らせします。',
    targetMode:'all', targetUsers:[] }
];
const NF_DEFAULT_CATEGORY = '会社';
const DASHBOARD_NOTICES = [
  { id:1, date:'2026/05/15', dateFrom:'2026-05-15', dateTo:'2026-05-31', category:'会社', title:'今期の経営方針について', checked:false,
    body:'今期の経営方針および重点施策について全社員に共有します。各部門は内容を確認のうえ、目標設定に反映してください。' },
  { id:2, date:'2026/05/13', dateFrom:'2026-05-13', dateTo:'2026-05-20', category:'部署', title:'営業部Q2目標説明会について', checked:false,
    body:'第2四半期の営業目標説明会を開催します。営業部メンバーは必ずご参加ください。日時・会場は追ってご連絡します。' },
  { id:3, date:'2026/05/10', inboxId:3, category:'会社', title:'ゴールデンウィークの休業について' },
  { id:4, date:'2026/05/08', inboxId:4, category:'人事', title:'人事評価制度の改定について' },
  { id:5, date:'2026/05/01', inboxId:2, category:'人事', title:'新入社員研修について' }
];
const INBOX_NOTICES = [
  { id:1, dateFrom:'2026-05-15', dateTo:'2026-05-31', category:'会社', title:'システムメンテナンスのお知らせ', attach:'メンテナンス詳細.txt', checked:false,
    body:'2026年5月20日（月）午前2時〜5時にシステムメンテナンスを実施します。この間、本システムはご利用いただけません。ご不便をおかけして申し訳ありません。' },
  { id:2, dateFrom:'2026-05-13', dateTo:'2026-05-20', category:'人事', title:'新入社員研修について', attach:'新入社員研修 招待状.txt', checked:false,
    body:'5月後半に新入社員向け研修を実施します。対象者は各部署の新入社員です。詳細は添付資料をご確認ください。' },
  { id:3, dateFrom:'2026-05-10', dateTo:'2026-05-31', category:'会社', title:'ゴールデンウィークの休業について', attach:'', checked:false,
    body:'ゴールデンウィーク期間中の休業日および出勤日についてお知らせします。' },
  { id:4, dateFrom:'2026-05-08', dateTo:'2026-06-30', category:'人事', title:'人事評価制度の改定について', attach:'評価制度改定.txt', checked:true,
    body:'2026年度より人事評価制度を改定します。内容をご確認のうえ、ご不明点は人事部までお問い合わせください。' },
  { id:5, dateFrom:'2026-05-01', dateTo:'2026-06-15', category:'人事', title:'健康診断の実施について', attach:'', checked:true,
    body:'定期健康診断の日程と受診方法についてご案内します。期限内の受診にご協力ください。' }
];
let notices = [];
let selectedNoticeId = null;
let nfIsCreating = false;
let noticeIdSeq = 20;

function nfEsc(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function nfFmtPeriodFromTo(from, to) {
  const f = (from || '').replace(/-/g, '/');
  const t = (to || '').replace(/-/g, '/');
  if (f && t) return f + ' 〜 ' + t;
  return f || t || '—';
}
function nfFmtPeriod(n) {
  if (!n) return '—';
  if (n.dateFrom || n.dateTo) return nfFmtPeriodFromTo(n.dateFrom, n.dateTo);
  return n.date || '—';
}
function nfCategoryBadge(cat) {
  const c = cat || '会社';
  const cls = c === '人事' ? 'badge-hr' : c === '部署' ? 'badge-dept' : 'badge-company';
  return '<span class="badge ' + cls + '">' + nfEsc(c) + '</span>';
}
function nfTargetLabel(n) {
  if (!n) return '';
  if (n.targetMode === 'all') return '全社員';
  const cnt = (n.targetUsers || []).length;
  return cnt ? '対象者 ' + cnt + ' 名' : '対象者未設定';
}
function nfAllUsers() {
  return QM_ORG_USERS.map(u => u.name);
}
function nfSetTargetMode(mode) {
  const box = document.getElementById('nf-target-users');
  const summary = document.getElementById('nf-target-summary');
  if (box) box.style.display = mode === 'select' ? 'flex' : 'none';
  if (summary) summary.textContent = mode === 'all' ? '全社員にお知らせが配信されます' : '配信する対象者にチェックを入れてください';
}
function nfRenderTargetUsers(selected) {
  const box = document.getElementById('nf-target-users');
  if (!box) return;
  const sel = new Set(selected || []);
  box.innerHTML = nfAllUsers().map(name =>
    '<label class="nf-target-user"><input type="checkbox" value="' + nfEsc(name) + '"' + (sel.has(name) ? ' checked' : '') + '> ' + nfEsc(name) + '</label>'
  ).join('');
}
function nfGetTargetMode() {
  const checked = document.querySelector('input[name="nf-target"]:checked');
  return checked ? checked.value : 'all';
}
function nfCollectTargetUsers() {
  const box = document.getElementById('nf-target-users');
  if (!box) return [];
  return Array.from(box.querySelectorAll('input[type=checkbox]:checked')).map(cb => cb.value);
}
function nfUpdateTargetSummary(n) {
  const summary = document.getElementById('nf-target-summary');
  if (!summary || !n) return;
  if (n.targetMode === 'all') summary.textContent = '全社員にお知らせが配信されます';
  else summary.textContent = (n.targetUsers || []).length ? '選択中: ' + (n.targetUsers || []).join('、') : '対象者を選択してください';
}
function nfShowListView() {
  const layout = document.querySelector('#page-notices .notice-admin-layout');
  if (layout) layout.classList.remove('notice-admin-layout--detail-view');
  nfIsCreating = false;
  selectedNoticeId = null;
  renderNoticeAdminList();
}
function nfShowDetailView() {
  const layout = document.querySelector('#page-notices .notice-admin-layout');
  if (layout) layout.classList.add('notice-admin-layout--detail-view');
}
function initNoticeAdminPage() {
  if (!notices.length) notices = DEFAULT_NOTICES.map(n => ({ ...n, targetUsers: [...(n.targetUsers || [])] }));
  nfShowListView();
}
function renderNoticeAdminList() {
  const tbody = document.getElementById('notice-admin-tbody');
  if (!tbody) return;
  tbody.innerHTML = notices.map(n => {
    const cls = [n.expired ? 'expired' : '', selectedNoticeId === n.id && !nfIsCreating ? 'active' : ''].filter(Boolean).join(' ');
    return '<tr class="' + cls + '"' + (n.expired ? ' title="表示終了日が過ぎています"' : '') +
      ' onclick="nfSelectNotice(' + n.id + ')" ondblclick="nfOpenNoticeDetail(' + n.id + ')">' +
      '<td class="qm-row-datetime col-period">' + nfEsc(nfFmtPeriod(n)) + '</td>' +
      '<td class="col-cat">' + nfCategoryBadge(n.category) + '</td>' +
      '<td><div class="qm-row-title">' + nfEsc(n.title) + '</div></td>' +
      '<td class="col-action"><button type="button" class="mng-del" title="削除" onclick="event.stopPropagation();delNotice(' + n.id + ')">🗑</button></td></tr>';
  }).join('');
  const pager = document.getElementById('notice-pager-count');
  if (pager) pager.textContent = '全 ' + notices.length + ' 件';
}
function nfResetForm() {
  const titleEl = document.getElementById('nf-title');
  const bodyEl = document.getElementById('nf-body');
  const fromEl = document.getElementById('nf-date-from');
  const toEl = document.getElementById('nf-date-to');
  const formTitle = document.getElementById('notice-form-title');
  if (formTitle) formTitle.textContent = nfIsCreating ? 'お知らせ新規作成' : 'お知らせ編集';
  if (titleEl) titleEl.value = '';
  if (bodyEl) bodyEl.value = '';
  if (fromEl) fromEl.value = '2026-05-15';
  if (toEl) toEl.value = '2026-05-31';
  document.getElementById('nf-title-count').textContent = '0';
  document.getElementById('nf-body-count').textContent = '0';
  GrowTextarea.collapse(bodyEl);
  document.querySelectorAll('input[name="nf-target"]').forEach(r => { r.checked = r.value === 'all'; });
  nfSetTargetMode('all');
  nfRenderTargetUsers([]);
  nfUpdateTargetSummary({ targetMode:'all', targetUsers:[] });
}
function nfSelectNotice(id) {
  nfIsCreating = false;
  selectedNoticeId = id;
  const n = notices.find(x => x.id === id);
  if (!n) return;
  renderNoticeAdminList();
  const formTitle = document.getElementById('notice-form-title');
  if (formTitle) formTitle.textContent = 'お知らせ編集';
  document.getElementById('nf-title').value = n.title || '';
  document.getElementById('nf-body').value = n.body || '';
  document.getElementById('nf-date-from').value = n.dateFrom || '';
  document.getElementById('nf-date-to').value = n.dateTo || '';
  document.getElementById('nf-title-count').textContent = String((n.title || '').length);
  document.getElementById('nf-body-count').textContent = String((n.body || '').length);
  GrowTextarea.collapse(document.getElementById('nf-body'));
  const mode = n.targetMode || 'all';
  document.querySelectorAll('input[name="nf-target"]').forEach(r => { r.checked = r.value === mode; });
  nfSetTargetMode(mode);
  nfRenderTargetUsers(n.targetUsers || []);
  nfUpdateTargetSummary(n);
  nfShowDetailView();
}
function nfOpenNoticeDetail(id) {
  const n = notices.find(x => x.id === id);
  if (!n) return;
  const meta = document.getElementById('notice-detail-meta');
  const title = document.getElementById('notice-detail-title');
  const body = document.getElementById('notice-detail-body');
  if (meta) meta.textContent = '掲載期間：' + nfFmtPeriod(n) + ' ／ 登録先：' + (n.category || NF_DEFAULT_CATEGORY) + ' ／ 対象者：' + nfTargetLabel(n) + ' ／ 作成者：人事部';
  if (title) title.textContent = n.title;
  if (body) body.textContent = n.body || '';
  openModal('notice-detail-modal');
}
function nfSaveNotice() {
  const title = document.getElementById('nf-title').value.trim();
  const body = document.getElementById('nf-body').value.trim();
  const dateFrom = document.getElementById('nf-date-from').value;
  const dateTo = document.getElementById('nf-date-to').value;
  const targetMode = nfGetTargetMode();
  const targetUsers = targetMode === 'select' ? nfCollectTargetUsers() : [];
  if (!title) { alert('タイトルを入力してください。'); return; }
  if (!body) { alert('本文を入力してください。'); return; }
  if (targetMode === 'select' && !targetUsers.length) { alert('対象者を1名以上選択してください。'); return; }
  if (nfIsCreating) {
    const rec = {
      id: noticeIdSeq++,
      title, body, dateFrom, dateTo,
      date: dateFrom.replace(/-/g,'/'),
      expired: false,
      category: NF_DEFAULT_CATEGORY,
      targetMode, targetUsers: [...targetUsers]
    };
    notices.unshift(rec);
    selectedNoticeId = rec.id;
    nfIsCreating = false;
  } else if (selectedNoticeId) {
    const n = notices.find(x => x.id === selectedNoticeId);
    if (n) {
      n.title = title;
      n.body = body;
      n.dateFrom = dateFrom;
      n.dateTo = dateTo;
      n.date = dateFrom.replace(/-/g,'/');
      n.targetMode = targetMode;
      n.targetUsers = [...targetUsers];
    }
  }
  renderNoticeAdminList();
  nfSelectNotice(selectedNoticeId);
  alert('お知らせを保存しました。表示開始日になると対象者に公開されます。');
}

function newNotice() {
  nfIsCreating = true;
  selectedNoticeId = null;
  nfResetForm();
  renderNoticeAdminList();
  nfShowDetailView();
  document.getElementById('nf-title').focus();
}
function delNotice(id) {
  if (!confirm('このお知らせを削除します。よろしいですか？')) return;
  notices = notices.filter(n => n.id !== id);
  if (selectedNoticeId === id) nfShowListView();
  else renderNoticeAdminList();
}
function cancelNotice() {
  if (confirm('入力内容を破棄します。よろしいですか？')) nfShowListView();
}
function toggleNoticeSort(btn) {
  btn.textContent = btn.textContent.indexOf('↓') > -1 ? '日付 ↑' : '日付 ↓';
}
function downloadAttachment(filename) {
  const content =
    '【添付ファイル】' + filename + '\n' +
    '------------------------------------\n\n' +
    'これはサンプルの添付ファイルです。\n' +
    '本システムはデモのため、ダウンロード動作の確認用にこのファイルを自動生成しています。\n\n' +
    'サンプル株式会社 心幸グロース';
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

let currentInboxId = null;
let currentDashboardNoticeId = null;
function isDashboardNoticeConfirmed(d) {
  if (!d) return true;
  if (d.inboxId) {
    const inbox = INBOX_NOTICES.find(x => x.id === d.inboxId);
    return inbox ? !!inbox.checked : !!d.checked;
  }
  return !!d.checked;
}
function confirmDashboardNotice(dashboardId) {
  const d = DASHBOARD_NOTICES.find(x => x.id === dashboardId);
  if (!d || isDashboardNoticeConfirmed(d)) return;
  if (d.inboxId) {
    const inbox = INBOX_NOTICES.find(x => x.id === d.inboxId);
    if (inbox) inbox.checked = true;
  } else {
    d.checked = true;
  }
  renderInboxList();
  renderDashboardNotices();
  updateNoticeBadge();
}
function unconfirmDashboardNotice(dashboardId) {
  const d = DASHBOARD_NOTICES.find(x => x.id === dashboardId);
  if (!d || !isDashboardNoticeConfirmed(d)) return;
  if (d.inboxId) {
    const inbox = INBOX_NOTICES.find(x => x.id === d.inboxId);
    if (inbox) inbox.checked = false;
  } else {
    d.checked = false;
  }
  renderInboxList();
  renderDashboardNotices();
  updateNoticeBadge();
}
function toggleDashboardNotice(dashboardId) {
  const d = DASHBOARD_NOTICES.find(x => x.id === dashboardId);
  if (!d) return;
  if (isDashboardNoticeConfirmed(d)) unconfirmDashboardNotice(dashboardId);
  else confirmDashboardNotice(dashboardId);
}
function renderInboxList() {
  const tbody = document.getElementById('inbox-list-tbody');
  if (!tbody) return;
  tbody.innerHTML = INBOX_NOTICES.map(n => {
    const cls = n.checked ? 'checked' : '';
    const attachCell = n.attach
      ? '<span title="添付ファイル" onclick="event.stopPropagation();downloadAttachment(\'' + nfEsc(n.attach) + '\')">📎</span>'
      : '';
    const btnCls = n.checked ? 'check-btn done' : 'check-btn';
    const btnText = n.checked ? '確認済' : '確認';
    return '<tr class="' + cls + '" onclick="openInboxDetail(' + n.id + ')">' +
      '<td class="qm-row-datetime col-period">' + nfEsc(nfFmtPeriod(n)) + '</td>' +
      '<td class="col-cat">' + nfCategoryBadge(n.category) + '</td>' +
      '<td><div class="qm-row-title">' + nfEsc(n.title) + '</div></td>' +
      '<td class="col-att">' + attachCell + '</td>' +
      '<td class="col-action"><button type="button" class="' + btnCls + '" onclick="event.stopPropagation();toggleInboxNotice(' + n.id + ')">' + btnText + '</button></td></tr>';
  }).join('');
  updateNoticeBadge();
}
function countUnread() {
  return DASHBOARD_NOTICES.filter(d => !isDashboardNoticeConfirmed(d)).length;
}
function updateNoticeBadge() {
  const badge = document.getElementById('notif-badge');
  if (!badge) return;
  const n = countUnread();
  badge.textContent = n;
  badge.style.display = n > 0 ? '' : 'none';
}
function confirmInboxNotice(id) {
  const n = INBOX_NOTICES.find(x => x.id === id);
  if (!n || n.checked) return;
  n.checked = true;
  renderInboxList();
  renderDashboardNotices();
  updateNoticeBadge();
}
function unconfirmInboxNotice(id) {
  const n = INBOX_NOTICES.find(x => x.id === id);
  if (!n || !n.checked) return;
  n.checked = false;
  renderInboxList();
  renderDashboardNotices();
  updateNoticeBadge();
}
function toggleInboxNotice(id) {
  const n = INBOX_NOTICES.find(x => x.id === id);
  if (!n) return;
  if (n.checked) unconfirmInboxNotice(id);
  else confirmInboxNotice(id);
}
function fillInboxDetailModal(n, opts) {
  opts = opts || {};
  document.getElementById('ib-title').textContent = n.title;
  const meta = document.getElementById('ib-meta');
  if (meta) meta.textContent = '掲載期間：' + nfFmtPeriod(n) + ' ／ 登録先：' + (n.category || '会社');
  const bodyEl = document.getElementById('ib-body');
  if (bodyEl) bodyEl.textContent = n.body || '（本文なし）';
  const att = n.attach;
  const attRow = document.getElementById('ib-attach');
  if (att && attRow) {
    attRow.style.display = '';
    attRow.textContent = '📎 添付ファイル：' + att + '（クリックでダウンロード）';
    attRow.onclick = function () { downloadAttachment(att); };
  } else if (attRow) {
    attRow.style.display = 'none';
    attRow.onclick = null;
  }
  const cbtn = document.getElementById('ib-confirm');
  if (cbtn) {
    cbtn.style.display = '';
    const confirmed = opts.confirmed !== undefined ? opts.confirmed : !!n.checked;
    if (confirmed) {
    cbtn.textContent = '確認済';
    cbtn.disabled = false;
    cbtn.classList.add('done');
  } else {
    cbtn.textContent = '確認する';
    cbtn.disabled = false;
    cbtn.classList.remove('done');
  }
  }
}
function openDashboardNoticeDetail(id) {
  const d = DASHBOARD_NOTICES.find(x => x.id === id);
  if (!d) return;
  currentDashboardNoticeId = id;
  currentInboxId = d.inboxId || null;
  let view = d;
  if (d.inboxId) {
    const inbox = INBOX_NOTICES.find(x => x.id === d.inboxId);
    if (inbox) view = Object.assign({}, d, inbox);
  }
  fillInboxDetailModal(view, { confirmed: isDashboardNoticeConfirmed(d) });
  openModal('inbox-detail-modal');
}
function openInboxDetail(id) {
  const n = INBOX_NOTICES.find(x => x.id === id);
  if (!n) return;
  currentInboxId = id;
  const dash = DASHBOARD_NOTICES.find(d => d.inboxId === id);
  currentDashboardNoticeId = dash ? dash.id : null;
  fillInboxDetailModal(n, { confirmed: dash ? isDashboardNoticeConfirmed(dash) : !!n.checked });
  openModal('inbox-detail-modal');
}
function confirmFromInbox() {
  if (currentDashboardNoticeId) {
    toggleDashboardNotice(currentDashboardNoticeId);
    const d = DASHBOARD_NOTICES.find(x => x.id === currentDashboardNoticeId);
    if (!d) return;
    let view = d;
    if (d.inboxId) {
      const inbox = INBOX_NOTICES.find(x => x.id === d.inboxId);
      if (inbox) view = Object.assign({}, d, inbox);
    }
    fillInboxDetailModal(view, { confirmed: isDashboardNoticeConfirmed(d) });
    return;
  }
  if (currentInboxId) {
    toggleInboxNotice(currentInboxId);
    const n = INBOX_NOTICES.find(x => x.id === currentInboxId);
    if (n) fillInboxDetailModal(n, { confirmed: !!n.checked });
  }
}
const KGI_CONFIRM_KEY = 'shinko-kgi-confirmed-ids';
const KGI_RECORDS_KEY = 'shinko-kgi-records';
const DEFAULT_KGI_RECORDS = [
  { id:'k1', name:'売上 100億円', metric:'売上金額', year:'2026年度', term:'上期', from:'2026-04-01', to:'2026-09-30', target:100, unit:'億円', actual:72, desc:'', updated:'2026/05/15', confirmed:false },
  { id:'k3', name:'売上 80億円', metric:'売上金額', year:'2025年度', term:'下期', from:'2025-10-01', to:'2026-03-31', target:80, unit:'億円', actual:82, desc:'', updated:'2026/03/31', past:true, confirmed:true }
];
function loadKgiRecordsView() {
  try {
    const saved = localStorage.getItem(KGI_RECORDS_KEY);
    if (saved) return JSON.parse(saved).filter(k => k.id !== 'k2');
  } catch (e) {}
  return DEFAULT_KGI_RECORDS.map(k => ({ ...k }));
}
let kgiRecordsView = loadKgiRecordsView();
let adminViewKgiId = 'k1';

const adminDeptGoalsView = [
  { kgiId:'k1', dept:'営業部', name:'売上 50億円', target:50, unit:'億円', actual:34, status:'進行中' },
  { kgiId:'k1', dept:'開発部', name:'新製品 3件リリース', target:3, unit:'件', actual:2.7, status:'進行中' },
  { kgiId:'k1', dept:'マーケティング部', name:'リード獲得数 2,000件', target:2000, unit:'件', actual:1200, status:'進行中' },
  { kgiId:'k1', dept:'人事部', name:'採用 30名', target:30, unit:'名', actual:27, status:'進行中' },
  { kgiId:'k3', dept:'営業部', name:'売上 40億円', target:40, unit:'億円', actual:42, status:'達成' },
  { kgiId:'k3', dept:'開発部', name:'新製品 2件リリース', target:2, unit:'件', actual:2, status:'達成' },
  { kgiId:'k3', dept:'マーケティング部', name:'リード獲得数 1,500件', target:1500, unit:'件', actual:1380, status:'未達成' }
];
const adminPersonalKpisView = [
  { kgiId:'k1', dept:'営業部', person:'山田 太郎', name:'新規契約数', target:20, unit:'件', actual:16, status:'進行中' },
  { kgiId:'k1', dept:'営業部', person:'佐藤 花子', name:'商談数', target:100, unit:'件', actual:60, status:'進行中' },
  { kgiId:'k1', dept:'開発部', person:'鈴木 一郎', name:'新機能リリース数', target:3, unit:'件', actual:3, status:'達成' },
  { kgiId:'k1', dept:'マーケティング部', person:'斎藤 健一', name:'リード獲得数', target:1200, unit:'件', actual:720, status:'進行中' },
  { kgiId:'k1', dept:'人事部', person:'伊藤 由紀', name:'面談実施数', target:40, unit:'件', actual:20, status:'未達成' },
  { kgiId:'k3', dept:'営業部', person:'山田 太郎', name:'新規契約数', target:15, unit:'件', actual:14, status:'未達成' },
  { kgiId:'k3', dept:'開発部', person:'鈴木 一郎', name:'新機能リリース数', target:2, unit:'件', actual:2, status:'達成' }
];

function kpiViewRate(t, a) {
  t = parseFloat(t) || 0; a = parseFloat(a) || 0;
  return t > 0 ? Math.round(a / t * 100) : 0;
}
function fmtDateJpView(iso) {
  if (!iso) return '';
  const p = iso.split('-');
  return p[0] + '/' + p[1] + '/' + p[2];
}
function periodKeyView(k) { return k.year + '|' + k.term + '|' + k.from + '|' + k.to; }
function termShortView(term) {
  if (!term) return '';
  if (term.indexOf('上期') === 0) return '上期';
  if (term.indexOf('下期') === 0) return '下期';
  if (term.indexOf('通期') === 0) return '通期';
  return term;
}
function periodLabelView(k) {
  return k.year + ' ' + termShortView(k.term) + ' (' + fmtDateJpView(k.from) + '～' + fmtDateJpView(k.to) + ')';
}
function fmtKpiValView(v, unit) {
  const n = Number(v);
  const display = n % 1 === 0 ? n : n.toFixed(1);
  return display + unit;
}
function renderDashboardKgi() {
  const tbody = document.getElementById('dashboard-kgi-tbody');
  if (!tbody) return;
  kgiRecordsView = loadKgiRecordsView();
  const kgi = kgiRecordsView.find(k => k.id === 'k1') || kgiRecordsView[0];
  if (!kgi) { tbody.innerHTML = '<tr><td colspan="3" style="color:#9ca3af;text-align:center;">データがありません</td></tr>'; return; }
  const rows = [{ name: kgi.name + '（KGI）', target: fmtKpiValView(kgi.target, kgi.unit), rate: kpiViewRate(kgi.target, kgi.actual) }];
  adminDeptGoalsView.filter(d => d.kgiId === kgi.id).slice(0, 2).forEach(d => {
    rows.push({ name: d.dept + ' ' + d.name, target: fmtKpiValView(d.target, d.unit), rate: kpiViewRate(d.target, d.actual) });
  });
  tbody.innerHTML = rows.map(r => `<tr>
    <td>${r.name}</td><td>${r.target}</td>
    <td class="col-rate">${kpiProgressCell(r.rate)}</td>
  </tr>`).join('');
}
function kpiStatusClass(status) {
  if (status === '達成' || status === '確定済') return 'status-done';
  if (status === '未達成') return 'status-pending';
  return 'status-progress';
}
const DEMO_TODAY = '2026-06-29';
function isPastKgiPeriod(kgi) {
  if (!kgi) return false;
  if (kgi.past || kgi.confirmed) return true;
  if (kgi.to && kgi.to < DEMO_TODAY) return true;
  return false;
}
function getKpiStatusByRate(target, actual, record, kgi) {
  const rate = kpiViewRate(target, actual);
  if (isPastKgiPeriod(kgi)) return rate >= 100 ? '達成' : '未達成';
  return rate >= 100 ? '達成' : '進行中';
}
function kpiProgressCellWide(rate) {
  const r = Math.min(rate, 100);
  return `<span class="kpi-progress-inline"><span class="pct-text">${rate}%</span><span class="kpi-progress-track"><span class="kpi-progress-fill" style="width:${r}%"></span></span></span>`;
}
function kpiProgressCell(rate) {
  const r = Math.min(rate, 100);
  return `<span class="kpi-progress-inline"><span class="pct-text">${rate}%</span><span class="kpi-progress-track"><span class="kpi-progress-fill" style="width:${r}%"></span></span></span>`;
}
function getUniquePeriodsView() {
  const seen = new Map();
  kgiRecordsView.forEach(k => {
    const pk = periodKeyView(k);
    if (!seen.has(pk)) seen.set(pk, k);
  });
  return Array.from(seen.values()).sort((a, b) => (b.year + b.from).localeCompare(a.year + a.from));
}
function getPrimaryKgiForPeriod(pk) {
  const kgis = kgiRecordsView.filter(k => periodKeyView(k) === pk);
  return kgis.find(k => k.id === 'k1') || kgis[0] || null;
}
function getKgiIdsForPeriod(pk) {
  return kgiRecordsView.filter(k => periodKeyView(k) === pk).map(k => k.id);
}
function isAdminKgiLocked() {
  try {
    const ids = JSON.parse(localStorage.getItem(KGI_CONFIRM_KEY) || '[]');
    return adminViewKgiId && ids.includes(adminViewKgiId);
  } catch (e) { return false; }
}
function openAdminKgiQuickEdit() {
  const kgi = kgiRecordsView.find(k => k.id === adminViewKgiId);
  if (!kgi) return;
  if (isAdminKgiLocked()) { alert('確定済みのKGIは編集できません。'); return; }
  document.getElementById('admin-q-name').value = kgi.name;
  document.getElementById('admin-q-target').value = kgi.target;
  document.getElementById('admin-q-unit').value = kgi.unit;
  document.getElementById('admin-q-actual').value = kgi.actual;
  calcAdminKgiQuickRate();
  openModal('admin-kgi-quick-modal');
}
function calcAdminKgiQuickRate() {
  const el = document.getElementById('admin-q-rate');
  if (!el) return;
  el.textContent = kpiViewRate(document.getElementById('admin-q-target').value, document.getElementById('admin-q-actual').value) + '%';
}
function saveAdminKgiQuickEdit() {
  const kgi = kgiRecordsView.find(k => k.id === adminViewKgiId);
  if (!kgi || isAdminKgiLocked()) { alert('編集できません'); return; }
  kgi.actual = parseFloat(document.getElementById('admin-q-actual').value) || 0;
  kgi.updated = new Date().toLocaleDateString('ja-JP', { year:'numeric', month:'2-digit', day:'2-digit' }).replace(/\//g, '/');
  localStorage.setItem(KGI_RECORDS_KEY, JSON.stringify(kgiRecordsView));
  renderAdminKpiViewPage();
  closeModal('admin-kgi-quick-modal');
  alert('実績を更新しました');
}
function renderAdminKpiPeriodFilter() {
  const sel = document.getElementById('kgi-period-filter');
  if (!sel) return;
  kgiRecordsView = loadKgiRecordsView();
  const periods = getUniquePeriodsView();
  const prev = sel.value;
  sel.innerHTML = periods.map(k => {
    const pk = periodKeyView(k);
    return '<option value="' + pk + '">' + periodLabelView(k) + '</option>';
  }).join('');
  if (prev && periods.some(k => periodKeyView(k) === prev)) sel.value = prev;
  else if (periods.length) sel.value = periodKeyView(periods[0]);
  onAdminKpiPeriodChange();
}
function onAdminKpiPeriodChange() {
  const sel = document.getElementById('kgi-period-filter');
  if (!sel || !sel.value) return;
  const pk = sel.value;
  const kgi = getPrimaryKgiForPeriod(pk);
  adminViewKgiId = kgi ? kgi.id : null;
  renderAdminKpiViewPage();
  applyAdminKpiLockNote();
}
function renderAdminKpiViewPage() {
  const pk = document.getElementById('kgi-period-filter')?.value;
  const kgiIds = pk ? getKgiIdsForPeriod(pk) : [];
  const kgi = kgiRecordsView.find(k => k.id === adminViewKgiId);
  const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  if (kgi) {
    const rate = kpiViewRate(kgi.target, kgi.actual);
    setText('admin-kgi-name', kgi.name);
    setText('admin-kgi-metric', kgi.metric);
    setText('admin-kgi-target', fmtKpiValView(kgi.target, kgi.unit));
    setText('admin-kgi-actual', fmtKpiValView(kgi.actual, kgi.unit));
    setText('admin-kgi-period', fmtDateJpView(kgi.from) + ' 〜 ' + fmtDateJpView(kgi.to));
    setText('admin-kgi-rate', rate + '%');
    const bar = document.getElementById('admin-kgi-rate-bar');
    if (bar) bar.style.width = Math.min(rate, 100) + '%';
    const quickBtn = document.getElementById('btn-admin-kgi-quick');
    if (quickBtn) quickBtn.disabled = isAdminKgiLocked();
  }
  const deptBody = document.getElementById('admin-dept-tbody');
  if (deptBody) {
    const depts = adminDeptGoalsView.filter(d => kgiIds.includes(d.kgiId));
    deptBody.innerHTML = depts.length ? depts.map(d => {
      const rate = kpiViewRate(d.target, d.actual);
      const kgiRow = kgiRecordsView.find(k => k.id === d.kgiId);
      const status = getKpiStatusByRate(d.target, d.actual, d, kgiRow);
      return `<tr><td>${d.dept}</td><td>${d.name}</td><td>${fmtKpiValView(d.target, d.unit)}</td><td>${fmtKpiValView(d.actual, d.unit)}</td><td class="col-rate">${kpiProgressCellWide(rate)}</td><td><span class="status-badge ${kpiStatusClass(status)}">${status}</span></td></tr>`;
    }).join('') : '<tr><td colspan="6" style="color:#9ca3af;text-align:center;padding:24px;">この期間の部署目標はありません</td></tr>';
  }
  const personalBody = document.getElementById('admin-personal-tbody');
  if (personalBody) {
    const items = adminPersonalKpisView.filter(p => kgiIds.includes(p.kgiId));
    personalBody.innerHTML = items.length ? items.map(p => {
      const rate = kpiViewRate(p.target, p.actual);
      const kgiRow = kgiRecordsView.find(k => k.id === p.kgiId);
      const status = getKpiStatusByRate(p.target, p.actual, p, kgiRow);
      return `<tr><td>${p.dept}</td><td>${p.person}</td><td>${p.name}</td><td>${fmtKpiValView(p.target, p.unit)}</td><td>${fmtKpiValView(p.actual, p.unit)}</td><td class="col-rate">${kpiProgressCell(rate)}</td><td><span class="status-badge ${kpiStatusClass(status)}">${status}</span></td></tr>`;
    }).join('') : '<tr><td colspan="7" style="color:#9ca3af;text-align:center;padding:24px;">この期間の個人KPIはありません</td></tr>';
  }
  renderDashboardKgi();
}
function applyAdminKpiLockNote() {
  let ids = [];
  try { ids = JSON.parse(localStorage.getItem(KGI_CONFIRM_KEY) || '[]'); } catch (e) {}
  const note = document.getElementById('admin-kpi-lock-note');
  const kgi = kgiRecordsView.find(k => k.id === adminViewKgiId);
  if (note) {
    note.classList.toggle('visible', !!(kgi && ids.includes(kgi.id)));
    if (kgi && ids.includes(kgi.id)) note.textContent = '🔒 会社KGI（' + kgi.name + '）が確定済みです。配下の部署目標・個人KPIは各権限側で編集ロックされています。';
  }
}
document.addEventListener('DOMContentLoaded', function() {
  renderAdminQmCustom();
  if (document.getElementById('kgi-period-filter')) renderAdminKpiPeriodFilter();
  else applyAdminKpiLockNote();
  renderDashboardKgi();
});
window.addEventListener('storage', function(e) {
  if (e.key === QM_CUSTOM_KEY) renderAdminQmCustom();
  if (e.key === KGI_RECORDS_KEY && document.getElementById('kgi-period-filter')) renderAdminKpiPeriodFilter();
  if (e.key === KGI_CONFIRM_KEY) applyAdminKpiLockNote();
});

window.EVAL_CONFIG = { role: 'admin', userName: '伊藤 由紀' };

