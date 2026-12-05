/**
 * FILE: js/services/notifications.js
 * MỤC ĐÍCH: Đọc thông báo của chính người dùng và đánh dấu đã đọc.
 * (Thông báo do hệ thống tạo trong cơ sở dữ liệu; trình duyệt chỉ đọc và đánh dấu đã đọc.
 * Quy tắc RLS đảm bảo mỗi người chỉ thấy thông báo của mình.)
 */

import { supabase, unwrap } from '/js/core/supabase.js';

const COLUMNS = 'id, title, body, link, is_read, created_at';

function client() {
  if (!supabase) throw new Error('Chưa cấu hình Supabase. Mở js/core/config.js và điền URL + anon key.');
  return supabase;
}

/** Số thông báo chưa đọc. Lỗi thì trả về 0 (không làm hỏng giao diện). */
export async function countUnread() {
  try {
    const { count, error } = await client()
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('is_read', false);
    if (error) return 0;
    return count ?? 0;
  } catch {
    return 0;
  }
}

/** Danh sách thông báo mới nhất của tôi. */
export async function listMine({ limit = 20 } = {}) {
  const result = await client()
    .from('notifications')
    .select(COLUMNS)
    .order('created_at', { ascending: false })
    .limit(limit);
  return unwrap(result) ?? [];
}

/** Đánh dấu một thông báo đã đọc. */
export async function markRead(id) {
  const result = await client().from('notifications').update({ is_read: true }).eq('id', id);
  unwrap(result);
}

/** Đánh dấu tất cả thông báo chưa đọc là đã đọc. */
export async function markAllRead() {
  const result = await client().from('notifications').update({ is_read: true }).eq('is_read', false);
  unwrap(result);
}
