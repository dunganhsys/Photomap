/**
 * FILE: js/components/modal.js
 * MỤC ĐÍCH: Hộp thoại và hộp xác nhận. Truy cập được: có role="dialog", giữ phím Tab
 * trong hộp thoại, Esc để đóng, trả tiêu điểm về nút đã mở, khóa cuộn nền.
 *
 * CÁCH DÙNG:
 *   import { openModal, confirmDialog } from '/js/components/modal.js';
 *   const ok = await confirmDialog({ title: 'Hủy lịch?', message: 'Bạn chắc chứ?', danger: true });
 *   const m = openModal({ title: 'Chi tiết', content: someElement,
 *     actions: [{ label: 'Đóng', variant: 'secondary', onClick: () => m.close() }] });
 */

import { h } from '/js/core/utils.js';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
let idCounter = 0;

/**
 * Mở hộp thoại.
 * @param {object} options
 * @param {string} options.title            tiêu đề
 * @param {Node|string|Array} options.content nội dung (chuỗi sẽ hiển thị dạng chữ thường, an toàn)
 * @param {Array} options.actions           [{ label, variant: 'primary'|'secondary'|'danger'|'ghost', onClick }]
 * @param {boolean} options.closeOnBackdrop bấm nền để đóng (mặc định true)
 * @param {Function} options.onClose        chạy khi hộp thoại đóng
 * @returns {{ close: Function, element: HTMLElement }}
 */
export function openModal({ title = '', content = null, actions = [], closeOnBackdrop = true, onClose } = {}) {
  const opener = document.activeElement;
  const titleId = `modal-title-${++idCounter}`;
  let closed = false;

  const closeButton = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Đóng', onClick: () => close() }, '✕');
  const dialog = h(
    'div',
    { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, tabindex: '-1' },
    h('div', { class: 'modal-head' }, h('h2', { id: titleId }, title), closeButton),
    h('div', { class: 'modal-body' }, content),
    actions.length
      ? h(
          'div',
          { class: 'modal-foot' },
          actions.map((action) =>
            h('button', { class: `btn btn-${action.variant || 'secondary'}`, type: 'button', onClick: () => action.onClick?.() }, action.label)
          )
        )
      : null
  );
  const backdrop = h('div', { class: 'modal-backdrop' }, dialog);

  function onKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = Array.from(dialog.querySelectorAll(FOCUSABLE));
    if (items.length === 0) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKeydown);
    backdrop.remove();
    if (!document.querySelector('.modal-backdrop')) document.body.classList.remove('no-scroll');
    if (opener && typeof opener.focus === 'function') opener.focus();
    onClose?.();
  }

  if (closeOnBackdrop) {
    backdrop.addEventListener('mousedown', (event) => {
      if (event.target === backdrop) close();
    });
  }
  document.addEventListener('keydown', onKeydown);
  document.body.classList.add('no-scroll');
  document.body.appendChild(backdrop);
  (dialog.querySelector('input, textarea, select') || dialog.querySelector('.modal-foot .btn') || closeButton).focus();

  return { close, element: dialog };
}

/**
 * Hộp xác nhận. Trả về Promise<boolean>: true nếu bấm xác nhận, false nếu hủy/đóng.
 */
export function confirmDialog({ title = 'Xác nhận', message = '', confirmLabel = 'Đồng ý', cancelLabel = 'Hủy', danger = false } = {}) {
  return new Promise((resolve) => {
    let answered = false;
    const answer = (value) => {
      if (answered) return;
      answered = true;
      resolve(value);
    };
    const modal = openModal({
      title,
      content: h('p', {}, message),
      actions: [
        { label: cancelLabel, variant: 'ghost', onClick: () => { answer(false); modal.close(); } },
        { label: confirmLabel, variant: danger ? 'danger' : 'primary', onClick: () => { answer(true); modal.close(); } },
      ],
      onClose: () => answer(false),
    });
  });
}
