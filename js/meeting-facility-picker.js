/* 会議議事録 / 1on1 — 利用設備選択 + スケジュール・設備予約連携 */
(function(global) {
  'use strict';

  const DEFAULT_FACILITIES = [
    { id: 'moroh', name: 'モロヘイヤ', sub: '大会議室', floor: '3F' },
    { id: 'cabbage', name: 'キャベツ', sub: '中会議室', floor: '2F' },
    { id: 'pumpkin', name: 'パンプキン', sub: '小会議室', floor: '2F' },
    { id: 'kiwi', name: 'キウイ', sub: 'ショールーム', floor: '1F' }
  ];

  const selections = {};

  function escHtml(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getFacilities() {
    if (global.ShinkoFacilityMaster && typeof global.ShinkoFacilityMaster.getFacilities === 'function') {
      const list = global.ShinkoFacilityMaster.getFacilities();
      if (list && list.length) return list;
    }
    return DEFAULT_FACILITIES.slice();
  }

  function facilityDisplayName(f) {
    if (!f) return '';
    return [f.name, f.sub, f.floor].filter(Boolean).join(' · ');
  }

  function ensureStyles() {
    if (document.getElementById('mtg-facility-picker-styles')) return;
    const style = document.createElement('style');
    style.id = 'mtg-facility-picker-styles';
    style.textContent =
      '.qm-facility-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}' +
      '.qm-facility-btn{padding:8px 16px;font-size:13px;border:1.5px solid #d1d5db;border-radius:8px;background:#fff;color:#374151;font-weight:600;cursor:pointer;font-family:inherit;box-shadow:0 1px 2px rgba(0,0,0,0.05);white-space:nowrap}' +
      '.qm-facility-btn:hover{border-color:#93c5fd;background:#eff6ff;color:#1d4ed8}' +
      '.qm-facility-btn.has-selection{border-color:#45B035;background:#f0fdf4;color:#166534}' +
      '.qm-facility-btn.has-selection:hover{border-color:#3a9a2c;background:#dcfce7;color:#14532d}' +
      '.qm-facility-selected{font-size:13px;font-weight:600;color:#1a2a6c;flex:1;min-width:120px;line-height:1.4}' +
      '.qm-facility-selected.is-empty{color:#9ca3af;font-weight:400}' +
      '.mtg-facility-modal{position:fixed;inset:0;z-index:1250;display:flex;align-items:center;justify-content:center;padding:16px}' +
      '.mtg-facility-modal-backdrop{position:absolute;inset:0;background:rgba(0,0,0,0.45)}' +
      '.mtg-facility-modal-card{position:relative;background:#fff;border-radius:12px;width:min(480px,100%);max-height:calc(100% - 32px);display:flex;flex-direction:column;box-shadow:0 20px 50px rgba(0,0,0,0.22);overflow:hidden}' +
      '.mtg-facility-modal-head{padding:14px 18px;border-bottom:1px solid #e5e7eb;font-weight:700;color:#1a2a6c;flex-shrink:0}' +
      '.mtg-facility-modal-note{padding:10px 18px 0;font-size:12px;color:#6b7280;line-height:1.5;margin:0}' +
      '.mtg-facility-modal-body{padding:12px 18px;overflow-y:auto;flex:1;min-height:0}' +
      '.mtg-facility-option{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border:1.5px solid #e5e7eb;border-radius:10px;margin-bottom:8px;cursor:pointer;background:#fff;font-size:13px}' +
      '.mtg-facility-option:hover{border-color:#45B035;background:#f0fdf4}' +
      '.mtg-facility-option-name{font-weight:600;color:#1a2a6c}' +
      '.mtg-facility-option-sub{font-size:11.5px;color:#6b7280;margin-top:2px}' +
      '.mtg-facility-modal-foot{display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid #e5e7eb;background:#f9fafb;flex-shrink:0}' +
      '.mtg-facility-modal-foot .btn-outline,.mtg-facility-modal-foot .btn-save{padding:8px 16px;font-size:13px;border-radius:8px;cursor:pointer;font-family:inherit}' +
      '.mtg-facility-modal-foot .btn-outline{background:#fff;border:1px solid #d1d5db;color:#374151}' +
      '.mtg-facility-modal-foot .btn-save{background:#45B035;color:#fff;border:none;font-weight:600}';
    document.head.appendChild(style);
  }

  function ensureModal() {
    if (document.getElementById('mtg-facility-modal')) return;
    const el = document.createElement('div');
    el.id = 'mtg-facility-modal';
    el.className = 'mtg-facility-modal';
    el.style.display = 'none';
    el.innerHTML =
      '<div class="mtg-facility-modal-backdrop" data-mtg-fac-close></div>' +
      '<div class="mtg-facility-modal-card" role="dialog" aria-modal="true">' +
        '<div class="mtg-facility-modal-head">利用設備を選択</div>' +
        '<p class="mtg-facility-modal-note" id="mtg-facility-modal-note"></p>' +
        '<div class="mtg-facility-modal-body" id="mtg-facility-modal-list"></div>' +
        '<div class="mtg-facility-modal-foot">' +
          '<button type="button" class="btn-outline" data-mtg-fac-close>キャンセル</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    el.querySelectorAll('[data-mtg-fac-close]').forEach(node => {
      node.addEventListener('click', closeModal);
    });
  }

  let pendingContext = null;
  let pendingOnSelect = null;

  function closeModal() {
    const modal = document.getElementById('mtg-facility-modal');
    if (modal) modal.style.display = 'none';
    pendingContext = null;
    pendingOnSelect = null;
  }

  function openModal(context, getDateTime, onSelect) {
    ensureModal();
    pendingContext = context;
    pendingOnSelect = onSelect;
    const dt = getDateTime ? getDateTime() : {};
    const note = document.getElementById('mtg-facility-modal-note');
    if (note) {
      const datePart = dt.date ? dt.date.replace(/-/g, '/') : '（日付未設定）';
      const timePart = (dt.start && dt.end) ? (dt.start + ' - ' + dt.end) : '';
      note.textContent = '予定日時: ' + datePart + (timePart ? ' ' + timePart : '') + ' — 利用する設備を選んでください。';
    }
    const list = document.getElementById('mtg-facility-modal-list');
    const facilities = getFacilities();
    if (list) {
      list.innerHTML = facilities.map(f => {
        const label = facilityDisplayName(f);
        return '<button type="button" class="mtg-facility-option" data-fac-id="' + escHtml(f.id) + '">' +
          '<div><div class="mtg-facility-option-name">' + escHtml(f.name) + '</div>' +
          (f.sub || f.floor ? '<div class="mtg-facility-option-sub">' + escHtml([f.sub, f.floor].filter(Boolean).join(' · ')) + '</div>' : '') +
          '</div><span>選択</span></button>';
      }).join('');
      list.querySelectorAll('[data-fac-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const fac = facilities.find(x => x.id === btn.getAttribute('data-fac-id'));
          if (!fac) return;
          const sel = {
            facilityId: fac.id,
            facilityName: fac.name,
            displayName: facilityDisplayName(fac),
            date: dt.date || '',
            start: dt.start || '',
            end: dt.end || ''
          };
          if (pendingOnSelect) pendingOnSelect(sel);
          closeModal();
        });
      });
    }
    document.getElementById('mtg-facility-modal').style.display = 'flex';
  }

  function updateLabel(labelId, sel) {
    const el = document.getElementById(labelId);
    if (!el) return;
    el.textContent = sel && sel.displayName ? sel.displayName : '—';
    el.classList.toggle('is-empty', !(sel && sel.displayName));
  }

  function updateBtn(btnId, sel) {
    const btn = document.getElementById(btnId);
    if (btn) btn.classList.toggle('has-selection', !!(sel && sel.facilityId));
  }

  function bindContext(cfg) {
    const btn = document.getElementById(cfg.btnId);
    if (!btn || btn.dataset.mtgFacBound === '1') return;
    btn.dataset.mtgFacBound = '1';
    btn.addEventListener('click', () => {
      openModal(cfg.context, cfg.getDateTime, sel => {
        selections[cfg.context] = sel;
        updateLabel(cfg.labelId, sel);
        updateBtn(cfg.btnId, sel);
        if (cfg.placeInputId) {
          const placeEl = document.getElementById(cfg.placeInputId);
          if (placeEl) placeEl.value = sel.displayName;
        }
      });
    });
  }

  function initAll() {
    ensureStyles();
    ensureModal();
    bindContext({
      context: 'meeting',
      btnId: 'mtg-facility-btn',
      labelId: 'mtg-facility-label',
      getDateTime: () => ({
        date: (document.getElementById('mtg-d-start') || {}).value,
        start: (document.getElementById('mtg-t-start') || {}).value,
        end: (document.getElementById('mtg-t-end') || {}).value
      })
    });
    bindContext({
      context: 'oon-create',
      btnId: 'oon-create-facility-btn',
      labelId: 'oon-create-facility-label',
      placeInputId: 'oon-create-place',
      getDateTime: () => ({
        date: (document.getElementById('oon-create-date') || {}).value,
        start: (document.getElementById('oon-create-t-start') || {}).value,
        end: (document.getElementById('oon-create-t-end') || {}).value
      })
    });
  }

  function getSelection(context) {
    return selections[context] || null;
  }

  function setSelection(context, data) {
    if (!data || !data.facilityId) {
      clearSelection(context);
      return;
    }
    selections[context] = {
      facilityId: data.facilityId,
      facilityName: data.facilityName || data.displayName || '',
      displayName: data.displayName || data.place || data.facilityName || '',
      date: data.date || '',
      start: data.start || '',
      end: data.end || ''
    };
    const map = {
      meeting: { btn: 'mtg-facility-btn', label: 'mtg-facility-label' },
      'oon-create': { btn: 'oon-create-facility-btn', label: 'oon-create-facility-label' }
    };
    const m = map[context];
    if (m) {
      updateLabel(m.label, selections[context]);
      updateBtn(m.btn, selections[context]);
    }
  }

  function clearSelection(context) {
    delete selections[context];
    const map = {
      meeting: { btn: 'mtg-facility-btn', label: 'mtg-facility-label' },
      'oon-create': { btn: 'oon-create-facility-btn', label: 'oon-create-facility-label' }
    };
    const m = map[context];
    if (m) {
      updateLabel(m.label, null);
      updateBtn(m.btn, null);
    }
    if (context === 'oon-create') {
      const placeEl = document.getElementById('oon-create-place');
      if (placeEl) placeEl.value = '';
    }
  }

  function syncToSchedule(opts) {
    if (!opts || !opts.date || !opts.start || !opts.end) return;
    if (global.QmScheduleBridge && typeof global.QmScheduleBridge.addFromMeeting === 'function') {
      global.QmScheduleBridge.addFromMeeting(opts);
    }
  }

  function applyPlaceToRecord(record, context) {
    const sel = getSelection(context);
    if (sel) {
      record.place = sel.displayName;
      record.facilityId = sel.facilityId;
    } else if (context === 'oon-create') {
      const placeEl = document.getElementById('oon-create-place');
      record.place = placeEl ? placeEl.value.trim() : '';
      record.facilityId = null;
    } else {
      record.place = '';
      record.facilityId = null;
    }
    return record;
  }

  global.MeetingFacilityPicker = {
    init: initAll,
    getSelection: getSelection,
    setSelection: setSelection,
    clearSelection: clearSelection,
    syncToSchedule: syncToSchedule,
    applyPlaceToRecord: applyPlaceToRecord,
    displayName: facilityDisplayName
  };
})(typeof window !== 'undefined' ? window : this);
