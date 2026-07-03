/* 評価システム — 賞与査定シート */
(function(global) {
  'use strict';

  const STORAGE_KEY = 'shinko_eval_bonus_v1';
  const SAMPLE_VER = 7;

  const STATUS_LABELS = {
    not_started: '未',
    manager1_review: '上司1 確認中',
    manager2_review: '上司2 確認中',
    completed: '済'
  };

  const STATUS_BADGE = {
    not_started: 'eval-badge--draft',
    manager1_review: 'eval-badge--manager1',
    manager2_review: 'eval-badge--manager2',
    completed: 'eval-badge--done'
  };

  let periods = [];
  let assignments = [];
  let sampleLoadedVer = 0;
  let selectedPeriodId = null;
  let selectedAssignmentId = null;
  let adminScreen = 'periods';
  let adminDetail = null;
  let userScreen = 'list';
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

  function effectiveUserName() {
    const c = cfg();
    if (isPersonalView() && (c.role === 'admin' || c.role === 'manager')) {
      return currentLoginName();
    }
    if (c.role === 'employee') return currentLoginName();
    return c.userName;
  }

  function listViewRole() {
    const c = cfg();
    if (isPersonalView() && (c.role === 'admin' || c.role === 'manager')) return 'employee';
    return c.role;
  }

  function evalViewMode() {
    return global.__evalViewMode || 'personal';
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

  function nowStr() {
    const d = new Date();
    return d.getFullYear() + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0') + ' ' +
      String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function inRange(date, start, end) {
    if (!start || !end) return true;
    return date >= start && date <= end;
  }

  function defaultBonusSchema() {
    return {
      defaultMaxScore: 5,
      genres: [
        {
          id: 'genre-basic',
          label: '基本設計',
          majors: [
            {
              id: 'major-attendance',
              label: '勤怠',
              minors: [
                {
                  id: 'minor-discipline',
                  label: '規律性',
                  items: [
                    { id: 'item-late', label: '無遅刻', maxScore: 5 },
                    { id: 'item-absent', label: '無欠勤', maxScore: 5 },
                    { id: 'item-morning', label: '朝礼', maxScore: 5 },
                    { id: 'item-report', label: '日報', maxScore: 5 }
                  ]
                }
              ]
            },
            {
              id: 'major-hr-policy',
              label: '人事ポリシー',
              minors: [
                {
                  id: 'minor-positive',
                  label: '積極性',
                  items: [
                    { id: 'item-positive', label: 'ポジティブ', maxScore: 5 },
                    { id: 'item-growth', label: '向上心', maxScore: 5 },
                    { id: 'item-active', label: '積極性', maxScore: 5 },
                    { id: 'item-selfdev', label: '自己啓発', maxScore: 5 }
                  ]
                },
                {
                  id: 'minor-coordination',
                  label: '協調性',
                  items: [
                    { id: 'item-respect', label: '敬意', maxScore: 5 },
                    { id: 'item-smile', label: '笑顔', maxScore: 5 },
                    { id: 'item-comm', label: 'コミュニケーション', maxScore: 5 }
                  ]
                },
                {
                  id: 'minor-flexibility',
                  label: '柔軟性',
                  items: [
                    { id: 'item-flex', label: '柔軟性', maxScore: 5 },
                    { id: 'item-adapt', label: '臨機応変', maxScore: 5 },
                    { id: 'item-social-rule', label: '社会ルール', maxScore: 5 }
                  ]
                }
              ]
            }
          ]
        },
        {
          id: 'genre-result',
          label: '成果設計',
          majors: [
            {
              id: 'major-kpi',
              label: 'KGI・KPI',
              minors: [
                {
                  id: 'minor-sales',
                  label: '営業成績',
                  items: [
                    { id: 'item-sales', label: '売上', maxScore: 5 },
                    { id: 'item-profit', label: '利益率', maxScore: 5 },
                    { id: 'item-labor', label: '人件費率', maxScore: 5 }
                  ]
                },
                {
                  id: 'minor-kpi-result',
                  label: '成果',
                  items: [
                    { id: 'item-op-profit', label: '営業利益', maxScore: 20 }
                  ]
                },
                {
                  id: 'minor-ops',
                  label: '運営管理',
                  items: [
                    { id: 'item-plan-exec', label: '計画・実行', maxScore: 5 },
                    { id: 'item-accuracy', label: '正確性', maxScore: 5 },
                    { id: 'item-find', label: '問題発見', maxScore: 5 },
                    { id: 'item-improve', label: '改善提案', maxScore: 5 },
                    { id: 'item-revenue', label: '収益改善', maxScore: 10 },
                    { id: 'item-loss', label: '損失発生', maxScore: 5 }
                  ]
                },
                {
                  id: 'minor-original',
                  label: 'オリジナル',
                  items: [
                    { id: 'item-creativity', label: '創作性', maxScore: 5 },
                    { id: 'item-planning', label: '企画構想', maxScore: 5 },
                    { id: 'item-challenge', label: '新しいチャレンジ', maxScore: 5 }
                  ]
                }
              ]
            },
            {
              id: 'major-people',
              label: '人員管理',
              minors: [
                {
                  id: 'minor-people-result',
                  label: '成果',
                  items: [
                    { id: 'item-turnover', label: '離職率', maxScore: 5 },
                    { id: 'item-coaching', label: '部下育成', maxScore: 5 },
                    { id: 'item-lead', label: 'リーダーシップ', maxScore: 5 },
                    { id: 'item-engage', label: 'エンゲージメント', maxScore: 5 }
                  ]
                }
              ]
            },
            {
              id: 'major-other',
              label: 'その他',
              minors: [
                {
                  id: 'minor-other',
                  label: 'その他',
                  items: [
                    { id: 'item-event', label: 'イベント', maxScore: 5 },
                    { id: 'item-new-store', label: '新店立上', maxScore: 5 },
                    { id: 'item-exhibition', label: '展示会', maxScore: 5 },
                    { id: 'item-cooperation', label: '協力体制', maxScore: 5 },
                    { id: 'item-bonus-add', label: 'その他 加点', maxScore: 10 }
                  ]
                }
              ]
            }
          ]
        }
      ]
    };
  }

  function flattenBonusRows(period) {
    const rows = [];
    const schema = period && period.formSchema ? period.formSchema : defaultBonusSchema();
    (schema.genres || []).forEach(function(genre) {
      (genre.majors || []).forEach(function(major) {
        (major.minors || []).forEach(function(minor) {
          (minor.items || []).forEach(function(item) {
            rows.push({
              genreId: genre.id,
              genreLabel: genre.label,
              genreCountsTowardTotal: genre.countsTowardTotal !== false,
              majorId: major.id,
              majorLabel: major.label,
              minorId: minor.id,
              minorLabel: minor.label,
              itemId: item.id,
              itemLabel: item.label,
              maxScore: item.maxScore || schema.defaultMaxScore || 5
            });
          });
        });
      });
    });
    return rows;
  }

  function totalMaxScore(period) {
    return flattenBonusRows(period)
      .filter(function(r) { return r.genreCountsTowardTotal; })
      .reduce(function(sum, r) { return sum + (Number(r.maxScore) || 0); }, 0);
  }

  function sumScores(scores, period) {
    const rows = flattenBonusRows(period).filter(function(r) { return r.genreCountsTowardTotal; });
    return rows.reduce(function(sum, r) {
      const v = scores && scores[r.itemId];
      const n = v === '' || v == null ? 0 : Number(v);
      return sum + (isNaN(n) ? 0 : n);
    }, 0);
  }

  function emptyScores(period) {
    const scores = {};
    flattenBonusRows(period).forEach(function(r) { scores[r.itemId] = ''; });
    return scores;
  }

  function emptyManager1Data(period) {
    return { scores: emptyScores(period), handover: '', submittedAt: null };
  }

  function emptyManager2Data(period) {
    return { scores: emptyScores(period), submittedAt: null };
  }

  function getPeriod(id) {
    return periods.find(function(p) { return p.id === id; });
  }

  function getAssignment(id) {
    return assignments.find(function(a) { return a.id === id; });
  }

  function normalizeAssignment(a) {
    const period = getPeriod(a.periodId);
    if (!period) return;
    if (!a.manager1 || typeof a.manager1 !== 'object') a.manager1 = emptyManager1Data(period);
    if (!a.manager2 || typeof a.manager2 !== 'object') a.manager2 = emptyManager2Data(period);
    if (!a.manager1.scores) a.manager1.scores = emptyScores(period);
    if (!a.manager2.scores) a.manager2.scores = emptyScores(period);
    if (!a.manager2Name) a.manager2Name = '佐藤 社長';
  }

  function normalizeAll() {
    periods.forEach(function(p) {
      if (!p.formSchema) p.formSchema = defaultBonusSchema();
    });
    assignments.forEach(normalizeAssignment);
  }

  function cloneSample() {
    const schema = defaultBonusSchema();
    periods = [
      {
        id: 'bonus-2026-summer',
        name: '2026年 夏季賞与査定',
        season: 'summer',
        reviewStart: '2026-01-01',
        reviewEnd: '2026-06-30',
        payoutDate: '2026-07-15',
        manager1Start: '2026-01-01',
        manager1End: '2026-07-31',
        manager2Start: '2026-01-01',
        manager2End: '2026-08-31',
        formSchema: JSON.parse(JSON.stringify(schema))
      },
      {
        id: 'bonus-2025-winter',
        name: '2025年 冬季賞与査定',
        season: 'winter',
        reviewStart: '2025-07-01',
        reviewEnd: '2025-12-31',
        payoutDate: '2025-12-15',
        manager1Start: '2025-07-01',
        manager1End: '2026-01-31',
        manager2Start: '2025-07-01',
        manager2End: '2026-03-31',
        formSchema: JSON.parse(JSON.stringify(schema))
      }
    ];

    const p2026 = periods[0];
    const p2025 = periods[1];

    function filledScores(period, map) {
      const scores = emptyScores(period);
      Object.keys(map).forEach(function(k) { scores[k] = String(map[k]); });
      return scores;
    }

    function demoScoreMap(overrides) {
      const base = {
        'item-late': 5, 'item-absent': 5, 'item-morning': 4, 'item-report': 4,
        'item-positive': 4, 'item-growth': 4, 'item-active': 4, 'item-selfdev': 3, 'item-respect': 4,
        'item-smile': 4, 'item-comm': 4,
        'item-flex': 4, 'item-adapt': 3, 'item-social-rule': 4,
        'item-sales': 4, 'item-profit': 3, 'item-labor': 4, 'item-op-profit': 16,
        'item-plan-exec': 4, 'item-accuracy': 4, 'item-find': 3, 'item-improve': 4, 'item-revenue': 7,
        'item-loss': 4, 'item-creativity': 4, 'item-planning': 3, 'item-challenge': 4,
        'item-turnover': 4, 'item-coaching': 4, 'item-lead': 3, 'item-engage': 4,
        'item-event': 4, 'item-new-store': 3, 'item-exhibition': 4, 'item-cooperation': 4,
        'item-bonus-add': 8
      };
      if (overrides) Object.keys(overrides).forEach(function(k) { base[k] = overrides[k]; });
      return base;
    }

    assignments = [
      {
        id: 'ba-yamada-2026',
        periodId: 'bonus-2026-summer',
        employeeName: '山田 太郎',
        empNo: '1001',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'manager1_review',
        manager1: {
          scores: filledScores(p2026, demoScoreMap({
            'item-morning': 5, 'item-report': 4, 'item-selfdev': 4, 'item-adapt': 4
          })),
          handover: '営業成績は堅調です。最終査定をお待ちください。',
          submittedAt: null
        },
        manager2: emptyManager2Data(p2026)
      },
      {
        id: 'ba-manager-self-2026',
        periodId: 'bonus-2026-summer',
        employeeName: '鈴木 部長',
        empNo: 'M001',
        dept: '営業部',
        manager1Name: '佐藤 社長',
        manager2Name: '佐藤 社長',
        status: 'manager1_review',
        manager1: emptyManager1Data(p2026),
        manager2: emptyManager2Data(p2026),
        _selfDemo: true
      },
      {
        id: 'ba-admin-self-2026',
        periodId: 'bonus-2026-summer',
        employeeName: '人事 Admin',
        empNo: 'A001',
        dept: '人事総務部',
        manager1Name: '佐藤 社長',
        manager2Name: '佐藤 社長',
        status: 'not_started',
        manager1: emptyManager1Data(p2026),
        manager2: emptyManager2Data(p2026),
        _selfDemo: true
      },
      {
        id: 'ba-sato-2026',
        periodId: 'bonus-2026-summer',
        employeeName: '佐藤 花子',
        empNo: '1002',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'not_started',
        manager1: emptyManager1Data(p2026),
        manager2: emptyManager2Data(p2026)
      },
      {
        id: 'ba-takahashi-2026',
        periodId: 'bonus-2026-summer',
        employeeName: '高橋 美咲',
        empNo: '1003',
        dept: '開発部',
        manager1Name: '佐藤 健',
        manager2Name: '佐藤 社長',
        status: 'manager1_review',
        manager1: emptyManager1Data(p2026),
        manager2: emptyManager2Data(p2026)
      },
      {
        id: 'ba-tanaka-2026',
        periodId: 'bonus-2026-summer',
        employeeName: '田中 健一',
        empNo: '1004',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'manager2_review',
        manager1: {
          scores: filledScores(p2026, demoScoreMap()),
          handover: '営業数字は堅調。最終評価点のご確認をお願いします。',
          submittedAt: '2026-07-05 09:30'
        },
        manager2: emptyManager2Data(p2026)
      },
      {
        id: 'ba-yamada-2025',
        periodId: 'bonus-2025-winter',
        employeeName: '山田 太郎',
        empNo: '1001',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'completed',
        manager1: {
          scores: filledScores(p2025, demoScoreMap({
            'item-morning': 4, 'item-report': 5, 'item-selfdev': 4, 'item-op-profit': 18, 'item-revenue': 8
          })),
          handover: '着実な評価です。次期も期待します。',
          submittedAt: '2026-01-15 10:00'
        },
        manager2: {
          scores: filledScores(p2025, demoScoreMap({
            'item-morning': 4, 'item-active': 4, 'item-selfdev': 4, 'item-profit': 3,
            'item-op-profit': 16, 'item-revenue': 7, 'item-bonus-add': 7
          })),
          submittedAt: '2026-02-20 11:00'
        }
      },
      {
        id: 'ba-sato-2025',
        periodId: 'bonus-2025-winter',
        employeeName: '佐藤 花子',
        empNo: '1002',
        dept: '営業部',
        manager1Name: '鈴木 部長',
        manager2Name: '佐藤 社長',
        status: 'completed',
        manager1: {
          scores: filledScores(p2025, demoScoreMap({
            'item-morning': 5, 'item-report': 5, 'item-positive': 5, 'item-growth': 5, 'item-active': 5,
            'item-selfdev': 5, 'item-respect': 5, 'item-smile': 5, 'item-comm': 5, 'item-flex': 5,
            'item-adapt': 5, 'item-social-rule': 5, 'item-sales': 5, 'item-profit': 5, 'item-labor': 5,
            'item-op-profit': 20, 'item-plan-exec': 5, 'item-accuracy': 5, 'item-find': 5, 'item-improve': 5,
            'item-revenue': 10, 'item-loss': 5, 'item-creativity': 5, 'item-planning': 5, 'item-challenge': 5,
            'item-turnover': 5, 'item-coaching': 5, 'item-lead': 5, 'item-engage': 5, 'item-event': 5,
            'item-new-store': 5, 'item-exhibition': 5, 'item-cooperation': 5, 'item-bonus-add': 10
          })),
          handover: '営業成績・勤怠ともに優秀です。',
          submittedAt: '2026-01-18 14:30'
        },
        manager2: {
          scores: filledScores(p2025, demoScoreMap({
            'item-morning': 5, 'item-report': 5, 'item-positive': 5, 'item-growth': 5, 'item-active': 5,
            'item-selfdev': 5, 'item-respect': 5, 'item-smile': 5, 'item-comm': 5, 'item-flex': 5,
            'item-adapt': 5, 'item-social-rule': 5, 'item-sales': 5, 'item-profit': 5, 'item-labor': 5,
            'item-op-profit': 20, 'item-plan-exec': 5, 'item-accuracy': 5, 'item-find': 5, 'item-improve': 5,
            'item-revenue': 10, 'item-loss': 5, 'item-creativity': 5, 'item-planning': 5, 'item-challenge': 5,
            'item-turnover': 5, 'item-coaching': 5, 'item-lead': 5, 'item-engage': 5, 'item-event': 5,
            'item-new-store': 5, 'item-exhibition': 5, 'item-cooperation': 5, 'item-bonus-add': 10
          })),
          submittedAt: '2026-02-25 09:00'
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

  function isManageView() {
    const c = cfg();
    return evalViewMode() === 'manage' && c.role === 'admin';
  }

  function isPersonalView() {
    const c = cfg();
    if (c.role === 'employee') return true;
    return evalViewMode() === 'personal';
  }

  function visibleAssignments() {
    const c = cfg();
    if (c.role === 'employee') {
      return assignments.filter(function(a) { return a.employeeName === effectiveUserName(); });
    }
    if (isManageView()) return assignments.filter(function(a) { return !a._selfDemo; });
    if (isPersonalView() && (c.role === 'admin' || c.role === 'manager')) {
      return assignments.filter(function(a) { return a.employeeName === effectiveUserName(); });
    }
    if (c.role === 'manager') {
      return assignments.filter(function(a) { return a.manager1Name === c.userName; });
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

  function showUserListPeriodFilter() {
    const c = cfg();
    if (isPersonalView() && (c.role === 'admin' || c.role === 'manager')) return false;
    return c.role === 'manager' || c.role === 'owner' || c.role === 'employee';
  }

  function ensureUserListPeriodFilter() {
    if (!showUserListPeriodFilter()) return;
    const opts = periodsForUserListFilter();
    const latest = latestPeriodIdForUserList();
    const valid = opts.some(function(p) { return p.id === userListPeriodFilter; });
    if (!userListPeriodFilter || !valid) userListPeriodFilter = latest;
  }

  function filterAssignmentsByPeriod(list) {
    if (!showUserListPeriodFilter()) return list;
    if (!userListPeriodFilter) return list;
    return list.filter(function(a) { return a.periodId === userListPeriodFilter; });
  }

  function periodPhase(period) {
    const today = todayStr();
    if (period.manager2End && today > period.manager2End) return 'ended';
    if (period.reviewStart && today < period.reviewStart) return 'upcoming';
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

  function formatPeriodSpan(period) {
    if (!period) return '—';
    const start = period.reviewStart || '';
    const end = period.reviewEnd || '';
    if (start && end) return start + ' 〜 ' + end;
    return start || end || '—';
  }

  function seasonNote(period) {
    if (!period) return '';
    if (period.season === 'summer') return '夏季賞与査定（1月〜6月）／7月15日支給';
    if (period.season === 'winter') return '冬季賞与査定（7月〜12月）／12月15日支給';
    return '';
  }

  function userMyStatusLabel(a, role) {
    if (role === 'employee') {
      if (a.status === 'completed') return '済';
      return '未';
    }
    if (role === 'manager') {
      if (a.status === 'manager1_review') return '確認対応';
      if (a.status === 'manager2_review' || a.status === 'completed') return '済';
      return '未';
    }
    if (role === 'owner') {
      if (a.status === 'manager2_review') return '確認対応';
      if (a.status === 'completed') return '済';
      return '未';
    }
    return STATUS_LABELS[a.status] || '—';
  }

  function userMyStatusBadge(a, role) {
    const label = userMyStatusLabel(a, role);
    if (role === 'manager' && label === '確認対応') return 'eval-badge--manager1';
    if (role === 'owner' && label === '確認対応') return 'eval-badge--manager2';
    if (label === '済') return 'eval-badge--done';
    return 'eval-badge--draft';
  }

  function canEditManager1(a, period) {
    const c = cfg();
    if (c.role === 'admin') return false;
    if (c.role !== 'manager' || a.manager1Name !== c.userName) return false;
    if (a.status !== 'manager1_review' && a.status !== 'not_started') return false;
    return inRange(todayStr(), period.manager1Start, period.manager1End);
  }

  function canEditManager2(a, period) {
    const c = cfg();
    if (c.role !== 'owner' || a.manager2Name !== c.userName) return false;
    if (a.status !== 'manager2_review') return false;
    return inRange(todayStr(), period.manager2Start, period.manager2End);
  }

  function formatScoreDisplay(value) {
    if (value === '' || value == null) return '—';
    return esc(String(value));
  }

  function bonusRowspanCounts(period) {
    const flat = flattenBonusRows(period);
    const majorItemCount = {};
    const genreMajorIds = {};
    const minorItemCount = {};
    flat.forEach(function(r) {
      majorItemCount[r.majorId] = (majorItemCount[r.majorId] || 0) + 1;
      if (!genreMajorIds[r.genreId]) genreMajorIds[r.genreId] = [];
      if (genreMajorIds[r.genreId].indexOf(r.majorId) < 0) genreMajorIds[r.genreId].push(r.majorId);
      const sk = r.genreId + '::' + r.majorId + '::' + r.minorId;
      minorItemCount[sk] = (minorItemCount[sk] || 0) + 1;
    });
    const majorSpan = {};
    Object.keys(majorItemCount).forEach(function(mid) {
      majorSpan[mid] = majorItemCount[mid];
    });
    const genreSpan = {};
    Object.keys(genreMajorIds).forEach(function(gid) {
      genreSpan[gid] = genreMajorIds[gid].reduce(function(sum, mid) {
        return sum + (majorSpan[mid] || 0);
      }, 0) + 1;
    });
    return { genreSpan: genreSpan, majorSpan: majorSpan, minorSpan: minorItemCount };
  }

  function computeRowspans(rows, period) {
    const counts = bonusRowspanCounts(period);
    const seen = { genre: {}, major: {}, minor: {} };
    return rows.map(function(r) {
      const mk = r.genreId + '::' + r.majorId;
      const sk = mk + '::' + r.minorId;
      const out = { row: r, genreRowspan: 0, majorRowspan: 0, minorRowspan: 0 };
      if (!seen.genre[r.genreId]) {
        seen.genre[r.genreId] = true;
        out.genreRowspan = counts.genreSpan[r.genreId] || 0;
      }
      if (!seen.major[mk]) {
        seen.major[mk] = true;
        out.majorRowspan = counts.majorSpan[r.majorId] || 0;
      }
      if (!seen.minor[sk]) {
        seen.minor[sk] = true;
        out.minorRowspan = counts.minorSpan[sk] || 0;
      }
      return out;
    });
  }

  function majorSubtotal(period, majorId, scoreMap) {
    return flattenBonusRows(period)
      .filter(function(r) { return r.majorId === majorId; })
      .reduce(function(sum, r) {
        const v = scoreMap && scoreMap[r.itemId];
        const n = v === '' || v == null ? 0 : Number(v);
        return sum + (isNaN(n) ? 0 : n);
      }, 0);
  }

  function majorMaxSubtotal(period, majorId) {
    return flattenBonusRows(period)
      .filter(function(r) { return r.majorId === majorId; })
      .reduce(function(sum, r) { return sum + (Number(r.maxScore) || 0); }, 0);
  }

  function genreSubtotal(period, genreId, scoreMap) {
    return flattenBonusRows(period)
      .filter(function(r) { return r.genreId === genreId; })
      .reduce(function(sum, r) {
        const v = scoreMap && scoreMap[r.itemId];
        const n = v === '' || v == null ? 0 : Number(v);
        return sum + (isNaN(n) ? 0 : n);
      }, 0);
  }

  function genreMaxSubtotal(period, genreId) {
    return flattenBonusRows(period)
      .filter(function(r) { return r.genreId === genreId; })
      .reduce(function(sum, r) { return sum + (Number(r.maxScore) || 0); }, 0);
  }

  function periodProgress(periodId) {
    const rows = assignments.filter(function(a) { return a.periodId === periodId; });
    const completed = rows.filter(function(a) { return a.status === 'completed'; }).length;
    return { total: rows.length, completed: completed };
  }

  function formatPeriodName(period) {
    if (!period || !period.name) return '（未設定）';
    return period.name;
  }

  function renderAdminBreadcrumb(items) {
    let html = '<nav class="eval-breadcrumb">';
    items.forEach(function(item, i) {
      if (i > 0) html += '<span class="eval-breadcrumb-sep">›</span>';
      if (item.action) {
        html += '<button type="button" class="eval-breadcrumb-link" data-bonus-action="' + esc(item.action) + '">' + esc(item.label) + '</button>';
      } else {
        html += '<span class="eval-breadcrumb-current">' + esc(item.label) + '</span>';
      }
    });
    html += '</nav>';
    return html;
  }

  function renderBonusScoreTable(period, a, options) {
    const opts = options || {};
    const templateView = !!opts.templateView;
    const m1Edit = !!opts.m1Edit;
    const m2Edit = !!opts.m2Edit;
    const rows = computeRowspans(flattenBonusRows(period), period);
    const m1 = a.manager1 || emptyManager1Data(period);
    const m2 = a.manager2 || emptyManager2Data(period);
    const renderedGenres = {};

    let html = '<div class="bonus-table-scroll-wrap">';
    html += '<table class="eval-data-table bonus-score-table">';
    html += '<colgroup>';
    html += '<col class="bonus-col-genre"><col class="bonus-col-major"><col class="bonus-col-minor"><col class="bonus-col-item">';
    html += '<col class="bonus-col-max">';
    if (!templateView) html += '<col class="bonus-col-boss">';
    if (!templateView) html += '<col class="bonus-col-final">';
    html += '</colgroup>';
    html += '<thead><tr>';
    html += '<th class="bonus-col-genre">ジャンル</th>';
    html += '<th class="bonus-col-major">大分類</th>';
    html += '<th class="bonus-col-minor">小分類</th>';
    html += '<th class="bonus-col-item">項目</th>';
    html += '<th class="bonus-col-max eval-col-head--score">点数</th>';
    if (!templateView) {
      html += '<th class="bonus-col-boss eval-col-head--score">上司評価点</th>';
      html += '<th class="bonus-col-final eval-col-head--score">最終評価点</th>';
    }
    html += '</tr></thead><tbody>';

    rows.forEach(function(entry) {
      const r = entry.row;
      html += '<tr>';
      if (entry.genreRowspan) {
        html += '<td class="bonus-cell-group bonus-cell-genre" rowspan="' + entry.genreRowspan + '">' + esc(r.genreLabel) + '</td>';
      }
      if (entry.majorRowspan) {
        html += '<td class="bonus-cell-group bonus-cell-major" rowspan="' + entry.majorRowspan + '">' + esc(r.majorLabel) + '</td>';
      }
      if (entry.minorRowspan) {
        const minorLabel = r.minorLabel === '—' || r.minorLabel === '' ? '' : r.minorLabel;
        html += '<td class="bonus-cell-group bonus-cell-minor" rowspan="' + entry.minorRowspan + '">' + esc(minorLabel) + '</td>';
      }
      html += '<td class="bonus-cell-item">' + esc(r.itemLabel) + '</td>';
      html += '<td class="bonus-cell-max eval-cell-score">' + esc(r.maxScore) + '</td>';

      if (!templateView) {
        const bossVal = (m1.scores && m1.scores[r.itemId]) || '';
        if (m1Edit) {
          html += '<td class="bonus-cell-boss"><input type="text" class="eval-cell-input eval-cell-input--score" data-bonus-field="m1.scores.' + esc(r.itemId) + '" value="' + esc(bossVal) + '" placeholder="0"></td>';
        } else {
          html += '<td class="bonus-cell-boss eval-cell-readonly eval-cell-score">' + formatScoreDisplay(bossVal) + '</td>';
        }

        const finalVal = (m2.scores && m2.scores[r.itemId]) || '';
        if (m2Edit) {
          html += '<td class="bonus-cell-final"><input type="text" class="eval-cell-input eval-cell-input--score" data-bonus-field="m2.scores.' + esc(r.itemId) + '" value="' + esc(finalVal) + '" placeholder="0"></td>';
        } else {
          html += '<td class="bonus-cell-final eval-cell-readonly eval-cell-score">' + formatScoreDisplay(finalVal) + '</td>';
        }
      }
      html += '</tr>';

      const nextIdx = rows.indexOf(entry) + 1;
      const nextRow = nextIdx < rows.length ? rows[nextIdx].row : null;
      if (!nextRow || nextRow.genreId !== r.genreId) {
        if (!renderedGenres[r.genreId]) {
          renderedGenres[r.genreId] = true;
          const maxSub = genreMaxSubtotal(period, r.genreId);
          const bossSub = genreSubtotal(period, r.genreId, m1.scores);
          const finalSub = genreSubtotal(period, r.genreId, m2.scores);
          html += '<tr class="bonus-genre-total-row">';
          html += '<td colspan="3" class="bonus-genre-total-label">合計</td>';
          html += '<td class="eval-cell-score"><strong>' + maxSub + '</strong></td>';
          if (!templateView) {
            html += '<td class="eval-cell-score"><strong>' + (bossSub || '—') + '</strong></td>';
            html += '<td class="eval-cell-score"><strong>' + (finalSub || '—') + '</strong></td>';
          }
          html += '</tr>';
        }
      }
    });

    const totalMax = totalMaxScore(period);
    const totalBoss = sumScores(m1.scores, period);
    const totalFinal = sumScores(m2.scores, period);
    html += '<tr class="bonus-total-row">';
    html += '<td colspan="4" class="bonus-total-label">総合計</td>';
    html += '<td class="eval-cell-score"><strong>' + totalMax + '</strong></td>';
    if (!templateView) {
      html += '<td class="eval-cell-score"><strong>' + (totalBoss || '—') + '</strong></td>';
      html += '<td class="eval-cell-score"><strong>' + (totalFinal || '—') + '</strong></td>';
    }
    html += '</tr>';
    html += '</tbody></table></div>';
    return html;
  }

  function renderUserListHead() {
    if (!showUserListPeriodFilter()) return '';
    ensureUserListPeriodFilter();
    const periodOptions = periodsForUserListFilter();
    if (!periodOptions.length) return '';
    let html = '<div class="eval-panel-head eval-panel-head--inline-filter">';
    html += '<div class="eval-panel-head-title-group">';
    html += '<div class="panel-title" style="margin:0;">賞与査定</div>';
    html += '<select id="bonus-user-period-filter" class="eval-period-filter" title="査定枠で絞り込み">';
    periodOptions.forEach(function(p) {
      html += '<option value="' + esc(p.id) + '"' + (userListPeriodFilter === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>';
    });
    html += '</select></div></div>';
    return html;
  }

  function renderUserListContent() {
    const viewRole = listViewRole();
    ensureUserListPeriodFilter();
    const list = filterAssignmentsByPeriod(visibleAssignments()).slice().sort(function(a, b) {
      const pa = getPeriod(a.periodId);
      const pb = getPeriod(b.periodId);
      const da = (pb && pb.manager2End) || '';
      const db = (pa && pa.manager2End) || '';
      if (da !== db) return da.localeCompare(db);
      return (a.empNo || '').localeCompare(b.empNo || '');
    });

    if (!list.length) {
      return renderUserListHead() + '<div class="eval-empty">表示できる賞与査定シートがありません。</div>';
    }

    const isEmployee = viewRole === 'employee';
    let html = renderUserListHead();
    html += '<div class="eval-table-wrap"><table class="eval-table eval-period-list-table"><thead><tr>';
    html += '<th style="width:40px">No</th><th>査定名</th>';
    if (isEmployee) html += '<th>査定期間</th>';
    if (!isEmployee) html += '<th>氏名</th><th>部署</th><th>査定期間</th>';
    html += '<th>査定枠</th>';
    if (isEmployee) html += '<th>状態</th>';
    if (!isEmployee) html += '<th>自分の状態</th>';
    html += '</tr></thead><tbody>';

    list.forEach(function(a, i) {
      const period = getPeriod(a.periodId);
      const phase = period ? periodPhase(period) : 'ended';
      const active = a.id === selectedAssignmentId ? ' class="active"' : '';
      html += '<tr data-bonus-user-row="' + esc(a.id) + '"' + active + '>';
      html += '<td>' + (i + 1) + '</td>';
      html += '<td><strong>' + esc(period ? period.name : '—') + '</strong></td>';
      if (isEmployee) {
        html += '<td class="eval-col-period-span">' + esc(formatPeriodSpan(period)) + '</td>';
      } else {
        html += '<td>' + esc(a.employeeName) + '</td>';
        html += '<td>' + esc(a.dept) + '</td>';
        html += '<td class="eval-col-period-span">' + esc(formatPeriodSpan(period)) + '</td>';
      }
      html += '<td><span class="eval-badge ' + periodPhaseBadge(phase) + '">' + esc(periodPhaseLabel(phase)) + '</span></td>';
      if (isEmployee) {
        html += '<td><span class="eval-badge ' + userMyStatusBadge(a, viewRole) + '">' + esc(userMyStatusLabel(a, viewRole)) + '</span></td>';
      }
      if (!isEmployee) {
        html += '<td><span class="eval-badge ' + userMyStatusBadge(a, viewRole) + '">' + esc(userMyStatusLabel(a, viewRole)) + '</span></td>';
      }
      html += '</tr>';
    });
    html += '</tbody></table></div>';
    html += '<div class="eval-list-foot">全 ' + list.length + ' 件</div>';
    return html;
  }

  function renderDetailActions(a, period) {
    const c = cfg();
    let html = '<div class="eval-detail-actions">';
    if (canEditManager1(a, period)) {
      html += '<button type="button" class="btn-save" onclick="bonusSubmitManager1()">上司2へ提出</button>';
    }
    if (canEditManager2(a, period)) {
      html += '<button type="button" class="btn-save" onclick="bonusSubmitManager2()">査定を確定</button>';
    }
    if (c.role === 'manager' && a.status === 'not_started' && a.manager1Name === c.userName) {
      html += '<button type="button" class="btn-save" onclick="bonusStartReview()">評価を開始</button>';
    }
    html += '</div>';
    return html;
  }

  function renderUserDetailContent() {
    const a = getAssignment(selectedAssignmentId);
    if (!a) return '<div class="eval-empty">左の一覧から選択してください。</div>';
    const period = getPeriod(a.periodId);
    if (!period) return '<div class="eval-empty">査定枠が見つかりません。</div>';

    const c = cfg();
    const role = c.role;
    const m1Edit = canEditManager1(a, period);
    const m2Edit = canEditManager2(a, period);
    const m1 = a.manager1 || emptyManager1Data(period);

    let html = '<div class="eval-detail-head">';
    if (isManageView()) {
      html += '<button type="button" class="btn-outline eval-back-list-btn" data-bonus-action="back-detail">戻る</button>';
    } else {
      html += '<button type="button" class="btn-outline eval-back-list-btn" data-bonus-action="back-user-list">一覧に戻る</button>';
    }
    html += renderDetailActions(a, period);
    html += '</div>';
    html += '<div class="eval-detail-title">' + esc(period.name) + '</div>';
    if (role === 'employee') {
      html += '<p class="eval-hint" style="margin:0 0 16px;">閲覧のみ（編集権限はありません）</p>';
    } else {
      html += '<p class="eval-hint" style="margin:0 0 16px;">' + esc(a.employeeName) + ' / ' + esc(a.dept) +
        ' / 社員番号 ' + esc(a.empNo || '—') +
        ' / <span class="eval-badge ' + userMyStatusBadge(a, role) + '">' + esc(userMyStatusLabel(a, role)) + '</span></p>';
    }

    html += '<div class="bonus-form-section">';
    html += '<div class="bonus-form-inner">';
    html += renderBonusScoreTable(period, a, { m1Edit: m1Edit, m2Edit: m2Edit });

    if (m1Edit || (m1.handover && role !== 'employee') || (a.status !== 'not_started' && a.manager1 && role !== 'employee')) {
      html += '<div class="bonus-handover-section">';
      html += '<label class="eval-field-label">申し送り事項</label>';
      if (m1Edit) {
        html += '<textarea class="eval-cell-input eval-cell-textarea eval-handover-textarea grow-textarea" data-grow-min="72" data-bonus-field="m1.handover" rows="3">' + esc(m1.handover || '') + '</textarea>';
      } else {
        html += '<div class="eval-readonly-block">' + esc(m1.handover || '—') + '</div>';
      }
      html += '</div>';
    }

    html += '</div></div>';

    if (m1.submittedAt) html += '<p class="eval-hint">上司提出日時：' + esc(m1.submittedAt) + '</p>';
    if (a.manager2 && a.manager2.submittedAt) html += '<p class="eval-hint">最終確定日時：' + esc(a.manager2.submittedAt) + '</p>';

    return html;
  }

  function renderAdminPeriodListContent() {
    const sorted = periods.slice().sort(function(a, b) {
      return (b.manager2End || '').localeCompare(a.manager2End || '');
    });
    let html = '<div class="eval-panel-head">';
    html += '<div class="panel-title" style="margin:0;">賞与査定枠 履歴一覧</div>';
    html += '<button type="button" class="btn-primary eval-new-btn" onclick="bonusAdminCreatePeriod()">＋ 査定枠を作成</button>';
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
      html += '<tr data-bonus-period-row="' + esc(p.id) + '"' + active + '>';
      html += '<td><strong>' + esc(p.name || '（未設定）') + '</strong></td>';
      html += '<td>' + esc(formatPeriodSpan(p)) + '</td>';
      html += '<td>' + prog.total + '名</td>';
      html += '<td>' + prog.completed + '/' + prog.total + '</td>';
      html += '<td><span class="eval-badge ' + periodPhaseBadge(phase) + '">' + esc(periodPhaseLabel(phase)) + '</span></td>';
      html += '<td class="eval-col-action"><button type="button" class="qm-link-btn" data-bonus-form-period="' + esc(p.id) + '">フォーム確認</button></td>';
      html += '</tr>';
    });
    html += '</tbody></table></div>';
    html += '<div class="eval-list-foot">全 ' + sorted.length + ' 件</div>';
    return html;
  }

  function renderAdminStatusTable(periodId) {
    const rows = assignments.filter(function(a) { return a.periodId === periodId; }).slice().sort(function(a, b) {
      return (a.employeeName || '').localeCompare(b.employeeName || '', 'ja');
    });
    let html = '<table class="eval-table"><thead><tr>';
    html += '<th style="width:40px">No</th><th style="width:72px">社員番号</th><th>氏名</th><th>部署</th>';
    html += '<th>上司1（部署）</th><th>上司2（社長）</th><th>ステータス</th></tr></thead><tbody>';
    if (!rows.length) {
      html += '<tr><td colspan="7" class="eval-table-empty">対象者がいません。「＋ 対象者を割当」から追加してください。</td></tr>';
    } else {
      rows.forEach(function(a, i) {
        const active = a.id === selectedAssignmentId ? ' class="active"' : '';
        html += '<tr data-bonus-assignment="' + esc(a.id) + '"' + active + '>';
        html += '<td>' + (i + 1) + '</td>';
        html += '<td>' + esc(a.empNo || '—') + '</td>';
        html += '<td><strong>' + esc(a.employeeName) + '</strong></td>';
        html += '<td>' + esc(a.dept) + '</td>';
        html += '<td>' + esc(a.manager1Name || '—') + '</td>';
        html += '<td>' + esc(a.manager2Name || '—') + '</td>';
        html += '<td><span class="eval-badge ' + (STATUS_BADGE[a.status] || '') + '">' + esc(STATUS_LABELS[a.status] || '—') + '</span></td>';
        html += '</tr>';
      });
    }
    html += '</tbody></table>';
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
    html += '<button type="button" class="btn-primary eval-new-btn" onclick="bonusAdminAssignEmployee()">＋ 対象者を割当</button>';
    html += '<button type="button" class="btn-outline eval-new-btn" data-bonus-form-period="' + esc(period.id) + '">フォーム確認</button>';
    html += '</div></div>';
    html += '<div class="eval-period-summary-inline">';
    html += '<span class="eval-badge ' + periodPhaseBadge(phase) + '">' + esc(periodPhaseLabel(phase)) + '</span>';
    html += '<span class="eval-hint">' + esc(seasonNote(period)) + '／支給日 ' + esc(period.payoutDate || '—') + '</span>';
    html += '<span class="eval-hint">対象者 ' + prog.total + '名 / 進捗 ' + prog.completed + '/' + prog.total + '</span>';
    html += '</div>';
    html += '<p class="eval-list-hint">行をクリックすると査定シートの内容を閲覧できます。（従業員の入力は不要・上司1・上司2が評価します）</p>';
    html += '<div class="eval-table-wrap">' + renderAdminStatusTable(period.id) + '</div>';
    html += '<div class="eval-list-foot">全 ' + rows.length + ' 件</div>';
    return html;
  }

  function renderAdminFormTemplateCard(period) {
    const demoAssignment = {
      status: 'not_started',
      manager1: emptyManager1Data(period),
      manager2: emptyManager2Data(period)
    };
    const crumbs = [{ label: '査定枠一覧', action: 'back-form' }];
    if (adminScreen === 'period') {
      crumbs.push({ label: period.name, action: 'back-detail' });
    }
    crumbs.push({ label: 'フォーム設定' });
    let html = renderAdminBreadcrumb(crumbs);
    html += '<div class="eval-detail-head">';
    html += '<button type="button" class="btn-outline eval-back-list-btn" data-bonus-action="' +
      (adminScreen === 'periods' ? 'back-form' : 'back-detail') + '">戻る</button>';
    html += '</div>';
    html += '<p class="eval-hint">従業員は入力不要です。上司1（部署）が一次評価、上司2（社長）が最終評価を行います。</p>';
    html += '<div class="bonus-form-section"><div class="bonus-form-inner">';
    html += renderBonusScoreTable(period, demoAssignment, { templateView: true });
    html += '</div></div>';
    return html;
  }

  function renderAdminAssignmentDetailCard(a, period) {
    let html = renderAdminBreadcrumb([
      { label: '査定枠一覧', action: 'back-periods' },
      { label: period.name, action: 'back-detail' },
      { label: a.employeeName }
    ]);
    html += '<div class="eval-detail-head">';
    html += '<button type="button" class="btn-outline eval-back-list-btn" data-bonus-action="back-detail">戻る</button>';
    html += '</div>';
    html += '<div class="eval-detail-title">' + esc(a.employeeName) + ' — ' + esc(period.name) + '</div>';
    html += '<p class="eval-hint">' + esc(a.dept) + ' / 社員番号 ' + esc(a.empNo || '—') +
      ' / 上司1 ' + esc(a.manager1Name || '—') + ' / 上司2 ' + esc(a.manager2Name || '—') +
      ' / <span class="eval-badge ' + (STATUS_BADGE[a.status] || '') + '">' + esc(STATUS_LABELS[a.status] || '—') + '</span></p>';
    html += '<div class="bonus-form-section"><div class="bonus-form-inner">';
    html += renderBonusScoreTable(period, a, { m1Edit: false, m2Edit: false });
    const m1 = a.manager1 || emptyManager1Data(period);
    if (m1.handover) {
      html += '<div class="bonus-handover-section">';
      html += '<label class="eval-field-label">申し送り事項</label>';
      html += '<div class="eval-readonly-block">' + esc(m1.handover) + '</div>';
      html += '</div>';
    }
    html += '</div></div>';
    if (m1.submittedAt) html += '<p class="eval-hint">上司提出日時：' + esc(m1.submittedAt) + '</p>';
    if (a.manager2 && a.manager2.submittedAt) html += '<p class="eval-hint">最終確定日時：' + esc(a.manager2.submittedAt) + '</p>';
    return html;
  }

  function renderAdminDetailContent() {
    const period = getPeriod(selectedPeriodId);
    if (!period) return '';

    if (adminDetail === 'form') {
      return renderAdminFormTemplateCard(period);
    }

    if (adminDetail === 'assignment' && selectedAssignmentId) {
      const a = getAssignment(selectedAssignmentId);
      if (!a || a.periodId !== period.id) {
        adminDetail = null;
        selectedAssignmentId = null;
        return '';
      }
      return renderAdminAssignmentDetailCard(a, period);
    }

    return '';
  }

  function renderLayout(listHtml, detailHtml) {
    const detailView = isDetailView();
    return '<div class="eval-layout' + (detailView ? ' eval-layout--detail-view' : '') + '">' +
      '<div class="eval-list-panel">' + listHtml + '</div>' +
      '<div class="eval-detail-panel">' + detailHtml + '</div></div>';
  }

  function isDetailView() {
    if (isManageView()) {
      return adminDetail === 'form' || (adminScreen === 'period' && adminDetail === 'assignment');
    }
    return userScreen === 'form' && !!selectedAssignmentId;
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
    const detailHtml = renderAdminDetailContent();
    if (!detailHtml && adminScreen === 'periods' && !selectedPeriodId) {
      return renderLayout(listHtml, '<div class="eval-empty">査定枠を選択するか、フォームを確認してください。</div>');
    }
    if (!detailHtml) {
      return renderLayout(listHtml, '<div class="eval-empty">左の一覧から査定枠・対象者を選択してください。</div>');
    }
    return renderLayout(listHtml, detailHtml);
  }

  function renderUserPanel() {
    if (userScreen === 'form' && selectedAssignmentId) {
      return renderLayout(renderUserListContent(), renderUserDetailContent());
    }
    return renderLayout(renderUserListContent(), '<div class="eval-empty">左の一覧から賞与査定シートを選択してください。</div>');
  }

  function renderPanel() {
    load();
    if (isManageView()) return renderAdminPanel();
    return renderUserPanel();
  }

  function collectBonusFields() {
    const data = { m1: { scores: {} }, m2: { scores: {} } };
    document.querySelectorAll('[data-bonus-field]').forEach(function(el) {
      const name = el.getAttribute('data-bonus-field');
      if (!name) return;
      const parts = name.split('.');
      if (parts[0] === 'm1' && parts[1] === 'scores') data.m1.scores[parts[2]] = el.value;
      else if (parts[0] === 'm2' && parts[1] === 'scores') data.m2.scores[parts[2]] = el.value;
      else if (parts[0] === 'm1' && parts[1] === 'handover') data.m1.handover = el.value;
    });
    return data;
  }

  function mergeCollected(a, collected, period) {
    if (!a.manager1) a.manager1 = emptyManager1Data(period);
    if (!a.manager2) a.manager2 = emptyManager2Data(period);
    if (collected.m1) {
      if (collected.m1.handover != null) a.manager1.handover = collected.m1.handover;
      if (collected.m1.scores) {
        Object.keys(collected.m1.scores).forEach(function(k) {
          a.manager1.scores[k] = collected.m1.scores[k];
        });
      }
    }
    if (collected.m2 && collected.m2.scores) {
      Object.keys(collected.m2.scores).forEach(function(k) {
        a.manager2.scores[k] = collected.m2.scores[k];
      });
    }
  }

  function bonusStartReview() {
    const a = getAssignment(selectedAssignmentId);
    if (!a) return;
    a.status = 'manager1_review';
    persist();
    renderBonusPage();
  }

  function bonusSubmitManager1() {
    const a = getAssignment(selectedAssignmentId);
    if (!a) return;
    const period = getPeriod(a.periodId);
    mergeCollected(a, collectBonusFields(), period);
    a.status = 'manager2_review';
    a.manager1.submittedAt = nowStr();
    persist();
    renderBonusPage();
    alert('上司②（' + a.manager2Name + '）へ提出しました。');
  }

  function bonusSubmitManager2() {
    const a = getAssignment(selectedAssignmentId);
    if (!a) return;
    const period = getPeriod(a.periodId);
    mergeCollected(a, collectBonusFields(), period);
    a.status = 'completed';
    a.manager2.submittedAt = nowStr();
    persist();
    renderBonusPage();
    alert('賞与査定を確定しました。');
  }

  function bonusAdminCreatePeriod() {
    const year = new Date().getFullYear();
    const isSummer = new Date().getMonth() < 6;
    const id = 'bonus-' + year + '-' + (isSummer ? 'summer' : 'winter');
    if (periods.some(function(p) { return p.id === id; })) {
      alert('同名の査定枠が既にあります。');
      return;
    }
    const season = isSummer ? 'summer' : 'winter';
    periods.unshift({
      id: id,
      name: year + '年 ' + (isSummer ? '夏期賞与' : '冬期賞与'),
      season: season,
      reviewStart: year + (isSummer ? '-01-01' : '-07-01'),
      reviewEnd: year + (isSummer ? '-06-30' : '-12-31'),
      payoutDate: isSummer ? year + '-07-15' : year + '-12-15',
      manager1Start: year + (isSummer ? '-01-01' : '-07-01'),
      manager1End: year + (isSummer ? '-07-31' : '-01-31'),
      manager2Start: year + (isSummer ? '-01-01' : '-07-01'),
      manager2End: year + (isSummer ? '-08-31' : '-02-28'),
      formSchema: defaultBonusSchema()
    });
    selectedPeriodId = id;
    adminScreen = 'period';
    adminDetail = null;
    persist();
    renderBonusPage();
  }

  function bonusAdminOpenForm(periodId) {
    if (!periodId) return;
    selectedPeriodId = periodId;
    adminDetail = 'form';
    selectedAssignmentId = null;
    renderBonusPage();
  }

  function bonusAdminAssignEmployee() {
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

  function bonusApplyEmployeeAssignments(periodId, names, manager1Name, manager2Name) {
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
        id: 'ba-' + Date.now() + '-' + added,
        periodId: periodId,
        employeeName: name,
        empNo: empNo,
        dept: dept,
        manager1Name: manager1Name,
        manager2Name: manager2Name,
        status: 'not_started',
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
    renderBonusPage();
    alert(added + '名を割当しました。');
  }

  function bindEvents(root) {
    root.querySelectorAll('[data-bonus-user-row]').forEach(function(tr) {
      tr.addEventListener('click', function() {
        selectedAssignmentId = tr.getAttribute('data-bonus-user-row');
        userScreen = 'form';
        renderBonusPage();
      });
    });
    root.querySelectorAll('[data-bonus-period-row]').forEach(function(tr) {
      tr.addEventListener('click', function(e) {
        if (e.target.closest('[data-bonus-form-period]')) return;
        selectedPeriodId = tr.getAttribute('data-bonus-period-row');
        adminScreen = 'period';
        adminDetail = null;
        selectedAssignmentId = null;
        renderBonusPage();
      });
    });
    root.querySelectorAll('[data-bonus-form-period]').forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        bonusAdminOpenForm(btn.getAttribute('data-bonus-form-period'));
      });
    });
    root.querySelectorAll('[data-bonus-assignment]').forEach(function(tr) {
      tr.addEventListener('click', function() {
        selectedAssignmentId = tr.getAttribute('data-bonus-assignment');
        adminDetail = 'assignment';
        renderBonusPage();
      });
    });
    root.querySelectorAll('[data-bonus-action]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        const action = btn.getAttribute('data-bonus-action');
        if (action === 'back-user-list') {
          userScreen = 'list';
          selectedAssignmentId = null;
        } else if (action === 'back-periods') {
          adminScreen = 'periods';
          adminDetail = null;
          selectedPeriodId = null;
          selectedAssignmentId = null;
        } else if (action === 'back-detail') {
          adminDetail = null;
          selectedAssignmentId = null;
        } else if (action === 'back-form') {
          adminDetail = null;
          selectedAssignmentId = null;
        }
        renderBonusPage();
      });
    });
    const periodFilter = root.querySelector('#bonus-user-period-filter');
    if (periodFilter) {
      periodFilter.addEventListener('change', function() {
        userListPeriodFilter = periodFilter.value || latestPeriodIdForUserList();
        userScreen = 'list';
        selectedAssignmentId = null;
        renderBonusPage();
      });
    }
  }

  function renderBonusPage() {
    if (global.__renderEvalPage) {
      global.__renderEvalPage();
      return;
    }
    const root = global.getEvalTabBody ? global.getEvalTabBody() : null;
    if (!root) return;
    root.innerHTML = renderPanel();
    bindEvents(root);
    if (global.initEvalGrowTextareas) global.initEvalGrowTextareas(root);
  }

  function initBonusPage() {
    load();
    const c = cfg();
    if (isManageView()) {
      adminScreen = 'periods';
      adminDetail = null;
      selectedAssignmentId = null;
      if (!selectedPeriodId && periods[0]) selectedPeriodId = periods[0].id;
    } else {
      userScreen = 'list';
      selectedAssignmentId = null;
      if (c.role === 'manager' || c.role === 'owner') ensureUserListPeriodFilter();
    }
  }

  function resetBonusState() {
    userScreen = 'list';
    selectedAssignmentId = null;
    adminScreen = 'periods';
    adminDetail = null;
  }

  global.EvaluationBonus = {
    renderPanel: renderPanel,
    renderBonusPage: renderBonusPage,
    bindEvents: bindEvents,
    initBonusPage: initBonusPage,
    resetBonusState: resetBonusState
  };
  global.bonusSubmitManager1 = bonusSubmitManager1;
  global.bonusSubmitManager2 = bonusSubmitManager2;
  global.bonusStartReview = bonusStartReview;
  global.bonusAdminCreatePeriod = bonusAdminCreatePeriod;
  global.bonusAdminOpenForm = bonusAdminOpenForm;
  global.bonusAdminAssignEmployee = bonusAdminAssignEmployee;
  global.bonusApplyEmployeeAssignments = bonusApplyEmployeeAssignments;

})(window);
