/**
 * FILE: js/core/auth.js
 * MỤC ĐÍCH: Mọi thao tác đăng ký / đăng nhập / hồ sơ người dùng nằm ở đây.
 * Mọi lỗi được dịch sang tiếng Việt thân thiện (qua friendlyError).
 *
 * LƯU Ý: thợ được nhận diện bằng việc CÓ một dòng hồ sơ thợ (isProvider),
 * KHÔNG dựa vào profiles.role (người dùng không tự đổi được role).
 * Bảo mật thật nằm ở RLS của cơ sở dữ liệu, file này chỉ phục vụ giao diện.
 */

import { supabase, friendlyError } from './supabase.js';
import { safeNextUrl } from './utils.js';

const PROFILE_COLUMNS = 'id, role, full_name, phone, avatar_url, banned, created_at';

// Bộ nhớ đệm trong trang (undefined = chưa tải, null = đã tải nhưng không có)
let cache = { profile: undefined, provider: undefined };
const clearCache = () => {
  cache = { profile: undefined, provider: undefined };
};

function client() {
  if (!supabase) {
    throw new Error('Chưa cấu hình Supabase. Mở js/core/config.js và điền URL + anon key.');
  }
  return supabase;
}

function fail(error) {
  throw new Error(friendlyError(error), { cause: error });
}

// ---------------------------------------------------------------------------
// PHIÊN ĐĂNG NHẬP
// ---------------------------------------------------------------------------

/** Phiên đăng nhập hiện tại hoặc null. */
export async function getSession() {
  const { data, error } = await client().auth.getSession();
  if (error) fail(error);
  return data.session ?? null;
}

/** Người dùng hiện tại hoặc null. */
export async function getUser() {
  const session = await getSession();
  return session?.user ?? null;
}

// ---------------------------------------------------------------------------
// ĐĂNG KÝ / ĐĂNG NHẬP / ĐĂNG XUẤT
// ---------------------------------------------------------------------------

/**
 * Đăng ký bằng email. Họ tên được gửi qua options.data.full_name
 * (trigger trong cơ sở dữ liệu dùng nó để tạo hồ sơ).
 * Trả về { user, needsEmailConfirmation }.
 */
export async function signUpEmail({ email, password, fullName, next = '/index.html' }) {
  const { data, error } = await client().auth.signUp({
    email: String(email ?? '').trim(),
    password,
    options: {
      data: { full_name: String(fullName ?? '').trim() },
      emailRedirectTo: `${location.origin}/login.html?next=${encodeURIComponent(safeNextUrl(next))}`,
    },
  });
  if (error) fail(error);
  clearCache();
  return { user: data.user ?? null, needsEmailConfirmation: !data.session };
}

/** Đăng nhập bằng email + mật khẩu. */
export async function signInEmail({ email, password }) {
  const { data, error } = await client().auth.signInWithPassword({
    email: String(email ?? '').trim(),
    password,
  });
  if (error) fail(error);
  clearCache();
  return data;
}

/** Đăng nhập bằng Google. Sau khi xong sẽ quay về login.html?next=... */
export async function signInGoogle({ next = '/index.html' } = {}) {
  const { error } = await client().auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${location.origin}/login.html?next=${encodeURIComponent(safeNextUrl(next))}`,
    },
  });
  if (error) fail(error);
}

/** Đăng xuất và xóa bộ nhớ đệm. */
export async function signOut() {
  const { error } = await client().auth.signOut();
  clearCache();
  if (error) fail(error);
}

/** Gửi email đặt lại mật khẩu. */
export async function sendPasswordReset(email) {
  const { error } = await client().auth.resetPasswordForEmail(String(email ?? '').trim(), {
    redirectTo: `${location.origin}/login.html?mode=reset`,
  });
  if (error) fail(error);
}

/** Đặt mật khẩu mới (dùng sau khi bấm link trong email đặt lại). */
export async function updatePassword(newPassword) {
  const { error } = await client().auth.updateUser({ password: newPassword });
  if (error) fail(error);
}

// ---------------------------------------------------------------------------
// HỒ SƠ NGƯỜI DÙNG & HỒ SƠ THỢ
// ---------------------------------------------------------------------------

/** Hồ sơ (bảng profiles) của chính mình, hoặc null. force = true thì tải lại. */
export async function getProfile({ force = false } = {}) {
  if (!force && cache.profile !== undefined) return cache.profile;
  const user = await getUser();
  if (!user) {
    cache.profile = null;
    return null;
  }
  const { data, error } = await client()
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', user.id)
    .maybeSingle();
  if (error) fail(error);
  cache.profile = data ?? null;
  return cache.profile;
}

/** Hồ sơ thợ của chính mình (gồm zalo_link) qua hàm get_my_provider, hoặc null. */
export async function getMyProvider({ force = false } = {}) {
  if (!force && cache.provider !== undefined) return cache.provider;
  const user = await getUser();
  if (!user) {
    cache.provider = null;
    return null;
  }
  const { data, error } = await client().rpc('get_my_provider');
  if (error) fail(error);
  const row = Array.isArray(data) ? data[0] : data;
  cache.provider = row ?? null;
  return cache.provider;
}

/**
 * Trạng thái đăng nhập đầy đủ:
 * { user, profile, provider, isAdmin, isProvider }
 * isProvider = có hồ sơ thợ (bất kể đang chờ duyệt hay đã duyệt).
 */
export async function getAuthState({ force = false } = {}) {
  const user = await getUser();
  if (!user) {
    return { user: null, profile: null, provider: null, isAdmin: false, isProvider: false };
  }
  const [profile, provider] = await Promise.all([
    getProfile({ force }),
    getMyProvider({ force }),
  ]);
  return {
    user,
    profile,
    provider,
    isAdmin: profile?.role === 'admin',
    isProvider: provider !== null,
  };
}

/** Cập nhật hồ sơ của chính mình (chỉ họ tên, số điện thoại, ảnh đại diện). */
export async function updateProfile({ full_name, phone, avatar_url } = {}) {
  const user = await getUser();
  if (!user) throw new Error('Bạn chưa đăng nhập.');

  const patch = {};
  if (full_name !== undefined) patch.full_name = full_name;
  if (phone !== undefined) patch.phone = phone;
  if (avatar_url !== undefined) patch.avatar_url = avatar_url;
  if (Object.keys(patch).length === 0) return getProfile({ force: true });

  const { data, error } = await client()
    .from('profiles')
    .update(patch)
    .eq('id', user.id)
    .select(PROFILE_COLUMNS)
    .single();
  if (error) fail(error);
  clearCache();
  return data;
}

// ---------------------------------------------------------------------------
// SỰ KIỆN & KIỂM TRA KHÓA TÀI KHOẢN
// ---------------------------------------------------------------------------

/**
 * Lắng nghe thay đổi đăng nhập/đăng xuất. Trả về hàm hủy đăng ký.
 * callback(event, session). Bộ nhớ đệm tự xóa mỗi khi trạng thái đổi.
 */
export function onAuthChange(callback) {
  const { data } = client().auth.onAuthStateChange((event, session) => {
    clearCache();
    // Hoãn một nhịp để callback có thể gọi Supabase an toàn mà không bị kẹt
    setTimeout(() => callback(event, session), 0);
  });
  return () => data.subscription.unsubscribe();
}

/** Nếu tài khoản bị khóa: đăng xuất rồi báo lỗi tiếng Việt. */
export async function requireNotBanned(profile) {
  if (profile?.banned) {
    try {
      await signOut();
    } catch {
      /* bỏ qua lỗi đăng xuất, vẫn báo khóa */
    }
    throw new Error('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ hỗ trợ.');
  }
}
