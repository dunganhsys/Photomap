/**
 * FILE: js/components/form.js
 * MỤC ĐÍCH: Các hàm nhỏ dùng chung cho mọi biểu mẫu: hiện lỗi dưới từng ô,
 * khóa nút khi đang xử lý, nút hiện/ẩn mật khẩu.
 *
 * Quy ước HTML của một ô nhập:
 *   <div class="field">
 *     <label class="label" for="email">Email</label>
 *     <input class="input" id="email" ...>
 *     <div class="field-error" id="email-error"></div>
 *   </div>
 */

/** Hiện (hoặc xóa, nếu message rỗng) lỗi dưới một ô nhập. */
export function setFieldError(input, message = '') {
  const field = input.closest('.field');
  if (!field) return;
  field.classList.toggle('has-error', Boolean(message));
  const errorBox = field.querySelector('.field-error');
  if (errorBox) errorBox.textContent = message;
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
  if (errorBox && errorBox.id) input.setAttribute('aria-describedby', errorBox.id);
}

/** Xóa lỗi của mọi ô nhập trong một biểu mẫu. */
export function clearFieldErrors(form) {
  form.querySelectorAll('input, select, textarea').forEach((input) => setFieldError(input, ''));
}

/** Khóa/mở nút gửi và hiện vòng quay khi đang xử lý (chống bấm hai lần). */
export function setLoading(button, loading) {
  button.classList.toggle('is-loading', loading);
  button.disabled = loading;
}

/**
 * Gắn chức năng hiện/ẩn mật khẩu cho các nút có thuộc tính data-toggle-password="id-của-ô-nhập".
 */
export function bindPasswordToggles(root = document) {
  root.querySelectorAll('[data-toggle-password]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.togglePassword);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.textContent = show ? 'Ẩn' : 'Hiện';
      button.setAttribute('aria-pressed', String(show));
    });
  });
}
