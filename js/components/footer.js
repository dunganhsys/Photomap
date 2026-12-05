/**
 * FILE: js/components/footer.js
 * MỤC ĐÍCH: Chân trang dùng chung: giới thiệu ngắn, liên kết, thông tin hỗ trợ.
 * Thông tin hỗ trợ (Zalo, điện thoại, email) lấy từ SITE trong js/core/config.js.
 *
 * CÁCH DÙNG: trang HTML có <footer id="site-footer"></footer>, rồi gọi mountFooter().
 */

import { h, isSafeHttpUrl } from '/js/core/utils.js';
import { SITE } from '/js/core/config.js';

const EXPLORE_LINKS = [
  { label: 'Tìm thợ chụp ảnh, makeup', href: '/index.html' },
  { label: 'Bảng yêu cầu chụp', href: '/board.html' },
  { label: 'Trợ giúp', href: '/help.html' },
  { label: 'Dành cho thợ', href: '/signup.html?as=provider' },
];

const LEGAL_LINKS = [
  { label: 'Điều khoản sử dụng', href: '/legal/terms.html' },
  { label: 'Chính sách bảo mật', href: '/legal/privacy.html' },
  { label: 'Chính sách đặt lịch và hoàn phí', href: '/legal/booking-policy.html' },
  { label: 'Quy định đánh giá', href: '/legal/review-policy.html' },
  { label: 'Giới thiệu', href: '/legal/about.html' },
  { label: 'Liên hệ', href: '/legal/contact.html' },
];

const linkList = (links) => h('ul', {}, links.map((link) => h('li', {}, h('a', { href: link.href }, link.label))));

/** Gắn chân trang vào <footer id="site-footer">. */
export function mountFooter() {
  const root = document.getElementById('site-footer');
  if (!root) return;
  root.classList.add('site-footer');

  // Chỉ hiện liên kết hỗ trợ khi giá trị hợp lệ
  const phoneDigits = String(SITE.supportPhone ?? '').replace(/[^\d+]/g, '');
  const support = [
    isSafeHttpUrl(SITE.supportZalo) && h('li', {}, h('a', { href: SITE.supportZalo, target: '_blank' }, 'Zalo hỗ trợ')),
    phoneDigits && h('li', {}, h('a', { href: `tel:${phoneDigits}` }, SITE.supportPhone)),
    SITE.supportEmail && h('li', {}, h('a', { href: `mailto:${SITE.supportEmail}` }, SITE.supportEmail)),
  ].filter(Boolean);

  root.replaceChildren(
    h('div', { class: 'container' },
      h('div', { class: 'footer-grid' },
        h('div', {},
          h('h3', {}, SITE.name),
          h('p', {}, SITE.tagline),
          h('ul', {}, support)),
        h('div', {}, h('h3', {}, 'Khám phá'), linkList(EXPLORE_LINKS)),
        h('div', {}, h('h3', {}, 'Thông tin'), linkList(LEGAL_LINKS))),
      h('p', { class: 'footer-copy' }, `© ${new Date().getFullYear()} ${SITE.name}. Đã đăng ký bản quyền.`))
  );
}
