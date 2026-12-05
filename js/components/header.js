/**
 * FILE: js/components/header.js
 * MỤC ĐÍCH: Thanh đầu trang dùng chung cho mọi trang: logo, điều hướng, nút đăng nhập/đăng ký
 * (hoặc chuông thông báo + menu tài khoản khi đã đăng nhập).
 *
 * CÁCH DÙNG: trang HTML có <header id="site-header"></header>, rồi trong js/pages/xxx.js:
 *   import { mountHeader } from '/js/components/header.js';
 *   mountHeader({ active: 'home' });   // active: 'home' | 'board' | 'help' (hoặc bỏ trống)
 */

import { h, safeNextUrl } from '/js/core/utils.js';
import { SITE } from '/js/core/config.js';
import { getOptionalAuth } from '/js/core/guard.js';
import { signOut } from '/js/core/auth.js';
import { formatRelative } from '/js/core/format.js';
import { countUnread, listMine, markRead, markAllRead } from '/js/services/notifications.js';
import { toast } from '/js/components/toast.js';

const NAV_ITEMS = [
  { key: 'home', label: 'Tìm thợ', href: '/index.html' },
  { key: 'board', label: 'Bảng yêu cầu', href: '/board.html' },
  { key: 'help', label: 'Trợ giúp', href: '/help.html' },
];

/**
 * Gắn hành vi mở/đóng cho một menu thả xuống.
 * Đóng khi bấm ra ngoài hoặc nhấn Esc. Trả về hàm setOpen(true|false).
 */
function makeDropdown(trigger, panel, onOpen) {
  panel.hidden = true;
  const setOpen = (open) => {
    panel.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (open && onOpen) onOpen();
  };
  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    setOpen(panel.hidden);
  });
  document.addEventListener('click', (event) => {
    if (!panel.hidden && !panel.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      setOpen(false);
      trigger.focus();
    }
  });
  return setOpen;
}

/** Chuông thông báo + danh sách thả xuống. */
function buildBell() {
  const badge = h('span', { class: 'badge-count', hidden: true });
  const bell = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Thông báo', 'aria-expanded': 'false' }, '🔔', badge);
  const list = h('div', { style: { maxHeight: '360px', overflowY: 'auto' } });
  const panel = h('div', { class: 'user-menu-list', style: { minWidth: '300px' } }, list);

  const setBadge = (n) => {
    badge.textContent = n > 99 ? '99+' : String(n);
    badge.hidden = n <= 0;
  };

  async function loadList() {
    list.replaceChildren(h('div', { class: 'spinner' }));
    try {
      const items = await listMine({ limit: 20 });
      if (items.length === 0) {
        list.replaceChildren(h('p', { class: 'muted small', style: { padding: '12px' } }, 'Chưa có thông báo nào.'));
        return;
      }
      const markAll = h('button', {
        type: 'button',
        onClick: async () => {
          try {
            await markAllRead();
            setBadge(0);
            loadList();
          } catch (error) {
            toast.error(error.message);
          }
        },
      }, 'Đánh dấu đã đọc tất cả');
      list.replaceChildren(
        markAll,
        items.map((item) =>
          h('button', {
            type: 'button',
            onClick: async () => {
              try {
                if (!item.is_read) await markRead(item.id);
              } catch {
                /* bỏ qua, vẫn cho chuyển trang */
              }
              if (item.link) location.href = safeNextUrl(item.link, '/index.html');
            },
          },
          h('strong', {}, (item.is_read ? '' : '● ') + item.title),
          h('div', { class: 'muted small' }, item.body),
          h('div', { class: 'muted small' }, formatRelative(item.created_at)))
        )
      );
    } catch (error) {
      list.replaceChildren(h('p', { class: 'small', style: { padding: '12px' } }, error.message));
    }
  }

  makeDropdown(bell, panel, loadList);
  countUnread().then(setBadge);
  return h('div', { class: 'user-menu' }, bell, panel);
}

/** Menu tài khoản (avatar). */
function buildUserMenu(state) {
  const name = state.profile?.full_name || state.user.email || '?';
  const avatarUrl = state.profile?.avatar_url;
  const avatar = avatarUrl
    ? h('img', { class: 'avatar', src: avatarUrl, alt: '' })
    : h('span', { class: 'avatar', 'aria-hidden': 'true' }, name.trim().charAt(0).toUpperCase());
  const trigger = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Menu tài khoản', 'aria-expanded': 'false' }, avatar);

  const entries = [
    { label: 'Đơn của tôi', href: '/account/bookings.html' },
    { label: 'Yêu cầu của tôi', href: '/account/requests.html' },
    { label: 'Thợ đã lưu', href: '/account/favorites.html' },
    state.isProvider && { label: 'Khu vực thợ', href: '/studio/dashboard.html' },
    state.isAdmin && { label: 'Quản trị', href: '/admin/dashboard.html' },
    { label: 'Cài đặt', href: '/account/settings.html' },
  ].filter(Boolean);

  const logout = h('button', {
    type: 'button',
    onClick: async () => {
      try {
        await signOut();
        location.href = '/index.html';
      } catch (error) {
        toast.error(error.message);
      }
    },
  }, 'Đăng xuất');

  const panel = h('div', { class: 'user-menu-list' },
    h('div', { class: 'muted small', style: { padding: '8px 12px' } }, name),
    entries.map((entry) => h('a', { href: entry.href }, entry.label)),
    logout
  );
  makeDropdown(trigger, panel);
  return h('div', { class: 'user-menu' }, trigger, panel);
}

/** Gắn thanh đầu trang vào <header id="site-header">. */
export async function mountHeader({ active } = {}) {
  const root = document.getElementById('site-header');
  if (!root) return;
  root.classList.add('site-header');

  const nav = h('nav', { class: 'nav', id: 'main-nav', 'aria-label': 'Điều hướng chính' },
    NAV_ITEMS.map((item) => h('a', { href: item.href, 'aria-current': item.key === active ? 'page' : null }, item.label))
  );
  const toggle = h('button', {
    class: 'icon-btn menu-toggle', type: 'button', 'aria-label': 'Mở menu', 'aria-expanded': 'false', 'aria-controls': 'main-nav',
    onClick: () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    },
  }, '☰');
  const actions = h('div', { class: 'header-actions' });

  root.replaceChildren(
    h('div', { class: 'container bar' },
      h('a', { class: 'brand', href: '/index.html' }, SITE.name),
      nav,
      actions,
      toggle)
  );

  const state = await getOptionalAuth();
  if (state.user) {
    actions.replaceChildren(buildBell(), buildUserMenu(state));
  } else {
    actions.replaceChildren(
      h('a', { class: 'btn btn-ghost btn-sm', href: '/signup.html?as=provider' }, 'Dành cho thợ'),
      h('a', { class: 'btn btn-secondary btn-sm', href: '/login.html' }, 'Đăng nhập'),
      h('a', { class: 'btn btn-primary btn-sm', href: '/signup.html' }, 'Đăng ký')
    );
  }
}
