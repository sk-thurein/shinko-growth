/* 評価システム — 昇給面談シート（給与 / 賞与） */
(function(global) {
  'use strict';

  const STORAGE_KEY = 'shinko_eval_salary_v1';
  const SAMPLE_VER = 20;

  const EVAL_MANAGER_CANDIDATES = [
    { name: '鈴木 部長', dept: '営業部' },
    { name: '佐藤 健', dept: '開発部' }
  ];

  const EVAL_OWNER_CANDIDATES = [
    { name: '佐藤 社長', title: '社長' }
  ];

  const DEFAULT_OWNER_NAME = '佐藤 社長';

  function personName(val) {
    if (val == null || val === '') return '';
    if (typeof val === 'object') return val.name || val.label || '';
    return String(val);
  }

  function roleLabel(name, role) {
    const n = personName(name);
    if (!n) return '—';
    return n + '（' + role + '）';
  }

  function currentActorLabel(a) {
    if (a.status === 'not_started' || a.status === 'employee_input') {
      return roleLabel(a.employeeName, '従業員');
    }
    if (a.status === 'manager1_review') {
      return a.manager1Name ? roleLabel(a.manager1Name, '部署') : '上司1（未設定）';
    }
    if (a.status === 'manager2_review') {
      return roleLabel(a.manager2Name, '社長');
    }
    if (a.status === 'completed') {
      return '人事（完了）';
    }
    return '—';
  }

  function normalizeAssignment(a) {
    const period = periods.find(function(p) { return p.id === a.periodId; });
    if (typeof a.manager1 === 'string') {
      a.manager1Name = a.manager1;
      a.manager1 = emptyManager1Data(period, a.employee);
    }
    if (typeof a.manager2 === 'string') {
      a.manager2Name = a.manager2;
      a.manager2 = emptyManager2Data(period, a.employee);
    }
    if (!a.manager2Name) a.manager2Name = DEFAULT_OWNER_NAME;
    if (!a.manager1 || typeof a.manager1 !== 'object' || !a.manager1.categories) {
      a.manager1 = emptyManager1Data(period, a.employee);
    }
    if (!a.manager2 || typeof a.manager2 !== 'object' || !a.manager2.categories) {
      a.manager2 = emptyManager2Data(period, a.employee);
    }
    if (!a.employee || !a.employee.categories) {
      a.employee = emptyEmployeeData(period);
    }
    if (!a.manager1Name && a.employee && a.employee.selectedManager) {
      a.manager1Name = a.employee.selectedManager;
    }
    if (period) ensureAssignmentCategories(a, period);
    if (period) migrateEmployeeFieldsFromManager1(a, period);
  }

  function migrateEmployeeFieldsFromManager1(a, period) {
    if (!a.employee || !a.manager1 || !period) return;
    const movedKeys = ['process', 'result', 'futureGoals'];
    getPeriodCategories(period).forEach(function(cat) {
      const empCat = normalizeEmployeeCategory(a.employee.categories[cat.id] || {}, cat);
      const m1Cat = a.manager1.categories && a.manager1.categories[cat.id];
      if (!m1Cat || !m1Cat.rows) {
        a.employee.categories[cat.id] = empCat;
        return;
      }
      const m1ById = {};
      m1Cat.rows.forEach(function(r) { m1ById[r.id] = r; });
      empCat.rows = empCat.rows.map(function(er) {
        const m1Row = m1ById[er.id] || {};
        movedKeys.forEach(function(k) {
          if (!er[k] && m1Row[k]) er[k] = m1Row[k];
          if (m1Row[k]) delete m1Row[k];
        });
        return er;
      });
      a.employee.categories[cat.id] = empCat;
      a.manager1.categories[cat.id] = normalizeManagerCategory(m1Cat, 'manager1', empCat, cat);
    });
  }

  function normalizeAll() {
    normalizeAllPeriods();
    assignments.forEach(normalizeAssignment);
  }

  const ROLE_LABELS = {
    admin: '人事設定',
    employee: '従業員',
    manager1: '上司1（部署）',
    manager2: '上司2（社長）'
  };

  const FIELD_DEFS = [
    { key: 'genre', label: 'ジャンル', role: 'admin', scope: 'category', inputType: 'text' },
    { key: 'settingItem', label: '設定項目', role: 'employee', inputType: 'textarea' },
    { key: 'selfScore', label: '自己評価点数', role: 'employee', inputType: 'text' },
    { key: 'goal', label: '数値目標', role: 'employee', inputType: 'textarea' },
    { key: 'process', label: 'プロセス（どのような取り組みをしたか）', role: 'employee', inputType: 'textarea' },
    { key: 'result', label: 'その結果どうだったか', role: 'employee', inputType: 'textarea' },
    { key: 'futureGoals', label: '今後の課題・改善目標', role: 'employee', inputType: 'textarea' },
    { key: 'bossScore', label: '上司評価点数', role: 'manager1', inputType: 'text' },
    { key: 'feedback', label: '評価点根拠・フィードバック内容', role: 'manager1', inputType: 'textarea' },
    { key: 'secondEval', label: '２次評価', role: 'manager2', inputType: 'text' },
    { key: 'opinion', label: '意見・修正理由 等', role: 'manager2', inputType: 'textarea' }
  ];

  const LEGACY_CATEGORIES = [
    { id: 'org', label: '組織貢献' },
    { id: 'skill', label: 'スキルと成長' },
    { id: 'kpi', label: '成果 KGI/KPI' }
  ];

  const STATUS_LABELS = {
    not_started: '未',
    employee_input: '未',
    manager1_review: '上司1 確認中',
    manager2_review: '上司2 確認中',
    completed: '済'
  };

  const STATUS_BADGE = {
    not_started: 'eval-badge--employee',
    employee_input: 'eval-badge--employee',
    manager1_review: 'eval-badge--manager1',
    manager2_review: 'eval-badge--manager2',
    completed: 'eval-badge--done'
  };

  let periods = [];
  let assignments = [];
  let sampleLoadedVer = 0;
  let activeTab = 'salary';
  let selectedPeriodId = null;
  let selectedAssignmentId = null;
  let adminScreen = 'periods';
  let adminDetail = null;
  let userScreen = 'list';
  let evalDraftPreview = false;
  let evalViewMode = 'personal';
  let userListPeriodFilter = '';

  function cfg() {
    return global.EVAL_CONFIG || { role: 'employee', userName: '山田 太郎' };
  }

  function loginNameFromHeader() {
    if (typeof document === 'undefined') return '';
    const el = document.querySelector('.user-chip .user-name, .user-name');
    if (!el) return '';
    return String(el.textContent || '').replace(/\s*[∨⌄▼]\s*$/u, '').trim();
  }

  function currentLoginName() {
    if (global.QM_CURRENT_USER) return global.QM_CURRENT_USER;
    const headerName = loginNameFromHeader();
    if (headerName) return headerName;
    if (cfg().role === 'employee') return cfg().userName || '山田 太郎';
    return '山田 太郎';
  }

  /** Personal 評価 on admin/manager: fill own sheet as logged-in user (QM_CURRENT_USER). */
  function effectiveUserName() {
    const c = cfg();
    if (isPersonalEvalView() && (c.role === 'admin' || c.role === 'manager')) {
      return currentLoginName();
    }
    if (c.role === 'employee') return currentLoginName();
    return c.userName;
  }

  function esc(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function inRange(date, start, end) {
    if (!start || !end) return true;
    return date >= start && date <= end;
  }

  function defaultCategoryFields() {
    const fields = {};
    FIELD_DEFS.forEach(function(f) {
      if (f.scope === 'template' || f.scope === 'category') return;
      fields[f.key] = true;
    });
    fields.genre = true;
    return fields;
  }

  function defaultFormSchema(overrides) {
    const base = {
      categories: [
        { id: 'org', label: '組織貢献', values: { genre: 'チーム貢献', settingItem: '' }, fields: defaultCategoryFields() },
        { id: 'skill', label: 'スキルと成長', values: { genre: '専門スキル', settingItem: '' }, fields: defaultCategoryFields() },
        { id: 'kpi', label: '成果 KGI/KPI', values: { genre: '売上目標', settingItem: '' }, fields: defaultCategoryFields() }
      ],
      handoverEnabled: true
    };
    if (!overrides) return base;
    if (overrides.categories) {
      base.categories = overrides.categories.map(function(cat) {
        return {
          id: cat.id,
          label: cat.label,
          values: { genre: (cat.values && cat.values.genre) || '', settingItem: (cat.values && cat.values.settingItem) || '' },
          fields: Object.assign(defaultCategoryFields(), cat.fields || {})
        };
      });
    }
    return base;
  }

  function normalizePeriod(period) {
    if (!period) return;
    if (period.formSchema && period.formSchema.categories && period.formSchema.categories.length) {
      period.formSchema.categories.forEach(function(cat) {
        if (!cat.fields) cat.fields = defaultCategoryFields();
        if (!cat.values) cat.values = { genre: '', settingItem: '' };
        normalizeCategoryColumns(cat);
      });
      if (period.formSchema.handoverEnabled == null) period.formSchema.handoverEnabled = true;
      return;
    }
    const categories = LEGACY_CATEGORIES.map(function(leg) {
      const tpl = (period.template && period.template[leg.id]) || {};
      return {
        id: leg.id,
        label: leg.label,
        values: { genre: tpl.genre || '', settingItem: tpl.settingItem || '' },
        fields: defaultCategoryFields()
      };
    });
    period.formSchema = defaultFormSchema({ categories: categories });
  }

  function normalizeAllPeriods() {
    periods.forEach(normalizePeriod);
  }

  function getPeriodCategories(period) {
    if (!period) return [];
    normalizePeriod(period);
    return period.formSchema.categories;
  }

  function defaultColumnInputType(fieldKey) {
    if (fieldKey === 'selfScore' || fieldKey === 'bossScore' || fieldKey === 'secondEval') return 'number';
    return 'text';
  }

  function defaultCategoryColumns(enabledFields) {
    const enabled = enabledFields || defaultCategoryFields();
    return FIELD_DEFS.filter(function(f) {
      return f.scope !== 'template' && f.scope !== 'category' && enabled[f.key] !== false;
    }).map(function(f) {
      return {
        id: f.key,
        label: f.label,
        role: f.role,
        inputType: defaultColumnInputType(f.key)
      };
    });
  }

  function normalizeCategoryColumns(cat) {
    if (!cat) return;
    if (cat.columns && cat.columns.length) return;
    cat.columns = defaultCategoryColumns(cat.fields);
  }

  function columnToFieldDef(col) {
    return {
      key: col.id,
      label: col.label || '項目',
      role: col.role,
      inputType: col.inputType === 'number' ? 'text' : 'textarea',
      isNumber: col.inputType === 'number'
    };
  }

  function getFieldDef(key, cat) {
    if (cat) {
      normalizeCategoryColumns(cat);
      const col = (cat.columns || []).find(function(c) { return c.id === key; });
      if (col) return columnToFieldDef(col);
    }
    return FIELD_DEFS.find(function(f) { return f.key === key; });
  }

  function isFieldEnabled(cat, fieldKey) {
    if (!cat) return false;
    normalizeCategoryColumns(cat);
    return (cat.columns || []).some(function(c) { return c.id === fieldKey; });
  }

  function fieldsForRole(role, cat) {
    normalizeCategoryColumns(cat);
    return (cat.columns || []).filter(function(c) { return c.role === role; }).map(columnToFieldDef);
  }

  function employeeRowFields(cat) {
    return fieldsForRole('employee', cat);
  }

  function getCategoryGenre(cat, catData) {
    if (catData && catData.genre) return catData.genre;
    if (cat && cat.values && cat.values.genre) return cat.values.genre;
    return '';
  }

  function employeeRowFieldKeys(cat) {
    return employeeRowFields(cat).map(function(f) { return f.key; });
  }

  function emptyEmployeeRow(seed) {
    const id = 'row-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
    const row = { id: id };
    if (seed) {
      Object.keys(seed).forEach(function(k) {
        if (k !== 'id') row[k] = seed[k] || '';
      });
    }
    return row;
  }

  function normalizeEmployeeCategory(catData, cat) {
    if (!catData) catData = {};
    const genreFromCat = getCategoryGenre(cat, catData);
    const keys = employeeRowFieldKeys(cat);

    function mkEmpRow(rowId, src) {
      const row = { id: rowId };
      keys.forEach(function(k) { row[k] = (src && src[k]) || ''; });
      return row;
    }

    if (catData.rows && catData.rows.length) {
      if (!catData.genre) {
        const rowGenre = catData.rows.map(function(r) { return r.genre; }).find(function(g) { return g; });
        catData.genre = rowGenre || genreFromCat || (cat && cat.values && cat.values.genre) || '';
      }
      catData.rows = catData.rows.map(function(r, i) {
        return mkEmpRow(r.id || ('row-' + (i + 1)), r);
      });
      return catData;
    }
    const hasFlat = keys.some(function(k) { return catData[k] != null && catData[k] !== ''; });
    if (hasFlat) {
      catData.genre = catData.genre || genreFromCat || '';
      catData.rows = [mkEmpRow('row-1', catData)];
      keys.forEach(function(k) { delete catData[k]; });
      return catData;
    }
    catData.genre = genreFromCat || '';
    catData.rows = [mkEmpRow('row-1', {})];
    return catData;
  }

  function getEmployeeRows(catData, cat) {
    return normalizeEmployeeCategory(catData || {}, cat).rows;
  }

  function emptyCategoryEmployeeData(cat) {
    return {
      genre: (cat && cat.values && cat.values.genre) || '',
      rows: [emptyEmployeeRow()]
    };
  }

  function emptyManagerRow(role, cat, id) {
    const row = { id: id || ('row-' + Date.now()) };
    fieldsForRole(role, cat).forEach(function(f) {
      row[f.key] = '';
    });
    return row;
  }

  function normalizeManagerCategory(catData, role, employeeCatData, cat) {
    if (!catData) catData = {};
    const fields = fieldsForRole(role, cat);
    const keys = fields.map(function(f) { return f.key; });

    function mkRow(rowId, src) {
      const row = { id: rowId };
      keys.forEach(function(k) { row[k] = (src && src[k]) || ''; });
      return row;
    }

    const hasFlat = keys.some(function(k) { return catData[k] != null && catData[k] !== ''; });
    if (!catData.rows && hasFlat) {
      catData.rows = [mkRow('row-1', catData)];
      keys.forEach(function(k) { delete catData[k]; });
    }

    const empCat = employeeCatData ? normalizeEmployeeCategory(employeeCatData, cat) : null;
    const empRows = empCat ? empCat.rows : [];

    if (catData.rows && catData.rows.length) {
      const byId = {};
      catData.rows.forEach(function(r, i) {
        const rid = r.id || ('row-' + (i + 1));
        byId[rid] = mkRow(rid, r);
      });
      if (empRows.length) {
        catData.rows = empRows.map(function(er) {
          return mkRow(er.id, byId[er.id]);
        });
      } else {
        catData.rows = Object.keys(byId).map(function(rid) { return byId[rid]; });
      }
      return catData;
    }

    if (empRows.length) {
      catData.rows = empRows.map(function(er) { return mkRow(er.id, {}); });
    } else {
      catData.rows = [mkRow('row-1', {})];
    }
    return catData;
  }

  function emptyCategoryManager1Data(cat, employeeCatData) {
    return normalizeManagerCategory({}, 'manager1', employeeCatData, cat);
  }

  function emptyCategoryManager2Data(cat, employeeCatData) {
    return normalizeManagerCategory({}, 'manager2', employeeCatData, cat);
  }

  function emptyEmployeeData(period) {
    const cats = {};
    getPeriodCategories(period).forEach(function(cat) {
      cats[cat.id] = emptyCategoryEmployeeData(cat);
    });
    return { categories: cats, submittedAt: null };
  }

  function emptyManager1Data(period, employee) {
    const cats = {};
    getPeriodCategories(period).forEach(function(cat) {
      const empCat = employee && employee.categories ? employee.categories[cat.id] : null;
      cats[cat.id] = emptyCategoryManager1Data(cat, empCat);
    });
    return { handover: '', categories: cats, submittedAt: null };
  }

  function emptyManager2Data(period, employee) {
    const cats = {};
    getPeriodCategories(period).forEach(function(cat) {
      const empCat = employee && employee.categories ? employee.categories[cat.id] : null;
      cats[cat.id] = emptyCategoryManager2Data(cat, empCat);
    });
    return { categories: cats, submittedAt: null };
  }

  function syncManagerRowsFromEmployee(a, period, role) {
    const target = role === 'manager1' ? a.manager1 : a.manager2;
    if (!target || !target.categories) return;
    getPeriodCategories(period).forEach(function(cat) {
      target.categories[cat.id] = normalizeManagerCategory(
        target.categories[cat.id] || {},
        role,
        a.employee && a.employee.categories ? a.employee.categories[cat.id] : null,
        cat
      );
    });
  }

  function ensureAssignmentCategories(a, period) {
    if (!a.employee) a.employee = emptyEmployeeData(period);
    if (!a.employee.categories) a.employee.categories = {};
    if (!a.manager1) a.manager1 = emptyManager1Data(period, a.employee);
    if (!a.manager1.categories) a.manager1.categories = {};
    if (!a.manager2) a.manager2 = emptyManager2Data(period, a.employee);
    if (!a.manager2.categories) a.manager2.categories = {};
    getPeriodCategories(period).forEach(function(cat) {
      if (!a.employee.categories[cat.id]) a.employee.categories[cat.id] = emptyCategoryEmployeeData(cat);
      else normalizeEmployeeCategory(a.employee.categories[cat.id], cat);
      const empCat = a.employee.categories[cat.id];
      if (!a.manager1.categories[cat.id]) a.manager1.categories[cat.id] = emptyCategoryManager1Data(cat, empCat);
      else normalizeManagerCategory(a.manager1.categories[cat.id], 'manager1', empCat, cat);
      if (!a.manager2.categories[cat.id]) a.manager2.categories[cat.id] = emptyCategoryManager2Data(cat, empCat);
      else normalizeManagerCategory(a.manager2.categories[cat.id], 'manager2', empCat, cat);
    });
  }

  function cloneSample() {
    periods = [
      {
        id: '2026-h1',
        name: '2026年 昇給査定',
        employeeStart: '2026-04-01',
        employeeEnd: '2027-03-01',
        manager1Start: '2026-04-01',
        manager1End: '2027-03-01',
        manager2Start: '2026-04-01',
        manager2End: '2027-03-01',
        template: {
          org: { genre: 'チーム貢献', settingItem: '部門横断プロジェクトへの参画・知識共有' },
          skill: { genre: '専門スキル', settingItem: '営業提案力・顧客折衝スキルの向上' },
          kpi: { genre: '売上目標', settingItem: '新規契約 100件 / 既存フォロー率 95%' }
        }
      },
      {
        id: '2025-h1',
        name: '2025年 昇給査定',
        employeeStart: '2025-07-01',
        employeeEnd: '2026-06-30',
        manager1Start: '2025-07-01',
        manager1End: '2026-08-31',
        manager2Start: '2025-07-01',
        manager2End: '2026-09-30',
        template: {
          org: { genre: 'チーム貢献', settingItem: '部門横断プロジェクトへの参画・知識共有' },
          skill: { genre: '専門スキル', settingItem: '営業提案力・顧客折衝スキルの向上' },
          kpi: { genre: '売上目標', settingItem: '新規契約 100件 / 既存フォロー率 95%' }
        }
      },
      {
        id: '2024-h1',
        name: '2024年 昇給査定',
        employeeStart: '2024-04-01',
        employeeEnd: '2025-03-01',
        manager1Start: '2024-04-01',
        manager1End: '2025-03-01',
        manager2Start: '2024-04-01',
        manager2End: '2025-03-01',
        template: {
          org: { genre: 'チーム貢献', settingItem: '後輩育成・ナレッジ共有' },
          skill: { genre: '専門スキル', settingItem: '業務効率化・提案力の向上' },
          kpi: { genre: '売上目標', settingItem: '年間売上目標 120%' }
        }
      }
    ];

    assignments = [
      /* —— 2026 実施中（入力段階・点数・プロセス等は未入力） —— */
      {
        id: 'a-yamada',
        periodId: '2026-h1',
        employeeName: '山田 太郎',
        empNo: '1001',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'employee_input',
        employee: {
          categories: {
            org: {
              genre: 'チーム貢献',
              rows: [
                { id: 'row-org-1', settingItem: '部門横断プロジェクトへの参画', selfScore: '', goal: '四半期に2件以上の横断PJに参画', process: '', result: '', futureGoals: '' },
                { id: 'row-org-2', settingItem: '社内勉強会の開催', selfScore: '', goal: '月1回の勉強会を主催', process: '', result: '', futureGoals: '' }
              ]
            },
            skill: { genre: '専門スキル', rows: [{ id: 'row-skill-1', settingItem: '営業提案力・顧客折衝スキルの向上', selfScore: '', goal: '提案資料の標準化とロールプレイ受講', process: '', result: '', futureGoals: '' }] },
            kpi: { genre: '売上目標', rows: [{ id: 'row-kpi-1', settingItem: '新規契約 100件 / 既存フォロー率 95%', selfScore: '', goal: '', process: '', result: '', futureGoals: '' }] }
          },
          submittedAt: null
        },
        manager1: emptyManager1Data(periods[0]),
        manager2: emptyManager2Data(periods[0])
      },
      {
        id: 'a-manager-self-2026',
        periodId: '2026-h1',
        employeeName: '鈴木 部長',
        empNo: 'M001',
        dept: '営業部',
        manager1Name: '佐藤 社長',
        manager2Name: '佐藤 社長',
        status: 'employee_input',
        employee: emptyEmployeeData(periods[0]),
        manager1: emptyManager1Data(periods[0]),
        manager2: emptyManager2Data(periods[0]),
        _selfDemo: true
      },
      {
        id: 'a-admin-self-2026',
        periodId: '2026-h1',
        employeeName: '人事 Admin',
        empNo: 'A001',
        dept: '人事総務部',
        manager1Name: '佐藤 社長',
        manager2Name: '佐藤 社長',
        status: 'employee_input',
        employee: emptyEmployeeData(periods[0]),
        manager1: emptyManager1Data(periods[0]),
        manager2: emptyManager2Data(periods[0]),
        _selfDemo: true
      },
      {
        id: 'a-ito',
        periodId: '2026-h1',
        employeeName: '伊藤 誠',
        empNo: '1005',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'not_started',
        employee: emptyEmployeeData(periods[0]),
        manager1: emptyManager1Data(periods[0]),
        manager2: emptyManager2Data(periods[0])
      },
      {
        id: 'a-sato',
        periodId: '2026-h1',
        employeeName: '佐藤 花子',
        empNo: '1002',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'employee_input',
        employee: {
          categories: {
            org: { genre: 'チーム貢献', rows: [{ id: 'row-org-1', settingItem: '部門横断プロジェクトへの参画・知識共有', selfScore: '', goal: '新人メンターとしてOJT実施', process: '', result: '', futureGoals: '' }] },
            skill: { genre: '専門スキル', rows: [{ id: 'row-skill-1', settingItem: '営業提案力・顧客折衝スキルの向上', selfScore: '', goal: '大型案件のクロージング力強化', process: '', result: '', futureGoals: '' }] },
            kpi: { genre: '売上目標', rows: [{ id: 'row-kpi-1', settingItem: '新規契約 100件 / 既存フォロー率 95%', selfScore: '', goal: '新規90件達成', process: '', result: '', futureGoals: '' }] }
          },
          submittedAt: null
        },
        manager1: emptyManager1Data(periods[0]),
        manager2: emptyManager2Data(periods[0])
      },
      {
        id: 'a-takahashi',
        periodId: '2026-h1',
        employeeName: '高橋 美咲',
        empNo: '1003',
        dept: '開発部',
        manager1Name: '佐藤 健',
        manager2Name: '佐藤 社長',
        status: 'not_started',
        employee: emptyEmployeeData(periods[0]),
        manager1: emptyManager1Data(periods[0]),
        manager2: emptyManager2Data(periods[0])
      },
      /* —— 2025 実施中（上司へ提出済・設定項目・数値目標のみ入力） —— */
      {
        id: 'a-yamada-2025',
        periodId: '2025-h1',
        employeeName: '山田 太郎',
        empNo: '1001',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'manager1_review',
        employee: {
          categories: {
            org: {
              genre: 'チーム貢献',
              rows: [
                { id: 'row-org-1', settingItem: '部門横断プロジェクトへの参画', selfScore: '', goal: '四半期に2件以上の横断PJに参画', process: '', result: '', futureGoals: '' },
                { id: 'row-org-2', settingItem: '社内勉強会の開催', selfScore: '', goal: '月1回の勉強会を主催', process: '', result: '', futureGoals: '' }
              ]
            },
            skill: { genre: '専門スキル', rows: [{ id: 'row-skill-1', settingItem: '営業提案力・顧客折衝スキルの向上', selfScore: '', goal: '提案資料の標準化とロールプレイ受講', process: '', result: '', futureGoals: '' }] },
            kpi: { genre: '売上目標', rows: [{ id: 'row-kpi-1', settingItem: '新規契約 100件 / 既存フォロー率 95%', selfScore: '', goal: '新規80件達成', process: '', result: '', futureGoals: '' }] }
          },
          submittedAt: '2026-05-15 10:00'
        },
        manager1: emptyManager1Data(periods[1]),
        manager2: emptyManager2Data(periods[1])
      },
      {
        id: 'a-ito-2025',
        periodId: '2025-h1',
        employeeName: '伊藤 誠',
        empNo: '1005',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'employee_input',
        employee: {
          categories: {
            org: { genre: 'チーム貢献', rows: [{ id: 'row-org-1', settingItem: '部門横断プロジェクトへの参画・知識共有', selfScore: '', goal: '横断PJに1件参画', process: '', result: '', futureGoals: '' }] },
            skill: { genre: '専門スキル', rows: [{ id: 'row-skill-1', settingItem: '営業提案力・顧客折衝スキルの向上', selfScore: '', goal: '提案研修受講', process: '', result: '', futureGoals: '' }] },
            kpi: { genre: '売上目標', rows: [{ id: 'row-kpi-1', settingItem: '新規契約 100件 / 既存フォロー率 95%', selfScore: '', goal: '新規60件達成', process: '', result: '', futureGoals: '' }] }
          },
          submittedAt: null
        },
        manager1: emptyManager1Data(periods[1]),
        manager2: emptyManager2Data(periods[1])
      },
      {
        id: 'a-sato-2025',
        periodId: '2025-h1',
        employeeName: '佐藤 花子',
        empNo: '1002',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'manager1_review',
        employee: {
          categories: {
            org: { genre: 'チーム貢献', rows: [{ id: 'row-org-1', settingItem: '部門横断プロジェクトへの参画・知識共有', selfScore: '', goal: '新人メンターとしてOJT実施', process: '', result: '', futureGoals: '' }] },
            skill: { genre: '専門スキル', rows: [{ id: 'row-skill-1', settingItem: '営業提案力・顧客折衝スキルの向上', selfScore: '', goal: '大型案件のクロージング力強化', process: '', result: '', futureGoals: '' }] },
            kpi: { genre: '売上目標', rows: [{ id: 'row-kpi-1', settingItem: '新規契約 100件 / 既存フォロー率 95%', selfScore: '', goal: '新規90件達成', process: '', result: '', futureGoals: '' }] }
          },
          submittedAt: '2026-05-10 14:30'
        },
        manager1: emptyManager1Data(periods[1]),
        manager2: emptyManager2Data(periods[1])
      },
      {
        id: 'a-takahashi-2025',
        periodId: '2025-h1',
        employeeName: '高橋 美咲',
        empNo: '1003',
        dept: '開発部',
        manager1Name: '佐藤 健',
        manager2Name: '佐藤 社長',
        status: 'manager1_review',
        employee: {
          categories: {
            org: { genre: 'チーム貢献', rows: [{ id: 'row-org-1', settingItem: 'コードレビュー文化の定着', selfScore: '', goal: '週次レビュー会の運営', process: '', result: '', futureGoals: '' }] },
            skill: { genre: '専門スキル', rows: [{ id: 'row-skill-1', settingItem: 'React / TypeScript スキル向上', selfScore: '', goal: '新機能リードを2件担当', process: '', result: '', futureGoals: '' }] },
            kpi: { genre: '成果 KGI/KPI', rows: [{ id: 'row-kpi-1', settingItem: 'バグ件数 20%削減', selfScore: '', goal: 'リリース遅延ゼロ', process: '', result: '', futureGoals: '' }] }
          },
          submittedAt: '2026-05-08 11:00'
        },
        manager1: emptyManager1Data(periods[1]),
        manager2: emptyManager2Data(periods[1])
      },
      /* —— 2024 終了（旧2025データ） —— */
      {
        id: 'a-tanaka-2024',
        periodId: '2024-h1',
        employeeName: '田中 健一',
        empNo: '1004',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'completed',
        employee: {
          categories: {
            org: {
              genre: 'チーム貢献',
              rows: [{ id: 'row-org-1', settingItem: '後輩育成・ナレッジ共有', selfScore: '4', goal: '情報共有会の月1回開催', process: '月次の情報共有会を主導し、ナレッジを標準化', result: 'チーム内の提案品質が向上', futureGoals: '後輩メンター役の拡大' }]
            },
            skill: {
              genre: '専門スキル',
              rows: [{ id: 'row-skill-1', settingItem: '業務効率化・提案力の向上', selfScore: '4', goal: '提案スキル研修修了', process: '提案研修受講とロールプレイ', result: '成約率が前月比+5%', futureGoals: 'クロージング強化' }]
            },
            kpi: {
              genre: '売上目標',
              rows: [{ id: 'row-kpi-1', settingItem: '年間売上目標 120%', selfScore: '4', goal: '新規85件達成', process: '新規開拓100社計画を実行', result: '目標比92%で着地', futureGoals: 'Q3は100%達成' }]
            }
          },
          submittedAt: '2024-09-20 10:00'
        },
        manager1: {
          handover: '顧客対応力は高く、大型案件のフォローに注力したい。取締役面談で昇給幅を検討ください。',
          categories: {
            org: { rows: [{ id: 'row-org-1', bossScore: '4', feedback: 'リーダーシップが見られる' }] },
            skill: { rows: [{ id: 'row-skill-1', bossScore: '4', feedback: '着実にスキル向上' }] },
            kpi: { rows: [{ id: 'row-kpi-1', bossScore: '4', feedback: '数字も安定' }] }
          },
          submittedAt: '2024-10-25 16:00'
        },
        manager2: {
          categories: {
            org: { rows: [{ id: 'row-org-1', secondEval: '4', opinion: '組織貢献は承認。昇給対象として適格。' }] },
            skill: { rows: [{ id: 'row-skill-1', secondEval: '4', opinion: 'スキル面も問題なし。' }] },
            kpi: { rows: [{ id: 'row-kpi-1', secondEval: '4', opinion: 'KPI達成率を踏まえ+5,000円昇給を承認。' }] }
          },
          submittedAt: '2024-11-18 11:00'
        }
      },
      {
        id: 'a-yamada-2024',
        periodId: '2024-h1',
        employeeName: '山田 太郎',
        empNo: '1001',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'completed',
        employee: {
          categories: {
            org: {
              genre: 'チーム貢献',
              rows: [{ id: 'row-org-1', settingItem: '後輩育成・ナレッジ共有', selfScore: '4', goal: '月次勉強会の開催', process: '勉強会を月1開催', result: 'チームスキル底上げ', futureGoals: '横断PJリード' }]
            },
            skill: {
              genre: '専門スキル',
              rows: [{ id: 'row-skill-1', settingItem: '業務効率化・提案力の向上', selfScore: '4', goal: '提案資料テンプレート整備', process: '提案研修受講', result: '成約率改善', futureGoals: '大型案件対応' }]
            },
            kpi: {
              genre: '売上目標',
              rows: [{ id: 'row-kpi-1', settingItem: '年間売上目標 120%', selfScore: '3', goal: '新規70件達成', process: '新規開拓を継続', result: '目標比88%', futureGoals: '100%達成' }]
            }
          },
          submittedAt: '2024-09-10 16:00'
        },
        manager1: {
          handover: '着実に成長。次期はリーダー候補として期待。',
          categories: {
            org: { rows: [{ id: 'row-org-1', bossScore: '4', feedback: '積極的' }] },
            skill: { rows: [{ id: 'row-skill-1', bossScore: '4', feedback: '伸びしろあり' }] },
            kpi: { rows: [{ id: 'row-kpi-1', bossScore: '3', feedback: '努力は評価' }] }
          },
          submittedAt: '2024-10-18 11:00'
        },
        manager2: {
          categories: {
            org: { rows: [{ id: 'row-org-1', secondEval: '4', opinion: '承認。' }] },
            skill: { rows: [{ id: 'row-skill-1', secondEval: '4', opinion: '承認。' }] },
            kpi: { rows: [{ id: 'row-kpi-1', secondEval: '3', opinion: '+3,000円昇給を承認。' }] }
          },
          submittedAt: '2024-11-12 10:00'
        }
      },
      {
        id: 'a-sato-2024',
        periodId: '2024-h1',
        employeeName: '佐藤 花子',
        empNo: '1002',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'completed',
        employee: {
          categories: {
            org: {
              genre: 'チーム貢献',
              rows: [{ id: 'row-org-1', settingItem: '後輩育成・ナレッジ共有', selfScore: '5', goal: '新人3名のOJT完了', process: 'OJTプログラムを設計・運用', result: '新人定着率100%', futureGoals: '育成担当の正式化' }]
            },
            skill: {
              genre: '専門スキル',
              rows: [{ id: 'row-skill-1', settingItem: '業務効率化・提案力の向上', selfScore: '5', goal: '大型案件クロージング2件', process: '提案資料の標準化と同行営業', result: '大型案件2件成約', futureGoals: '部門横断リード' }]
            },
            kpi: {
              genre: '売上目標',
              rows: [{ id: 'row-kpi-1', settingItem: '年間売上目標 120%', selfScore: '5', goal: '新規95件達成', process: '重点顧客50社への深耕', result: '目標比105%達成', futureGoals: '120%維持' }]
            }
          },
          submittedAt: '2024-09-18 13:00'
        },
        manager1: {
          handover: '営業成績トップクラス。昇給幅は社長判断でお願いします。',
          categories: {
            org: { rows: [{ id: 'row-org-1', bossScore: '5', feedback: '育成力が高い' }] },
            skill: { rows: [{ id: 'row-skill-1', bossScore: '5', feedback: '提案力が突出' }] },
            kpi: { rows: [{ id: 'row-kpi-1', bossScore: '5', feedback: '数字も優秀' }] }
          },
          submittedAt: '2024-10-22 10:30'
        },
        manager2: {
          categories: {
            org: { rows: [{ id: 'row-org-1', secondEval: '5', opinion: '組織貢献・育成面ともに模範。' }] },
            skill: { rows: [{ id: 'row-skill-1', secondEval: '5', opinion: '営業スキルは部内トップ。' }] },
            kpi: { rows: [{ id: 'row-kpi-1', secondEval: '5', opinion: '目標超過を評価し+10,000円昇給を承認。' }] }
          },
          submittedAt: '2024-11-20 09:00'
        }
      },
      {
        id: 'a-watanabe-2024',
        periodId: '2024-h1',
        employeeName: '渡辺 翔',
        empNo: '1006',
        dept: '開発部',
        manager1Name: '佐藤 健',
        manager2Name: '佐藤 社長',
        status: 'completed',
        employee: {
          categories: {
            org: {
              genre: 'チーム貢献',
              rows: [{ id: 'row-org-1', settingItem: '後輩育成・ナレッジ共有', selfScore: '5', goal: '新人OJTプログラム整備', process: 'ドキュメント整備と勉強会開催', result: 'オンボーディング期間短縮', futureGoals: 'テックリード候補' }]
            },
            skill: {
              genre: '専門スキル',
              rows: [{ id: 'row-skill-1', settingItem: '業務効率化・提案力の向上', selfScore: '4', goal: 'CI/CDパイプライン改善', process: 'デプロイ自動化を推進', result: 'リリース工数30%削減', futureGoals: 'SRE領域へ拡張' }]
            },
            kpi: {
              genre: '売上目標',
              rows: [{ id: 'row-kpi-1', settingItem: '年間売上目標 120%', selfScore: '4', goal: 'リリース頻度2倍', process: 'スプリント安定化', result: '遅延件数ゼロを2四半期維持', futureGoals: '品質指標の継続改善' }]
            }
          },
          submittedAt: '2024-09-15 09:30'
        },
        manager1: {
          handover: 'インフラ改善の功績が大きい。社長承認をお願いします。',
          categories: {
            org: { rows: [{ id: 'row-org-1', bossScore: '5', feedback: '育成面が優秀' }] },
            skill: { rows: [{ id: 'row-skill-1', bossScore: '5', feedback: '技術力が高い' }] },
            kpi: { rows: [{ id: 'row-kpi-1', bossScore: '4', feedback: '安定稼働に貢献' }] }
          },
          submittedAt: '2024-10-20 14:00'
        },
        manager2: {
          categories: {
            org: { rows: [{ id: 'row-org-1', secondEval: '5', opinion: '組織への貢献度が高い。' }] },
            skill: { rows: [{ id: 'row-skill-1', secondEval: '5', opinion: '技術リードとして評価。' }] },
            kpi: { rows: [{ id: 'row-kpi-1', secondEval: '4', opinion: '+8,000円昇給を承認。' }] }
          },
          submittedAt: '2024-11-10 16:30'
        }
      }
    ];

    normalizeAll();
    sampleLoadedVer = SAMPLE_VER;
    persist();
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        cloneSample();
        return;
      }
      const parsed = JSON.parse(raw);
      periods = parsed.periods || [];
      assignments = parsed.assignments || [];
      sampleLoadedVer = parsed.sampleLoadedVer || 0;
      normalizeAll();
      if (sampleLoadedVer < SAMPLE_VER) cloneSample();
    } catch (e) {
      cloneSample();
    }
  }

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      periods: periods,
      assignments: assignments,
      sampleLoadedVer: sampleLoadedVer
    }));
  }

  function getPeriod(id) {
    return periods.find(function(p) { return p.id === id; });
  }

  function getAssignment(id) {
    return assignments.find(function(a) { return a.id === id; });
  }

  function isPersonalEvalView() {
    const c = cfg();
    if (c.role === 'employee') return true;
    return evalViewMode === 'personal';
  }

  function listViewRole() {
    const c = cfg();
    if (isPersonalEvalView() && (c.role === 'admin' || c.role === 'manager')) return 'employee';
    return c.role;
  }

  function visibleAssignments() {
    const c = cfg();
    if (isPersonalEvalView() && (c.role === 'admin' || c.role === 'manager')) {
      return assignments.filter(function(a) { return a.employeeName === effectiveUserName(); });
    }
    if (c.role === 'admin') return assignments.filter(function(a) { return !a._selfDemo; });
    if (c.role === 'employee') {
      return assignments.filter(function(a) { return a.employeeName === effectiveUserName(); });
    }
    if (c.role === 'manager') {
      return assignments.filter(function(a) {
        return a.manager1Name === c.userName;
      });
    }
    if (c.role === 'owner') {
      return assignments.filter(function(a) { return a.manager2Name === c.userName; });
    }
    return [];
  }

  function periodsForUserListFilter() {
    const ids = {};
    visibleAssignments().forEach(function(a) { ids[a.periodId] = true; });
    return periods.filter(function(p) { return ids[p.id]; }).sort(function(a, b) {
      return (b.manager2End || '').localeCompare(a.manager2End || '');
    });
  }

  function latestPeriodIdForUserList() {
    const opts = periodsForUserListFilter();
    return opts.length ? opts[0].id : '';
  }

  function showUserListPeriodFilter(viewRole) {
    return viewRole === 'manager' || viewRole === 'owner';
  }

  function ensureUserListPeriodFilter(viewRole) {
    if (!showUserListPeriodFilter(viewRole)) return;
    const opts = periodsForUserListFilter();
    const latest = latestPeriodIdForUserList();
    const valid = opts.some(function(p) { return p.id === userListPeriodFilter; });
    if (!userListPeriodFilter || userListPeriodFilter === 'all' || !valid) {
      userListPeriodFilter = latest;
    }
  }

  function filterAssignmentsByPeriod(list, viewRole) {
    if (!showUserListPeriodFilter(viewRole)) return list;
    if (!userListPeriodFilter) return list;
    return list.filter(function(a) { return a.periodId === userListPeriodFilter; });
  }

  function renderUserPeriodFilterSelect() {
    const periodOptions = periodsForUserListFilter();
    if (!periodOptions.length) return '';
    let html = '<select id="eval-user-period-filter" class="eval-period-filter" title="査定枠で絞り込み">';
    periodOptions.forEach(function(p) {
      html += '<option value="' + esc(p.id) + '"' + (userListPeriodFilter === p.id ? ' selected' : '') + '>' +
        esc(p.name || '（未設定）') + '</option>';
    });
    html += '</select>';
    return html;
  }

  function userListTitle(role) {
    if (role === 'manager') return '面談シート';
    if (role === 'owner') return '面談シート';
    return '一覧';
  }

  function renderUserListHead(viewRole) {
    if (!showUserListPeriodFilter(viewRole)) return '';
    ensureUserListPeriodFilter(viewRole);
    const filterHtml = renderUserPeriodFilterSelect();
    if (!filterHtml) return '';
    let html = '<div class="eval-panel-head eval-panel-head--inline-filter">';
    html += '<div class="eval-panel-head-title-group">';
    html += '<div class="panel-title" style="margin:0;">' + esc(userListTitle(viewRole)) + '</div>';
    html += filterHtml;
    html += '</div></div>';
    return html;
  }

  function userListHint(role) {
    if (role === 'employee') return '';
    if (role === 'manager') return '';
    if (role === 'owner') return '';
    return '';
  }

  function userMyStatusLabel(a, role) {
    if (role === 'employee') {
      if (a.status === 'not_started' || a.status === 'employee_input') return '未';
      return '済';
    }
    if (role === 'manager') {
      if (a.status === 'not_started' || a.status === 'employee_input') return '未';
      if (a.status === 'manager1_review') return '確認対応';
      return '済';
    }
    if (role === 'owner') {
      if (a.status === 'not_started' || a.status === 'employee_input' || a.status === 'manager1_review') return '未';
      if (a.status === 'manager2_review') return '確認対応';
      return '済';
    }
    return STATUS_LABELS[a.status] || '—';
  }

  function userMyStatusBadge(a, role) {
    const label = userMyStatusLabel(a, role);
    if (role === 'employee') {
      if (a.status === 'not_started' || a.status === 'employee_input') return 'eval-badge--employee';
      return 'eval-badge--done';
    }
    if (role === 'manager') {
      if (a.status === 'manager1_review') return 'eval-badge--manager1';
      if (a.status === 'manager2_review' || a.status === 'completed') return 'eval-badge--done';
      return 'eval-badge--draft';
    }
    if (role === 'owner') {
      if (a.status === 'manager2_review') return 'eval-badge--manager2';
      if (a.status === 'completed') return 'eval-badge--done';
      return 'eval-badge--draft';
    }
    return STATUS_BADGE[a.status] || 'eval-badge--draft';
  }

  function sortUserAssignments(list) {
    return list.slice().sort(function(a, b) {
      const pa = getPeriod(a.periodId);
      const pb = getPeriod(b.periodId);
      const da = (pb && pb.manager2End) || '';
      const db = (pa && pa.manager2End) || '';
      if (da !== db) return da.localeCompare(db);
      return (a.empNo || '').localeCompare(b.empNo || '');
    });
  }

  function canEditEmployee(a, period) {
    const role = listViewRole();
    if (role !== 'employee' || a.employeeName !== effectiveUserName()) return false;
    if (a.status !== 'not_started' && a.status !== 'employee_input') return false;
    return inRange(todayStr(), period.employeeStart, period.employeeEnd);
  }

  function canEditManager1(a, period) {
    const c = cfg();
    if (c.role === 'admin' && a.status === 'manager1_review') return true;
    if (c.role !== 'manager' || a.manager1Name !== c.userName) return false;
    if (a.status !== 'manager1_review') return false;
    return inRange(todayStr(), period.manager1Start, period.manager1End);
  }

  function canEditManager2(a, period) {
    const c = cfg();
    if (c.role !== 'owner' || a.manager2Name !== c.userName) return false;
    if (a.status !== 'manager2_review') return false;
    return inRange(todayStr(), period.manager2Start, period.manager2End);
  }

  function showEmployeePart(role, a) {
    if (role === 'admin') return true;
    if (role === 'employee') return true;
    if (role === 'manager' && (a.status === 'manager1_review' || a.status === 'manager2_review' || a.status === 'completed')) return true;
    if (role === 'owner' && (a.status === 'manager2_review' || a.status === 'completed')) return true;
    return false;
  }

  function showManager1Part(role, a) {
    if (role === 'admin') return true;
    if (role === 'manager' && a.status === 'manager1_review') return true;
    if (role === 'owner' && (a.status === 'manager2_review' || a.status === 'completed')) return true;
    if (role === 'manager' && (a.status === 'manager2_review' || a.status === 'completed')) return true;
    return false;
  }

  function showManager2Part(role, a) {
    if (role === 'admin') return true;
    if (role === 'owner' && (a.status === 'manager2_review' || a.status === 'completed')) return true;
    if (a.status === 'completed') return role === 'admin' || role === 'owner';
    return false;
  }

  function fieldRow(label, content) {
    return '<div class="eval-field-grid"><label>' + esc(label) + '</label><div>' + content + '</div></div>';
  }

  function inputField(name, value, disabled) {
    return '<input type="text" data-eval-field="' + esc(name) + '" value="' + esc(value || '') + '"' + (disabled ? ' disabled' : '') + '>';
  }

  function dateInputField(name, value, disabled) {
    return '<input type="date" data-eval-field="' + esc(name) + '" value="' + esc(value || '') + '"' + (disabled ? ' disabled' : '') + '>';
  }

  const EVAL_GROW_TEXTAREA_MIN = 72;

  function evalGrowMinForField(def) {
    if (def && (def.key === 'settingItem' || def.key === 'goal' || def.key === 'process' ||
        def.key === 'result' || def.key === 'futureGoals')) return 80;
    return EVAL_GROW_TEXTAREA_MIN;
  }

  function textareaField(name, value, disabled) {
    return '<textarea class="grow-textarea eval-handover-textarea" data-grow-min="' + EVAL_GROW_TEXTAREA_MIN + '" data-eval-field="' + esc(name) + '"' + (disabled ? ' disabled' : '') + '>' + esc(value || '') + '</textarea>';
  }

  function bindEvalGrowTextarea(el) {
    if (!el || el.dataset.evalGrowBound === '1') return;
    el.dataset.evalGrowBound = '1';
    if (typeof global.GrowTextarea === 'undefined') return;
    function syncHeight() {
      if (el.value && el.value.trim()) global.GrowTextarea.expand(el);
      else global.GrowTextarea.collapse(el);
    }
    el.addEventListener('input', function() { global.GrowTextarea.expand(el); });
    el.addEventListener('focus', function() { global.GrowTextarea.expand(el); });
    el.addEventListener('blur', syncHeight);
    syncHeight();
  }

  function initEvalGrowTextareas(root) {
    if (!root) return;
    root.querySelectorAll('textarea.grow-textarea[data-eval-field], textarea.grow-textarea.eval-handover-textarea').forEach(bindEvalGrowTextarea);
  }

  function readonlyVal(v) {
    return '<div class="eval-readonly">' + esc(v || '—') + '</div>';
  }

  function roleBadge(role) {
    return '<span class="eval-role-badge eval-role-badge--' + role + '">' + esc(ROLE_LABELS[role]) + '</span>';
  }

  function renderFieldInput(def, name, value, editable, disabled) {
    if (!editable) return readonlyVal(value);
    if (def.inputType === 'textarea') return textareaField(name, value, !!disabled);
    return inputField(name, value, !!disabled);
  }

  function isScoreField(key, def) {
    if (def && def.isNumber) return true;
    return key === 'selfScore' || key === 'bossScore' || key === 'secondEval';
  }

  function employeeNarrativeComplete(row) {
    return !!(row.process && String(row.process).trim()) &&
      !!(row.result && String(row.result).trim()) &&
      !!(row.futureGoals && String(row.futureGoals).trim());
  }

  function evalTableCellValue(row, def) {
    const val = row[def.key] || '';
    if (def.key === 'selfScore' && !employeeNarrativeComplete(row)) return '';
    return val;
  }

  function renderEvalTableCell(def, prefix, row, editable) {
    const name = prefix + row.id + '.' + def.key;
    const val = editable ? (row[def.key] || '') : evalTableCellValue(row, def);
    const colClass = 'eval-col--' + def.key;
    const isTextarea = def.inputType === 'textarea';
    const isScore = isScoreField(def.key, def);
    if (!editable) {
      const multiClass = isTextarea ? ' eval-cell-multiline' : '';
      const scoreClass = isScore ? ' eval-cell-score' : '';
      return '<td class="' + colClass + ' eval-cell-readonly' + multiClass + scoreClass + '">' + esc(val || '—') + '</td>';
    }
    if (isTextarea) {
      const growMin = evalGrowMinForField(def);
      return '<td class="' + colClass + ' eval-col--textarea"><textarea class="eval-cell-input eval-cell-textarea grow-textarea" data-grow-min="' + growMin + '" data-eval-field="' + esc(name) + '" rows="2">' + esc(val) + '</textarea></td>';
    }
    const inputClass = 'eval-cell-input' + (isScore ? ' eval-cell-input--score' : '');
    return '<td class="' + colClass + '"><input type="text" class="' + inputClass + '" data-eval-field="' + esc(name) + '" value="' + esc(val) + '"></td>';
  }

  function renderEvalHorizTable(cat, rows, cols, prefix, editable, options) {
    const opts = options || {};
    const catId = opts.catId || '';
    const addFn = opts.addFn || '';
    const removeFn = opts.removeFn || '';
    const showActions = editable && (addFn || removeFn);
    let html = '<div class="eval-cat-field eval-table-scroll-wrap">';
    html += '<table class="eval-data-table eval-input-table"><thead><tr>';
    html += '<th class="eval-col-num">#</th>';
    cols.forEach(function(f) {
      const scoreHeadClass = isScoreField(f.key, f) ? ' eval-col-head--score' : '';
      html += '<th class="eval-col-dynamic eval-col--' + f.key + scoreHeadClass + '">' + esc(f.label) + '</th>';
    });
    if (showActions) html += '<th class="eval-col-actions"></th>';
    html += '</tr></thead><tbody>';
    if (!rows.length) {
      const colSpan = cols.length + 1 + (showActions ? 1 : 0);
      html += '<tr><td colspan="' + colSpan + '" class="eval-table-empty">行がありません</td></tr>';
    } else {
      rows.forEach(function(row, i) {
        html += '<tr data-eval-row="' + esc(row.id) + '">';
        html += '<td class="eval-col-num">' + (i + 1) + '</td>';
        cols.forEach(function(f) { html += renderEvalTableCell(f, prefix, row, editable); });
        if (showActions) {
          html += '<td class="eval-col-actions">';
          if (removeFn) {
            const removeClass = rows.length <= 1 ? ' eval-row-remove--disabled' : '';
            html += '<button type="button" class="eval-row-remove' + removeClass + '" onclick="' + removeFn + '(\'' + esc(catId) + '\',\'' + esc(row.id) + '\')" aria-label="行を削除" title="' + (rows.length <= 1 ? '最低1行は必要です' : '行を削除') + '"' + (rows.length <= 1 ? ' disabled' : '') + '>×</button>';
          }
          html += '</td>';
        }
        html += '</tr>';
      });
    }
    html += '</tbody></table>';
    if (editable && addFn) {
      html += '<button type="button" class="eval-row-add" onclick="' + addFn + '(\'' + esc(catId) + '\')">＋ 行を追加</button>';
    }
    html += '</div>';
    return html;
  }

  function applyCellRoleClass(cellHtml, roleClass) {
    if (!cellHtml || cellHtml.indexOf('<td') !== 0 || !roleClass) return cellHtml;
    if (cellHtml.indexOf(roleClass) !== -1) return cellHtml;
    return cellHtml.replace('<td class="', '<td class="' + roleClass + ' ');
  }

  function tagReadonlyCell(cellHtml, extraClass) {
    return applyCellRoleClass(cellHtml, extraClass);
  }

  function tagEditableCell(cellHtml, extraClass) {
    return applyCellRoleClass(cellHtml, extraClass);
  }

  function renderManager1CombinedTable(cat, empCatData, m1CatData, editable) {
    const empCols = employeeRowFields(cat);
    const m1Cols = fieldsForRole('manager1', cat);
    if (!empCols.length && !m1Cols.length) return '';

    const empCat = normalizeEmployeeCategory(empCatData || {}, cat);
    const m1Cat = normalizeManagerCategory(m1CatData || {}, 'manager1', empCat, cat);
    const empRows = empCat.rows;
    const m1Rows = m1Cat.rows;
    const empById = {};
    empRows.forEach(function(r) { empById[r.id] = r; });

    let html = '<div class="eval-cat-field eval-combined-table-wrap">';
    html += '<table class="eval-data-table eval-combined-table"><thead><tr>';
    html += '<th class="eval-col-num">#</th>';
    empCols.forEach(function(f) {
      html += '<th class="eval-col-dynamic eval-col--' + f.key + ' eval-col--emp-ref">' + esc(f.label) + '</th>';
    });
    m1Cols.forEach(function(f) {
      html += '<th class="eval-col-dynamic eval-col--' + f.key + ' eval-col--m1-input">' + esc(f.label) + '</th>';
    });
    html += '</tr></thead><tbody>';
    if (!m1Rows.length) {
      const colSpan = 1 + empCols.length + m1Cols.length;
      html += '<tr><td colspan="' + colSpan + '" class="eval-table-empty">行がありません</td></tr>';
    } else {
      m1Rows.forEach(function(m1Row, i) {
        const empRow = empById[m1Row.id] || { id: m1Row.id };
        html += '<tr data-eval-row="' + esc(m1Row.id) + '">';
        html += '<td class="eval-col-num">' + (i + 1) + '</td>';
        empCols.forEach(function(f) {
          html += tagReadonlyCell(
            renderEvalTableCell(f, 'emp.' + cat.id + '.rows.', empRow, false),
            'eval-cell-emp-ref'
          );
        });
        m1Cols.forEach(function(f) {
          html += tagEditableCell(
            renderEvalTableCell(f, 'm1.' + cat.id + '.rows.', m1Row, editable),
            'eval-cell-m1-input'
          );
        });
        html += '</tr>';
      });
    }
    html += '</tbody></table></div>';
    return html;
  }

  function renderManager1CombinedCategoryCard(cat, empCat, m1CatData, editable) {
    const empCols = employeeRowFields(cat);
    const m1Cols = fieldsForRole('manager1', cat);
    if (!empCols.length && !m1Cols.length) return '';
    let html = '<div class="eval-section eval-category-card eval-category-card--combined ' + categoryThemeClass(cat) + '">';
    html += '<div class="eval-section-head"><span>' + esc(cat.label) + '</span></div>';
    html += '<div class="eval-section-body">';
    html += renderManager1CombinedTable(cat, empCat, m1CatData, editable);
    html += '</div></div>';
    return html;
  }

  function renderManager1CombinedSection(a, period, editable) {
    const m1 = a.manager1 || emptyManager1Data(period, a.employee);
    const schema = period.formSchema || {};
    let html = '<div class="eval-form-cards-scroll"><div class="eval-manager1-combined">';
    html += '<div class="eval-employee-cards eval-combined-cards">';
    getPeriodCategories(period).forEach(function(cat) {
      const empCat = normalizeEmployeeCategory((a.employee && a.employee.categories && a.employee.categories[cat.id]) || {}, cat);
      const catData = normalizeManagerCategory((m1.categories && m1.categories[cat.id]) || {}, 'manager1', empCat, cat);
      html += renderManager1CombinedCategoryCard(cat, empCat, catData, editable);
    });
    html += '</div>';
    if (schema.handoverEnabled !== false) {
      html += fieldRow('申し送り事項', editable ? textareaField('m1.handover', m1.handover, false) : readonlyVal(m1.handover));
    }
    if (m1.submittedAt) html += '<p class="eval-hint">提出日時：' + esc(m1.submittedAt) + '</p>';
    html += '</div></div>';
    return html;
  }

  function renderManager2CombinedTable(cat, empCatData, m1CatData, m2CatData, editable) {
    const empCols = employeeRowFields(cat);
    const m1Cols = fieldsForRole('manager1', cat);
    const m2Cols = fieldsForRole('manager2', cat);
    if (!empCols.length && !m1Cols.length && !m2Cols.length) return '';

    const empCat = normalizeEmployeeCategory(empCatData || {}, cat);
    const m1Cat = normalizeManagerCategory(m1CatData || {}, 'manager1', empCat, cat);
    const m2Cat = normalizeManagerCategory(m2CatData || {}, 'manager2', empCat, cat);
    const empById = {};
    empCat.rows.forEach(function(r) { empById[r.id] = r; });
    const m1ById = {};
    m1Cat.rows.forEach(function(r) { m1ById[r.id] = r; });
    const m2Rows = m2Cat.rows;

    let html = '<div class="eval-cat-field eval-combined-table-wrap">';
    html += '<table class="eval-data-table eval-combined-table eval-combined-table--m2"><thead><tr>';
    html += '<th class="eval-col-num">#</th>';
    empCols.forEach(function(f) {
      html += '<th class="eval-col-dynamic eval-col--' + f.key + ' eval-col--emp-ref">' + esc(f.label) + '</th>';
    });
    m1Cols.forEach(function(f) {
      html += '<th class="eval-col-dynamic eval-col--' + f.key + ' eval-col--m1-ref">' + esc(f.label) + '</th>';
    });
    m2Cols.forEach(function(f) {
      const m2HeadClass = editable ? 'eval-col--m2-input' : 'eval-col--m2-ref';
      html += '<th class="eval-col-dynamic eval-col--' + f.key + ' ' + m2HeadClass + '">' + esc(f.label) + '</th>';
    });
    html += '</tr></thead><tbody>';
    if (!m2Rows.length) {
      const colSpan = 1 + empCols.length + m1Cols.length + m2Cols.length;
      html += '<tr><td colspan="' + colSpan + '" class="eval-table-empty">行がありません</td></tr>';
    } else {
      m2Rows.forEach(function(m2Row, i) {
        const empRow = empById[m2Row.id] || { id: m2Row.id };
        const m1Row = m1ById[m2Row.id] || { id: m2Row.id };
        html += '<tr data-eval-row="' + esc(m2Row.id) + '">';
        html += '<td class="eval-col-num">' + (i + 1) + '</td>';
        empCols.forEach(function(f) {
          html += tagReadonlyCell(
            renderEvalTableCell(f, 'emp.' + cat.id + '.rows.', empRow, false),
            'eval-cell-emp-ref'
          );
        });
        m1Cols.forEach(function(f) {
          html += tagReadonlyCell(
            renderEvalTableCell(f, 'm1.' + cat.id + '.rows.', m1Row, false),
            'eval-cell-m1-ref'
          );
        });
        m2Cols.forEach(function(f) {
          html += tagReadonlyCell(
            renderEvalTableCell(f, 'm2.' + cat.id + '.rows.', m2Row, editable),
            editable ? 'eval-cell-m2-input' : 'eval-cell-m2-ref'
          );
        });
        html += '</tr>';
      });
    }
    html += '</tbody></table></div>';
    return html;
  }

  function renderManager2CombinedCategoryCard(cat, empCat, m1CatData, m2CatData, editable) {
    const empCols = employeeRowFields(cat);
    const m1Cols = fieldsForRole('manager1', cat);
    const m2Cols = fieldsForRole('manager2', cat);
    if (!empCols.length && !m1Cols.length && !m2Cols.length) return '';
    let html = '<div class="eval-section eval-category-card eval-category-card--combined ' + categoryThemeClass(cat) + '">';
    html += '<div class="eval-section-head"><span>' + esc(cat.label) + '</span></div>';
    html += '<div class="eval-section-body">';
    html += renderManager2CombinedTable(cat, empCat, m1CatData, m2CatData, editable);
    html += '</div></div>';
    return html;
  }

  function renderManager2CombinedSection(a, period, editable) {
    const m1 = a.manager1 || emptyManager1Data(period, a.employee);
    const m2 = a.manager2 || emptyManager2Data(period, a.employee);
    const schema = period.formSchema || {};
    let html = '<div class="eval-form-cards-scroll"><div class="eval-manager2-combined">';
    html += '<div class="eval-employee-cards eval-combined-cards">';
    getPeriodCategories(period).forEach(function(cat) {
      const empCat = normalizeEmployeeCategory((a.employee && a.employee.categories && a.employee.categories[cat.id]) || {}, cat);
      const m1CatData = normalizeManagerCategory((m1.categories && m1.categories[cat.id]) || {}, 'manager1', empCat, cat);
      const m2CatData = normalizeManagerCategory((m2.categories && m2.categories[cat.id]) || {}, 'manager2', empCat, cat);
      html += renderManager2CombinedCategoryCard(cat, empCat, m1CatData, m2CatData, editable);
    });
    html += '</div>';
    if (schema.handoverEnabled !== false) {
      html += fieldRow('申し送り事項', readonlyVal(m1.handover));
    }
    if (m2.submittedAt) html += '<p class="eval-hint">提出日時：' + esc(m2.submittedAt) + '</p>';
    html += '</div></div>';
    return html;
  }

  function useManager2CombinedLayout(role, a) {
    const period = getPeriod(a.periodId);
    if (role === 'employee') {
      if (a.status === 'completed') return true;
      if (!period || periodPhase(period) !== 'ended') return false;
      return a.status !== 'not_started' && a.status !== 'employee_input';
    }
    if (role === 'manager') {
      if (!period || periodPhase(period) !== 'ended') return false;
      return a.status === 'completed';
    }
    if (role !== 'owner' && role !== 'admin') return false;
    if (role === 'admin') {
      if (a.status !== 'manager2_review' && a.status !== 'completed') return false;
      return showManager2Part(role, a);
    }
    if (a.status === 'not_started' || a.status === 'employee_input') return false;
    return true;
  }

  function renderEvaluatorSelectOptions(candidates, selected, labelFn) {
    let html = '<option value="">選択してください</option>';
    candidates.forEach(function(m) {
      const label = labelFn(m);
      html += '<option value="' + esc(m.name) + '"' + (selected === m.name ? ' selected' : '') + '>' + esc(label) + '</option>';
    });
    return html;
  }

  function renderManager1SelectOptions(selected) {
    return renderEvaluatorSelectOptions(EVAL_MANAGER_CANDIDATES, selected, function(m) {
      return m.name + '（' + m.dept + '）';
    });
  }

  function renderManager2SelectOptions(selected) {
    return renderEvaluatorSelectOptions(EVAL_OWNER_CANDIDATES, selected, function(m) {
      return m.name + '（' + (m.title || '社長') + '）';
    });
  }

  function renderAdminAssignmentSettings(a) {
    const canEditManagers = a.status !== 'manager2_review' && a.status !== 'completed';
    let html = '<div class="eval-section eval-admin-assign-settings">';
    html += '<div class="eval-section-head"><span>割当設定</span></div>';
    html += '<div class="eval-section-body">';
    if (canEditManagers) {
      html += fieldRow(
        '上司1（部署）',
        '<select data-eval-admin-m1="' + esc(a.id) + '" onchange="evalAdminSetManager1(this)">' +
          renderManager1SelectOptions(a.manager1Name) +
        '</select>'
      );
      html += fieldRow(
        '上司2（社長）',
        '<select data-eval-admin-m2="' + esc(a.id) + '" onchange="evalAdminSetManager2(this)">' +
          renderManager2SelectOptions(a.manager2Name) +
        '</select>'
      );
    } else {
      html += fieldRow('上司1（部署）', readonlyVal(a.manager1Name ? roleLabel(a.manager1Name, '部署') : '—'));
      html += fieldRow('上司2（社長）', readonlyVal(a.manager2Name ? roleLabel(a.manager2Name, '社長') : '—'));
    }
    html += '</div></div>';
    return html;
  }

  function categoryThemeClass(cat) {
    const id = cat && cat.id ? String(cat.id) : '';
    if (id === 'org' || id === 'skill' || id === 'kpi') return 'eval-cat-theme--' + id;
    return 'eval-cat-theme--default';
  }

  function renderEvalCategoryPanel(catLabel, innerHtml, cat) {
    const theme = cat ? categoryThemeClass(cat) : 'eval-cat-theme--default';
    return '<div class="eval-cat-form-block ' + theme + '"><div class="eval-cat-form-title ' + theme + '">' + esc(catLabel) + '</div>' + innerHtml + '</div>';
  }

  function renderEmployeeCategoryCard(cat, catData, editable, reference) {
    const cols = employeeRowFields(cat);
    if (!cols.length) return '';
    const canEdit = editable && !reference;
    const theme = categoryThemeClass(cat);
    const sectionClass = 'eval-section eval-category-card ' + theme + (reference ? ' eval-section--ref' : '');
    let html = '<div class="' + sectionClass + '">';
    html += '<div class="eval-section-head"><span>' + esc(cat.label) + '</span></div>';
    html += '<div class="eval-section-body">';
    html += renderEvalHorizTable(
      cat,
      catData.rows,
      cols,
      'emp.' + cat.id + '.rows.',
      canEdit,
      {
        catId: cat.id,
        addFn: canEdit ? 'evalAddEmployeeRow' : '',
        removeFn: canEdit ? 'evalRemoveEmployeeRow' : ''
      }
    );
    html += '</div></div>';
    return html;
  }

  function mergeRoleCategoryRows(catData, src, role, cat, employeeCatData) {
    catData = normalizeManagerCategory(catData || {}, role, employeeCatData, cat);
    if (src.rows && typeof src.rows === 'object') {
      const rows = [];
      Object.keys(src.rows).forEach(function(rowId) {
        const rowSrc = src.rows[rowId] || {};
        const row = { id: rowId };
        fieldsForRole(role, cat).forEach(function(f) {
          row[f.key] = rowSrc[f.key] || '';
        });
        rows.push(row);
      });
      if (rows.length) catData.rows = rows;
    }
    return catData;
  }

  function renderEmployeeSection(a, period, editable, options) {
    const opts = options || {};
    const reference = !!opts.reference;
    const emp = a.employee || emptyEmployeeData(period);
    let html = '<div class="eval-form-cards-scroll"><div class="eval-employee-cards' + (reference ? ' eval-employee-cards--ref' : '') + '">';
    getPeriodCategories(period).forEach(function(cat) {
      const catData = normalizeEmployeeCategory((emp.categories && emp.categories[cat.id]) || {}, cat);
      html += renderEmployeeCategoryCard(cat, catData, editable, reference);
    });
    if (!reference && emp.submittedAt) {
      html += '<p class="eval-hint eval-employee-submitted">提出日時：' + esc(emp.submittedAt) + '</p>';
    }
    html += '</div></div>';
    return html;
  }

  function renderEmployeeReferenceSection(a, period) {
    return renderEmployeeSection(a, period, false, { reference: true });
  }

  function showManager1SplitLayout(a) {
    return a.status !== 'not_started' && a.status !== 'employee_input';
  }

  function useManager1SplitLayout(role, a) {
    return (role === 'manager' || role === 'admin') && showManager1Part(role, a) && showManager1SplitLayout(a);
  }

  function renderManager1Section(a, period, editable) {
    const m1 = a.manager1 || emptyManager1Data(period, a.employee);
    const schema = period.formSchema || {};
    let html = '<div class="eval-manager1-fallback">';
    getPeriodCategories(period).forEach(function(cat) {
      const cols = fieldsForRole('manager1', cat);
      if (!cols.length) return;
      const empCat = normalizeEmployeeCategory((a.employee && a.employee.categories && a.employee.categories[cat.id]) || {}, cat);
      const catData = normalizeManagerCategory((m1.categories && m1.categories[cat.id]) || {}, 'manager1', empCat, cat);
      html += renderEvalCategoryPanel(cat.label, renderEvalHorizTable(
        cat,
        catData.rows,
        cols,
        'm1.' + cat.id + '.rows.',
        editable,
        {}
      ), cat);
    });
    if (schema.handoverEnabled !== false) {
      html += fieldRow('申し送り事項', editable ? textareaField('m1.handover', m1.handover, false) : readonlyVal(m1.handover));
    }
    if (m1.submittedAt) html += '<p class="eval-hint">提出日時：' + esc(m1.submittedAt) + '</p>';
    html += '</div>';
    return html;
  }

  function renderManager1SplitLayout(a, period, editable) {
    return renderManager1CombinedSection(a, period, editable);
  }

  function renderManager2Section(a, period, editable) {
    const m2 = a.manager2 || emptyManager2Data(period, a.employee);
    let html = '<div class="eval-manager2-fallback">';
    getPeriodCategories(period).forEach(function(cat) {
      const cols = fieldsForRole('manager2', cat);
      if (!cols.length) return;
      const empCat = normalizeEmployeeCategory((a.employee && a.employee.categories && a.employee.categories[cat.id]) || {}, cat);
      const catData = normalizeManagerCategory((m2.categories && m2.categories[cat.id]) || {}, 'manager2', empCat, cat);
      html += renderEvalCategoryPanel(cat.label, renderEvalHorizTable(
        cat,
        catData.rows,
        cols,
        'm2.' + cat.id + '.rows.',
        editable,
        {}
      ), cat);
    });
    if (m2.submittedAt) html += '<p class="eval-hint">提出日時：' + esc(m2.submittedAt) + '</p>';
    html += '</div>';
    return html;
  }

  function assignmentCountForPeriod(periodId) {
    return assignments.filter(function(a) { return a.periodId === periodId; }).length;
  }

  function periodProgress(periodId) {
    const rows = assignments.filter(function(a) { return a.periodId === periodId; });
    const completed = rows.filter(function(a) { return a.status === 'completed'; }).length;
    return { total: rows.length, completed: completed };
  }

  function periodPhase(period) {
    const today = todayStr();
    if (period.manager2End && today > period.manager2End) return 'ended';
    if (period.employeeStart && today < period.employeeStart) return 'upcoming';
    return 'active';
  }

  function periodPhaseLabel(phase) {
    if (phase === 'ended') return '終了';
    if (phase === 'upcoming') return '未開始';
    return '実施中';
  }

  function periodPhaseBadge(phase) {
    if (phase === 'ended') return 'eval-badge--done';
    if (phase === 'upcoming') return 'eval-badge--draft';
    return 'eval-badge--employee';
  }

  function isEvalDetailView() {
    const c = cfg();
    if (c.role === 'admin' && evalViewMode === 'manage') {
      return adminDetail === 'form' || (adminScreen === 'period' && adminDetail === 'assignment');
    }
    return userScreen === 'form' && !!selectedAssignmentId;
  }

  function renderEvalLayout(listHtml, detailHtml) {
    const detailView = isEvalDetailView();
    return '<div class="eval-layout' + (detailView ? ' eval-layout--detail-view' : '') + '">' +
      '<div class="eval-list-panel">' + listHtml + '</div>' +
      '<div class="eval-detail-panel">' + detailHtml + '</div>' +
      '</div>';
  }

  function renderAdminBreadcrumb(items) {
    let html = '<nav class="eval-breadcrumb">';
    items.forEach(function(item, i) {
      if (i > 0) html += '<span class="eval-breadcrumb-sep">›</span>';
      if (item.action) {
        html += '<button type="button" class="eval-breadcrumb-link" data-eval-action="' + esc(item.action) + '">' + esc(item.label) + '</button>';
      } else {
        html += '<span class="eval-breadcrumb-current">' + esc(item.label) + '</span>';
      }
    });
    html += '</nav>';
    return html;
  }

  function renderAssignmentRow(a, rowNo) {
    const active = a.id === selectedAssignmentId ? ' class="active"' : '';
    let html = '<tr data-eval-assignment="' + esc(a.id) + '"' + active + '>';
    html += '<td>' + rowNo + '</td>';
    html += '<td>' + esc(a.empNo || '—') + '</td>';
    html += '<td><strong>' + esc(a.employeeName) + '</strong></td>';
    html += '<td>' + esc(a.dept) + '</td>';
    html += '<td>' + esc(a.manager1Name ? roleLabel(a.manager1Name, '部署') : '—') + '</td>';
    html += '<td>' + esc(a.manager2Name ? roleLabel(a.manager2Name, '社長') : '—') + '</td>';
    html += '<td><span class="eval-badge ' + (STATUS_BADGE[a.status] || '') + '">' + esc(STATUS_LABELS[a.status]) + '</span></td>';
    html += '<td>' + esc(currentActorLabel(a)) + '</td></tr>';
    return html;
  }

  function assignmentStatusOrder(status) {
    const order = ['not_started', 'employee_input', 'manager1_review', 'manager2_review', 'completed'];
    const idx = order.indexOf(status);
    return idx >= 0 ? idx : order.length;
  }

  function sortAssignmentsForList(rows) {
    return rows.slice().sort(function(a, b) {
      const statusDiff = assignmentStatusOrder(a.status) - assignmentStatusOrder(b.status);
      if (statusDiff) return statusDiff;
      return (a.employeeName || '').localeCompare(b.employeeName || '', 'ja');
    });
  }

  function renderAdminStatusTable(periodId) {
    const rows = sortAssignmentsForList(assignments.filter(function(a) { return a.periodId === periodId; }));
    let html = '<table class="eval-table"><thead><tr>';
    html += '<th style="width:40px">No</th><th style="width:72px">社員番号</th><th>氏名</th><th>部署</th>';
    html += '<th>上司1（部署）</th><th>上司2（社長）</th><th>ステータス</th><th>現在の担当</th></tr></thead><tbody>';
    if (!rows.length) {
      html += '<tr><td colspan="8" class="eval-table-empty">対象者がいません。「＋ 対象者を割当」から追加してください。</td></tr>';
    } else {
      rows.forEach(function(a, i) {
        html += renderAssignmentRow(a, i + 1);
      });
    }
    html += '</tbody></table>';
    return html;
  }

  function formatPeriodName(period) {
    if (!period || !period.name) return '（未設定）';
    return period.name;
  }

  function formatPeriodSpan(period) {
    if (!period) return '—';
    const start = period.employeeStart || period.manager1Start || period.manager2Start || '';
    const end = period.manager2End || period.manager1End || period.employeeEnd || '';
    if (!start && !end) return '—';
    if (start && end) return start + ' 〜 ' + end;
    return start || end;
  }

  function applyTemplateToEmployee(employee, period) {
    if (!employee || !employee.categories || !period) return;
    getPeriodCategories(period).forEach(function(cat) {
      const catData = normalizeEmployeeCategory(employee.categories[cat.id] || {}, cat);
      catData.genre = (cat.values && cat.values.genre) || catData.genre || '';
      if (!catData.rows || !catData.rows.length) catData.rows = [emptyEmployeeRow()];
      employee.categories[cat.id] = catData;
    });
  }

  function renderAdminColumnRoleOptions(selected) {
    let html = '';
    html += '<option value="employee"' + (selected === 'employee' ? ' selected' : '') + '>従業員</option>';
    html += '<option value="manager1"' + (selected === 'manager1' ? ' selected' : '') + '>上司</option>';
    if (selected === 'manager2') {
      html += '<option value="manager2" selected>社長</option>';
    }
    return html;
  }

  function renderAdminColumnTypeOptions(selected) {
    const types = [
      { value: 'text', label: 'テキスト' },
      { value: 'number', label: '数値' }
    ];
    let html = '';
    types.forEach(function(t) {
      html += '<option value="' + t.value + '"' + (selected === t.value ? ' selected' : '') + '>' + esc(t.label) + '</option>';
    });
    return html;
  }

  function renderAdminColumnPreviewInput(col) {
    if (col.inputType === 'number') {
      return '<input type="text" class="eval-column-preview-input eval-column-preview-input--number" placeholder="0" disabled>';
    }
    return '<textarea class="eval-column-preview-input eval-column-preview-textarea" rows="2" placeholder="入力欄" disabled></textarea>';
  }

  function renderAdminCategoryColumnsBuilder(cat) {
    normalizeCategoryColumns(cat);
    const columns = cat.columns || [];
    let html = '<div class="eval-column-builder">';
    html += '<p class="eval-column-builder-hint">項目を縦並びで設定します。「＋ 列を追加」で入力欄を増やせます。</p>';
    html += '<div class="eval-column-builder-layout">';
    html += '<div class="eval-column-builder-preview">';
    html += '<div class="eval-column-builder-preview-title">入力プレビュー</div>';
    if (!columns.length) {
      html += '<div class="eval-column-preview-empty">列がありません</div>';
    } else {
      columns.forEach(function(col) {
        html += '<div class="eval-column-preview-field" data-eval-preview-col="' + esc(col.id) + '">';
        html += '<label class="eval-column-preview-label">' + esc(col.label || '（項目名未入力）') + '</label>';
        html += '<div class="eval-column-preview-meta">' + roleBadge(col.role) +
          '<span class="eval-column-preview-type">' + esc(col.inputType === 'number' ? '数値' : 'テキスト') + '</span></div>';
        html += renderAdminColumnPreviewInput(col);
        html += '</div>';
      });
    }
    html += '</div>';
    html += '<div class="eval-column-builder-editor">';
    html += '<div class="eval-column-builder-editor-title">項目設定</div>';
    if (!columns.length) {
      html += '<div class="eval-column-preview-empty">「＋ 列を追加」から項目を作成してください</div>';
    } else {
      columns.forEach(function(col, index) {
        const prefix = 'schema.cat.' + cat.id + '.columns.' + col.id + '.';
        html += '<div class="eval-column-editor-row" data-eval-column-row="' + esc(col.id) + '">';
        html += '<div class="eval-column-editor-num">' + (index + 1) + '</div>';
        html += '<div class="eval-column-editor-fields">';
        html += '<input type="hidden" data-eval-field="' + esc(prefix + 'id') + '" value="' + esc(col.id) + '">';
        html += '<div class="eval-column-editor-field"><label>項目名</label>';
        html += '<input type="text" class="eval-column-editor-input" data-eval-field="' + esc(prefix + 'label') + '" value="' + esc(col.label || '') + '" placeholder="例：設定項目"></div>';
        html += '<div class="eval-column-editor-field"><label>権限</label>';
        html += '<select class="eval-column-editor-select" data-eval-field="' + esc(prefix + 'role') + '">' +
          renderAdminColumnRoleOptions(col.role) + '</select></div>';
        html += '<div class="eval-column-editor-field"><label>種類</label>';
        html += '<select class="eval-column-editor-select" data-eval-field="' + esc(prefix + 'inputType') + '">' +
          renderAdminColumnTypeOptions(col.inputType || 'text') + '</select></div>';
        html += '</div>';
        html += '<button type="button" class="eval-column-remove-btn" onclick="evalAdminRemoveColumn(\'' + esc(cat.id) + '\',\'' + esc(col.id) + '\')" title="列を削除">×</button>';
        html += '</div>';
      });
    }
    html += '<button type="button" class="btn-outline eval-column-add-btn" onclick="evalAdminAddColumn(\'' + esc(cat.id) + '\')">＋ 列を追加</button>';
    html += '</div></div></div>';
    return html;
  }

  function renderAdminCategoryCard(cat, canRemove) {
    const theme = categoryThemeClass(cat);
    let html = '<div class="eval-category-card ' + theme + '" data-eval-cat-id="' + esc(cat.id) + '">';
    html += '<div class="eval-category-card-head ' + theme + '">';
    html += '<div class="eval-cat-title">' + esc(cat.label || 'カテゴリ') + '</div>';
    if (canRemove) {
      html += '<button type="button" class="btn-outline eval-cat-remove-btn" onclick="evalAdminRemoveCategory(\'' + esc(cat.id) + '\')">削除</button>';
    }
    html += '</div>';
    html += '<div class="eval-category-card-body">';
    html += '<input type="hidden" data-eval-field="schema.cat.' + esc(cat.id) + '.id" value="' + esc(cat.id) + '">';
    html += fieldRow('ジャンル名', inputField('schema.cat.' + cat.id + '.label', cat.label || '', false) );
    html += renderAdminCategoryColumnsBuilder(cat);
    html += '</div></div>';
    return html;
  }

  function renderAdminFormTemplateCard(period) {
    if (!period) return '';
    normalizePeriod(period);
    const categories = getPeriodCategories(period);
    const canRemove = categories.length > 1;
    let html = '<div class="eval-detail-head">';
    html += '<div class="eval-detail-actions">';
    html += '<button type="button" class="btn-outline eval-back-list-btn" data-eval-action="' +
      (adminScreen === 'periods' ? 'back-form' : 'back-detail') + '">戻る</button>';
    html += '<button type="button" class="btn-save" onclick="evalAdminSaveTemplate()">フォームを保存</button>';
    html += '</div></div>';
    html += '<div class="eval-detail-title">フォーム設定</div>';
    html += fieldRow('査定枠名', inputField('period.name', period.name || '', false) +
      '<p class="eval-hint" style="margin:6px 0 0;">例：2026年 昇給査定</p>');
    html += fieldRow('開始日', dateInputField('period.employeeStart', period.employeeStart || '', false));
    html += fieldRow('終了日', dateInputField('period.manager2End', period.manager2End || '', false));
    html += '</div>';
    html += '<div class="eval-form-builder-categories">';
    categories.forEach(function(cat) {
      html += renderAdminCategoryCard(cat, canRemove);
    });
    html += '</div>';
    html += '<div class="eval-form-builder-actions">';
    html += '<button type="button" class="btn-outline" onclick="evalAdminAddCategory()">＋ 評価カテゴリを追加</button>';
    html += '</div>';
    return html;
  }

  function renderAdminAssignmentDetailCard(a, period) {
    if (!a || !period) return '';
    const m1Edit = canEditManager1(a, period);
    let html = '<div class="eval-detail-head">';
    html += '<button type="button" class="btn-outline eval-back-list-btn" data-eval-action="back-detail">戻る</button>';
    if (m1Edit) {
      html += '<div class="eval-detail-actions"><button type="button" class="btn-save" onclick="evalSubmitManager1()">二次評価者へ提出</button></div>';
    }
    html += '</div>';
    html += '<div class="eval-detail-title">' + esc(a.employeeName) + ' — 評価シート</div>';
    html += '<p class="eval-hint" style="margin:0 0 16px;">社員番号 ' + esc(a.empNo || '—') + ' / ' + esc(a.dept) + '</p>';
    html += renderAdminAssignmentSettings(a);
    if (useManager2CombinedLayout('admin', a)) {
      html += renderManager2CombinedSection(a, period, false);
    } else if (useManager1SplitLayout('admin', a)) {
      html += renderManager1SplitLayout(a, period, m1Edit);
    } else {
      html += renderEmployeeSection(a, period, false);
    }
    if (!useManager1SplitLayout('admin', a) && !useManager2CombinedLayout('admin', a) &&
        a.status !== 'not_started' && a.status !== 'employee_input') {
      html += renderManager1Section(a, period, m1Edit);
    }
    return html;
  }

  function renderAdminPeriodListContent() {
    const sorted = periods.slice().sort(function(a, b) {
      return (b.manager2End || '').localeCompare(a.manager2End || '');
    });
    let html = '<div class="eval-panel-head">';
    html += '<div class="panel-title" style="margin:0;">査定枠 履歴一覧</div>';
    html += '<button type="button" class="btn-primary eval-new-btn" onclick="evalAdminCreatePeriod()">＋ 査定枠を作成</button>';
    html += '</div>';
    html += '<div class="eval-table-wrap"><table class="eval-table eval-period-list-table"><thead><tr>';
    html += '<th>査定枠名</th><th>査定枠期間</th><th>対象者</th><th>進捗</th><th>状態</th><th class="eval-col-action">フォーム</th></tr></thead><tbody>';
    if (!sorted.length) {
      html += '<tr><td colspan="6" class="eval-table-empty">査定枠がありません。「＋ 査定枠を作成」から追加してください。</td></tr>';
    }
    sorted.forEach(function(p) {
      const phase = periodPhase(p);
      const prog = periodProgress(p.id);
      const active = p.id === selectedPeriodId ? ' class="active"' : '';
      html += '<tr data-eval-period-row="' + esc(p.id) + '"' + active + '>';
      html += '<td><strong>' + esc(p.name || '（未設定）') + '</strong></td>';
      html += '<td>' + esc(formatPeriodSpan(p)) + '</td>';
      html += '<td>' + prog.total + '名</td>';
      html += '<td>' + prog.completed + '/' + prog.total + '</td>';
      html += '<td><span class="eval-badge ' + periodPhaseBadge(phase) + '">' + esc(periodPhaseLabel(phase)) + '</span></td>';
      html += '<td class="eval-col-action"><button type="button" class="qm-link-btn" data-eval-form-period="' + esc(p.id) + '">フォーム編集</button></td>';
      html += '</tr>';
    });
    html += '</tbody></table></div>';
    html += '<div class="eval-list-foot">全 ' + sorted.length + ' 件</div>';
    return html;
  }

  function renderAdminPeriodDetailListContent() {
    const period = getPeriod(selectedPeriodId);
    if (!period) return renderAdminPeriodListContent();

    const phase = periodPhase(period);
    const prog = periodProgress(period.id);
    const rows = assignments.filter(function(a) { return a.periodId === period.id; });
    let html = renderAdminBreadcrumb([
      { label: '査定枠一覧', action: 'back-periods' },
      { label: period.name }
    ]);
    html += '<div class="eval-panel-head">';
    html += '<div class="panel-title" style="margin:0;">' + esc(formatPeriodName(period)) + '</div>';
    html += '<div class="eval-panel-actions">';
    html += '<button type="button" class="btn-primary eval-new-btn" onclick="evalAdminAssignEmployee()">＋ 対象者を割当</button>';
    html += '<button type="button" class="btn-outline eval-new-btn" onclick="evalAdminImportExcel()">Excel取込</button>';
    html += '</div></div>';
    html += '<div class="eval-period-summary-inline">';
    html += '<span class="eval-badge ' + periodPhaseBadge(phase) + '">' + esc(periodPhaseLabel(phase)) + '</span>';
    html += '<span class="eval-hint">対象者 ' + prog.total + '名 / 進捗 ' + prog.completed + '/' + prog.total + '</span>';
    html += '</div>';
    html += '<p class="eval-list-hint">行をクリックすると評価シートの内容を閲覧できます。</p>';
    html += '<div class="eval-table-wrap">' + renderAdminStatusTable(period.id) + '</div>';
    html += '<div class="eval-list-foot">全 ' + rows.length + ' 件</div>';
    return html;
  }

  function renderAdminDetailContent() {
    const period = getPeriod(selectedPeriodId);
    if (!period) return '';

    if (adminDetail === 'form') {
      const crumbs = [{ label: '査定枠一覧', action: 'back-form' }];
      if (adminScreen === 'period') {
        crumbs.push({ label: period.name, action: 'back-detail' });
      }
      crumbs.push({ label: 'フォーム設定' });
      return renderAdminBreadcrumb(crumbs) + renderAdminFormTemplateCard(period);
    }

    if (adminDetail === 'assignment') {
      const a = getAssignment(selectedAssignmentId);
      if (!a || a.periodId !== period.id) {
        adminDetail = null;
        selectedAssignmentId = null;
        return '';
      }
      return renderAdminBreadcrumb([
        { label: '査定枠一覧', action: 'back-periods' },
        { label: period.name, action: 'back-detail' },
        { label: a.employeeName }
      ]) + renderAdminAssignmentDetailCard(a, period);
    }

    return '';
  }

  function renderAdminPanel() {
    if (adminDetail === 'assignment' && selectedAssignmentId) {
      const period = getPeriod(selectedPeriodId);
      const a = getAssignment(selectedAssignmentId);
      if (!period || !a || a.periodId !== period.id) {
        adminDetail = null;
        selectedAssignmentId = null;
      }
    }
    const listHtml = adminScreen === 'periods'
      ? renderAdminPeriodListContent()
      : renderAdminPeriodDetailListContent();
    return renderEvalLayout(listHtml, renderAdminDetailContent());
  }

  function renderUserListContent() {
    const c = cfg();
    const viewRole = listViewRole();
    ensureUserListPeriodFilter(viewRole);
    const list = sortUserAssignments(filterAssignmentsByPeriod(visibleAssignments(), viewRole));
    if (!list.length) {
      let empty = renderUserListHead(viewRole);
      empty += '<div class="eval-empty">表示できる昇給面談シートがありません。<br><span class="eval-hint">（サンプル：従業員=山田太郎 / 上司1=鈴木部長 / 上司2=佐藤社長）</span></div>';
      return empty;
    }

    const isEmployee = viewRole === 'employee';
    const showPeriodSpan = isEmployee || viewRole === 'manager' || viewRole === 'owner';
    let html = renderUserListHead(viewRole);
    html += '<p class="eval-list-hint">' + esc(userListHint(viewRole)) + '</p>';
    html += '<div class="eval-table-wrap"><table class="eval-table eval-period-list-table"><thead><tr>';
    html += '<th style="width:40px">No</th><th>査定枠名</th>';
    if (showPeriodSpan) html += '<th>査定枠期間</th>';
    if (!isEmployee) html += '<th>氏名</th><th>部署</th>';
    html += '<th>査定枠</th><th>自分の状態</th>';
    html += '</tr></thead><tbody>';

    list.forEach(function(a, i) {
      const period = getPeriod(a.periodId);
      const phase = period ? periodPhase(period) : 'ended';
      const active = a.id === selectedAssignmentId ? ' class="active"' : '';
      html += '<tr data-eval-user-row="' + esc(a.id) + '"' + active + '>';
      html += '<td>' + (i + 1) + '</td>';
      html += '<td><strong>' + esc(period ? formatPeriodName(period) : '—') + '</strong></td>';
      if (showPeriodSpan) {
        html += '<td class="eval-col-period-span">' + esc(period ? formatPeriodSpan(period) : '—') + '</td>';
      }
      if (!isEmployee) {
        html += '<td>' + esc(a.employeeName) + '</td>';
        html += '<td>' + esc(a.dept) + '</td>';
      }
      html += '<td><span class="eval-badge ' + periodPhaseBadge(phase) + '">' + esc(periodPhaseLabel(phase)) + '</span></td>';
      html += '<td><span class="eval-badge ' + userMyStatusBadge(a, viewRole) + '">' + esc(userMyStatusLabel(a, viewRole)) + '</span></td>';
      html += '</tr>';
    });

    html += '</tbody></table></div>';
    html += '<div class="eval-list-foot">全 ' + list.length + ' 件</div>';
    return html;
  }

  function draftSaveKeyForRole(role) {
    if (role === 'employee') return 'employee';
    if (role === 'manager') return 'manager1';
    if (role === 'owner') return 'manager2';
    return '';
  }

  function canDraftSave(a, period, role) {
    if (role === 'employee') return canEditEmployee(a, period);
    if (role === 'manager') return canEditManager1(a, period);
    if (role === 'owner') return canEditManager2(a, period);
    return false;
  }

  function renderUserDetailContent() {
    const c = cfg();
    const viewRole = listViewRole();
    const list = visibleAssignments();
    const a = getAssignment(selectedAssignmentId);
    if (!a || list.every(function(item) { return item.id !== a.id; })) return '';

    const period = getPeriod(a.periodId);
    if (!period) return '<div class="eval-empty">査定枠が見つかりません</div>';

    const empEdit = canEditEmployee(a, period);
    const m1Edit = canEditManager1(a, period);
    const m2Edit = canEditManager2(a, period);
    const canDraft = canDraftSave(a, period, viewRole);
    const draftKey = draftSaveKeyForRole(viewRole);
    const draftSavedAt = a.draftSavedAt && a.draftSavedAt[draftKey];
    const inDraftPreview = evalDraftPreview && canDraft;
    const empEditUi = empEdit && !inDraftPreview;
    const m1EditUi = m1Edit && !inDraftPreview;
    const m2EditUi = m2Edit && !inDraftPreview;
    const formTitle = viewRole === 'employee'
      ? (period.name + ' — 入力')
      : (a.employeeName + ' — ' + period.name);

    let html = '<div class="eval-detail-head">';
    html += '<button type="button" class="btn-outline eval-back-list-btn" data-eval-action="back-user-list">一覧に戻る</button>';
    html += '<div class="eval-detail-actions" id="eval-form-actions">';
    if (canDraft) {
      if (inDraftPreview) {
        html += '<button type="button" class="btn-outline" onclick="evalDraftResume()">編集を続ける</button>';
        html += '<span class="eval-draft-saved-badge">一時保存済</span>';
      } else {
        const savedCls = draftSavedAt ? ' eval-draft-btn--saved' : '';
        html += '<button type="button" class="btn-outline eval-draft-btn' + savedCls + '" onclick="evalDraftSave()">一時保存</button>';
      }
    }
    if (empEditUi) html += '<button type="button" class="btn-save" onclick="evalSubmitEmployee()">上司へ提出</button>';
    if (m1EditUi) html += '<button type="button" class="btn-save" onclick="evalSubmitManager1()">二次評価者へ提出</button>';
    if (m2EditUi) html += '<button type="button" class="btn-save" onclick="evalSubmitManager2()">評価を確定</button>';
    html += '</div></div>';
    html += '<div class="eval-detail-title">' + esc(formTitle) + '</div>';
    if (inDraftPreview) {
      html += '<p class="eval-draft-preview-hint">一時保存しました' +
        (draftSavedAt ? '（' + esc(draftSavedAt) + '）' : '') +
        '。入力内容はセル内のテキスト表示になります（空欄は —）。「編集を続ける」で入力を再開できます。</p>';
    }
    if (viewRole !== 'employee') {
      html += '<p class="eval-hint" style="margin:0 0 16px;">' + esc(a.dept) + ' / 社員番号 ' + esc(a.empNo || '—') +
        ' / <span class="eval-badge ' + userMyStatusBadge(a, viewRole) + '">' + esc(userMyStatusLabel(a, viewRole)) + '</span></p>';
    }

    if (viewRole === 'employee' && !empEdit && (a.status === 'not_started' || a.status === 'employee_input')) {
      html += '<div class="eval-locked-msg">従業員入力期間外のため編集できません。</div>';
    }
    if (viewRole === 'manager' && a.status === 'manager1_review' && !m1Edit) {
      html += '<div class="eval-locked-msg">上司1入力期間外のため編集できません。</div>';
    }
    if (viewRole === 'owner' && a.status === 'manager2_review' && !m2Edit) {
      html += '<div class="eval-locked-msg">上司2入力期間外のため編集できません。</div>';
    }

    if (viewRole === 'employee') {
      if (useManager2CombinedLayout(viewRole, a)) {
        html += renderManager2CombinedSection(a, period, false);
      } else if (showEmployeePart(viewRole, a)) {
        html += renderEmployeeSection(a, period, empEditUi);
      }
    } else if (useManager2CombinedLayout(viewRole, a)) {
      html += renderManager2CombinedSection(a, period, m2EditUi);
    } else if (useManager1SplitLayout(viewRole, a)) {
      html += renderManager1SplitLayout(a, period, m1EditUi);
    } else {
      html += renderEmployeeSection(a, period, false);
    }
    if (showManager1Part(viewRole, a) && !useManager1SplitLayout(viewRole, a) && !useManager2CombinedLayout(viewRole, a) &&
        a.status !== 'employee_input' && a.status !== 'not_started') {
      html += renderManager1Section(a, period, m1EditUi);
    }
    if (showManager2Part(viewRole, a) && !useManager2CombinedLayout(viewRole, a) &&
        (a.status === 'manager2_review' || a.status === 'completed')) {
      html += renderManager2Section(a, period, m2EditUi);
    }
    return html;
  }

  function renderUserPanel() {
    if (userScreen === 'form' && selectedAssignmentId) {
      const list = visibleAssignments();
      const a = getAssignment(selectedAssignmentId);
      if (!a || list.every(function(item) { return item.id !== a.id; })) {
        userScreen = 'list';
        selectedAssignmentId = null;
      }
    }
    return renderEvalLayout(renderUserListContent(), renderUserDetailContent());
  }

  function renderUserForm() {
    return renderUserPanel();
  }

  function renderSalaryPanel() {
    const c = cfg();
    if (evalViewMode === 'manage' && c.role === 'admin') return renderAdminPanel();
    return renderUserForm();
  }

  function renderBonusPanel() {
    if (global.EvaluationBonus && global.EvaluationBonus.renderPanel) {
      return global.EvaluationBonus.renderPanel();
    }
    return '<div class="eval-bonus-placeholder"><div class="eval-bonus-icon">🎁</div><p><strong>賞与タブ</strong></p><p>賞与査定シートを読み込めませんでした。</p></div>';
  }

  function getEvalTabBody() {
    return document.getElementById('eval-tab-body');
  }

  global.getEvalTabBody = getEvalTabBody;

  function getEvalRootId() {
    const c = cfg();
    if (evalViewMode === 'manage' && (c.role === 'admin' || c.role === 'manager' || c.role === 'owner')) {
      return 'sub-evaluationmng';
    }
    return 'sub-evaluation';
  }

  function getEvalRoot() {
    return document.getElementById(getEvalRootId());
  }

  function renderPage() {
    const root = getEvalRoot();
    if (!root) return;
    global.__renderEvalPage = renderPage;
    global.__evalActiveTab = activeTab;
    const c = cfg();
    const showBonusTab = true;
    if (!showBonusTab && activeTab === 'bonus') activeTab = 'salary';
    const bonusTabHtml = '<button type="button" class="eval-tab' + (activeTab === 'bonus' ? ' active' : '') + '" data-eval-tab="bonus">賞与</button>';
    root.innerHTML =
      '<div class="eval-page-wrap">' +
        '<div class="eval-tabs">' +
          '<button type="button" class="eval-tab' + (activeTab === 'salary' ? ' active' : '') + '" data-eval-tab="salary">給与</button>' +
          bonusTabHtml +
        '</div>' +
        '<div class="eval-body" id="eval-tab-body">' +
          (activeTab === 'salary' ? renderSalaryPanel() : renderBonusPanel()) +
        '</div>' +
      '</div>';
    bindEvents(root);
    initEvalGrowTextareas(root);
    if (activeTab === 'bonus' && global.EvaluationBonus && global.EvaluationBonus.bindEvents) {
      global.EvaluationBonus.bindEvents(root);
    }
  }

  function collectFields(prefix) {
    const data = {};
    document.querySelectorAll('[data-eval-field]').forEach(function(el) {
      const name = el.getAttribute('data-eval-field');
      if (!name || name.indexOf(prefix) !== 0) return;
      const path = name.slice(prefix.length);
      const parts = path.split('.');
      let cur = data;
      for (let i = 0; i < parts.length - 1; i++) {
        if (!cur[parts[i]]) cur[parts[i]] = {};
        cur = cur[parts[i]];
      }
      cur[parts[parts.length - 1]] = el.type === 'checkbox' ? el.checked : el.value;
    });
    return data;
  }

  function nowStr() {
    const d = new Date();
    return d.getFullYear() + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0') + ' ' +
      String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function bindEvents(root) {
    root.querySelectorAll('[data-eval-tab]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        activeTab = btn.getAttribute('data-eval-tab');
        if (activeTab === 'bonus' && global.EvaluationBonus && global.EvaluationBonus.resetBonusState) {
          global.EvaluationBonus.resetBonusState();
          global.EvaluationBonus.initBonusPage();
        }
        renderPage();
      });
    });
    root.querySelectorAll('[data-eval-period-row]').forEach(function(tr) {
      tr.addEventListener('click', function(e) {
        if (e.target.closest('[data-eval-form-period]')) return;
        selectedPeriodId = tr.getAttribute('data-eval-period-row');
        adminScreen = 'period';
        adminDetail = null;
        selectedAssignmentId = null;
        renderPage();
      });
    });
    root.querySelectorAll('[data-eval-form-period]').forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        evalAdminOpenForm(btn.getAttribute('data-eval-form-period'));
      });
    });
    root.querySelectorAll('[data-eval-assignment]').forEach(function(tr) {
      tr.addEventListener('click', function() {
        if (cfg().role !== 'admin') return;
        selectedAssignmentId = tr.getAttribute('data-eval-assignment');
        adminDetail = 'assignment';
        renderPage();
      });
    });
    root.querySelectorAll('[data-eval-user-row]').forEach(function(tr) {
      tr.addEventListener('click', function() {
        selectedAssignmentId = tr.getAttribute('data-eval-user-row');
        userScreen = 'form';
        evalDraftPreview = false;
        renderPage();
      });
    });
    const periodFilter = root.querySelector('#eval-user-period-filter');
    if (periodFilter) {
      periodFilter.addEventListener('change', function() {
        userListPeriodFilter = periodFilter.value || latestPeriodIdForUserList();
        userScreen = 'list';
        selectedAssignmentId = null;
        evalDraftPreview = false;
        renderPage();
      });
    }
    root.querySelectorAll('[data-eval-action]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        const action = btn.getAttribute('data-eval-action');
        if (action === 'back-periods') {
          adminScreen = 'periods';
          adminDetail = null;
          selectedAssignmentId = null;
        } else if (action === 'back-detail') {
          adminDetail = null;
          selectedAssignmentId = null;
        } else if (action === 'open-form') {
          adminDetail = 'form';
          selectedAssignmentId = null;
        } else if (action === 'back-form') {
          adminDetail = null;
          selectedAssignmentId = null;
        } else if (action === 'back-user-list') {
          userScreen = 'list';
          selectedAssignmentId = null;
          evalDraftPreview = false;
        }
        renderPage();
      });
    });
  }

  function mergeEmployee(a, collected) {
    const period = getPeriod(a.periodId);
    getPeriodCategories(period).forEach(function(cat) {
      const src = collected[cat.id] || {};
      const catData = normalizeEmployeeCategory(a.employee.categories[cat.id] || {}, cat);
      if (src.rows && typeof src.rows === 'object') {
        const rows = [];
        Object.keys(src.rows).forEach(function(rowId) {
          const rowSrc = src.rows[rowId] || {};
          const row = { id: rowId };
          fieldsForRole('employee', cat).forEach(function(f) {
            row[f.key] = rowSrc[f.key] || '';
          });
          rows.push(row);
        });
        if (rows.length) catData.rows = rows;
      }
      catData.genre = getCategoryGenre(cat, catData);
      a.employee.categories[cat.id] = catData;
    });
  }

  function mergeManager1(a, collected) {
    if (collected.handover != null) a.manager1.handover = collected.handover;
    const period = getPeriod(a.periodId);
    getPeriodCategories(period).forEach(function(cat) {
      a.manager1.categories[cat.id] = mergeRoleCategoryRows(
        a.manager1.categories[cat.id],
        collected[cat.id] || {},
        'manager1',
        cat,
        a.employee.categories[cat.id]
      );
    });
  }

  function mergeManager2(a, collected) {
    const period = getPeriod(a.periodId);
    getPeriodCategories(period).forEach(function(cat) {
      a.manager2.categories[cat.id] = mergeRoleCategoryRows(
        a.manager2.categories[cat.id],
        collected[cat.id] || {},
        'manager2',
        cat,
        a.employee.categories[cat.id]
      );
    });
  }

  function evalSelectAssignment(id) {
    selectedAssignmentId = id;
    renderPage();
  }

  function evalDraftSave() {
    const c = cfg();
    const viewRole = listViewRole();
    const a = getAssignment(selectedAssignmentId);
    if (!a) return;
    const period = getPeriod(a.periodId);
    if (!period || !canDraftSave(a, period, viewRole)) return;
    const key = draftSaveKeyForRole(viewRole);

    if (viewRole === 'employee') {
      mergeEmployee(a, collectFields('emp.'));
      if (a.status === 'not_started') a.status = 'employee_input';
    } else if (viewRole === 'manager') {
      mergeManager1(a, collectFields('m1.'));
    } else if (viewRole === 'owner') {
      mergeManager2(a, collectFields('m2.'));
    } else {
      return;
    }

    ensureAssignmentCategories(a, period);
    if (!a.draftSavedAt) a.draftSavedAt = {};
    a.draftSavedAt[key] = nowStr();
    persist();
    evalDraftPreview = true;
    renderPage();
  }

  function evalDraftResume() {
    evalDraftPreview = false;
    renderPage();
  }

  function evalSubmitEmployee() {
    const a = getAssignment(selectedAssignmentId);
    if (!a) return;
    const collected = collectFields('emp.');
    mergeEmployee(a, collected);
    if (!a.manager1Name) {
      alert('上司が未設定です。人事担当者にお問い合わせください。');
      return;
    }
    if (!a.manager2Name) {
      alert('二次評価者が未設定です。人事担当者にお問い合わせください。');
      return;
    }
    const period = getPeriod(a.periodId);
    syncManagerRowsFromEmployee(a, period, 'manager1');
    a.status = 'manager1_review';
    a.employee.submittedAt = nowStr();
    evalDraftPreview = false;
    persist();
    renderPage();
    alert('上司（' + a.manager1Name + '）へ提出しました。');
  }

  function evalSubmitManager1() {
    const a = getAssignment(selectedAssignmentId);
    if (!a) return;
    mergeManager1(a, collectFields('m1.'));
    const period = getPeriod(a.periodId);
    syncManagerRowsFromEmployee(a, period, 'manager2');
    a.status = 'manager2_review';
    a.manager1.submittedAt = nowStr();
    evalDraftPreview = false;
    persist();
    renderPage();
    alert('二次評価者（' + a.manager2Name + '）へ提出しました。');
  }

  function evalSubmitManager2() {
    const a = getAssignment(selectedAssignmentId);
    if (!a) return;
    mergeManager2(a, collectFields('m2.'));
    a.status = 'completed';
    a.manager2.submittedAt = nowStr();
    evalDraftPreview = false;
    persist();
    renderPage();
    alert('評価を確定しました。人事が全データを確認できます。');
  }

  function evalAdminCreatePeriod() {
    const id = 'p-' + Date.now();
    periods.push({
      id: id,
      name: '',
      employeeStart: '2026-04-01',
      employeeEnd: '2027-03-01',
      manager1Start: '2026-04-01',
      manager1End: '2027-03-01',
      manager2Start: '2026-04-01',
      manager2End: '2027-03-01',
      formSchema: defaultFormSchema()
    });
    selectedPeriodId = id;
    adminScreen = 'periods';
    adminDetail = 'form';
    selectedAssignmentId = null;
    persist();
    renderPage();
  }

  function evalAdminAddCategory() {
    const period = getPeriod(selectedPeriodId);
    if (!period) return;
    normalizePeriod(period);
    const id = 'cat-' + Date.now();
    period.formSchema.categories.push({
      id: id,
      label: '',
      values: { genre: '', settingItem: '' },
      fields: defaultCategoryFields(),
      columns: [{ id: 'col-' + Date.now(), label: '', role: 'employee', inputType: 'text' }]
    });
    persist();
    renderPage();
  }

  function evalAdminAddColumn(catId) {
    const period = getPeriod(selectedPeriodId);
    if (!period) return;
    const cat = getPeriodCategories(period).find(function(c) { return c.id === catId; });
    if (!cat) return;
    normalizeCategoryColumns(cat);
    cat.columns.push({
      id: 'col-' + Date.now(),
      label: '',
      role: 'employee',
      inputType: 'text'
    });
    persist();
    renderPage();
  }

  function evalAdminRemoveColumn(catId, colId) {
    const period = getPeriod(selectedPeriodId);
    if (!period) return;
    const cat = getPeriodCategories(period).find(function(c) { return c.id === catId; });
    if (!cat || !cat.columns) return;
    if (cat.columns.length <= 1) {
      alert('項目は最低1つ必要です。');
      return;
    }
    cat.columns = cat.columns.filter(function(c) { return c.id !== colId; });
    persist();
    renderPage();
  }

  function evalAdminRemoveCategory(catId) {
    const period = getPeriod(selectedPeriodId);
    if (!period || !period.formSchema) return;
    if (period.formSchema.categories.length <= 1) {
      alert('最低1つの評価カテゴリが必要です。');
      return;
    }
    if (!global.confirm('このカテゴリを削除しますか？')) return;
    period.formSchema.categories = period.formSchema.categories.filter(function(c) { return c.id !== catId; });
    assignments.forEach(function(a) {
      if (a.periodId !== period.id) return;
      ['employee', 'manager1', 'manager2'].forEach(function(role) {
        if (a[role] && a[role].categories) delete a[role].categories[catId];
      });
    });
    persist();
    renderPage();
  }

  function evalAdminSaveTemplate() {
    const period = getPeriod(selectedPeriodId);
    if (!period) return;
    const periodFields = collectFields('period.');
    const schemaCollected = collectFields('schema.');
    const name = (periodFields.name || '').trim();
    if (!name) {
      alert('査定枠名を入力してください。');
      return;
    }
    const start = (periodFields.employeeStart || '').trim();
    const end = (periodFields.manager2End || '').trim();
    if (!start) {
      alert('開始日を入力してください。');
      return;
    }
    if (!end) {
      alert('終了日を入力してください。');
      return;
    }
    if (end < start) {
      alert('終了日は開始日以降の日付を入力してください。');
      return;
    }
    period.name = name;
    period.employeeStart = start;
    period.employeeEnd = end;
    period.manager1Start = start;
    period.manager1End = end;
    period.manager2Start = start;
    period.manager2End = end;

    const cats = [];
    const root = getEvalRoot();
    const cards = root ? root.querySelectorAll('.eval-category-card') : [];
    const orderedIds = [];
    cards.forEach(function(card) {
      orderedIds.push(card.getAttribute('data-eval-cat-id'));
    });
    const catData = schemaCollected.cat || {};
    const ids = orderedIds.length ? orderedIds : Object.keys(catData);
    let saveError = '';
    ids.forEach(function(catId) {
      if (saveError || !catId || !catData[catId]) return;
      const src = catData[catId];
      const columns = [];
      const colSrc = src.columns || {};
      const card = root ? root.querySelector('.eval-category-card[data-eval-cat-id="' + catId + '"]') : null;
      const orderedColIds = [];
      if (card) {
        card.querySelectorAll('[data-eval-column-row]').forEach(function(row) {
          orderedColIds.push(row.getAttribute('data-eval-column-row'));
        });
      }
      const colIds = orderedColIds.length ? orderedColIds : Object.keys(colSrc);
      colIds.forEach(function(colId) {
        const c = colSrc[colId];
        if (!c) return;
        const label = (c.label || '').trim();
        if (!label) return;
        columns.push({
          id: c.id || colId,
          label: label,
          role: c.role === 'manager1' ? 'manager1' : (c.role === 'manager2' ? 'manager2' : 'employee'),
          inputType: c.inputType === 'number' ? 'number' : 'text'
        });
      });
      if (!columns.length) {
        saveError = 'カテゴリ「' + ((src.label || '').trim() || 'カテゴリ') + '」に項目を1つ以上設定してください。';
        return;
      }
      const fields = {};
      columns.forEach(function(col) { fields[col.id] = true; });
      cats.push({
        id: src.id || catId,
        label: (src.label || '').trim() || 'カテゴリ',
        values: { genre: src.genre || '', settingItem: '' },
        fields: fields,
        columns: columns
      });
    });
    if (saveError) {
      alert(saveError);
      return;
    }
    if (!cats.length) {
      alert('評価カテゴリを1つ以上設定してください。');
      return;
    }

    period.formSchema = {
      categories: cats,
      handoverEnabled: schemaCollected.handoverEnabled !== false
    };
    period.template = {};
    cats.forEach(function(cat) {
      period.template[cat.id] = {
        genre: cat.values.genre,
        settingItem: cat.values.settingItem
      };
    });

    assignments.forEach(function(a) {
      if (a.periodId !== period.id) return;
      ensureAssignmentCategories(a, period);
      if (a.status !== 'not_started' && a.status !== 'employee_input') return;
      applyTemplateToEmployee(a.employee, period);
    });
    persist();
    renderPage();
    alert('フォーム設定を保存しました。');
  }

  function evalAdminOpenForm(periodId) {
    if (!periodId) return;
    selectedPeriodId = periodId;
    adminDetail = 'form';
    selectedAssignmentId = null;
    renderPage();
  }

  function evalAdminAssignEmployee() {
    const pid = selectedPeriodId || (periods[0] && periods[0].id);
    const period = getPeriod(pid);
    if (!period) {
      alert('先に査定枠を作成するか、査定枠を選択してください。');
      return;
    }
    const assigned = assignments
      .filter(function(a) { return a.periodId === pid; })
      .map(function(a) { return a.employeeName; });
    if (typeof global.openEvalEmployeePicker === 'function') {
      global.openEvalEmployeePicker(pid, assigned);
    } else {
      alert('対象者選択画面を読み込めませんでした。');
    }
  }

  function evalApplyEmployeeAssignments(periodId, names, manager1Name, manager2Name) {
    const period = getPeriod(periodId);
    if (!period || !names || !names.length) return;
    if (!manager1Name) {
      alert('上司1（部署）を選択してください。');
      return;
    }
    if (!manager2Name) {
      alert('上司2（社長）を選択してください。');
      return;
    }
    let added = 0;
    names.forEach(function(name) {
      if (assignments.some(function(a) { return a.periodId === periodId && a.employeeName === name; })) return;
      const empNo = (global.getEvalEmpNoByName && global.getEvalEmpNoByName(name)) || '';
      const dept = (global.getEvalUserDept && global.getEvalUserDept(name)) || '';
      assignments.push({
        id: 'a-' + Date.now() + '-' + added,
        periodId: periodId,
        employeeName: name,
        empNo: empNo,
        dept: dept,
        manager1Name: manager1Name,
        manager2Name: manager2Name,
        status: 'not_started',
        employee: emptyEmployeeData(period),
        manager1: emptyManager1Data(period),
        manager2: emptyManager2Data(period)
      });
      added += 1;
    });
    if (!added) {
      alert('新規に割当できる対象者がいませんでした。');
      return;
    }
    selectedPeriodId = periodId;
    adminScreen = 'period';
    adminDetail = null;
    selectedAssignmentId = null;
    persist();
    renderPage();
    alert(added + '名を割当しました。');
  }

  function evalAdminSetManager1(el) {
    const id = el.getAttribute('data-eval-admin-m1');
    const a = getAssignment(id);
    if (!a) return;
    a.manager1Name = el.value;
    persist();
  }

  function evalAdminSetManager2(el) {
    const id = el.getAttribute('data-eval-admin-m2');
    const a = getAssignment(id);
    if (!a) return;
    a.manager2Name = el.value;
    persist();
  }

  function evalAddEmployeeRow(catId) {
    const a = getAssignment(selectedAssignmentId);
    if (!a) return;
    const period = getPeriod(a.periodId);
    if (!period) return;
    mergeEmployee(a, collectFields('emp.'));
    const cat = getPeriodCategories(period).find(function(c) { return c.id === catId; });
    if (!cat) return;
    const catData = normalizeEmployeeCategory(a.employee.categories[catId] || {}, cat);
    catData.rows.push(emptyEmployeeRow());
    a.employee.categories[catId] = catData;
    if (a.status === 'not_started') a.status = 'employee_input';
    persist();
    renderPage();
  }

  function evalRemoveEmployeeRow(catId, rowId) {
    const a = getAssignment(selectedAssignmentId);
    if (!a) return;
    const period = getPeriod(a.periodId);
    if (!period) return;
    mergeEmployee(a, collectFields('emp.'));
    const cat = getPeriodCategories(period).find(function(c) { return c.id === catId; });
    if (!cat) return;
    const catData = normalizeEmployeeCategory(a.employee.categories[catId] || {}, cat);
    if (catData.rows.length <= 1) {
      alert('最低1行は必要です。');
      return;
    }
    catData.rows = catData.rows.filter(function(r) { return r.id !== rowId; });
    a.employee.categories[catId] = catData;
    persist();
    renderPage();
  }

  function evalAdminImportExcel() {
    alert('Excel取込（デモ）\n\n評価対象者・評価者（上司1/上司2）の紐付けを一括登録する機能です。\nサンプル：実施中1枠 / 履歴1枠');
  }

  function initEvaluationPage(mode) {
    load();
    evalViewMode = mode === 'manage' ? 'manage' : 'personal';
    global.__evalViewMode = evalViewMode;
    if (global.EvaluationBonus && global.EvaluationBonus.initBonusPage) {
      global.EvaluationBonus.initBonusPage();
    }
    if (evalViewMode === 'manage' && cfg().role === 'admin') {
      adminScreen = 'periods';
      adminDetail = null;
      selectedAssignmentId = null;
      if (!selectedPeriodId && periods[0]) selectedPeriodId = periods[0].id;
    } else {
      userScreen = 'list';
      selectedAssignmentId = null;
      evalDraftPreview = false;
      ensureUserListPeriodFilter(listViewRole());
    }
    renderPage();
  }

  global.initEvaluationPage = initEvaluationPage;
  global.getEvalManagerCandidates = function() { return EVAL_MANAGER_CANDIDATES.slice(); };
  global.getEvalOwnerCandidates = function() { return EVAL_OWNER_CANDIDATES.slice(); };
  global.evalSelectAssignment = evalSelectAssignment;
  global.evalDraftSave = evalDraftSave;
  global.evalDraftResume = evalDraftResume;
  global.evalSubmitEmployee = evalSubmitEmployee;
  global.evalSubmitManager1 = evalSubmitManager1;
  global.evalSubmitManager2 = evalSubmitManager2;
  global.evalAdminAddColumn = evalAdminAddColumn;
  global.evalAdminRemoveColumn = evalAdminRemoveColumn;
  global.evalAdminCreatePeriod = evalAdminCreatePeriod;
  global.evalAdminOpenForm = evalAdminOpenForm;
  global.evalAdminAssignEmployee = evalAdminAssignEmployee;
  global.evalApplyEmployeeAssignments = evalApplyEmployeeAssignments;
  global.evalAdminSetManager1 = evalAdminSetManager1;
  global.evalAdminSetManager2 = evalAdminSetManager2;
  global.evalAdminSaveTemplate = evalAdminSaveTemplate;
  global.evalAdminAddCategory = evalAdminAddCategory;
  global.evalAdminRemoveCategory = evalAdminRemoveCategory;
  global.evalAddEmployeeRow = evalAddEmployeeRow;
  global.evalRemoveEmployeeRow = evalRemoveEmployeeRow;
  global.evalAdminImportExcel = evalAdminImportExcel;

})(window);
