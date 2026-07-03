# Shinko Growth Source Understanding

Last studied: 2026-07-03

This project is a static, browser-only demo app for 心幸グロース. There is no build step, package manager, backend, router, or framework in `src`. The four HTML files are role-specific single-page app entry files. Role page logic and shared feature modules live in `js/`, shared styles live in `css/`, and persistence is mostly `localStorage`.

## File Map

### Role Pages

- `shinko-growth-employee.html`
  - Title: `心幸グロース｜従業員`
  - Logged-in screen user: `EVAL_CONFIG = { role: 'employee', userName: '山田 太郎' }`
  - Loads role logic from `js/shinko-growth-employee.js`.
  - Main pages: dashboard, personal KPI, notices, tasks, quick menu, AI, settings.
  - Quick menu subpages: schedule, facility, meetings, documents, webvideo, oneonone, orgchart, evaluation.
  - Uses read-only org chart: `initOrgChartBuilder(..., { readOnly: true })`.

- `shinko-growth-manager.html`
  - Title: `心幸グロース｜上司1`
  - Logged-in screen user: `EVAL_CONFIG = { role: 'manager', userName: '鈴木 部長' }`
  - Loads role logic from `js/shinko-growth-manager.js`.
  - Main pages: dashboard, KGI/KPI, department goal management, inbox, notice management, tasks, quick menu, AI, settings.
  - Quick menu subpages: schedule, facility, meetings, documents, webvideo, oneonone, orgchart, evaluation, evaluation management.
  - Department/KPI management logic is in the role script.

- `shinko-growth-owner.html`
  - Title: `心幸グロース｜上司2`
  - Logged-in screen user: `EVAL_CONFIG = { role: 'owner', userName: '佐藤 社長' }`
  - Loads role logic from `js/shinko-growth-owner.js`.
  - Main pages: dashboard, KGI/KPI, KGI management, inbox, notice management, tasks, quick menu, AI, settings.
  - Quick menu subpages: schedule, facility, meetings, documents, webvideo, oneonone, orgchart, evaluation management.
  - The owner quick menu intentionally does not show `評価`; it keeps `評価管理` under 管理.
  - The empty `sub-evaluation` container remains for shared navigation compatibility, but owner `showSubPage('evaluation')` clears it instead of rendering personal evaluation.

- `shinko-growth-admin.html`
  - Title: `心幸グロース｜人事`
  - Logged-in screen user: `EVAL_CONFIG = { role: 'admin', userName: '伊藤 由紀' }`
  - Loads role logic from `js/shinko-growth-admin.js`.
  - Main pages: dashboard, KGI/KPI, inbox, notice management, tasks, quick menu, AI, employees, recruitment, role master, facility master, settings.
  - Quick menu subpages: schedule, facility, meetings, documents, webvideo, webvideo management, oneonone, orgchart, evaluation, evaluation management.
  - Has admin custom quick menu support using `shinko-admin-qm-custom`.

### Shared CSS

- `css/shinko-growth-employee.css`
  - Role page CSS extracted from `shinko-growth-employee.html`.
  - Covers login/app shell, dashboard, KPI, notice/task areas, quick menu, schedule/facility/meeting/1on1/video/org chart page surfaces, and responsive layout for the employee screen.

- `css/shinko-growth-manager.css`
  - Role page CSS extracted from `shinko-growth-manager.html`.
  - Covers the manager screen shell, management dashboard, KGI/KPI and department goal areas, notice/task/admin-style sections, quick menu, and role-specific responsive behavior.

- `css/shinko-growth-owner.css`
  - Role page CSS extracted from `shinko-growth-owner.html`.
  - Covers the owner screen shell, executive dashboard, KGI management areas, notice/task sections, quick menu, and owner-specific responsive behavior.

- `css/shinko-growth-admin.css`
  - Role page CSS extracted from `shinko-growth-admin.html`.
  - Covers the admin screen shell, dashboard, employee/recruitment/role/facility master areas, quick menu, management tables, modals, and responsive admin layout.

- `css/documents-page.css`
  - Styles document management UI: folder tree, list/detail/create views, file display, and folder modals.

- `css/evaluation-system.css`
  - Styles salary evaluation and bonus evaluation UI.
  - Includes list/detail layouts, evaluation tables, dynamic form builder, role/status badges, employee/manager/owner combined-table color coding, assignment picker styles, and bonus score table styles.

### Shared JS Modules

- `js/shinko-growth-employee.js`
  - Role page script extracted from `shinko-growth-employee.html`.
  - Defines employee navigation, dashboard/task/notice/KPI helpers, quick menu page initializers, sample data, and `window.EVAL_CONFIG` for the employee screen.

- `js/shinko-growth-manager.js`
  - Role page script extracted from `shinko-growth-manager.html`.
  - Defines manager navigation, dashboard/task/notice/KGI/KPI/department goal helpers, quick menu page initializers, sample data, and `window.EVAL_CONFIG` for the manager screen.

- `js/shinko-growth-owner.js`
  - Role page script extracted from `shinko-growth-owner.html`.
  - Defines owner navigation, dashboard/task/notice/KGI management helpers, quick menu page initializers, sample data, owner evaluation routing behavior, and `window.EVAL_CONFIG` for the owner screen.

- `js/shinko-growth-admin.js`
  - Role page script extracted from `shinko-growth-admin.html`.
  - Defines admin navigation, dashboard/task/notice/KGI/KPI/admin quick menu helpers, sample data, and `window.EVAL_CONFIG` for the admin screen.

- `js/auto-grow-textarea.js`
  - Exports `GrowTextarea`.
  - Auto-resizes textareas and is used by evaluation and modal forms.

- `js/quick-schedule.js`
  - Exports `initSchedulePage`, `initFacilityPage`, and `QmScheduleBridge`.
  - Builds schedule and facility reservation markup dynamically inside `sub-schedule` and `sub-facility`.
  - Uses demo date `2026-07-03`.
  - Reads facility master data from `ShinkoFacilityMaster.getFacilities()` or `localStorage` key `shinko_facility_master_v1`.
  - Current user helper prefers `EVAL_CONFIG.userName`, then falls back to `QM_CURRENT_USER`.
  - Schedule organization-week display pins the current login user's row at the top even when 会社 or 部署 filters are selected.

- `js/meeting-participant-picker.js`
  - Exports `openMeetingParticipantPicker`, `closeMeetingParticipantPicker`, `renderMeetingParticipants`, and alias `meetingAddParticipant`.
  - Adds participant picker modal for meeting records.
  - Reads `QM_CURRENT_USER`, `QM_ORG_USERS`, and `getUserDept` from the role page.

- `js/meeting-facility-picker.js`
  - Exports `MeetingFacilityPicker`.
  - Lets meeting/1on1 forms choose a facility and sync selected meetings into schedule/facility reservations through `QmScheduleBridge`.
  - Reads facility master through `ShinkoFacilityMaster` when available.

- `js/doc-folder-modals.js`
  - Exports folder modal helpers: `docOpenFolderCreateModal`, `docOpenFolderRenameModal`, `docOpenFolderDeleteModal`.
  - Used by embedded document management code in each role HTML.

- `js/orgchart-builder.js`
  - Exports `initOrgChartBuilder`, `buildShinkoSampleOrg`, `buildCompactSampleOrg`, and `SHINKO_ORG_COMPANIES`.
  - Saves chart library in `localStorage` key `shinko_orgcharts_v2`.
  - Supports editing companies/departments/people, links, layouts, and chart library save/load.
  - Employee role passes `{ readOnly: true }`; manager/owner/admin allow editing.

- `js/evaluation-system.js`
  - Exports `initEvaluationPage` plus many evaluation action handlers.
  - Saves salary evaluation data in `localStorage` key `shinko_eval_salary_v1`.
  - Uses `EVAL_CONFIG.role` and `EVAL_CONFIG.userName` to decide employee, manager, owner, or admin behavior.
  - Supports personal evaluation mode and management mode.
  - Depends on `GrowTextarea` if available.
  - Integrates with `openEvalEmployeePicker` for admin assignment.

- `js/evaluation-bonus-system.js`
  - Exports `EvaluationBonus`, `bonusSubmitManager1`, `bonusSubmitManager2`, `bonusStartReview`, `bonusAdminCreatePeriod`, `bonusAdminOpenForm`, `bonusAdminAssignEmployee`, `bonusApplyEmployeeAssignments`.
  - Saves bonus evaluation data in `localStorage` key `shinko_eval_bonus_v1`.
  - Uses the same `EVAL_CONFIG` pattern as salary evaluation.
  - Integrates with `openEvalEmployeePicker`.

- `js/eval-employee-picker.js`
  - Exports `openEvalEmployeePicker`, `closeEvalEmployeePicker`, `getEvalEmpNoByName`, `getEvalUserDept`.
  - Used by salary and bonus evaluation assignment flows.
  - Calls either `evalApplyEmployeeAssignments` or `bonusApplyEmployeeAssignments` based on active evaluation tab.

- `js/facility-master-admin.js`
  - Admin-only facility master.
  - Exports `initFacilityMasterPage`, editing functions, and `ShinkoFacilityMaster`.
  - Saves data in `localStorage` key `shinko_facility_master_v1`.
  - `quick-schedule.js` and `meeting-facility-picker.js` consume `ShinkoFacilityMaster`.

- `js/role-master-admin.js`
  - Admin-only role master.
  - Exports `initRoleMasterPage` and role history actions.
  - Saves data in `localStorage` key `shinko_role_master_v1`.

- `js/employee-recruitment-admin.js`
  - Admin-only employee and recruitment management.
  - Exports `initEmployeeAdminPage`, `initRecruitmentAdminPage`, employee CRUD handlers, history handlers, recruitment CRUD handlers, and registration flow handlers.
  - Uses in-memory sample data with sample version constants. It does not currently persist its employee/recruitment arrays to `localStorage`.

### Assets

- `images/favicon.jpg`
  - Used as favicon and sidebar brand logo.

- `videos/shinko-growth-sample.mp4`
  - Used by Web動画 sample entries.

## Navigation Model

Each role page implements its own `showPage(pageId, el)` and `showSubPage(sub, el, options)` functions. These are not shared modules.

`showPage`:

- Hides all `.page` elements.
- Activates `#page-${pageId}`.
- Updates `#page-title`.
- Calls page-specific initializers such as `initTaskMngPage`, `initNoticeAdminPage`, `initKgiMngPage`, `initDeptMngPage`, `initEmployeeAdminPage`, `initRecruitmentAdminPage`, `initRoleMasterPage`, or `initFacilityMasterPage`.

`showSubPage`:

- Activates `#page-quickmenu`.
- Shows one `#sub-${name}` container and hides the others.
- Updates `#page-title`.
- Calls shared feature initializers:
  - `schedule` -> `initSchedulePage()`
  - `facility` -> `initFacilityPage()`
  - `meetings` -> `initMeetingsPage()`
  - `oneonone` -> `initOneOnOnePage()`
  - `documents` -> `initDocumentsPage()`
  - `webvideo` -> `initWebVideoPage()`
  - `webvideomng` -> `initWebVideoAdminPage()` on admin only
  - `orgchart` -> `initOrgChartBuilder(...)`
  - `evaluation` -> `initEvaluationPage('personal')` or `initEvaluationPage()` depending role
  - `evaluationmng` -> `initEvaluationPage('manage')`

Do not assume a subpage exists on every role. Employee lacks `evaluationmng`; owner intentionally hides direct `evaluation`; admin has `webvideomng`, employees/managers/owners do not.

## Script Loading Order

All role pages include `auto-grow-textarea.js`, then the role page script (`js/shinko-growth-employee.js`, `js/shinko-growth-manager.js`, `js/shinko-growth-owner.js`, or `js/shinko-growth-admin.js`). The role page script defines `window.EVAL_CONFIG`, then the page loads shared modules.

Common lower-page script order:

1. `auto-grow-textarea.js`
2. role page script, such as `shinko-growth-admin.js`
3. `evaluation-bonus-system.js`
4. `evaluation-system.js`
5. evaluation picker on admin only, otherwise participant/facility/orgchart/schedule modules
6. `meeting-participant-picker.js`
7. `meeting-facility-picker.js`
8. `orgchart-builder.js?v=25`
9. admin-only master modules where applicable
10. `quick-schedule.js`
11. `doc-folder-modals.js`
12. admin-only `employee-recruitment-admin.js` and `role-master-admin.js`

Important: `quick-schedule.js` expects `EVAL_CONFIG` to already exist so it can know the visual login user for owner, manager, admin, and employee screens.

## Shared Globals And Cross-Module Contracts

- `window.EVAL_CONFIG`
  - Role/login config for evaluation and schedule modules.
  - Values:
    - employee: `{ role: 'employee', userName: '山田 太郎' }`
    - manager: `{ role: 'manager', userName: '鈴木 部長' }`
    - owner: `{ role: 'owner', userName: '佐藤 社長' }`
    - admin: `{ role: 'admin', userName: '伊藤 由紀' }`

- `window.QM_CURRENT_USER`
  - Still set to `山田 太郎` in each page for legacy meeting/1on1/document/video logic.
  - Be careful: this does not always match the visible topbar user on manager/owner/admin pages.
  - New schedule behavior should use `EVAL_CONFIG.userName` first.

- `window.QM_ORG_USERS`
  - Basic user list for meeting, schedule, and pickers.
  - Entries usually include `name` and `dept`; company is inferred from fallback maps in shared modules.

- `window.getUserDept(name)`
  - Defined by role pages, used by meeting and schedule modules.

- `window.QmScheduleBridge`
  - Provided by `quick-schedule.js`.
  - `meeting-facility-picker.js` uses this to add meeting/1on1 records into schedule and facility booking arrays.

- `window.ShinkoFacilityMaster`
  - Provided by `facility-master-admin.js` on admin pages.
  - Read by schedule/facility picker modules if present.

## Persistence Keys

Known `localStorage` keys:

- `shinko_facility_master_v1` - facility groups and facilities.
- `shinko_orgcharts_v2` - org chart library.
- `shinko_orgcharts_default_migrated` - org chart default migration flag.
- `shinko_eval_salary_v1` - salary evaluation periods and assignments.
- `shinko_eval_bonus_v1` - bonus evaluation periods and assignments.
- `shinko_role_master_v1` - role master records.
- `shinko-web-videos` - shared web video list.
- `shinko-kgi-records` - company KGI records, shared by employee/manager/owner/admin views.
- `shinko-kgi-confirmed-ids` - confirmed KGI IDs.
- `shinko-dept-confirmed-ids` - confirmed department goal IDs.
- `shinko-emp-personal-kpis` - employee personal KPI records.
- `shinko-admin-qm-custom` - admin custom quick menu items.

Many other arrays in the role pages are in-memory demo data and reset on reload unless wired to one of the keys above.

## Feature Notes

### Schedule And Facility

`quick-schedule.js` renders the schedule and facility pages into empty containers in the HTML. It owns the schedule grid, month view, facility group filter, availability search, schedule form, facility form, target employee picker, facility picker, and irregular-date modal.

Current-user schedule behavior:

- `currentUser()` checks `EVAL_CONFIG.userName`, then `QM_CURRENT_USER`, then `'山田 太郎'`.
- `getDisplayUsers()` applies selected company/department filters, then calls `pinCurrentScheduleUser(users)`.
- This guarantees the login user's row stays at the top of organization-week schedule even if the selected 会社/部署 would normally filter them out.

If editing this module, do not hardcode only `QM_CURRENT_USER`; manager/owner/admin pages need the visible `EVAL_CONFIG.userName`.

### Meetings And 1on1

Meeting and 1on1 logic is embedded separately in each role HTML. It uses:

- `meetings`, `oneOnOnes`
- `initMeetingsPage`, `initOneOnOnePage`
- `renderMeetingList`, `renderMeetingDetail`
- `renderOneOnOneList`, `renderOneOnOneDetail`
- `QM_CURRENT_USER`, `QM_CAN_MANAGE`, `QM_OON_CAN_MANAGE`, `QM_OON_MEMBERS`, `QM_PARTICIPANT_ROLES`

Participant and facility picker behavior comes from shared JS modules.

### Documents

Document management logic is embedded in each role HTML. Styles and folder modals are shared.

Key embedded state:

- `docFolders`
- `docFiles`
- `selectedDocFolderId`
- `selectedDocIds`
- `docViewMode`
- `selectedDocId`

Folder create/rename/delete UI is delegated to `doc-folder-modals.js`.

### Web Video

Employee, manager, and owner can view videos. Admin also has management.

Shared storage:

- `WEB_VIDEOS_KEY = 'shinko-web-videos'`
- sample video source: `videos/shinko-growth-sample.mp4`

Admin page has `initWebVideoAdminPage`, detail/edit state, target modes, and draft handling.

### Evaluation

Salary evaluation and bonus evaluation are shared modules. The HTML pages provide only containers:

- `sub-evaluation`
- `sub-evaluationmng`

`evaluation-system.js` decides role behavior from `EVAL_CONFIG` and mode passed to `initEvaluationPage`.

Modes:

- Personal mode: employees/managers/admin can see their own or assigned evaluation workflows.
- Manage mode: manager/owner/admin management screens.

Bonus evaluation uses `evaluation-bonus-system.js` and shares assignment picker behavior through `eval-employee-picker.js`.

### KPI/KGI

KPI/KGI logic is mostly embedded per role:

- Employee: personal KPI registration and actual update.
- Manager: department and section goal view/update plus department goal management.
- Owner: company KGI view/update and KGI management.
- Admin: HR/admin KPI overview and KGI actual update.

Several pages share `shinko-kgi-records`, `shinko-kgi-confirmed-ids`, and `shinko-dept-confirmed-ids`, so edits in one role may affect behavior in another role after reload.

### Admin Master Pages

Admin-only:

- Employee management and recruitment: `employee-recruitment-admin.js`
- Role master: `role-master-admin.js`
- Facility master: `facility-master-admin.js`

Facility master has direct downstream impact on schedule and meeting facility pickers.

## Recent Important Edits

These are intentional current behaviors:

- In `js/quick-schedule.js`, current user detection prefers `EVAL_CONFIG.userName`.
- In `js/quick-schedule.js`, `pinCurrentScheduleUser(users)` keeps the login user's schedule row at the top after 会社/部署 filters.
- In `shinko-growth-owner.html`, direct `評価` has been removed from the owner quick menu dropdown and dashboard quick menu card. `評価管理` remains.
- Large role-page `<style>` blocks have been moved from the four role HTML files into `css/shinko-growth-employee.css`, `css/shinko-growth-manager.css`, `css/shinko-growth-owner.css`, and `css/shinko-growth-admin.css`.
- Large role-page `<script>` blocks and the inline `EVAL_CONFIG` assignments have been moved from the four role HTML files into `js/shinko-growth-employee.js`, `js/shinko-growth-manager.js`, `js/shinko-growth-owner.js`, and `js/shinko-growth-admin.js`.

## Editing Guidelines For Future Work

- Treat each role HTML as a separate app. Similar code is duplicated, but role differences are intentional.
- Before changing a shared module, check all four role pages that load it.
- Do not assume `QM_CURRENT_USER` equals the visible logged-in user. For schedule/evaluation role identity, prefer `EVAL_CONFIG.userName`.
- If adding a quick menu item, update both the sidebar dropdown and the dashboard quick menu card where appropriate, plus the `showSubPage` subpage list and labels.
- If removing a quick menu item, confirm whether the target sub-container should remain for compatibility.
- If changing `localStorage` sample shape, bump the relevant sample version or add migration logic.
- If editing CSS, prefer existing class families:
  - documents: `doc-*`
  - evaluation: `eval-*` and `bonus-*`
  - quick menu/schedule embedded styles: `qm-*`, `jm-*`, `sch-*`, `fac-*`
  - org chart: `oc-*`
- There is no automated test suite. At minimum, run syntax checks:
  - `node --check js/quick-schedule.js`
  - `node --check js/evaluation-system.js`
  - `node --check js/evaluation-bonus-system.js`
  - `node --check js/orgchart-builder.js`
  - and any JS module you edit.
- For HTML-only edits, use targeted `rg`/`Select-String` checks for removed or added menu labels and handler references.

## Open Questions / Technical Debt

- `QM_CURRENT_USER` is still `山田 太郎` in manager, owner, and admin pages even though visible users differ. This is legacy behavior used by meetings, 1on1, documents, and web video. Changing it globally would be broad and should be tested carefully.
- There is heavy duplicated embedded code across the four role HTML pages. Shared modules exist for schedule, org chart, evaluation, pickers, facility master, role master, employee/recruitment admin, and folder modals, but many dashboard/KPI/notice/task/document/video flows remain duplicated.
- Some admin/manager/owner pages share `localStorage` KGI data while also keeping separate in-memory demo arrays. Cross-role behavior can be surprising after localStorage is populated.
- The app relies on inline `onclick` handlers and globals. Renaming functions or IDs without updating HTML references will break behavior silently.
