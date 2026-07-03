(function (global) {
  'use strict';

  let createCallback = null;
  let renameCallback = null;
  let deleteCallback = null;

  function escHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function ensureDocFolderModals() {
    if (document.getElementById('doc-folder-create-modal')) return;

    const wrap = document.createElement('div');
    wrap.innerHTML =
      '<div class="doc-folder-modal-overlay" id="doc-folder-create-modal" aria-hidden="true">' +
        '<div class="doc-folder-modal-backdrop" data-doc-folder-close="create"></div>' +
        '<div class="doc-folder-modal-card" role="dialog" aria-modal="true" aria-labelledby="doc-folder-create-title">' +
          '<div class="doc-folder-modal-head" id="doc-folder-create-title">フォルダの作成</div>' +
          '<div class="doc-folder-modal-body">' +
            '<label class="doc-folder-modal-label" for="doc-folder-create-input">フォルダ名<span class="doc-folder-modal-req">*</span></label>' +
            '<input type="text" id="doc-folder-create-input" class="doc-folder-modal-input" placeholder="フォルダ名を入力" autocomplete="off">' +
          '</div>' +
          '<div class="doc-folder-modal-foot">' +
            '<button type="button" class="doc-action-btn" data-doc-folder-close="create">キャンセル</button>' +
            '<button type="button" class="doc-action-btn primary" id="doc-folder-create-ok">作成</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="doc-folder-modal-overlay" id="doc-folder-rename-modal" aria-hidden="true">' +
        '<div class="doc-folder-modal-backdrop" data-doc-folder-close="rename"></div>' +
        '<div class="doc-folder-modal-card" role="dialog" aria-modal="true" aria-labelledby="doc-folder-rename-title">' +
          '<div class="doc-folder-modal-head" id="doc-folder-rename-title">フォルダ名の変更</div>' +
          '<div class="doc-folder-modal-body">' +
            '<label class="doc-folder-modal-label" for="doc-folder-rename-input">フォルダ名<span class="doc-folder-modal-req">*</span></label>' +
            '<input type="text" id="doc-folder-rename-input" class="doc-folder-modal-input" placeholder="フォルダ名を入力" autocomplete="off">' +
          '</div>' +
          '<div class="doc-folder-modal-foot">' +
            '<button type="button" class="doc-action-btn" data-doc-folder-close="rename">キャンセル</button>' +
            '<button type="button" class="doc-action-btn primary" id="doc-folder-rename-ok">保存</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="doc-folder-modal-overlay" id="doc-folder-delete-modal" aria-hidden="true">' +
        '<div class="doc-folder-modal-backdrop" data-doc-folder-close="delete"></div>' +
        '<div class="doc-folder-modal-card doc-folder-modal-card--confirm" role="dialog" aria-modal="true" aria-labelledby="doc-folder-delete-title">' +
          '<div class="doc-folder-modal-head" id="doc-folder-delete-title">フォルダの削除</div>' +
          '<div class="doc-folder-modal-body">' +
            '<p class="doc-folder-modal-message" id="doc-folder-delete-message"></p>' +
            '<p class="doc-folder-modal-note">フォルダ内の文書も削除されます。</p>' +
          '</div>' +
          '<div class="doc-folder-modal-foot">' +
            '<button type="button" class="doc-action-btn" data-doc-folder-close="delete">キャンセル</button>' +
            '<button type="button" class="doc-action-btn danger" id="doc-folder-delete-ok">削除</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);

    document.getElementById('doc-folder-create-ok').onclick = submitCreateModal;
    document.getElementById('doc-folder-rename-ok').onclick = submitRenameModal;
    document.getElementById('doc-folder-delete-ok').onclick = submitDeleteModal;

    wrap.querySelectorAll('[data-doc-folder-close]').forEach(el => {
      el.onclick = () => closeDocFolderModal(el.getAttribute('data-doc-folder-close'));
    });

    ['doc-folder-create-input', 'doc-folder-rename-input'].forEach(id => {
      const input = document.getElementById(id);
      if (input) {
        input.addEventListener('keydown', e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (id === 'doc-folder-create-input') submitCreateModal();
            else submitRenameModal();
          }
          if (e.key === 'Escape') {
            closeDocFolderModal(id === 'doc-folder-create-input' ? 'create' : 'rename');
          }
        });
      }
    });

    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (isOpen('doc-folder-create-modal')) closeDocFolderModal('create');
      else if (isOpen('doc-folder-rename-modal')) closeDocFolderModal('rename');
      else if (isOpen('doc-folder-delete-modal')) closeDocFolderModal('delete');
    });
  }

  function isOpen(id) {
    const el = document.getElementById(id);
    return el && el.classList.contains('open');
  }

  function openOverlay(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
  }

  function closeDocFolderModal(kind) {
    if (kind === 'create') {
      document.getElementById('doc-folder-create-modal').classList.remove('open');
      document.getElementById('doc-folder-create-modal').setAttribute('aria-hidden', 'true');
      createCallback = null;
      return;
    }
    if (kind === 'rename') {
      document.getElementById('doc-folder-rename-modal').classList.remove('open');
      document.getElementById('doc-folder-rename-modal').setAttribute('aria-hidden', 'true');
      renameCallback = null;
      return;
    }
    if (kind === 'delete') {
      document.getElementById('doc-folder-delete-modal').classList.remove('open');
      document.getElementById('doc-folder-delete-modal').setAttribute('aria-hidden', 'true');
      deleteCallback = null;
    }
  }

  function submitCreateModal() {
    const input = document.getElementById('doc-folder-create-input');
    const name = input ? input.value.trim() : '';
    if (!name) {
      if (input) input.focus();
      return;
    }
    const cb = createCallback;
    closeDocFolderModal('create');
    if (typeof cb === 'function') cb(name);
  }

  function submitRenameModal() {
    const input = document.getElementById('doc-folder-rename-input');
    const name = input ? input.value.trim() : '';
    if (!name) {
      if (input) input.focus();
      return;
    }
    const cb = renameCallback;
    closeDocFolderModal('rename');
    if (typeof cb === 'function') cb(name);
  }

  function submitDeleteModal() {
    const cb = deleteCallback;
    closeDocFolderModal('delete');
    if (typeof cb === 'function') cb();
  }

  function docOpenFolderCreateModal(onSave) {
    ensureDocFolderModals();
    createCallback = onSave;
    const input = document.getElementById('doc-folder-create-input');
    if (input) input.value = '';
    openOverlay('doc-folder-create-modal');
    if (input) {
      setTimeout(() => input.focus(), 0);
    }
  }

  function docOpenFolderRenameModal(currentName, onSave) {
    ensureDocFolderModals();
    renameCallback = onSave;
    const input = document.getElementById('doc-folder-rename-input');
    if (input) input.value = currentName || '';
    openOverlay('doc-folder-rename-modal');
    if (input) {
      setTimeout(() => {
        input.focus();
        input.select();
      }, 0);
    }
  }

  function docOpenFolderDeleteModal(folderName, onConfirm) {
    ensureDocFolderModals();
    deleteCallback = onConfirm;
    const msg = document.getElementById('doc-folder-delete-message');
    if (msg) {
      msg.innerHTML = '「<strong>' + escHtml(folderName) + '</strong>」を削除しますか？';
    }
    openOverlay('doc-folder-delete-modal');
  }

  global.docOpenFolderCreateModal = docOpenFolderCreateModal;
  global.docOpenFolderRenameModal = docOpenFolderRenameModal;
  global.docOpenFolderDeleteModal = docOpenFolderDeleteModal;
})(typeof window !== 'undefined' ? window : this);
