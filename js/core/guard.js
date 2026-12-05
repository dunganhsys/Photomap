/**
 * FILE: js/core/guard.js
 * MỤC ĐÍCH: Chặn người chưa đủ quyền vào các trang cần đăng nhập.
 *
 * QUAN TRỌNG: việc ẩn trang ở đây chỉ để tiện cho người dùng. Bảo mật THẬT nằm ở
 * RLS (phân quyền) của cơ sở dữ liệu Supabase: ai gọi thẳng vào dữ liệu cũng bị chặn.
 *
 * CÁCH DÙNG TRÊN TRANG CẦN ĐĂNG NHẬP:
 *  - Thẻ mở đầu của trang viết:  <html lang="vi" class="guard-pending">
 *    (để nội dung không nháy lên trước khi kiểm tra xong)
 *  - Trong js/pages/xxx.js:      const { user, profile, provider } = await requireAuth();
 *  - Trang cho thợ:              await requireAuth({ provider: true });
 *  - Trang quản trị:             await requireAuth({ admin: true });
 */

import { getAuthState, signOut } from './auth.js';
import { safeNextUrl, getParam, h } from './utils.js';

const SAFETY_TIMEOUT_MS = 8000;
const EMPTY_STATE = { user: null, profile: null, provider: null, isAdmin: false, isProvider: false };

// Kiểu dáng tối thiểu (hoạt động cả khi chưa nạp file css)
const style = document.createElement('style');
style.textContent = `
html.guard-pending body { visibility: hidden; }
.guard-message { max-width: 480px; margin: 15vh auto; padding: 24px; text-align: center;
  font-family: system-ui, -apple-system, sans-serif; color: #f5f5f5; visibility: visible; }
.guard-message h1 { font-size: 22px; margin-bottom: 12px; }
.guard-message p { color: #c8c8c8; line-height: 1.5; }
.guard-message a { display: inline-block; margin: 16px 6px 0; padding: 12px 20px; border-radius: 10px;
  background: #d4af37; color: #0d0d0d; font-weight: 700; text-decoration: none; }
`;
document.head.appendChild(style);

let safetyTimer = null;

/** Ẩn nội dung trang trong lúc kiểm tra; có bộ đếm an toàn để không bị trắng mãi. */
function startPending() {
  document.documentElement.classList.add('guard-pending');
  clearTimeout(safetyTimer);
  safetyTimer = setTimeout(() => {
    if (document.documentElement.classList.contains('guard-pending')) {
      showMessagePage(
        'Không thể kiểm tra đăng nhập',
        'Kết nối đang chậm hoặc gặp sự cố. Vui lòng tải lại trang.',
        [{ label: 'Tải lại trang', href: location.href }]
      );
    }
  }, SAFETY_TIMEOUT_MS);
}

/** Hiện nội dung trang trở lại. */
function stopPending() {
  clearTimeout(safetyTimer);
  document.documentElement.classList.remove('guard-pending');
}

/** Thay toàn bộ trang bằng một thông báo (dựng bằng DOM an toàn, không dùng innerHTML). */
function showMessagePage(title, text, links = []) {
  const box = h(
    'div',
    { class: 'guard-message', role: 'alert' },
    h('h1', {}, title),
    h('p', {}, text),
    links.map((link) => h('a', { href: link.href }, link.label))
  );
  document.body.replaceChildren(box);
  stopPending();
}

/** Promise không bao giờ hoàn tất: dừng mọi mã phía sau khi đã chuyển hướng/chặn. */
const neverResolves = () => new Promise(() => {});

/**
 * Yêu cầu đăng nhập (và quyền nếu cần). Thành công trả về
 * { user, profile, provider, isAdmin, isProvider }.
 * Thất bại: chuyển hướng hoặc hiện thông báo, và mã phía sau KHÔNG chạy tiếp.
 *
 * @param {object} options
 * @param {boolean} options.admin           chỉ admin được vào
 * @param {boolean} options.provider        chỉ người có hồ sơ thợ được vào
 * @param {boolean} options.allowNoProvider cho vào dù chưa có hồ sơ thợ (dùng cho studio/profile.html)
 */
export async function requireAuth({ admin = false, provider = false, allowNoProvider = false } = {}) {
  startPending();

  let state;
  try {
    state = await getAuthState();
  } catch (error) {
    console.error('[PHOTOMAP] Không kiểm tra được đăng nhập:', error);
    showMessagePage(
      'Không thể kiểm tra đăng nhập',
      'Vui lòng kiểm tra kết nối mạng rồi tải lại trang.',
      [{ label: 'Tải lại trang', href: location.href }]
    );
    return neverResolves();
  }

  // 1. Chưa đăng nhập -> sang trang đăng nhập, nhớ trang đang xem để quay lại
  if (!state.user) {
    const here = safeNextUrl(location.pathname + location.search);
    location.replace(`/login.html?next=${encodeURIComponent(here)}`);
    return neverResolves();
  }

  // 2. Tài khoản bị khóa
  if (state.profile?.banned) {
    try {
      await signOut();
    } catch {
      /* bỏ qua */
    }
    location.replace('/login.html?reason=banned');
    return neverResolves();
  }

  // 3. Trang quản trị
  if (admin && !state.isAdmin) {
    showMessagePage('Bạn không có quyền truy cập trang này', 'Trang này chỉ dành cho quản trị viên.', [
      { label: 'Về trang chủ', href: '/index.html' },
    ]);
    return neverResolves();
  }

  // 4. Trang dành cho thợ: cần có hồ sơ thợ (kể cả đang chờ duyệt)
  if (provider && !state.isProvider && !allowNoProvider) {
    showMessagePage('Bạn chưa có hồ sơ thợ', 'Hãy tạo hồ sơ thợ để bắt đầu nhận lịch trên PHOTOMAP.', [
      { label: 'Tạo hồ sơ thợ', href: '/studio/profile.html' },
      { label: 'Về trang chủ', href: '/index.html' },
    ]);
    return neverResolves();
  }

  stopPending();
  return state;
}

/**
 * Dùng cho login.html / signup.html: nếu đã đăng nhập thì chuyển đi nơi khác.
 * Trả về true nếu đã chuyển hướng, false nếu người dùng nên ở lại trang.
 * Khi đang ở chế độ đặt lại mật khẩu (?mode=reset) thì KHÔNG chuyển hướng.
 */
export async function redirectIfLoggedIn() {
  if (getParam('mode') === 'reset') return false;

  startPending();
  try {
    const state = await getAuthState();
    if (state.user && state.profile && !state.profile.banned) {
      const next = getParam('next');
      const target = next
        ? safeNextUrl(next)
        : state.isAdmin
          ? '/admin/dashboard.html'
          : state.isProvider
            ? '/studio/dashboard.html'
            : '/index.html';
      location.replace(target);
      return true;
    }
  } catch (error) {
    console.error('[PHOTOMAP] redirectIfLoggedIn:', error); // vẫn cho người dùng đăng nhập bình thường
  }
  stopPending();
  return false;
}

/**
 * Dùng cho trang công khai (trang chủ, trang thợ...): lấy trạng thái đăng nhập
 * nếu có, KHÔNG BAO GIỜ chuyển hướng và KHÔNG BAO GIỜ ném lỗi.
 */
export async function getOptionalAuth() {
  try {
    return await getAuthState();
  } catch {
    return { ...EMPTY_STATE };
  }
}
