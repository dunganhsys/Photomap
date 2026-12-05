/**
 * FILE: js/core/config.js
 * MỤC ĐÍCH: Nơi DUY NHẤT chứa toàn bộ cấu hình dùng chung cho PHOTOMAP.
 * Người không biết lập trình chỉ cần chỉnh sửa các thông tin trong file này
 * (như khóa Supabase, thông tin ngân hàng, hotline hỗ trợ) mà không cần đụng vào code khác.
 *
 * LƯU Ý BẢO MẬT: File này chạy trên trình duyệt nên mọi người đều có thể xem được.
 * TUYỆT ĐỐI KHÔNG dán khóa bí mật (như service_role key của Supabase hay khóa bí mật cổng thanh toán) vào đây.
 */

// ============================================================================
// 1. KẾT NỐI SUPABASE (Khóa công khai - được phép đặt ở trình duyệt)
// Cách lấy: Vào trang quản trị Supabase > Project Settings > API
// - Copy mục "Project URL" dán vào SUPABASE_URL
// - Copy mục "anon / public" key dán vào SUPABASE_ANON_KEY
// ============================================================================
export const SUPABASE_URL = 'DAN_URL_SUPABASE_VAO_DAY';
export const SUPABASE_ANON_KEY = 'DAN_ANON_KEY_VAO_DAY';

// ============================================================================
// 2. THÔNG TIN WEBSITE & HỖ TRỢ KHÁCH HÀNG
// ============================================================================
export const SITE = {
  name: 'PHOTOMAP',
  tagline: 'Bản đồ đặt lịch chụp ảnh & makeup nhanh chóng',
  supportZalo: 'https://zalo.me/0901317823', // Đổi thành link Zalo hỗ trợ của bạn
  supportPhone: '0901317823',              // Đổi thành số điện thoại hỗ trợ
  supportEmail: 'info@photomap.top',        // Đổi thành email hỗ trợ
};

// ============================================================================
// 3. THÔNG TIN NGÂN HÀNG NHẬN PHÍ GIỮ LỊCH
// Lưu ý: Đây là thông tin tài khoản công khai dùng để tạo mã VietQR cho khách
// chuyển khoản phí giữ lịch (mặc định 40.000đ). Không chứa mật khẩu hay mã OTP.
// ============================================================================
export const BANK = {
  bankBin: '0901317823',                  // Mã BIN ngân hàng (VD: MB Bank là 970422, Vietcombank là 970436)
  bankName: 'TP Bank',                // Tên ngân hàng hiển thị cho khách
  accountNumber: '0',        // Đổi thành số tài khoản nhận phí giữ lịch
  accountName: 'NGUYEN VAN A',        // Đổi thành tên chủ tài khoản (viết HOA, không dấu)
};

// ============================================================================
// 4. KHUNG GIỜ CÁC BUỔI TRONG NGÀY (Theo giờ Việt Nam UTC+7)
// ============================================================================
export const SLOTS = [
  { key: 'morning', label: 'Sáng', time: '08:00' },
  { key: 'afternoon', label: 'Chiều', time: '13:00' },
  { key: 'evening', label: 'Tối', time: '18:00' },
];

// ============================================================================
// 5. LOẠI HÌNH THỢ (Nhãn hiển thị và biểu tượng tương ứng)
// ============================================================================
export const KINDS = {
  photo: { label: 'Chụp ảnh', icon: '📷' },
  makeup: { label: 'Makeup', icon: '💄' },
};

// ============================================================================
// 6. BỘ LỌC "CẦN GÌ" Ở THANH TÌM KIẾM
// Ánh xạ trực tiếp sang các tham số (p_kind, p_with_makeup, p_with_outfit)
// của hàm tìm kiếm search_providers trên Supabase.
// ============================================================================
export const SERVICE_FILTERS = [
  {
    key: 'photo',
    label: 'Chụp ảnh',
    kind: 'photo',
    withMakeup: false,
    withOutfit: false,
  },
  {
    key: 'makeup',
    label: 'Makeup',
    kind: 'makeup',
    withMakeup: false,
    withOutfit: false,
  },
  {
    key: 'photo_makeup',
    label: 'Chụp ảnh có makeup',
    kind: 'photo',
    withMakeup: true,
    withOutfit: false,
  },
  {
    key: 'photo_outfit',
    label: 'Chụp ảnh kèm trang phục',
    kind: 'photo',
    withMakeup: false,
    withOutfit: true,
  },
  {
    key: 'photo_makeup_outfit',
    label: 'Chụp ảnh có makeup + trang phục',
    kind: 'photo',
    withMakeup: true,
    withOutfit: true,
  },
];

// ============================================================================
// 7. DANH SÁCH THỂ LOẠI CHỤP ẢNH & MAKEUP
// key: viết liền không dấu dùng để lưu trong cơ sở dữ liệu
// label: tên tiếng Việt hiển thị trên giao diện
// kind: phân loại thuộc chụp ảnh ('photo') hay trang điểm ('makeup')
// ============================================================================
export const STYLES = [
  // Thể loại chụp ảnh
  { key: 'ao-dai', label: 'Áo dài', kind: 'photo' },
  { key: 'couple', label: 'Couple', kind: 'photo' },
  { key: 'ky-yeu', label: 'Kỷ yếu', kind: 'photo' },
  { key: 'cuoi-pre-wedding', label: 'Cưới / Pre-wedding', kind: 'photo' },
  { key: 'chan-dung', label: 'Chân dung', kind: 'photo' },
  { key: 'lookbook', label: 'Lookbook thời trang', kind: 'photo' },
  { key: 'gia-dinh', label: 'Gia đình', kind: 'photo' },
  { key: 'em-be', label: 'Em bé', kind: 'photo' },
  { key: 'san-pham', label: 'Sản phẩm', kind: 'photo' },
  { key: 'su-kien', label: 'Sự kiện', kind: 'photo' },

  // Thể loại makeup
  { key: 'makeup-tu-nhien', label: 'Makeup tự nhiên', kind: 'makeup' },
  { key: 'makeup-douyin', label: 'Makeup Douyin', kind: 'makeup' },
  { key: 'makeup-co-dau', label: 'Makeup cô dâu', kind: 'makeup' },
  { key: 'makeup-du-tiec', label: 'Makeup dự tiệc', kind: 'makeup' },
  { key: 'makeup-ky-yeu', label: 'Makeup kỷ yếu', kind: 'makeup' },
];

// ============================================================================
// 8. TRẠNG THÁI ĐƠN ĐẶT LỊCH (Đủ 10 trạng thái theo cơ sở dữ liệu)
// tone: màu sắc hiển thị nhãn trạng thái ('info' | 'warning' | 'success' | 'danger' | 'muted')
// ============================================================================
export const BOOKING_STATUS = {
  pending_payment: { label: 'Chờ thanh toán phí giữ lịch', tone: 'warning' },
  awaiting_provider: { label: 'Chờ thợ xác nhận', tone: 'info' },
  confirmed: { label: 'Đã xác nhận', tone: 'success' },
  completed: { label: 'Đã hoàn thành', tone: 'success' },
  cancelled_by_customer: { label: 'Khách đã hủy', tone: 'muted' },
  cancelled_by_provider: { label: 'Thợ đã hủy', tone: 'danger' },
  expired: { label: 'Đã hết hạn', tone: 'muted' },
  no_show_customer: { label: 'Khách không đến', tone: 'danger' },
  no_show_provider: { label: 'Thợ không đến', tone: 'danger' },
  disputed: { label: 'Đang tranh chấp', tone: 'danger' },
};

// ============================================================================
// 9. CẤU HÌNH BẢN ĐỒ LEAFLET + OPENSTREETMAP
// ============================================================================
export const MAP = {
  defaultCenter: [10.815, 106.665], // Tọa độ mặc định tại TP.HCM
  defaultZoom: 12,
  tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
};

// ============================================================================
// 10. GIỚI HẠN HỆ THỐNG (Ảnh mẫu, dung lượng tải lên, ứng tuyển)
// ============================================================================
export const LIMITS = {
  portfolioMin: 10,        // Số ảnh mẫu tối thiểu của thợ
  portfolioMax: 20,        // Số ảnh mẫu tối đa của thợ
  imageMaxBytes: 400000,   // Dung lượng ảnh tối đa sau khi nén (400 KB)
  imageMaxWidth: 1600,     // Chiều rộng ảnh tối đa sau khi nén (1600 px)
  applicantsPerRequest: 5, // Tối đa 5 thợ ứng tuyển cho 1 yêu cầu chụp
};

// ============================================================================
// 11. TÊN KHO LƯU TRỮ ẢNH (SUPABASE STORAGE BUCKETS)
// ============================================================================
export const BUCKETS = {
  portfolio: 'portfolio',       // Kho ảnh mẫu (công khai xem)
  verification: 'verification', // Kho ảnh xác minh giấy tờ (riêng tư)
};

// ============================================================================
// 12. MÚI GIỜ CHUẨN CỦA HỆ THỐNG
// ============================================================================
export const TIMEZONE = 'Asia/Ho_Chi_Minh';

/**
 * Kiểm tra xem người dùng đã điền cấu hình Supabase thật hay chưa.
 * Trả về false nếu SUPABASE_URL hoặc SUPABASE_ANON_KEY vẫn đang là chuỗi giữ chỗ hoặc bị bỏ trống.
 */
export function isConfigured() {
  const urlValid =
    typeof SUPABASE_URL === 'string' &&
    SUPABASE_URL.trim() !== '' &&
    SUPABASE_URL !== 'DAN_URL_SUPABASE_VAO_DAY';

  const keyValid =
    typeof SUPABASE_ANON_KEY === 'string' &&
    SUPABASE_ANON_KEY.trim() !== '' &&
    SUPABASE_ANON_KEY !== 'DAN_ANON_KEY_VAO_DAY';

  return urlValid && keyValid;
}
