/**
 * FILE: js/core/supabase.js
 * MỤC ĐÍCH: Tạo MỘT kết nối Supabase dùng chung cho toàn bộ website PHOTOMAP
 * và gom toàn bộ logic xử lý lỗi về một nơi để hiển thị thông báo tiếng Việt thân thiện.
 *
 * PHIÊN BẢN THƯ VIỆN: @supabase/supabase-js@2.49.1 (tải từ CDN jsDelivr).
 * Khi muốn nâng cấp, chỉ cần đổi số phiên bản ở dòng import bên dưới.
 */

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.1/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY, isConfigured } from './config.js';

/**
 * Hiển thị thanh cảnh báo cố định ở đầu trang khi chưa cấu hình Supabase.
 * Dùng textContent để đảm bảo an toàn, không dùng innerHTML.
 */
function showConfigWarning() {
  const renderBanner = () => {
    if (document.getElementById('photomap-config-warning')) return;

    const banner = document.createElement('div');
    banner.id = 'photomap-config-warning';
    banner.setAttribute('role', 'alert');
    banner.textContent =
      'Chưa cấu hình Supabase. Mở js/core/config.js và điền URL + anon key.';

    Object.assign(banner.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      right: '0',
      zIndex: '99999',
      backgroundColor: '#b91c1c',
      color: '#ffffff',
      padding: '12px 16px',
      textAlign: 'center',
      fontSize: '14px',
      fontWeight: '600',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.4)',
    });

    document.body.prepend(banner);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderBanner, { once: true });
  } else {
    renderBanner();
  }
}

/**
 * Khởi tạo kết nối Supabase duy nhất cho toàn bộ ứng dụng.
 * Nếu chưa cấu hình trong config.js, trả về null và hiện thanh cảnh báo.
 */
let client = null;

if (!isConfigured()) {
  showConfigWarning();
} else {
  client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

export const supabase = client;

/**
 * Gắn công cụ gỡ lỗi vào window.__photomap CHỈ KHI đang chạy trên localhost.
 */
if (
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1')
) {
  window.__photomap = { supabase };
}

/**
 * Kiểm tra xem chuỗi có chứa ký tự tiếng Việt có dấu hay không.
 * Dùng để nhận diện các thông báo lỗi tiếng Việt do hàm cơ sở dữ liệu chủ động trả về.
 */
function hasVietnameseChars(text) {
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
    text
  );
}

/**
 * Chuyển đổi đối tượng lỗi kỹ thuật từ Supabase / mạng thành câu tiếng Việt thân thiện.
 * @param {any} error - Lỗi nhận được từ Supabase hoặc trình duyệt
 * @returns {string} Câu thông báo tiếng Việt để hiển thị cho người dùng
 */
export function friendlyError(error) {
  if (!error) {
    return 'Có lỗi xảy ra, vui lòng thử lại sau.';
  }

  const code = String(error.code || '');
  const rawMessage =
    typeof error === 'string'
      ? error
      : String(error.message || error.error_description || '');
  const details = String(error.details || '');
  const combined = `${rawMessage} ${details}`.toLowerCase();

  // 1. Lỗi mạng / mất kết nối internet
  if (
    (typeof navigator !== 'undefined' && navigator.onLine === false) ||
    combined.includes('failed to fetch') ||
    combined.includes('networkerror') ||
    combined.includes('load failed') ||
    combined.includes('network request failed')
  ) {
    return 'Mất kết nối mạng, vui lòng thử lại.';
  }

  // 2. Mã Postgres 23505: Trùng dữ liệu (Unique constraint violation)
  if (code === '23505') {
    if (combined.includes('bookings_no_double_booking')) {
      return 'Buổi này vừa có người khác giữ chỗ, vui lòng chọn buổi khác.';
    }
    return 'Dữ liệu này đã tồn tại.';
  }

  // 3. Mã 42501 hoặc lỗi phân quyền / RLS
  if (
    code === '42501' ||
    combined.includes('permission denied') ||
    combined.includes('row-level security')
  ) {
    return 'Bạn không có quyền thực hiện thao tác này.';
  }

  // 4. Mã PGRST116: Không tìm thấy dòng dữ liệu nào (khi dùng .single())
  if (code === 'PGRST116') {
    return 'Không tìm thấy dữ liệu.';
  }

  // 5. Các lỗi đăng nhập / đăng ký thường gặp của Supabase Auth
  if (combined.includes('invalid login credentials')) {
    return 'Email hoặc mật khẩu không đúng.';
  }
  if (combined.includes('email not confirmed')) {
    return 'Email chưa được xác nhận. Vui lòng kiểm tra hộp thư của bạn.';
  }
  if (combined.includes('user already registered')) {
    return 'Email này đã được đăng ký tài khoản.';
  }
  if (combined.includes('password should be at least')) {
    return 'Mật khẩu quá ngắn, vui lòng đặt mật khẩu dài hơn.';
  }

  // 6. Các lỗi tiếng Việt do hàm cơ sở dữ liệu chủ động báo (VD: "Không có quyền", "Chưa đến giờ chụp"...)
  if (rawMessage && hasVietnameseChars(rawMessage)) {
    return rawMessage;
  }

  // 7. Các lỗi không xác định khác: ghi log ra console để dễ tra cứu
  console.error('[PHOTOMAP Supabase Error]', error);
  return 'Có lỗi xảy ra, vui lòng thử lại sau.';
}

/**
 * Mở gói kết quả dạng { data, error } từ Supabase.
 * Nếu có lỗi, ném ra Error mới với thông báo tiếng Việt thân thiện và giữ lỗi gốc ở thuộc tính cause.
 * @param {{ data: any, error: any }} result - Kết quả trả về từ lệnh gọi Supabase
 * @returns {any} Dữ liệu (data) nếu thành công
 */
export function unwrap(result) {
  if (!result) {
    throw new Error('Có lỗi xảy ra, vui lòng thử lại sau.');
  }
  if (result.error) {
    throw new Error(friendlyError(result.error), { cause: result.error });
  }
  return result.data;
}

/**
 * Gọi nhanh một hàm RPC trên Supabase và tự động xử lý lỗi qua unwrap().
 * @param {string} name - Tên hàm RPC trong cơ sở dữ liệu
 * @param {Record<string, any>} [args={}] - Các tham số truyền vào hàm RPC
 * @returns {Promise<any>} Dữ liệu trả về từ hàm RPC
 */
export async function rpc(name, args = {}) {
  if (!supabase) {
    throw new Error(
      'Chưa cấu hình Supabase. Mở js/core/config.js và điền URL + anon key.'
    );
  }
  const result = await supabase.rpc(name, args);
  return unwrap(result);
}
