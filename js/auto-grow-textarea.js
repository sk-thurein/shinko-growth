/**
 * Auto-grow textarea — expands while typing / focused, collapses on blur.
 */
(function (global) {
  const DEFAULT_MIN = 120;
  const capHeight = () => Math.min(global.innerHeight * 0.7, 3600);

  function minHeight(el) {
    const n = parseInt(el && el.dataset.growMin, 10);
    return Number.isFinite(n) && n > 0 ? n : DEFAULT_MIN;
  }

  function resize(el, collapse) {
    if (!el || el.tagName !== 'TEXTAREA') return;
    const minH = minHeight(el);
    if (collapse) {
      el.style.height = minH + 'px';
      el.style.overflowY = 'auto';
      return;
    }
    el.style.height = 'auto';
    const cap = capHeight();
    const next = Math.max(minH, Math.min(el.scrollHeight, cap));
    el.style.height = next + 'px';
    el.style.overflowY = el.scrollHeight > cap ? 'auto' : 'hidden';
  }

  function updateCount(el, countEl) {
    if (!countEl) return;
    const node = typeof countEl === 'string' ? document.querySelector(countEl) : countEl;
    if (node) node.textContent = String(el.value.length);
  }

  function bind(el, opts) {
    if (!el || el.dataset.growBound === '1') return el;
    el.dataset.growBound = '1';
    const optsRef = opts || {};
    el.addEventListener('input', () => {
      if (optsRef.countEl) updateCount(el, optsRef.countEl);
      if (optsRef.onInput) optsRef.onInput(el);
      resize(el, false);
    });
    el.addEventListener('focus', () => resize(el, false));
    el.addEventListener('blur', () => resize(el, true));
    resize(el, true);
    return el;
  }

  function init(root, opts) {
    let nodes;
    if (root && root.matches && root.matches('textarea.grow-textarea')) {
      nodes = [root];
    } else if (root && root.querySelectorAll) {
      nodes = root.querySelectorAll('textarea.grow-textarea:not([data-grow-bound])');
    } else {
      nodes = document.querySelectorAll('textarea.grow-textarea:not([data-grow-bound])');
    }
    nodes.forEach((el) => bind(el, opts));
  }

  const GrowTextarea = {
    DEFAULT_MIN,
    resize,
    collapse(el) { resize(el, true); },
    expand(el) { resize(el, false); },
    focus(el) { resize(el, false); },
    blur(el) { resize(el, true); },
    input(el, opts) {
      if (opts && opts.countEl) updateCount(el, opts.countEl);
      resize(el, false);
    },
    bind,
    init,
    collapseAll(root) {
      const scope = root && root.querySelectorAll ? root : document;
      scope.querySelectorAll('textarea.grow-textarea').forEach((el) => resize(el, true));
    }
  };

  global.GrowTextarea = GrowTextarea;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => init());
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
