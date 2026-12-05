/**
 * FILE: js/core/format.js
 * MỤC ĐÍCH: Mọi định dạng hiển thị (tiền, ngày giờ, khoảng cách, trạng thái) nằm ở đây
 * để giao diện toàn site thống nhất. Toàn bộ là hàm thuần, không đụng DOM.
 *
 * LƯU Ý VỀ NGÀY: cột `day` trong cơ sở dữ liệu là chuỗi 'YYYY-MM-DD' KHÔNG có múi giờ.
 * Ta tách năm/tháng/ngày bằng tay, KHÔNG dùng new Date('2026-12-12') (sẽ bị lệch múi giờ).
 * Các mốc thời gian có múi giờ (created_at, expires_at...) luôn hiển thị theo giờ Việt Nam.
 */

import { SLOTS, BOOKING_STATUS, KINDS, TIMEZONE } from './config.js';

const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const DAY_MS = 86400000;
const VN_OFFSET_HOURS = 7; // Việt Nam không có giờ mùa hè, luôn UTC+7

const pad = (n) => String(n).padStart(2, '0');

/** Tách 'YYYY-MM-DD' thành { y, m, d } hoặc null nếu sai định dạng. */
function parseDay(dayStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dayStr ?? ''));
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

/** Số mili-giây (UTC) của nửa đêm ngày đó, chỉ dùng để cộng trừ ngày. */
function dayToUtcMs(parts) {
  return Date.UTC(parts.y, parts.m - 1, parts.d);
}

/** Lấy các thành phần ngày giờ của một mốc thời gian theo GIỜ VIỆT NAM. */
function vnParts(date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value ?? '00';
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour'), min: get('minute') };
}

function toDate(iso) {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

// ---------------------------------------------------------------------------
// TIỀN
// ---------------------------------------------------------------------------

/** formatMoney(1200000) => "1.200.000đ"; rỗng/sai => "—" */
export function formatMoney(n) {
  if (n === null || n === undefined || n === '') return '—';
  const value = Number(n);
  if (!Number.isFinite(value)) return '—';
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
}

// ---------------------------------------------------------------------------
// NGÀY (chuỗi 'YYYY-MM-DD')
// ---------------------------------------------------------------------------

/** formatDate('2026-12-12') => "12/12/2026" */
export function formatDate(dayStr) {
  const p = parseDay(dayStr);
  return p ? `${pad(p.d)}/${pad(p.m)}/${p.y}` : '—';
}

/** formatDateLong('2026-12-12') => "Thứ Bảy, 12/12/2026" */
export function formatDateLong(dayStr) {
  const p = parseDay(dayStr);
  if (!p) return '—';
  const weekday = WEEKDAYS[new Date(dayToUtcMs(p)).getUTCDay()];
  return `${weekday}, ${pad(p.d)}/${pad(p.m)}/${p.y}`;
}

/** Ngày hôm nay theo giờ Việt Nam, dạng 'YYYY-MM-DD'. */
export function todayVN() {
  const p = vnParts(new Date());
  return `${p.y}-${p.m}-${p.d}`;
}

/** addDays('2026-12-30', 3) => '2027-01-02' (cộng/trừ ngày, không lệch múi giờ). */
export function addDays(dayStr, n) {
  const p = parseDay(dayStr);
  if (!p) return '';
  const date = new Date(dayToUtcMs(p) + Number(n) * DAY_MS);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Ngày đó đã trước hôm nay (giờ VN) chưa? */
export function isPastDay(dayStr) {
  if (!parseDay(dayStr)) return false;
  return String(dayStr).slice(0, 10) < todayVN();
}

/** Số ngày từ a đến b (b - a). Ví dụ daysBetween('2026-12-01','2026-12-05') => 4 */
export function daysBetween(a, b) {
  const pa = parseDay(a);
  const pb = parseDay(b);
  if (!pa || !pb) return 0;
  return Math.round((dayToUtcMs(pb) - dayToUtcMs(pa)) / DAY_MS);
}

// ---------------------------------------------------------------------------
// MỐC THỜI GIAN (ISO có múi giờ) - hiển thị theo giờ Việt Nam
// ---------------------------------------------------------------------------

/** formatDateTime('2026-12-12T07:30:00Z') => "14:30 · 12/12/2026" */
export function formatDateTime(iso) {
  const date = toDate(iso);
  if (!date) return '—';
  const p = vnParts(date);
  return `${p.h}:${p.min} · ${p.d}/${p.m}/${p.y}`;
}

/** "vừa xong", "5 phút trước", "3 giờ trước", "2 ngày trước"; quá 30 ngày thì hiện ngày giờ. */
export function formatRelative(iso) {
  const date = toDate(iso);
  if (!date) return '—';
  const diff = Date.now() - date.getTime();
  if (diff < 0) return formatDateTime(iso);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days <= 30) return `${days} ngày trước`;
  return formatDateTime(iso);
}

/** "còn 11 giờ 20 phút", "còn 25 phút", đã qua => "đã hết hạn". */
export function formatCountdown(iso) {
  const date = toDate(iso);
  if (!date) return '—';
  const ms = date.getTime() - Date.now();
  if (ms <= 0) return 'đã hết hạn';
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days >= 1) return hours ? `còn ${days} ngày ${hours} giờ` : `còn ${days} ngày`;
  if (hours >= 1) return minutes ? `còn ${hours} giờ ${minutes} phút` : `còn ${hours} giờ`;
  return `còn ${minutes} phút`;
}

// ---------------------------------------------------------------------------
// BUỔI TRONG NGÀY
// ---------------------------------------------------------------------------

const findSlot = (key) => SLOTS.find((s) => s.key === key);

/** slotLabel('morning') => "Sáng" */
export function slotLabel(key) {
  return findSlot(key)?.label ?? '';
}

/** slotTime('morning') => "08:00" */
export function slotTime(key) {
  return findSlot(key)?.time ?? '';
}

/** slotText('morning') => "Sáng (08:00)" */
export function slotText(key) {
  const slot = findSlot(key);
  return slot ? `${slot.label} (${slot.time})` : '';
}

/** Thời điểm bắt đầu buổi (mili-giây UTC) theo giờ Việt Nam. NaN nếu dữ liệu sai. */
export function slotStartMs(dayStr, slotKey) {
  const p = parseDay(dayStr);
  const time = slotTime(slotKey);
  if (!p || !time) return NaN;
  const [hh, mm] = time.split(':').map(Number);
  return Date.UTC(p.y, p.m - 1, p.d, hh - VN_OFFSET_HOURS, mm);
}

// ---------------------------------------------------------------------------
// KHOẢNG CÁCH, ĐÁNH GIÁ, TRẠNG THÁI, KHÁC
// ---------------------------------------------------------------------------

/** formatDistance(0.85) => "850 m"; formatDistance(3.4) => "3,4 km" */
export function formatDistance(km) {
  if (km === null || km === undefined || km === '') return '—';
  const value = Number(km);
  if (!Number.isFinite(value) || value < 0) return '—';
  if (value < 1) return `${Math.round(value * 1000)} m`;
  return `${value.toFixed(1).replace('.', ',')} km`;
}

/** formatRating(4.8, 23) => "4,8 ★ (23)"; chưa có => "Chưa có đánh giá" */
export function formatRating(avg, count) {
  const value = Number(avg);
  if (!Number(count) || !Number.isFinite(value) || value <= 0) return 'Chưa có đánh giá';
  return `${value.toFixed(1).replace('.', ',')} ★ (${Number(count)})`;
}

/** bookingStatus('confirmed') => { label: 'Đã xác nhận', tone: 'success' } */
export function bookingStatus(status) {
  return BOOKING_STATUS[status] ?? { label: String(status ?? ''), tone: 'muted' };
}

export function kindLabel(kind) {
  return KINDS[kind]?.label ?? String(kind ?? '');
}

export function kindIcon(kind) {
  return KINDS[kind]?.icon ?? '';
}

/** Mã đơn ngắn để hiển thị: 8 ký tự đầu của uuid, viết hoa. */
export function shortCode(uuid) {
  return String(uuid ?? '').replace(/-/g, '').slice(0, 8).toUpperCase();
}

/** formatPhone('0901234567') => "0901 234 567"; không đúng dạng thì giữ nguyên. */
export function formatPhone(text) {
  if (text === null || text === undefined) return '';
  let digits = String(text).replace(/\D/g, '');
  if (digits.startsWith('84') && digits.length === 11) digits = '0' + digits.slice(2);
  if (digits.length !== 10) return String(text);
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
}
