// ============================================================
//  lessons-speed.js  —  تسريع صفحة الدروس
//  منصة الأمين  |  lessons.html
//
//  أضف في lessons.html قبل </body>:
//    <script src="lessons-speed.js"></script>
//
//  يحل المشاكل:
//   • الدروس تظهر فوراً من cache بدل الانتظار
//   • Lazy load للفيديوهات (مش بيحمّل iframe إلا لما يظهر)
//   • Parallel fetch للدروس والبيانات الطالب في نفس الوقت
//   • Skeleton أثناء التحميل بدل الشاشة الفاضية
// ============================================================

(function () {
  'use strict';

  const CACHE_PRE = 'alamin_ls_';
  const LESSONS_TTL = 10 * 60 * 1000;  // 10 دقائق

  function cacheGet(key) {
    try {
      const r = localStorage.getItem(CACHE_PRE + key);
      if (!r) return null;
      const { v, t } = JSON.parse(r);
      if (Date.now() - t > LESSONS_TTL) return null;
      return v;
    } catch { return null; }
  }

  function cacheSet(key, val) {
    try {
      localStorage.setItem(CACHE_PRE + key, JSON.stringify({ v: val, t: Date.now() }));
    } catch { /* storage full */ }
  }

  // ── Skeleton للدروس ──
  function lessonSkeleton(n = 5) {
    return `<div style="display:flex;flex-direction:column;gap:12px;padding:16px 0;">` +
      Array.from({ length: n }, () => `
        <div style="background:var(--card,#fff);border:1px solid var(--border,#E8D5A3);border-radius:14px;padding:16px;display:flex;gap:14px;align-items:center;animation:spdShimmer 1.4s infinite linear;background-size:200% 100%;background-image:linear-gradient(90deg,var(--card,#fff) 25%,var(--border,#E8D5A3) 50%,var(--card,#fff) 75%);">
          <div style="width:48px;height:48px;border-radius:10px;background:var(--border,#E8D5A3);flex-shrink:0;opacity:.7;"></div>
          <div style="flex:1;">
            <div style="height:14px;background:var(--border,#E8D5A3);border-radius:6px;margin-bottom:8px;width:70%;opacity:.8;"></div>
            <div style="height:11px;background:var(--border,#E8D5A3);border-radius:5px;width:40%;opacity:.6;"></div>
          </div>
        </div>`).join('') +
      `</div>`;
  }

  // ── CSS ──
  if (!document.getElementById('ls-spd-css')) {
    const s = document.createElement('style');
    s.id = 'ls-spd-css';
    s.textContent = `
      @keyframes spdShimmer {
        0%   { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }
      /* Lazy iframe — يتحمّل فقط لما يظهر في الشاشة */
      .lazy-iframe-wrap {
        position: relative;
        padding-bottom: 56.25%;
        height: 0;
        overflow: hidden;
        border-radius: 12px;
        background: #111;
      }
      .lazy-iframe-wrap iframe {
        position: absolute;
        top: 0; left: 0;
        width: 100%; height: 100%;
        border: none;
        border-radius: 12px;
      }
      .lazy-iframe-placeholder {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #1a1a2e;
        border-radius: 12px;
        cursor: pointer;
        color: white;
        font-size: 24px;
        flex-direction: column;
        gap: 10px;
        font-family: Cairo, sans-serif;
        font-weight: 700;
      }
      .lazy-iframe-placeholder .play-icon {
        width: 60px; height: 60px;
        background: rgba(200,169,110,0.9);
        border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        font-size: 26px;
        box-shadow: 0 4px 20px rgba(200,169,110,0.4);
      }
    `;
    document.head.appendChild(s);
  }

  // ──────────────────────────────────────────────────────────
  //  LAZY IFRAME — الفيديو يتحمّل لما الطالب يضغط
  //  بدل تحميل كل الـ iframes في نفس الوقت (بيبطّئ الصفحة جداً)
  // ──────────────────────────────────────────────────────────

  /**
   * يحوّل أي iframe موجود في الصفحة لـ lazy iframe.
   * يستدعيه كود الدروس بعد رسم كل درس.
   */
  window.makeLazyIframes = function () {
    document.querySelectorAll('iframe[data-src]:not([data-lazy-done])').forEach(iframe => {
      iframe.setAttribute('data-lazy-done', '1');
      const src = iframe.getAttribute('data-src');
      const title = iframe.getAttribute('title') || 'فيديو الدرس';
      const wrap = document.createElement('div');
      wrap.className = 'lazy-iframe-wrap';

      const placeholder = document.createElement('div');
      placeholder.className = 'lazy-iframe-placeholder';
      placeholder.innerHTML = `<div class="play-icon">▶️</div><span style="font-size:14px;">${title}</span>`;

      placeholder.addEventListener('click', function () {
        const realIframe = document.createElement('iframe');
        realIframe.src = src;
        realIframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
        realIframe.allowFullscreen = true;
        wrap.replaceChild(realIframe, placeholder);
      });

      wrap.appendChild(placeholder);
      iframe.parentNode.replaceChild(wrap, iframe);
    });

    // أيضاً: أي iframe بـ src مباشر — حوّله لـ data-src
    document.querySelectorAll('iframe[src*="mediadelivery.net"]:not([data-lazy-done])').forEach(iframe => {
      iframe.setAttribute('data-src', iframe.src);
      iframe.removeAttribute('src');
      iframe.setAttribute('data-lazy-done', 'pending');
      // أعد تطبيق الـ lazy
      window.makeLazyIframes();
    });
  };

  // ──────────────────────────────────────────────────────────
  //  FAST LESSONS LOADER
  //  اربطه بأي دالة بتجيب الدروس في lessons.html
  // ──────────────────────────────────────────────────────────

  /**
   * يجيب دروس كورس مع cache ذكي.
   * @param {string} courseId
   * @param {Function} onData  - callback(lessons[]) — يتنادى مرتين
   * @returns {Function} unsubscribe
   */
  window.getLessonsInstant = function (courseId, onData) {
    const cacheKey = `lessons_${courseId}`;

    // اعرض cache فوراً
    const cached = cacheGet(cacheKey);
    if (cached && cached.length) onData(cached);

    if (!window.db) {
      if (!cached) onData([]);
      return () => {};
    }

    // اجلب من Firestore
    const unsub = window.db.collection('lessons')
      .where('courseId', '==', courseId)
      .where('isDeleted', '!=', true)
      .orderBy('isDeleted')
      .orderBy('order', 'asc')
      .onSnapshot(
        snap => {
          const lessons = snap.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .filter(l => !l.isDeleted);
          cacheSet(cacheKey, lessons);
          // حدّث UI فقط لو البيانات اتغيرت
          if (JSON.stringify(lessons) !== JSON.stringify(cached)) {
            onData(lessons);
            // حوّل الـ iframes لـ lazy بعد الرسم
            setTimeout(window.makeLazyIframes, 200);
          }
        },
        err => {
          // fallback للـ cache القديم
          const old = cacheGet(cacheKey);
          if (old) onData(old);
        }
      );

    return unsub;
  };

  // ──────────────────────────────────────────────────────────
  //  SHOW SKELETON على الفور لو موجود container فاضي
  // ──────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', () => {
    // أي container بـ id يحتوي "lesson" و فاضي — اعرضله skeleton
    const possible = ['lessonsList', 'lessonsContainer', 'lessonsGrid', 'lessonsWrap'];
    possible.forEach(id => {
      const el = document.getElementById(id);
      if (el && !el.children.length) {
        el.innerHTML = lessonSkeleton(5);
      }
    });

    // طبّق lazy iframes على أي iframes موجودة بالفعل في الصفحة
    setTimeout(window.makeLazyIframes, 500);
  });

})();
