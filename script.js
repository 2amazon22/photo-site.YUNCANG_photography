/* ============================================================
   拾光摄影 · 交互脚本
   载入 / 照片舞台切换 / 滚动揭示 / 作品栏 / 手风琴 / 套餐 / 表单
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body;

  /* ---------- 1. 载入 ---------- */
  var loader = $('#loader'), ldFill = $('#ldFill');
  var p = 0;
  var tick = setInterval(function () {
    p = Math.min(100, p + 8 + Math.random() * 16);
    if (ldFill) ldFill.style.width = p + '%';
    if (p >= 100) clearInterval(tick);
  }, 110);

  function doneLoading() {
    if (!loader) return;
    if (ldFill) ldFill.style.width = '100%';
    setTimeout(function () { loader.classList.add('done'); }, 380);
  }
  window.addEventListener('load', function () { setTimeout(doneLoading, 420); });
  setTimeout(doneLoading, 2600); // 兜底

  /* ---------- 2. 光斑 ---------- */
  var motes = $('#motes');
  if (motes && !reduce) {
    for (var i = 0; i < 18; i++) {
      var m = document.createElement('span');
      var size = 2 + Math.random() * 5;
      m.className = 'mote';
      m.style.width = m.style.height = size + 'px';
      m.style.left = (Math.random() * 100) + '%';
      m.style.top = (72 + Math.random() * 30) + '%';
      m.style.animationDuration = (12 + Math.random() * 16) + 's';
      m.style.animationDelay = (-Math.random() * 20) + 's';
      motes.appendChild(m);
    }
  }

  /* ---------- 3. 鼠标光晕 ---------- */
  var spot = $('#spot');
  if (spot && !reduce) {
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      spot.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)';
      spot.style.opacity = '1';
    }, { passive: true });
    window.addEventListener('pointerleave', function () { spot.style.opacity = '0'; });
  }

  /* ---------- 4. 滚动：进度 / 分区 / 背景照片 ---------- */
  var sections = $$('section.zone');
  var shots = $$('.shot');
  var navLinks = $$('.nav a');
  var routeLinks = $$('.rt');
  var bar = $('#bar');
  var prog = $('#prog');
  var activeZ = 0;
  var scrollQueued = false;

  function setZone(z) {
    if (z === activeZ && shots[0] && shots[0].classList.contains('on')) return;
    activeZ = z;
    shots.forEach(function (s, i) { s.classList.toggle('on', i === z); });
    navLinks.forEach(function (a) { a.classList.toggle('on', +a.dataset.z === z); });
    routeLinks.forEach(function (a) { a.classList.toggle('on', +a.dataset.z === z); });
  }

  function onScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(function () {
      scrollQueued = false;
      var y = window.scrollY || window.pageYOffset;
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      if (prog) prog.style.width = (docH > 0 ? Math.min(100, (y / docH) * 100) : 0) + '%';
      if (bar) bar.classList.toggle('solid', y > 80);

      var mark = y + window.innerHeight * 0.42;
      var z = 0;
      sections.forEach(function (sec, i) {
        if (sec.offsetTop <= mark) z = i;
      });
      setZone(z);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  setZone(0);
  onScroll();

  /* ---------- 5. 滚动揭示 + 数字 ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        $$('[data-count]', en.target).forEach(countUp);
        io.unobserve(en.target);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var target = parseInt(el.dataset.count, 10) || 0;
    if (reduce) { el.textContent = target; return; }
    var t0 = performance.now();
    (function step(t) {
      var k = Math.min(1, (t - t0) / 1100);
      var e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(target * e);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- 6. 导航光斑 ---------- */
  var nav = $('#nav'), navGlow = $('.nav-glow');
  if (nav && navGlow) {
    $$('a', nav).forEach(function (a) {
      a.addEventListener('mouseenter', function () {
        var r = a.getBoundingClientRect(), nr = nav.getBoundingClientRect();
        navGlow.style.transform = 'translateX(' + (r.left - nr.left + r.width / 2 - 20) + 'px)';
        navGlow.classList.add('show');
      });
    });
    nav.addEventListener('mouseleave', function () { navGlow.classList.remove('show'); });
  }

  /* ---------- 7. 作品栏 ---------- */
  var scroller = $('#scroller'), lane = $('#lane');
  var cards = $$('.card', lane || document);
  var railCount = $('#railCount'), lights = $('#railLights');
  var sel = 0, scrollLock = false;

  cards.forEach(function (c, i) {
    var dot = document.createElement('button');
    dot.className = 'lt' + (i === 0 ? ' on' : '');
    dot.type = 'button';
    dot.setAttribute('aria-label', '第 ' + (i + 1) + ' 张：' + c.dataset.title);
    dot.innerHTML = '<i></i>';
    dot.addEventListener('click', function () { go(i); });
    if (lights) lights.appendChild(dot);
  });

  function gapOf() {
    var g = getComputedStyle(lane).columnGap || getComputedStyle(lane).gap || '20';
    return parseFloat(g) || 20;
  }

  function go(i, instant) {
    if (!cards.length) return;
    sel = Math.max(0, Math.min(cards.length - 1, i));
    var c = cards[sel];
    var left = c.offsetLeft - (scroller.clientWidth - c.offsetWidth) / 2;
    scroller.scrollTo({ left: Math.max(0, left), behavior: instant || reduce ? 'auto' : 'smooth' });
    paint();
  }

  function paint() {
    cards.forEach(function (c, i) { c.classList.toggle('on', i === sel); });
    if (railCount) railCount.innerHTML = '<b>' + String(sel + 1).padStart(2, '0') + '</b> / ' + String(cards.length).padStart(2, '0');
    $$('.lt', lights || document).forEach(function (d, i) { d.classList.toggle('on', i === sel); });
    var prev = $('#railPrev'), next = $('#railNext');
    if (prev) prev.disabled = false;
    if (next) next.disabled = false;
  }

  function nearest() {
    var mid = scroller.scrollLeft + scroller.clientWidth / 2;
    var best = 0, dist = Infinity;
    cards.forEach(function (c, i) {
      var cc = c.offsetLeft + c.offsetWidth / 2;
      var d = Math.abs(cc - mid);
      if (d < dist) { dist = d; best = i; }
    });
    return best;
  }

  if (scroller) {
    var st;
    scroller.addEventListener('scroll', function () {
      if (scrollLock) return;
      clearTimeout(st);
      st = setTimeout(function () {
        if (scrollLock) return;
        var n = nearest();
        if (n !== sel) { sel = n; paint(); }
      }, 90);
    }, { passive: true });

    // 拖拽（仅桌面）
    var down = false, startX = 0, startL = 0, moved = false;
    scroller.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      down = true; moved = false; startX = e.clientX; startL = scroller.scrollLeft;
      scroller.classList.add('dragging');
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      scroller.scrollLeft = startL - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      scroller.classList.remove('dragging');
      if (moved) { go(nearest()); }
    });

    cards.forEach(function (c, i) {
      var fire = function () {
        if (moved) return;
        if (i !== sel) { sel = i; paint(); }
        openLB(c);
      };
      c.addEventListener('click', fire);
      c.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(); }
      });
    });

    var prevBtn = $('#railPrev'), nextBtn = $('#railNext');
    if (prevBtn) prevBtn.addEventListener('click', function () { go(sel - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(sel + 1); });

    var rail = $('#rail');
    if (rail) {
      rail.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(sel + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(sel - 1); }
      });
    }
    paint();
  }

  /* ---------- 8. 大图 ---------- */
  var lb = $('#lb'), lbImg = $('#lbImg'), lbMeta = $('#lbMeta'), lbTitle = $('#lbTitle'), lbText = $('#lbText');

  function openLB(card) {
    if (!lb) return;
    lbImg.src = card.dataset.src;
    lbImg.alt = card.dataset.title;
    lbMeta.textContent = card.dataset.meta;
    lbTitle.textContent = card.dataset.title;
    lbText.textContent = card.dataset.text;
    lb.classList.add('open');
    body.classList.add('lock');
    $('#lbClose').focus();
  }
  function closeLB() {
    if (!lb) return;
    lb.classList.remove('open');
    body.classList.remove('lock');
  }
  if (lb) {
    $('#lbClose').addEventListener('click', closeLB);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLB(); });
    $('#lbCta').addEventListener('click', closeLB);
  }

  /* ---------- 9. 服务手风琴 ---------- */
  var ribs = $$('.rib');
  function openRib(r) {
    ribs.forEach(function (x) {
      var on = x === r;
      x.classList.toggle('open', on);
      x.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
  }
  ribs.forEach(function (r) {
    r.addEventListener('click', function () { openRib(r); });
    r.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openRib(r); }
    });
  });

  /* ---------- 10. 套餐 ---------- */
  var tiers = $$('.tier'), tierPrice = $('#tierPrice'), tierWeeks = $('#tierWeeks'), tierItems = $('#tierItems');
  function pickTier(t) {
    tiers.forEach(function (x) {
      var on = x === t;
      x.classList.toggle('on', on);
      x.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (tierPrice) tierPrice.textContent = t.dataset.price;
    if (tierWeeks) tierWeeks.textContent = t.dataset.weeks;
    if (tierItems) {
      tierItems.innerHTML = '';
      (t.dataset.items || '').split('|').forEach(function (s) {
        var li = document.createElement('li');
        li.textContent = s;
        tierItems.appendChild(li);
      });
    }
  }
  tiers.forEach(function (t) {
    t.addEventListener('click', function () { pickTier(t); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickTier(t); }
    });
  });

  /* ---------- 11. 表单 ---------- */
  var form = $('#bookForm'), toast = $('#toast'), toastText = $('#toastText');
  var toastTimer;
  function say(msg, bad) {
    if (!toast) return;
    toastText.textContent = msg;
    toast.classList.toggle('bad', !!bad);
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 3600);
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#fName'), contact = $('#fMail');
      $$('.field', form).forEach(function (f) { f.classList.remove('bad'); });

      if (!name.value.trim()) {
        name.closest('.field').classList.add('bad');
        name.focus();
        say('先告诉我怎么称呼你。', true);
        return;
      }
      if (!contact.value.trim()) {
        contact.closest('.field').classList.add('bad');
        contact.focus();
        say('留一个能回信的方式吧。', true);
        return;
      }
      say('已记下，48 小时内回信 · 谢谢你的信任。');
      form.reset();
    });
  }

  /* ---------- 12. 全屏 / 只看照片 / 抽屉 ---------- */
  var fsBtn = $('#fsBtn');
  if (fsBtn) {
    fsBtn.addEventListener('click', function () {
      if (!document.fullscreenElement) {
        (document.documentElement.requestFullscreen || function () {}).call(document.documentElement);
      } else {
        document.exitFullscreen();
      }
    });
  }

  var freeBtn = $('#freeBtn');
  function setFree(on) {
    body.classList.toggle('free', on);
    if (freeBtn) freeBtn.setAttribute('aria-checked', on ? 'true' : 'false');
    if (on) say('只看照片 · 按 Esc 返回');
  }
  if (freeBtn) {
    freeBtn.addEventListener('click', function () { setFree(!body.classList.contains('free')); });
  }

  var burger = $('#burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var on = !body.classList.contains('menu');
      body.classList.toggle('menu', on);
      burger.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    $$('.drawer a').forEach(function (a) {
      a.addEventListener('click', function () {
        body.classList.remove('menu');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (lb && lb.classList.contains('open')) { closeLB(); return; }
    if (body.classList.contains('free')) { setFree(false); return; }
    if (body.classList.contains('menu')) { body.classList.remove('menu'); if (burger) burger.setAttribute('aria-expanded', 'false'); }
  });

  /* ---------- 13. 锚点平滑滚动（带顶部偏移） ---------- */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var top = el.getBoundingClientRect().top + window.pageYOffset - 56;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
})();