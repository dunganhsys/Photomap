/**
 * FILE: js/pages/login.js
 * MỤC ĐÍCH: Xử lý trang đăng nhập (login.html): đăng nhập bằng email, Google,
 * quên mật khẩu, đặt mật khẩu mới (khi mở từ email), và hiện cảnh báo tài khoản bị khóa.
 */

import { mountHeader } from '/js/components/header.js';
import { mountFooter } from '/js/components/footer.js';
import { toast } from '/js/components/toast.js';
import { setFieldError, clearFieldErrors, setLoading, bindPasswordToggles } from '/js/components/form.js';
import { signInEmail, signInGoogle, sendPasswordReset, updatePassword, getSession, getProfile, requireNotBanned } from '/js/core/auth.js';
import { redirectIfLoggedIn } from '/js/core/guard.js';
import { getParam, safeNextUrl, isValidEmail } from '/js/core/utils.js';

const $ = (id) => document.getElementById(id);

mountHeader();
mountFooter();
bindPasswordToggles();

// Giữ tham số ?next khi chuyển sang trang đăng ký
const next = getParam('next');
if (next) $('signup-link').href = `/signup.html?next=${encodeURIComponent(safeNextUrl(next))}`;

function showBanner(message) {
  $('banner').textContent = message;
  $('banner').hidden = false;
}

// ---------------------------------------------------------------------------
// ĐĂNG NHẬP BẰNG EMAIL
// ---------------------------------------------------------------------------
$('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  clearFieldErrors(form);

  const email = $('email').value.trim();
  const password = $('password').value;
  let valid = true;
  if (!isValidEmail(email)) {
    setFieldError($('email'), 'Hãy nhập email hợp lệ.');
    valid = false;
  }
  if (!password) {
    setFieldError($('password'), 'Hãy nhập mật khẩu.');
    valid = false;
  }
  if (!valid) return;

  const button = $('login-submit');
  setLoading(button, true);
  try {
    await signInEmail({ email, password });
    const profile = await getProfile({ force: true });
    await requireNotBanned(profile); // bị khóa thì tự đăng xuất và báo lỗi
    const moved = await redirectIfLoggedIn();
    if (!moved) location.href = '/index.html';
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
    await signInGoogle({ next: next || '/index.html' });
  } catch (error) {
    toast.error(error.message);
    setLoading(button, false);
  }
});

// ---------------------------------------------------------------------------
// QUÊN MẬT KHẨU (thông báo thành công luôn giống nhau để không lộ email nào đã đăng ký)
// ---------------------------------------------------------------------------
$('forgot-btn').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  const email = $('email').value.trim();
  clearFieldErrors($('login-form'));
  if (!isValidEmail(email)) {
    setFieldError($('email'), 'Nhập email của bạn vào ô này rồi bấm "Quên mật khẩu?".');
    $('email').focus();
    return;
  }
  setLoading(button, true);
  try {
    await sendPasswordReset(email);
    toast.success('Nếu email này đã đăng ký, bạn sẽ nhận được thư hướng dẫn đặt lại mật khẩu trong ít phút.', { duration: 8000 });
  } catch (error) {
    toast.error(error.message);
  } finally {
    setLoading(button, false);
  }
});

// ---------------------------------------------------------------------------
// ĐẶT MẬT KHẨU MỚI
// ---------------------------------------------------------------------------
$('reset-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  clearFieldErrors(form);

  const password = $('new-password').value;
  const again = $('new-password2').value;
  let valid = true;
  if (password.length < 8) {
    setFieldError($('new-password'), 'Mật khẩu cần ít nhất 8 ký tự.');
    valid = false;
  }
  if (again !== password) {
    setFieldError($('new-password2'), 'Hai mật khẩu chưa giống nhau.');
    valid = false;
  }
  if (!valid) return;

  const button = $('reset-submit');
  setLoading(button, true);
  try {
    if (!(await getSession())) {
      toast.error('Liên kết đặt lại mật khẩu đã hết hạn. Hãy gửi lại email đặt lại mật khẩu.');
      return;
    }
    await updatePassword(password);
    toast.success('Đã đổi mật khẩu. Đang chuyển trang...');
    setTimeout(() => (location.href = '/index.html'), 1200);
  } catch (error) {
    toast.error(error.message);
  } finally {
    setLoading(button, false);
  }
});

// ---------------------------------------------------------------------------
// KHỞI ĐỘNG
// ---------------------------------------------------------------------------
if (getParam('reason') === 'banned') {
  showBanner('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ hỗ trợ nếu bạn cho rằng đây là nhầm lẫn.');
}

if (getParam('mode') === 'reset') {
  $('login-section').hidden = true;
  $('reset-section').hidden = false;
} else {
  redirectIfLoggedIn(); // đã đăng nhập rồi thì chuyển đi nơi khác
}
