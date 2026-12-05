/**
 * FILE: js/components/toast.js
 * MỤC ĐÍCH: Thông báo nhanh góc dưới màn hình ("Đã lưu", "Có lỗi xảy ra"...).
 *
 * CÁCH DÙNG:
 *   import { toast } from '/js/components/toast.js';
 *   toast.success('Đã lưu thay đổi');
 *   toast.error(error.message);
 *   toast('Nội dung', 'info', { duration: 6000 });
 */

import { h } from '/js/core/utils.js';

const MAX_VISIBLE = 4;
const DEFAULT_DURATION = 4000;
let region = null;

/** Tạo vùng chứa (một lần). aria-live giúp trình đọc màn hình đọc thông báo. */
function getRegion() {
  if (region && document.body.contains(region)) return region;
  region = h('div', { class: 'toast-region', 'aria-live': 'polite', 'aria-atomic': 'false' });
  document.body.appendChild(region);
  return region;
}

function show(message, type = 'info', { duration = DEFAULT_DURATION } = {}) {
  const container = getRegion();
  const item = h('div', { class: `toast toast-${type}`, role: type === 'error' ? 'alert' : 'status' }, String(message ?? ''));
  container.appendChild(item);

  // Giữ tối đa MAX_VISIBLE thông báo, bỏ cái cũ nhất
  while (container.children.length > MAX_VISIBLE) container.removeChild(container.firstChild);

  const close = () => item.remove();
  if (duration > 0) setTimeout(close, duration);
  item.addEventListener('click', close);
  return close;
}

export const toast = Object.assign((message, type, options) => show(message, type, options), {
  success: (message, options) => show(message, 'success', options),
  error: (message, options) => show(message, 'error', { duration: 6000, ...options }),
  warning: (message, options) => show(message, 'warning', options),
  info: (message, options) => show(message, 'info', options),
});
