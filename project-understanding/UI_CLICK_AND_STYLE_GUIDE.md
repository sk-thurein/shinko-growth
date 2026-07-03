# UI Click And Style Guide

Last studied: 2026-07-03

This file documents what the major clickable UI elements do and what style they should keep. Use it when editing UI behavior, labels, buttons, modals, or role-specific menus. The app uses inline `onclick` in the role HTML files plus dynamic click binding in shared JS modules.

## General Visual Language

The app is a dense internal business system, not a marketing page.

- Main background: light gray `#f0f2f5`.
- Panels/cards: white background, usually `border: 1px solid #e5e7eb`, radius around `12px`.
- Primary green: `#45B035`; hover `#3a9a2c`.
- Primary blue for links/actions: `#2563eb`.
- Text dark navy: `#1a2a6c`; body text `#374151`; muted text `#6b7280` or `#9ca3af`.
- Buttons normally use existing classes:
  - `.btn-primary` for main create/open actions.
  - `.btn-save` for save/confirm actions.
  - `.btn-outline` / `.btn-cancel` for back/cancel/secondary actions.
  - `.btn-danger` or danger variants for delete.
  - `.qm-link-btn` for compact table links like `詳細`.
  - `.doc-action-btn` for document actions.
  - `.sch-form-action-btn` for schedule/facility form toolbar actions such as `登録先`.

Do not introduce a new button style if an existing one fits.

## Role Login And Navigation Clicks

### Login

Every role page has a login screen with:

- `ログイン` button
- Handler: `doLogin()`
- Behavior: hides `#login-screen`, shows `#app-screen.visible`.
- Style: `.login-btn`, full width, green background `#45B035`, white text, rounded `8px`, hover `#3a9a2c`.

### Sidebar Main Navigation

Main sidebar rows use `.nav-item`.

Click behavior:

- Calls `showPage(pageId, this)`.
- Removes `.active` from pages and nav items.
- Adds `.active` to `#page-${pageId}`.
- Updates `#page-title`.
- Calls feature initializer if needed.

Expected style:

- Normal: green sidebar background, white text.
- `.nav-item:hover`: subtle white overlay.
- `.nav-item.active`: darker green `#2f7a24`, white bold text.
- Icon is a fixed-width `.nav-icon`.

Common main nav clicks:

- `ダッシュボード` -> `showPage('dashboard', this)`
- `KGI・KPI` -> `showPage('kpi', this)`
- `お知らせ` / `inbox` or `notices` depending role
- `タスク` -> `showPage('tasks', this)`
- `心幸AIアシスタント` -> `showPage('ai', this)`
- `設定` -> `showPage('settings', this)`
- `ログアウト` -> `doLogout()`

Admin-only main nav:

- `社員管理` -> `showPage('employees', this)`
- `採用管理` -> `showPage('recruitment', this)`
- master dropdown items:
  - `役職` -> `showPage('roleMaster', this)`
  - `設備` -> `showPage('facilityMaster', this)`

### Quick Menu Dropdown

The quick menu sidebar parent uses:

- Element: `#nav-qm-trigger`
- Handler: `toggleQuickMenuDropdown()`
- Behavior: toggles `.open` on `#nav-qm-group`, expanding/collapsing `#nav-qm-dropdown`.
- Style: parent is `.nav-item.nav-parent`; chevron rotates when group has `.open`.

Quick menu subitems use `.nav-item.nav-sub`.

Click behavior:

- Calls `showSubPage(sub, this)`.
- Activates `#page-quickmenu`.
- Shows only `#sub-${sub}`.
- Calls the subpage initializer.
- Keeps the quick menu parent active unless called with `{ fromManage: true }`.

Expected style:

- Subitems are indented with `.nav-sub`.
- Active subitem gets `.active`.
- Dropdown area has darker overlay background.

Role differences:

- Employee shows direct `評価`.
- Manager shows direct `評価` and `評価管理`.
- Owner does not show direct `評価`; only `評価管理` remains under 管理.
- Admin shows `評価`, `評価管理`, and `Web動画管理`.

## Dashboard Clicks

Dashboard cards are `.info-card`; quick menu icons are `.quick-btn`.

### "すべて見る" Links

Expected style:

- Inline blue text `#2563eb`.
- `cursor:pointer`.
- No large button treatment.

Common behavior:

- KGI/KPI card link -> `showPage('kpi', ...)`
- Notices card link -> `showPage('inbox'/'notices', ...)`
- Tasks card link -> `showPage('tasks', ...)`

### Dashboard Quick Menu Icons

Element style:

- `.quick-menu-grid`: flex wrap, `gap: 16px 28px`.
- `.quick-btn`: no background, no border, vertical icon + label, `min-width:72px`, `max-width:96px`, padding `8px 4px`, hover opacity `0.75`.
- `.qb-icon`: large `40px`.
- `.qb-label`: `12px`, `#374151`, centered.

Click behavior:

- Each `.quick-btn` calls `showSubPage(...)`.
- This should match the sidebar quick-menu item set for that role.
- Owner dashboard intentionally does not include `評価`.

## Schedule Page Clicks

Source: `js/quick-schedule.js`.

The schedule page is dynamically rendered into `#sub-schedule` by `initSchedulePage()`.

### Week Navigation

Controls:

- `#sch-prev-week` and `#sch-next-week`.
- `.jm-nav-btn`.

Click behavior:

- Moves `scheduleWeekStart` by seven days.
- If monthly view is open, changes `scheduleMonthStart` by one month.
- Re-renders schedule grid or month grid.

Expected style:

- Compact nav buttons, gray/white style matching `.jm-nav-btn`.
- Date range label appears in `#sch-date-range`.

### Company And Department Filters

Controls:

- `#sch-company-filter`
- `#sch-dept-filter`

Behavior:

- Company change sets `scheduleCompanyFilter`, repopulates department options, and re-renders the grid.
- Department change sets `scheduleDeptFilter` and re-renders the grid.
- Current login user's row must stay pinned at the first row even when the selected 会社/部署 would otherwise exclude that user.

Expected style:

- `.jm-dept-filter`.
- White background, `1.5px solid #d1d5db`, radius `8px`, font `12px`, text `#374151`.
- Focus border is green `#45B035`.
- Company select has `.jm-company-filter`, wider min width.

### User Name Click

Element:

- `.jm-user-name` inside the left row-label user cell.

Click behavior:

- Opens schedule add form with `{ user }`.
- Default date/time comes from form defaults unless cell click passed a date.

Expected style:

- Cursor pointer.
- Hover opacity `0.75`.
- Title: `予定の追加（登録先を設定）`.

### Calendar Icon Click

Element:

- `.jm-user-icons` in schedule row.

Click behavior:

- Opens monthly schedule for that user through `showMonthlySchedule(root, user)`.

Expected style:

- 32px square inline-flex.
- Font size 18px.
- Border radius `6px`.
- Hover background `#f0f9ec`.

### Schedule Cell Click

Element:

- `.jm-cell.jm-sch-cell`.

Click behavior:

- Opens schedule add form for the clicked user/date.
- Preset default is `09:00` to `18:00`.
- Clicking an existing `.jm-event` should not open the form.

Expected style:

- Fixed grid cell height around `68px`.
- Hover outline `2px solid #93c5fd` inset.
- Today cells use green highlight.
- Weekend headers/cells use light red treatment.

### Monthly Schedule Day Click

Element:

- `.jm-month-day`.

Click behavior:

- Opens schedule add form for that user/date.
- Existing events stop propagation.

Expected style:

- Min height around `104px`.
- Pointer cursor.
- Hover outline blue.

### Schedule Add Form

Source markup: `scheduleMarkup()` in `quick-schedule.js`.

Open triggers:

- User name click.
- Schedule cell click.
- Monthly day click.

Layout:

- Overlay: `#sch-form-overlay.jm-form-overlay`.
- Panel: `#sch-form-panel`.
- Header text: `予定の追加`.
- Header actions:
  - `#sch-form-save` text `追加`
  - `#sch-form-cancel` text `戻る`
- Toolbar: `.jm-form-toolbar.sch-form-toolbar`.
- Form table rows: `日時`, `登録先`, `場所`, `予定`, `内容`.

Expected form style:

- The overlay fills the module area with white background, not a floating modal.
- Form panel is full width, no border radius, no shadow.
- Table max width is about `680px`, left aligned.
- Label column width is `108px`.
- Inputs/selects/textareas max width `480px`.
- Date inputs width `128px`; time inputs width `88px`.

### Schedule Form: `登録先` Button

This is the exact kind of detail future edits should preserve.

Element:

- `#sch-ftab-target`
- Class: `.sch-form-action-btn`
- Text before selection: `＋ 👥 登録先`
- Text after selection: updated by `updateScheduleTargetTabLabel`.

Click behavior:

- Calls `openScheduleTargetModal(root)`.
- Opens `#sch-target-modal`.
- Initializes `scheduleTargetChecked` from `scheduleTargetUsers`.
- Ensures current user is checked by default when no target exists.
- Renders organization tree and user list.

Normal style:

- Padding `8px 16px`.
- Font size `13px`.
- Border `1.5px solid #d1d5db`.
- Radius `8px`.
- Background `#fff`.
- Color `#374151`.
- Font weight `600`.
- Box shadow `0 1px 2px rgba(0,0,0,0.05)`.
- Cursor pointer.

Hover style:

- Border `#93c5fd`.
- Background `#eff6ff`.
- Text `#1d4ed8`.

Selected style:

- Button gets `.has-selection`.
- Border `#45B035`.
- Background `#f0fdf4`.
- Text `#166534`.
- Hover selected state uses border `#3a9a2c`, background `#dcfce7`, text `#14532d`.

Summary display:

- Row label: `登録先`.
- Value element: `#sch-summary-target.sch-form-display-val`.
- Empty display uses em dash `—` in muted gray.
- Value text uses `#1a2a6c`, `13px`, line-height `1.6`, word-break enabled.

Target modal:

- Container: `#sch-target-modal.sch-target-modal`.
- Backdrop: `#sch-target-modal-backdrop.sch-target-modal-backdrop`.
- Card: `.sch-target-modal-card.sch-target-org-card`.
- Header text: `登録先`.
- Close button: `#sch-target-modal-close`, text `×`.
- Body: two-pane org picker.
- Footer: `保存` and `戻る`.

Target modal style:

- Absolute overlay within form: `position:absolute; inset:0; z-index:20`.
- Backdrop: `rgba(0,0,0,0.45)`.
- Card: white, radius `12px`, shadow `0 20px 50px rgba(0,0,0,0.22)`.
- Org card size: `width:min(760px,100%)`; height `min(520px, calc(100% - 32px))`.
- Header: padding `14px 18px`, bottom border `#e5e7eb`, bold navy.
- Footer: right-aligned buttons, `gap:8px`, gray background `#f9fafb`.

Tree pane style:

- `.sch-target-org-tree-pane`: 42% width, min `200px`, right border, `#fafafa` background.
- `.sch-target-tree-item`: flex row, padding `5px 8px`, pointer.
- Hover: `#f0f9ec`.
- Active: `.sch-target-tree-item-active`, background `#dcfce7`, font weight `600`.
- Toggle: small 18px square, white background, gray border.
- Label ellipsizes with no wrap.

User list style:

- Header `.sch-target-org-users-head`: gray gradient, 12px, bold, bottom border.
- Row `.sch-target-user-row`: flex, gap `8px`, padding `7px 12px`, border bottom light gray, pointer.
- Hover row: `#f9fafb`.
- Checkbox `.sch-target-user-cb`: 15px, accent color `#45B035`.
- User icon `.sch-target-user-icon`: 14px, blue `#2563eb`.
- User org `.sch-target-user-org`: red `#dc2626`, max width 46%, ellipsis.
- Department fallback `.sch-target-user-dept`: muted `#6b7280`.

Footer behavior:

- `保存` closes modal with selected users applied to `scheduleTargetUsers`.
- `戻る`, close `×`, and backdrop close without applying if save flag is false.

Do not restyle `登録先` as a large primary green button. It is a secondary toolbar action that only turns green after selection.

### Schedule Form: `利用設備` Button

Element:

- `#sch-ftab-facility`
- Class: `.sch-form-action-btn`
- Initial text: `＋ 🏢 利用設備`

Click behavior:

- Opens schedule facility availability view inside the schedule form.
- Uses the schedule date/time range to show free/busy rows.
- Clicking a free facility slot selects facility and returns to the schedule form.

Style:

- Same `.sch-form-action-btn` behavior as `登録先`.
- Gets `.has-selection` when a facility has been selected.
- Selected state should match the green selected state above.

Summary display:

- Row label: `場所`.
- Element: `#sch-summary-location.sch-form-display-val`.

### Schedule Form: `不定期な予定` Button

Element:

- `#sch-ftab-irregular`
- Class: `.sch-form-action-btn`
- Text: `＋ 📅 不定期な予定`

Click behavior:

- Opens global irregular-date modal through `openIrregularModal('schedule', app)`.
- User can pick multiple dates across three displayed months.
- Save applies dates to `scheduleIrregularDates`.
- Selected dates render inline under `日時`.

Expected modal style:

- `.jm-irregular-modal`: fixed overlay, z-index `1400`, centered.
- Backdrop: `rgba(0,0,0,0.45)`.
- Card: white, radius `12px`, width `min(820px,100%)`, shadow.
- Month grid: three columns of `.jm-ir-month`.
- Day buttons `.jm-ir-day`: small rounded white buttons.
- Selected day `.jm-ir-sel`: green background `#dcfce7`, green border `#45B035`, bold.
- Footer buttons use existing save/cancel classes.

### Schedule Form Save And Back

- `#sch-form-save` -> `saveScheduleForm(root)`.
  - Requires at least one target user; if none, opens `登録先`.
  - Creates one schedule per target user and per irregular date if provided.
  - Uses selected facility as location if selected.
  - Alerts success demo message.
- `#sch-form-cancel` -> `closeScheduleForm(root)`.
  - Hides form, restores grid/month view and toolbar.

## Facility Reservation Page Clicks

Source: `quick-schedule.js`, rendered into `#sub-facility`.

### Facility Week Grid

- Prev/next week buttons mirror schedule week nav.
- Facility row calendar icon opens monthly facility view.
- Facility cell click opens facility reservation form for that facility/date.
- Group filter `#fac-group-filter` filters facilities by master group.
- `空き状況検索` button `#fac-search-link` opens availability view.

Expected style:

- Uses the same `.jm-nav-btn`, `.jm-grid`, `.jm-cell`, and hover outline language as schedule.

### Facility Reservation Form

Open trigger:

- Facility grid cell click.
- Availability free slot click.

Form fields:

- `日時`
- `登録先`
- `利用目的`
- `内容`
- `利用設備`

Toolbar buttons:

- `#fac-ftab-target`: same `登録先` pattern and modal as schedule, using `fac-target-*` IDs.
- `#fac-ftab-irregular`: same irregular-date modal with context `facility`.

Save:

- `#fac-form-save` -> `saveFacilityForm(root)`.
- Requires target users; opens `登録先` if empty.
- Creates bookings per user and selected date(s).

Back:

- `#fac-form-cancel` -> `closeFacilityForm(root)`.

## Meeting Minutes Clicks

Embedded in each role HTML.

Main controls:

- `＋ 新規作成` -> `meetingNew()`.
- List row click -> `selectMeeting(id)`.
- `詳細` link -> stops row propagation and selects the meeting.
- `一覧に戻る` -> `meetingShowListView()`.
- `編集` -> `meetingSetEditMode(true)`.
- `削除` -> `meetingDelete()`.
- `キャンセル` -> `meetingCancelEdit()`.
- `保存する` -> `meetingSave()`.
- `＋ 参加者を追加` -> `meetingAddParticipant()` / `openMeetingParticipantPicker()`.
- File zone click -> hidden `#mtg-file-input.click()`.
- `＋ 項目を追加` -> `meetingAddAgendaRow()`.
- Agenda textareas update via `meetingUpdateAgenda(...)`.

Expected style:

- List/detail follows `qm-*` table/panel classes in the role HTML.
- Compact table action links use `.qm-link-btn`: blue, no background, underline on hover.
- Edit-only controls are hidden by default with classes like `.qm-mtg-edit-only`.
- File zone is a drop/select area, not a primary button.

Participant picker:

- Two-pane organization/user modal styled by `meeting-participant-picker.js`.
- Similar visual language to schedule target picker.
- User rows have checkbox, icon, name, org/dept.

## 1on1 Clicks

Embedded in each role HTML.

Main controls:

- `＋ 新規作成` -> `oneOnOneNew()`.
- List row click -> `selectOneOnOne(id)`.
- `詳細` link -> stops row propagation and selects.
- Create-mode `一覧に戻る` / `キャンセル` -> `oneOnOneShowListView()`.
- `作成する` -> `oneOnOneCreate()`.
- Detail `編集` -> `oneOnOneSetEditMode(true)`.
- Detail `キャンセル` -> `oneOnOneCancelEdit()`.
- Detail `保存する` -> `oneOnOneSave()`.

Expected style:

- Same list/detail and button language as meetings.
- Manager and owner/admin have `QM_OON_CAN_MANAGE = true`; employee/admin page values differ by role.

## Documents Clicks

Embedded in each role HTML, styled by `css/documents-page.css`.

### Folder Toolbar

Controls:

- `＋ 作成` -> `docCreateFolder()`.
- `✎ 変更` -> `docRenameFolder()`.
- `🗑 削除` -> `docDeleteFolder()`.

Expected style:

- Small toolbar buttons inside `.doc-folder-toolbar`.
- White/gray style, not green primary.
- Use existing folder modal helpers from `doc-folder-modals.js`.

### Folder Tree

Controls:

- `ルートフォルダ` and folder rows call `selectDocFolder(id)`.

Expected style:

- `.doc-folder-item`.
- Active folder gets `.active`.
- Root uses `.root`.
- Hover gives light background.

### Search And Table

Controls:

- `#doc-search` oninput -> `renderDocList()`.
- Search button -> `renderDocList()`.
- Select-all checkbox -> `docToggleSelectAll(this.checked)`.
- Row checkbox -> `docToggleSelect(id, checked)`.
- Document name -> `docOpenDocument(id)`.

Expected style:

- Table `.doc-table`.
- Sticky table headers.
- Rows have pointer cursor and light hover.
- Document names use `.doc-name-link`, blue `#2563eb`.

### Document Actions

Controls:

- `＋ 文書の作成` -> `docShowCreate()`.
- `削除` -> `docDeleteSelected()`.
- `一覧に戻る` -> `docShowList()`.
- Create form `ファイルを選択` -> `docCreatePickFile()`.
- Hidden file input change -> `docCreateFileChanged(this)`.
- `キャンセル` -> `docShowList()`.
- `登録` -> `docSubmitCreate()`.
- Detail folder link -> `docDetailGoFolder()`.
- `ファイルの一括ダウンロード` -> `docDownloadCurrent()`.
- File name link -> `docDownloadFile(id)`.
- `共有` / `キャビネット` currently show demo alerts.

Expected action styles:

- `.doc-action-btn`: white, gray border, radius `8px`, font `12.5px`, hover light gray with blue border.
- `.doc-action-btn.primary`: green background/border, white text.
- `.doc-action-btn.danger`: red text/border; hover light red.

Folder modal style:

- `.doc-folder-modal-overlay.open` displays modal.
- Card has white background, radius, fixed width.
- Inputs use `.doc-folder-modal-input`.
- Footer contains cancel/save or confirm buttons.

## Web Video Clicks

### Viewer

Controls:

- Video card click -> opens player modal.
- Player close `×` -> `wvClosePlayer()`.

Expected style:

- Video cards are clickable cards.
- Player is a modal with `.modal-head`, `.modal-title`, `.modal-close`.

### Admin Web Video Management

Admin only.

Controls:

- `＋ 新規登録` -> `wvAdminNewVideo()`.
- List item click -> `wvSelectVideo(id)`.
- Upload zone click -> hidden `#wv-edit-file.click()`.
- `ファイルを選択` -> hidden file input click.
- File input change -> `wvFileChanged(this)`.
- Target radio change -> `wvSetTargetMode('all'|'select')`.
- `キャンセル` -> `wvCancelCreate()`.
- `削除` -> `wvDeleteVideo()`.
- `保存する` -> `wvSaveVideo()`.

Expected style:

- Admin editor follows notice-management split layout.
- Upload zone is a drop/select surface, not a plain text link.
- Target user selection uses checkbox list styling consistent with notices.

## Tasks Clicks

Embedded in each role HTML.

Controls:

- `＋ 新規作成` -> `taskNewForm()`.
- Task list row click -> `selectTask(id)`.
- Dashboard task row click -> `openTaskDetail(id)`.
- Done checkbox -> `toggleTaskComplete(id, checked)`, with row click stopped.
- Delete icon -> `deleteTask(id)`, with row click stopped.
- `一覧に戻る` -> `taskMngShowListView()`.
- File select button -> hidden `#tf-file.click()`.
- File input change -> `taskFileSelected()`.
- `キャンセル` -> `taskCancel()`.
- `保存する` -> `taskSave()`.
- Detail attachment link -> `taskDownloadFromDetail()`.
- Detail `完了` -> `taskCompleteFromDetail()`.
- Detail close -> `closeModal('task-detail-modal')`.

Expected style:

- Task tables use compact business table style.
- Done checkbox uses `.task-done-chk` with accent color green.
- Delete icon `.tmng-del` is red and compact.
- Character counts update live for title/body inputs.

## Notices Clicks

### Inbox / Dashboard Notices

Controls:

- Dashboard notice row -> `openDashboardNoticeDetail(id)`.
- Inbox row -> `openNoticeDetail(id)` or `openInboxDetail(id)` depending role.
- Attachment icon -> `downloadAttachment(...)`, with row click stopped.
- Confirm/read button -> `toggleInboxNotice(id)` or `confirmFromModal()`.
- Detail close -> `closeModal('notice-detail-modal')`.

Expected style:

- Category badges use existing `badge-*` classes.
- Attachment is a compact inline icon/link.
- Confirm buttons should remain compact, not full-width.

### Notice Management

Manager, owner, admin.

Controls:

- Notice row single click -> `nfSelectNotice(id)`.
- Row double click -> `nfOpenNoticeDetail(id)`.
- `＋ 新規登録` -> `newNotice()`.
- Delete icon -> `delNotice(id)`, stop propagation.
- Target radio: `全社員` / `対象者を選択` -> `nfSetTargetMode(...)`.
- Body editor input/focus/blur -> `nfBodyInput`, `nfBodyFocus`, `nfBodyBlur`.
- File select -> hidden file input or demo alert depending role.
- `キャンセル` / list back -> returns to list/detail default.
- `保存する` -> `nfSaveNotice()`.

Expected style:

- Management layout is two-pane: list left, form/detail right.
- Required fields use existing red required labels.
- `.nf-radio` controls should stay inline radio options.

## KPI/KGI Clicks

### Employee KPI

Controls:

- Period select -> `onEmpKpiPeriodChange()`.
- `詳細を見る` -> `openModal('goal-detail-modal')`.
- `＋ 新規登録` -> `openEmpKpiNew()`.
- New modal close/cancel -> `closeModal('kpi-modal-new')`.
- New modal save -> `saveEmpKpiNew()`.
- Actual update button -> `openEmpKpiActual(id)`.
- Actual number input -> `calcEmpActualRate()`.
- Actual save -> `saveEmpKpiActual()`.
- Delete icon -> `deleteEmpKpi(id)`.

Expected style:

- KPI cards use `.kpi-section-card`.
- Primary create is green/blue existing `.btn-primary`.
- Actual update uses `.btn-edit`.
- Delete icon is compact.

### Manager KPI / Department Goals

Controls:

- Period select -> `onMgrKpiPeriodChange()`.
- Department/section goal select -> `onMgrBuGoalChange()`, `onMgrSectionGoalChange()`.
- `実績を更新` -> `openMgrDeptQuickEdit()` or `openMgrSectionQuickEdit()`.
- Actual input -> `calcMgrDeptQuickRate()`.
- Save -> `saveMgrDeptQuickEdit()`.
- Department management KGI filter -> `onDeptMngKgiFilterChange()`.
- Management `＋ 新規登録` -> `newDeptMng()`.
- Save -> `saveDeptMng()`.

Expected style:

- Goal view uses `.kpi-section-card`, `.kpi-goal-name`, `.kpi-metrics`.
- Management page uses notice-admin two-pane layout.

### Owner KGI

Controls:

- Period select -> `onKgiPeriodFilterChange()`.
- Department row click -> selects department and renders personal KPIs.
- `実績を更新` -> `openKgiQuickEdit()`.
- Actual input -> `calcKgiQuickRate()`.
- Save -> `saveKgiQuickEdit()`.
- KGI management `＋ 新規登録` -> `newKgiMng()`.
- Save -> `saveKgiMng()`.

Expected style:

- Company KGI update modal uses normal `.modal-overlay`, `.modal-box`, `.modal-head`, `.modal-actions`.
- Owner still has `評価管理` but no quick-menu direct `評価`.

### Admin KPI

Controls:

- Period select -> `onAdminKpiPeriodChange()`.
- `実績を更新` -> `openAdminKgiQuickEdit()`.
- Actual input -> `calcAdminKgiQuickRate()`.
- Save -> `saveAdminKgiQuickEdit()`.

Expected style:

- HR/admin KPI overview is read/manage oriented and should remain compact.

## Evaluation Clicks

Source: `evaluation-system.js`, `evaluation-bonus-system.js`, `eval-employee-picker.js`.

Main salary evaluation controls:

- Row click -> `evalSelectAssignment(id)`.
- Draft save -> `evalDraftSave()`.
- Draft resume -> `evalDraftResume()`.
- Employee submit -> `evalSubmitEmployee()`.
- Manager1 submit -> `evalSubmitManager1()`.
- Manager2 submit -> `evalSubmitManager2()`.
- Admin create period -> `evalAdminCreatePeriod()`.
- Admin open period/form -> `evalAdminOpenForm(periodId)`.
- Assignment -> `evalAdminAssignEmployee()`, opening `openEvalEmployeePicker`.
- Add/remove category/column/row -> respective `evalAdmin*` or `evalAddEmployeeRow` handlers.

Expected style:

- List/detail split uses `.eval-layout`, `.eval-list-panel`, `.eval-detail-panel`.
- In detail view, `.eval-layout--detail-view` hides list panel.
- Status uses `.eval-badge` variants.
- Role badges use `.eval-role-badge--employee`, `--manager1`, `--manager2`, `--admin`.
- Evaluation table cells use role-based background:
  - Employee reference: soft blue.
  - Manager1 input/reference: soft yellow.
  - Manager2 input/reference: soft purple.

Evaluation employee picker:

- Modal hint `.eval-assign-modal-hint`.
- Already assigned note `.eval-assign-already`.
- Disabled users `.eval-assign-user-disabled` have opacity `0.55` and not-allowed cursor.
- Uses same org tree/user list language as other pickers.

Bonus controls:

- Bonus tab renders via `EvaluationBonus.render`.
- Manager submit functions: `bonusSubmitManager1`, `bonusSubmitManager2`.
- Admin period/assignment functions: `bonusAdminCreatePeriod`, `bonusAdminOpenForm`, `bonusAdminAssignEmployee`.
- Assignment picker is shared with salary evaluation.

Expected bonus style:

- Bonus score table uses `.bonus-score-table`.
- Genre/major/minor/item columns stay table-based and dense.
- Score columns are fixed-width numeric inputs.

## Org Chart Clicks

Source: `orgchart-builder.js`.

Main interactions:

- Sidebar tabs switch between chart/company/dept/person management.
- Chart list item click loads chart.
- Add company/dept/person controls create nodes.
- Node click opens edit panel/modal.
- Drag nodes on canvas to reposition; links rerender.
- Save/rename/delete chart actions use modals.
- Confirm modal handles destructive deletes.

Expected style:

- Org chart classes are `oc-*`.
- Node cards should remain compact fixed-ish width.
- Company/dept/person nodes have different visual classes.
- Employee role passes read-only mode; do not expose editing controls there.

## Admin Employee Management Clicks

Admin page only, source `employee-recruitment-admin.js`.

Controls:

- `＋ 新規登録` -> `empNewEmployee()`.
- Employee row click -> `empSelectEmployee(id)`.
- `一覧に戻る` -> `empShowListView()`.
- `保存` -> `empSaveEmployee()`.
- `削除` -> `empDeleteEmployee()`.
- History tabs -> `empSwitchHistTab('role'|'dept'|'grade')`.
- `＋ 履歴を追加` -> `empAddHistory(type)`.
- History row/card edit -> `empEditHistory`, `empSaveHistCard`, `empCloseHistCard`, `empDeleteHistFromCard`.
- Excel buttons currently show demo alerts.

Expected style:

- Uses list/detail management layout from the admin HTML.
- History tabs use `.emp-hist-tab`; active tab should be visually selected.

## Admin Recruitment Clicks

Admin page only.

Controls:

- `＋ 新規登録` -> `recNewRecruitment()`.
- Search input / status select -> `renderRecruitmentList()`.
- Recruitment row click -> `recOpenRecruitment(id)`.
- `一覧に戻る` -> `recShowListView()`.
- `保存` -> `recSaveRecruitment()`.
- `削除` -> `recDeleteCurrent()`.
- `社員登録` -> `recDoEmpRegister()`.
- File select in recruitment form is currently demo alert.

Expected style:

- Similar management split layout.
- `社員登録` button should look like a strong action but only be enabled for appropriate recruitment status.

## Admin Role Master Clicks

Admin page only, source `role-master-admin.js`.

Controls:

- `＋ 新規登録` -> `roleNewCode()`.
- Role list row click -> `roleSelectCode(code)`.
- History row click -> `roleSelectHistory(id)`.
- `＋ 履歴を追加` -> `roleAddHistory()`.
- `一覧に戻る` -> `roleShowListView()`.
- `保存` -> `roleSaveRecord()`.
- `削除` -> `roleDeleteCode()`.
- Excel buttons are demo alerts.

Expected style:

- Same admin list/detail management style.
- Role rank/history options should remain compact form fields.

## Admin Facility Master Clicks

Admin page only, source `facility-master-admin.js`.

Controls:

- Tab `設備グループ` -> `facMasterSwitchTab('group')`.
- Tab `設備情報` -> `facMasterSwitchTab('facility')`.
- Group `＋ 新規登録` -> `facGroupNew()`.
- Group row click -> `facGroupSelect(id)`.
- Group `保存` -> `facGroupSave()`.
- Group `削除` -> `facGroupDelete()`.
- Group `一覧に戻る` -> `groupShowListView()`.
- Facility `＋ 新規登録` -> `facFacilityNew()`.
- Facility row click -> `facFacilitySelect(id)`.
- Facility `保存` -> `facFacilitySave()`.
- Facility `削除` -> `facFacilityDelete()`.
- Facility `一覧に戻る` -> `facilityShowListView()`.

Expected style:

- Tabs use `.emp-hist-tab.fac-master-tab`.
- Data affects schedule/facility reservation pages via `ShinkoFacilityMaster`, so preserve IDs and group relationships.

## Admin Custom Quick Menu Clicks

Admin page only.

Controls:

- Custom item card click -> `qmOpenCustomLink(url)`.
- Custom item delete `×` -> `qmDeleteCustomItem(id)`, with propagation stopped.
- Icon upload zone -> hidden `#qm-icon-file.click()`.
- Icon file change -> `qmIconFileChanged(this)`.
- Modal cancel -> `qmCloseAddModal()`.
- Modal save -> `qmSaveCustomItem()`.

Expected style:

- Custom quick menu item should visually match `.quick-btn`.
- Delete `×` should remain a small overlay/control, not a full delete button.

## AI Assistant Clicks

Controls:

- `送信` -> `sendAI()`.

Expected style:

- Uses `.btn-primary`.
- This is demo/static logic with rotating sample responses (`aiIdx`).

## Modal Style Rules

General modal markup in role HTML uses:

- `.modal-overlay`
- `.modal-box`
- `.modal-head`
- `.modal-title`
- `.modal-close`
- `.modal-actions`

Expected behavior:

- Close buttons call `closeModal(id)` or a feature-specific close function.
- Cancel and close should not save.
- Save buttons should validate required fields where current code does.

Do not mix the schedule target modal style with global `.modal-overlay`: schedule target modal is absolute inside the schedule form, while ordinary modals are fixed overlays on the page.

## When Adding Or Changing A Click

Checklist:

- Add or update the visible control in every role page where it should exist.
- Add the target subpage ID to that role's `showSubPage` list if it is a quick-menu feature.
- Add the label in that role's `labels` object.
- Ensure a matching initializer is called.
- Use the existing button class for the command type.
- Stop propagation for buttons inside clickable rows.
- Keep role-specific differences, especially owner direct `評価` removal.
- Run `rg` for the handler name to confirm there are no stale references.
