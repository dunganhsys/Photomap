/**
 * FILE: js/core/utils.js
 * MỤC ĐÍCH: Tập hợp các hàm tiện ích dùng chung cho toàn bộ website PHOTOMAP.
 * Ưu tiên tính AN TOÀN (chống XSS, chống chuyển hướng độc hại) và đơn giản,
 * không phụ thuộc thư viện ngoài, không dùng biến toàn cục.
 */

// ============================================================================
// 1. CHỐNG XSS & TẠO PHẦN TỬ DOM AN TOÀN
// ============================================================================

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Chuyển đổi các ký tự HTML đặc biệt (& < > " ') sang dạng an toàn để chống XSS.
 * Nhận null/undefined trả về chuỗi rỗng; nhận số trả về chuỗi tương ứng.
 *
 * Ví dụ: escapeHtml('<script>alert("hi")</script>')
 * => '&lt;script&gt;alert(&quot;hi&quot;)&lt;/script&gt;'
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char]);
}

/**
 * Hàm phụ hỗ trợ gắn các phần tử con vào DOM một cách an toàn.
 * Chuỗi và số luôn được tạo bằng createTextNode, TUYỆT ĐỐI không dùng innerHTML.
 */
function appendChildSafe(parent, child) {
  if (child === null || child === undefined || child === false || child === true) {
    return;
  }
  if (Array.isArray(child)) {
    for (const item of child) {
      appendChildSafe(parent, item);
    }
    return;
  }
  if (child instanceof Node) {
    parent.appendChild(child);
    return;
  }
  parent.appendChild(document.createTextNode(String(child)));
}

const URL_ATTRS = new Set([
  'href',
  'src',
  'action',
  'formaction',
  'poster',
  'data',
]);

/**
 * Hàm phụ (nội bộ) kiểm tra giá trị URL trước khi gán vào các thuộc tính chứa đường dẫn
 * (href, src, action, formaction, poster, data) để chặn XSS qua giao thức độc hại.
 * - Cắt khoảng trắng đầu/cuối, loại bỏ ký tự điều khiển và khoảng trắng trong tiền tố giao thức.
 * - Cho phép đường dẫn tương đối ('/', './', '../', '#', '?' hoặc không có giao thức)
 *   và các giao thức http:, https:, mailto:, tel:.
 * - Cho phép data:image/ (png, jpeg, webp, gif) CHỈ với thuộc tính src của thẻ <img> (chặn svg+xml).
 */
function isAllowedUrlAttr(value, attrName = '', tagName = '') {
  const trimmed = String(value).trim();
  if (!trimmed) return true;

  // Loại bỏ ký tự điều khiển và khoảng trắng để chặn mẹo ẩn giao thức như "java\tscript:"
  const cleaned = trimmed.replace(/[\x00-\x1f\x7f\s]+/g, '');

  // Đường dẫn tương đối bắt đầu bằng '/', './', '../', '#', '?'
  if (/^(\/|\.\.?\/|#|\?)/.test(cleaned)) {
    return true;
  }

  // Đường dẫn tương đối không có giao thức (không có dấu ':' trước '/', '?', '#')
  const beforeDelimiter = cleaned.split(/[/?#]/)[0];
  if (!beforeDelimiter.includes(':')) {
    return true;
  }

  const lowerCleaned = cleaned.toLowerCase();

  // Các giao thức an toàn được phép
  if (/^(https?|mailto|tel):/.test(lowerCleaned)) {
    return true;
  }

  // Cho phép data:image/ (png, jpeg, webp, gif) chỉ cho thuộc tính src của thẻ <img>
  if (
    attrName.toLowerCase() === 'src' &&
    tagName.toLowerCase() === 'img' &&
    /^data:image\/(png|jpeg|webp|gif)[;,]/.test(lowerCleaned)
  ) {
    return true;
  }

  return false;
}

/**
 * Tạo phần tử DOM an toàn thay cho việc nối chuỗi HTML.
 * Hỗ trợ: class/className, dataset (object), style (object), sự kiện onXxx (chỉ nhận hàm),
 * thuộc tính boolean (disabled, checked, hidden...), kiểm tra an toàn cho thuộc tính URL,
 * tự gắn rel="noopener noreferrer" khi target="_blank", và các thuộc tính khác qua setAttribute.
 *
 * Ví dụ:
 * h('button', { class: 'btn', onClick: () => alert('OK') }, 'Đặt lịch')
 */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);

  if (attrs && typeof attrs === 'object') {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === null || value === undefined) continue;

      // Chặn mọi thuộc tính sự kiện bắt đầu bằng "on" nếu giá trị không phải là hàm
      if (/^on/i.test(key)) {
        if (typeof value === 'function') {
          const eventName = key.slice(2).toLowerCase();
          el.addEventListener(eventName, value);
        }
        continue;
      }

      // Gán class hoặc className
      if (key === 'class' || key === 'className') {
        el.className = String(value);
        continue;
      }

      // Gán dataset (VD: { id: '123' } -> data-id="123")
      if (key === 'dataset' && typeof value === 'object') {
        for (const [dataKey, dataVal] of Object.entries(value)) {
          if (dataVal !== null && dataVal !== undefined) {
            el.dataset[dataKey] = String(dataVal);
          }
        }
        continue;
      }

      // Gán style (VD: { color: '#d4af37', fontWeight: 'bold' })
      if (key === 'style' && typeof value === 'object') {
        for (const [styleKey, styleVal] of Object.entries(value)) {
          if (styleVal !== null && styleVal !== undefined) {
            el.style[styleKey] = String(styleVal);
          }
        }
        continue;
      }

      // Xử lý thuộc tính dạng boolean (disabled, checked, hidden, required...)
      if (typeof value === 'boolean') {
        if (key in el) {
          el[key] = value;
        }
        if (value) {
          el.setAttribute(key, '');
        }
        continue;
      }

      // Kiểm tra an toàn trước khi gán các thuộc tính chứa URL
      const lowerKey = key.toLowerCase();
      if (URL_ATTRS.has(lowerKey)) {
        if (!isAllowedUrlAttr(value, lowerKey, tag)) {
          console.warn(
            `[PHOTOMAP] Đã chặn giá trị URL không an toàn cho thuộc tính "${key}".`
          );
          continue;
        }
      }

      // Các thuộc tính thông thường khác
      el.setAttribute(key, String(value));
    }

    // Tự động gắn rel="noopener noreferrer" khi mở tab mới bằng target="_blank" mà chưa có rel
    if (
      el.getAttribute('target') === '_blank' &&
      !el.hasAttribute('rel')
    ) {
      el.setAttribute('rel', 'noopener noreferrer');
    }
  }

  appendChildSafe(el, children);
  return el;
}

// ============================================================================
// 2. TRUY VẤN & THAO TÁC DOM
// ============================================================================

/**
 * Tìm phần tử đầu tiên khớp bộ chọn CSS (viết gọn cho querySelector).
 *
 * Ví dụ: qs('#search-form')
 */
export function qs(selector, root = document) {
  return root.querySelector(selector);
}

/**
 * Tìm tất cả phần tử khớp bộ chọn CSS và trả về mảng thật (Array).
 *
 * Ví dụ: qsa('.card').forEach((el) => console.log(el))
 */
export function qsa(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

/**
 * Xóa toàn bộ phần tử con bên trong một node DOM.
 *
 * Ví dụ: clearNode(qs('#result-list'))
 */
export function clearNode(node) {
  if (!node) return;
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

// ============================================================================
// 3. ĐIỀU KHIỂN THỜI GIAN
// ============================================================================

/**
 * Trì hoãn gọi hàm cho đến khi người dùng ngừng thao tác trong khoảng `wait` mili-giây.
 * Hữu ích cho ô tìm kiếm hoặc sự kiện cuộn/đổi kích thước màn hình.
 *
 * Ví dụ: const onSearch = debounce((q) => fetchResults(q), 300);
 */
export function debounce(fn, wait = 300) {
  let timerId = null;
  return function debounced(...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() => {
      fn.apply(this, args);
    }, wait);
  };
}

/**
 * Tạm dừng thực thi trong một khoảng thời gian (tính bằng mili-giây).
 *
 * Ví dụ: await sleep(500);
 */
export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ============================================================================
// 4. ĐỌC & CẬP NHẬT THAM SỐ ĐỊA CHỈ TRANG (URL PARAMS)
// ============================================================================

/**
 * Đọc giá trị một tham số trên thanh địa chỉ hiện tại.
 *
 * Ví dụ: URL là /provider.html?slug=linh-makeup -> getParam('slug') => 'linh-makeup'
 */
export function getParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

/**
 * Cập nhật nhiều tham số trên thanh địa chỉ mà không tải lại trang.
 * Nếu giá trị là null, undefined hoặc chuỗi rỗng '' thì sẽ xóa tham số đó.
 *
 * Ví dụ: setParams({ day: '2026-12-20', slot: 'morning', old: '' })
 */
export function setParams(obj, { replace = true } = {}) {
  if (!obj || typeof obj !== 'object') return;

  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(obj)) {
    if (value === null || value === undefined || value === '') {
      url.searchParams.delete(key);
    } else {
      url.searchParams.set(key, String(value));
    }
  }

  const nextUrl = `${url.pathname}${url.search}${url.hash}`;
  if (replace) {
    window.history.replaceState(null, '', nextUrl);
  } else {
    window.history.pushState(null, '', nextUrl);
  }
}

// ============================================================================
// 5. XỬ LÝ CHUỖI & AN TOÀN CHUYỂN HƯỚNG
// ============================================================================

/**
 * Chuyển chuỗi tiếng Việt có dấu thành slug không dấu, chữ thường, nối bằng dấu gạch ngang.
 * Xử lý riêng chữ đ/Đ.
 *
 * Ví dụ: slugify('Linh Makeup Studio - Áo Dài Đẹp') => 'linh-makeup-studio-ao-dai-dep'
 */
export function slugify(text) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Kiểm tra và làm sạch đường dẫn chuyển hướng (ví dụ tham số ?next= sau khi đăng nhập).
 * BẢO MẬT: Đây là biện pháp chống lỗ hổng chuyển hướng độc hại (Open Redirect),
 * ngăn kẻ xấu chèn link giả mạo dẫn người dùng sang trang web lừa đảo.
 * Chỉ chấp nhận đường dẫn tương đối bắt đầu bằng đúng một dấu "/".
 * Từ chối "//", "http://", "https://", "javascript:", ký tự "\" hoặc chuỗi không hợp lệ.
 *
 * Ví dụ:
 * safeNextUrl('/studio/dashboard.html') => '/studio/dashboard.html'
 * safeNextUrl('https://evil.com') => '/index.html'
 */
export function safeNextUrl(url, fallback = '/index.html') {
  if (typeof url !== 'string') return fallback;

  const trimmed = url.trim();
  if (!trimmed) return fallback;

  // Phải bắt đầu bằng đúng 1 dấu "/" và không chứa dấu gạch chéo ngược "\"
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }

  // Chặn ký tự điều khiển ẩn (như xuống dòng, tab)
  if (/[\x00-\x1f\x7f]/.test(trimmed)) {
    return fallback;
  }

  // Kiểm tra lại bằng URL parser để chắc chắn không trỏ ra tên miền khác
  try {
    const parsed = new URL(trimmed, 'https://photomap.local');
    if (parsed.origin !== 'https://photomap.local') {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

// ============================================================================
// 6. TIỆN ÍCH MẢNG & SỐ HỌC
// ============================================================================

/**
 * Gom nhóm các phần tử trong mảng thành object dựa theo khóa trả về từ keyFn.
 *
 * Ví dụ: groupBy([{ k: 'a', v: 1 }, { k: 'a', v: 2 }], (x) => x.k)
 * => { a: [{ k: 'a', v: 1 }, { k: 'a', v: 2 }] }
 */
export function groupBy(array, keyFn) {
  const result = {};
  if (!Array.isArray(array)) return result;

  for (const item of array) {
    const key = String(keyFn(item));
    if (!Object.prototype.hasOwnProperty.call(result, key)) {
      result[key] = [];
    }
    result[key].push(item);
  }
  return result;
}

/**
 * Lọc trùng phần tử trong mảng dựa theo khóa trả về từ keyFn (giữ lại phần tử đầu tiên).
 *
 * Ví dụ: uniqueBy([{ id: 1 }, { id: 1 }, { id: 2 }], (x) => x.id) => [{ id: 1 }, { id: 2 }]
 */
export function uniqueBy(array, keyFn) {
  if (!Array.isArray(array)) return [];

  const seen = new Set();
  const result = [];
  for (const item of array) {
    const key = keyFn(item);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

/**
 * Giới hạn một số n nằm trong khoảng [min, max].
 *
 * Ví dụ: clamp(15, 1, 10) => 10
 */
export function clamp(n, min, max) {
  return Math.min(Math.max(Number(n), min), max);
}

// ============================================================================
// 7. KIỂM TRA DỮ LIỆU ĐẦU VÀO (EMAIL, SỐ ĐIỆN THOẠI VN, LINK HTTP)
// ============================================================================

/**
 * Kiểm tra định dạng email cơ bản.
 *
 * Ví dụ: isValidEmail('khach@gmail.com') => true
 */
export function isValidEmail(text) {
  if (typeof text !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text.trim());
}

/**
 * Chuẩn hóa số điện thoại Việt Nam về dạng 10 số bắt đầu bằng 0 (0xxxxxxxxx).
 * Tự động bỏ khoảng trắng, dấu chấm, gạch ngang và đổi đầu +84 thành 0.
 *
 * Ví dụ: normalizeVnPhone('+84 912.345.678') => '0912345678'
 */
export function normalizeVnPhone(text) {
  if (text === null || text === undefined) return '';
  let digits = String(text).trim().replace(/[\s.\-()]/g, '');

  if (digits.startsWith('+84')) {
    digits = '0' + digits.slice(3);
  }
  return digits;
}

/**
 * Kiểm tra số điện thoại di động Việt Nam hợp lệ (10 số, đầu 03/05/07/08/09 hoặc +84 tương đương).
 *
 * Ví dụ: isValidVnPhone('+84901234567') => true
 */
export function isValidVnPhone(text) {
  const normalized = normalizeVnPhone(text);
  return /^0(3|5|7|8|9)\d{8}$/.test(normalized);
}

/**
 * Kiểm tra đường dẫn có phải URL http hoặc https hợp lệ hay không.
 * Dùng để kiểm tra link Zalo, link ảnh trước khi hiển thị hoặc lưu.
 *
 * Ví dụ: isSafeHttpUrl('https://zalo.me/0901234567') => true
 */
export function isSafeHttpUrl(url) {
  if (typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// ============================================================================
// 8. VÒNG ĐỜI TRANG
// ============================================================================

/**
 * Chạy hàm fn ngay khi cây DOM đã tải xong (nếu đã xong thì chạy ngay lập tức).
 *
 * Ví dụ: onReady(() => console.log('Trang đã sẵn sàng'))
 */
export function onReady(fn) {
  if (typeof fn !== 'function') return;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fn, { once: true });
  } else {
    fn();
  }
}
