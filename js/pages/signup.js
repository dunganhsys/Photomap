/**
 * FILE: js/pages/signup.js
 * MỤC ĐÍCH: Xử lý trang đăng ký (signup.html): kiểm tra dữ liệu, đăng ký bằng email hoặc Google,
 * hiện màn hình "kiểm tra email" khi cần xác nhận.
 * Tham số ?as=provider: lời chào dành cho thợ, và sau đăng ký chuyển tới /studio/profile.html.
 * Tham số ?next=...: trang sẽ quay lại sau khi đăng nhập.
 */

import { mountHeader } from '/js/components/header.js';
import { mountFooter } from '/js/components/footer.js';
import { toast } from '/js/components/toast.js';
import { setFieldError, clearFieldErrors, setLoading, bindPasswordToggles } from '/js/components/form.js';
import { signUpEmail, signInGoogle } from '/js/core/auth.js';
import { redirectIfLoggedIn } from '/js/core/guard.js';
import { getParam, safeNextUrl, isValidEmail } from '/js/core/utils.js';

const $ = (id) => document.getElementById(id);

mountHeader();
mountFooter();
bindPasswordToggles();

const asProvider = getParam('as') === 'provider';
// Thợ mới thì sau đăng ký đi thẳng tới trang tạo hồ sơ thợ
const nextUrl = asProvider ? '/studio/profile.html' : safeNextUrl(getParam('next'), '/index.html');

if (asProvider) {
  $('signup-title').textContent = 'Đăng ký làm thợ trên PHOTOMAP';
  $('signup-intro').textContent =
    'Tạo tài khoản, rồi hoàn thiện hồ sơ để khách ở gần bạn tìm thấy bạn và đặt lịch trống.';
}
$('login-link').href = `/login.html?next=${encodeURIComponent(nextUrl)}`;

/** Chấm độ mạnh mật khẩu đơn giản để gợi ý cho người dùng. */
function passwordStrength(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (!password) return '';
  if (score <= 2) return 'Độ mạnh: yếu. Hãy thêm chữ hoa, số hoặc ký tự đặc biệt.';
  if (score <= 3) return 'Độ mạnh: trung bình.';
  return 'Độ mạnh: tốt.';
}
$('password').addEventListener('input', (event) => {
  $('pw-strength').textContent = passwordStrength(event.target.value);
});

// ---------------------------------------------------------------------------
// ĐĂNG KÝ BẰNG EMAIL
// ---------------------------------------------------------------------------
$('signup-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  clearFieldErrors(form);

  const fullName = $('fullname').value.trim();
  const email = $('email').value.trim();
  const password = $('password').value;
  const again = $('password2').value;

  let valid = true;
  if (fullName.length < 2) {
    setFieldError($('fullname'), 'Hãy nhập họ và tên của bạn.');
    valid = false;
  }
  if (!isValidEmail(email)) {
    setFieldError($('email'), 'Hãy nhập email hợp lệ.');
    valid = false;
  }
  if (password.length < 8) {
    setFieldError($('password'), 'Mật khẩu cần ít nhất 8 ký tự.');
    valid = false;
  }
  if (again !== password) {
    setFieldError($('password2'), 'Hai mật khẩu chưa giống nhau.');
    valid = false;
  }
  if (!$('terms').checked) {
    $('terms-error').textContent = 'Bạn cần đồng ý với điều khoản và chính sách bảo mật để tiếp tục.';
    valid = false;
  } else {
    $('terms-error').textContent = '';
  }
  if (!valid) return;

  const button = $('signup-submit');
  setLoading(button, true);
  try {
    const { needsEmailConfirmation } = await signUpEmail({ email, password, fullName, next: nextUrl });
    if (needsEmailConfirmation) {
      $('confirm-email').textContent = email;
      $('confirm-login').href = `/login.html?next=${encodeURIComponent(nextUrl)}`;
      $('signup-section').hidden = true;
      $('confirm-section').hidden = false;
    } else {
      location.href = nextUrl; // đã đăng nhập luôn (dự án tắt bắt buộc xác nhận email)
    }
  } catch (error) {
    toast.error(error.message);
    setLoading(button, false);
  }
});

// ---------------------------------------------------------------------------
// GOOGLE
// ---------------------------------------------------------------------------
$('google-btn').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  setLoading(button, true);
  try {
    await signInGoogle({ next: nextUrl });
  } catch (error) {
    toast.error(error.message);
    setLoading(button, false);
  }
});

// Đã đăng nhập rồi thì không cần đăng ký nữa
redirectIfLoggedIn();
