/* Store engine: cart, catalog rendering, filters, product page. */
(function () {
  'use strict';
  var SITE = window.SITE || {}, PRODUCTS = window.PRODUCTS || [];
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function money(n) { return Number(n).toLocaleString('en-US') + ' ' + (SITE.currency || 'EGP'); }
  function wa(t) { return 'https://wa.me/' + (SITE.phoneIntl || '') + '?text=' + encodeURIComponent(t); }
  function byId(id) { for (var i = 0; i < PRODUCTS.length; i++) { if (PRODUCTS[i].id === id) return PRODUCTS[i]; } return null; }
  function catName(id) { var c = (SITE.cats || []).filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; }
  var KEY = 'cart_' + (SITE.slug || 'store');

  /* ---------------- cart ---------------- */
  function readCart() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function writeCart(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} paintCount(); renderCart(); }
  function unitPrice(line) {
    var p = byId(line.id); if (!p) return 0;
    var u = p.price;
    if (p.opt) { (p.opt.values || []).forEach(function (v) { if (v.n === line.opt) u += (v.d || 0); }); }
    (p.addons || []).forEach(function (a) { if (line.addons.indexOf(a.n) >= 0) u += a.p; });
    return u;
  }
  function cartTotal() { return readCart().reduce(function (s, l) { return s + unitPrice(l) * l.qty; }, 0); }
  function paintCount() {
    var n = readCart().reduce(function (s, l) { return s + l.qty; }, 0);
    $$('[data-cart-count]').forEach(function (el) { el.textContent = n; el.style.display = n ? 'grid' : 'none'; });
  }
  function addItem(item) {
    var c = readCart();
    var key = item.id + '|' + (item.opt || '') + '|' + (item.addons || []).join(',');
    var f = null;
    c.forEach(function (x) { if (x.key === key) f = x; });
    if (f) { f.qty += item.qty; } else { c.push({ key: key, id: item.id, opt: item.opt || '', addons: item.addons || [], qty: item.qty }); }
    writeCart(c); openCart(); toast('تمت الإضافة للسلة');
  }
  function renderCart() {
    var body = $('#cartBody'); if (!body) return;
    var c = readCart();
    if (!c.length) {
      body.innerHTML = '<div class="pempty">السلة فاضية.<br>اختار حاجة تعجبك الأول.</div>';
    } else {
      body.innerHTML = c.map(function (l) {
        var p = byId(l.id); if (!p) return '';
        var extra = [];
        if (l.opt) extra.push(l.opt);
        if (l.addons.length) extra.push(l.addons.join(' + '));
        return '<div class="ci"><img src="' + p.imgs[0] + '" alt=""><div class="t">' +
          '<b>' + esc(p.name) + '</b>' + (extra.length ? '<span>' + esc(extra.join(' — ')) + '</span>' : '') +
          '<div class="q"><button data-dec="' + esc(l.key) + '">−</button><b>' + l.qty + '</b><button data-inc="' + esc(l.key) + '">+</button>' +
          '<span style="margin-inline-start:auto;font-weight:800">' + money(unitPrice(l) * l.qty) + '</span></div>' +
          '<button class="rm" data-rm="' + esc(l.key) + '">حذف</button></div></div>';
      }).join('');
    }
    var t = $('#cartTotal'); if (t) t.textContent = money(cartTotal());
    $$('[data-dec],[data-inc],[data-rm]', body).forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-dec') || b.getAttribute('data-inc') || b.getAttribute('data-rm');
        var c2 = readCart();
        c2.forEach(function (l) {
          if (l.key !== k) return;
          if (b.hasAttribute('data-inc')) l.qty += 1;
          if (b.hasAttribute('data-dec')) l.qty -= 1;
          if (b.hasAttribute('data-rm')) l.qty = 0;
        });
        writeCart(c2.filter(function (l) { return l.qty > 0; }));
      };
    });
  }
  function orderMessage() {
    var c = readCart(); if (!c.length) return null;
    var lines = ['طلب من ' + SITE.name + ':'];
    c.forEach(function (l) {
      var p = byId(l.id); if (!p) return;
      var extra = [];
      if (l.opt) extra.push(l.opt);
      if (l.addons.length) extra.push(l.addons.join(' + '));
      lines.push('• ' + p.name + (extra.length ? ' (' + extra.join(' — ') + ')' : '') + ' × ' + l.qty + ' = ' + money(unitPrice(l) * l.qty));
    });
    lines.push('الإجمالي: ' + money(cartTotal()));
    lines.push('العنوان: ');
    return lines.join('\n');
  }
  function openCart() { var d = $('#drawer'); if (d) d.classList.add('on'); }
  function closeCart() { var d = $('#drawer'); if (d) d.classList.remove('on'); }
  var tt;
  function toast(m) {
    var el = $('#toast'); if (!el) return;
    el.textContent = m; el.classList.add('on');
    clearTimeout(tt); tt = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }

  /* ---------------- cards ---------------- */
  function cardHTML(p) {
    var badge = p.badge ? '<span class="badge ' + (p.badgeType || '') + '">' + esc(p.badge) + '</span>' : '';
    return '<a class="card" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
      '<div class="im">' + badge + '<img src="' + p.imgs[0] + '" alt="' + esc(p.name) + '" loading="lazy"></div>' +
      '<div class="bd"><span class="ct">' + esc(catName(p.cat)) + '</span>' +
      '<b class="nm">' + esc(p.name) + '</b>' +
      '<span class="rt">★ ' + p.rating + ' <i style="font-style:normal;color:#8b8391">(' + p.reviews + ')</i></span>' +
      '<div class="pr"><b>' + money(p.price) + '</b>' + (p.old ? '<s>' + money(p.old) + '</s>' : '') + '</div></div></a>';
  }

  /* ---------------- home ---------------- */
  function initHome() {
    var cr = $('#catRow');
    if (cr) cr.innerHTML = (SITE.cats || []).map(function (c) {
      var n = PRODUCTS.filter(function (p) { return p.cat === c.id; }).length;
      return '<a class="catcard" href="shop.html?cat=' + c.id + '"><div class="im"><img src="' + c.img + '" alt="' + esc(c.name) + '" loading="lazy"></div>' +
        '<span>' + esc(c.name) + ' <i style="font-style:normal;color:#8b8391">(' + n + ')</i></span></a>';
    }).join('');
    var f = $('#featured');
    if (f) {
      var pick = PRODUCTS.filter(function (p) { return p.featured; });
      if (pick.length < 4) pick = PRODUCTS.slice(0, 8);
      f.innerHTML = pick.slice(0, 8).map(cardHTML).join('');
    }
    var sf = $('#shopTeaser');
    if (sf) sf.innerHTML = PRODUCTS.slice(0, 4).map(cardHTML).join('');
  }

  /* ---------------- shop ---------------- */
  function qs() {
    var o = {}, s = location.search.replace(/^\?/, '');
    if (!s) return o;
    s.split('&').forEach(function (kv) { var a = kv.split('='); o[decodeURIComponent(a[0])] = decodeURIComponent((a[1] || '').replace(/\+/g, ' ')); });
    return o;
  }
  function initShop() {
    var st = { cat: (qs().cat || '').split(',').filter(Boolean), tag: (qs().tag || '').split(',').filter(Boolean), q: qs().q || '', min: Number(qs().min || 0), max: Number(qs().max || 0), sort: qs().sort || 'rel', page: Number(qs().page || 1) };
    var cats = (SITE.cats || []).map(function (c) { return { id: c.id, name: c.name, n: PRODUCTS.filter(function (p) { return p.cat === c.id; }).length }; });
    var tagCount = {};
    PRODUCTS.forEach(function (p) { (p.tags || []).forEach(function (t) { tagCount[t] = (tagCount[t] || 0) + 1; }); });
    var tags = Object.keys(tagCount).map(function (t) { return { t: t, n: tagCount[t] }; });
    var hi = Math.max.apply(null, PRODUCTS.map(function (p) { return p.price; }));

    var fb = $('#filters');
    if (fb) {
      fb.innerHTML =
        '<div class="fgroup"><h4>الأقسام</h4>' + cats.map(function (c) {
          return '<label class="chk"><input type="checkbox" value="' + c.id + '" data-cat ' + (st.cat.indexOf(c.id) >= 0 ? 'checked' : '') + '>' + esc(c.name) + ' <span style="color:#8b8391">(' + c.n + ')</span></label>';
        }).join('') + '</div>' +
        '<div class="fgroup"><h4>السعر (' + (SITE.currency || '') + ')</h4><div class="range">' +
        '<input type="number" id="fMin" placeholder="من" value="' + (st.min || '') + '" min="0"><span>—</span>' +
        '<input type="number" id="fMax" placeholder="إلى" value="' + (st.max || '') + '" min="0">' +
        '</div><div style="font-size:11px;color:#8b8391;margin-top:6px">أقصى سعر ' + money(hi) + '</div></div>' +
        (tags.length ? '<div class="fgroup"><h4>تصفية سريعة</h4><div class="chips">' + tags.map(function (t) {
          return '<button class="chip ' + (st.tag.indexOf(t.t) >= 0 ? 'on' : '') + '" data-tag="' + esc(t.t) + '">' + esc(t.t) + '</button>';
        }).join('') + '</div></div>' : '') +
        '<button class="btn btn-ghost btn-block btn-sm" id="fClear">مسح الفلاتر</button>';
    }

    function sync() {
      var p = [];
      if (st.cat.length) p.push('cat=' + st.cat.join(','));
      if (st.tag.length) p.push('tag=' + st.tag.join(','));
      if (st.q) p.push('q=' + encodeURIComponent(st.q));
      if (st.min) p.push('min=' + st.min);
      if (st.max) p.push('max=' + st.max);
      if (st.sort !== 'rel') p.push('sort=' + st.sort);
      if (st.page > 1) p.push('page=' + st.page);
      history.replaceState(null, '', 'shop.html' + (p.length ? '?' + p.join('&') : ''));
    }
    function match(p) {
      if (st.cat.length && st.cat.indexOf(p.cat) < 0) return false;
      if (st.tag.length && !st.tag.some(function (t) { return (p.tags || []).indexOf(t) >= 0; })) return false;
      if (st.min && p.price < st.min) return false;
      if (st.max && p.price > st.max) return false;
      if (st.q) {
        var hay = (p.name + ' ' + (p.short || '') + ' ' + (p.tags || []).join(' ') + ' ' + catName(p.cat)).toLowerCase();
        if (hay.indexOf(st.q.toLowerCase()) < 0) return false;
      }
      return true;
    }
    function draw() {
      var list = PRODUCTS.filter(match);
      if (st.sort === 'price-asc') list.sort(function (a, b) { return a.price - b.price; });
      if (st.sort === 'price-desc') list.sort(function (a, b) { return b.price - a.price; });
      if (st.sort === 'rating') list.sort(function (a, b) { return b.rating - a.rating; });
      var per = 12, pages = Math.max(1, Math.ceil(list.length / per));
      if (st.page > pages) st.page = 1;
      var page = list.slice((st.page - 1) * per, st.page * per);
      var g = $('#shopGrid');
      g.innerHTML = page.length ? page.map(cardHTML).join('') : '';
      $('#shopCount').innerHTML = list.length ? 'عرض <b>' + page.length + '</b> من <b>' + list.length + '</b> منتج' : '';
      var e = $('#shopEmpty'); if (e) e.style.display = list.length ? 'none' : 'block';
      var pg = $('#pager');
      pg.innerHTML = pages > 1 ? Array.apply(null, Array(pages)).map(function (_, i) {
        return '<button class="' + (i + 1 === st.page ? 'on' : '') + '" data-page="' + (i + 1) + '">' + (i + 1) + '</button>';
      }).join('') : '';
      $$('[data-page]', pg).forEach(function (b) { b.onclick = function () { st.page = Number(b.getAttribute('data-page')); sync(); draw(); window.scrollTo({ top: 0, behavior: 'smooth' }); }; });
      sync();
    }
    if (fb) {
      $$('[data-cat]', fb).forEach(function (c) { c.onchange = function () { st.cat = $$('[data-cat]', fb).filter(function (x) { return x.checked; }).map(function (x) { return x.value; }); st.page = 1; draw(); }; });
      $$('[data-tag]', fb).forEach(function (b) {
        b.onclick = function () {
          var t = b.getAttribute('data-tag');
          var i = st.tag.indexOf(t);
          if (i >= 0) st.tag.splice(i, 1); else st.tag.push(t);
          b.classList.toggle('on'); st.page = 1; draw();
        };
      });
      var mi = $('#fMin'), ma = $('#fMax');
      if (mi) mi.onchange = function () { st.min = Number(mi.value || 0); st.page = 1; draw(); };
      if (ma) ma.onchange = function () { st.max = Number(ma.value || 0); st.page = 1; draw(); };
      var cl = $('#fClear');
      if (cl) cl.onclick = function () { st = { cat: [], tag: [], q: '', min: 0, max: 0, sort: 'rel', page: 1 }; $('#sQ').value = ''; $('#sSort').value = 'rel'; initShopReset(); };
    }
    function initShopReset() { location.href = 'shop.html'; }
    var sq = $('#sQ');
    if (sq) {
      sq.value = st.q;
      sq.oninput = function () { st.q = sq.value; st.page = 1; draw(); };
    }
    var ss = $('#sSort');
    if (ss) { ss.value = st.sort; ss.onchange = function () { st.sort = ss.value; st.page = 1; draw(); }; }
    var fbtn = $('#fToggle');
    if (fbtn) fbtn.onclick = function () { $('#filters').classList.toggle('open'); };
    draw();
  }

  /* ---------------- product ---------------- */
  function initProduct() {
    var id = qs().id, p = byId(id);
    var root = $('#pd');
    if (!p) { if (root) root.innerHTML = '<div class="empty"><b>المنتج مش موجود</b>يمكن يكون اتشال. <a href="shop.html" style="color:var(--brand);font-weight:800">ارجع للمتجر</a></div>'; return; }
    document.title = p.name + ' — ' + SITE.name;
    var gi = 0, qty = 1, opt = p.opt ? p.opt.values[0].n : '', addons = [];
    function total() {
      var u = p.price;
      if (p.opt) (p.opt.values || []).forEach(function (v) { if (v.n === opt) u += (v.d || 0); });
      (p.addons || []).forEach(function (a) { if (addons.indexOf(a.n) >= 0) u += a.p; });
      return u * qty;
    }
    function paintTotal() {
      var el = $('#pdTotal'); if (el) el.textContent = money(total());
      var sp = $('#stickyPrice'); if (sp) sp.textContent = money(total());
    }
    root.innerHTML =
      '<div class="crumb"><a href="index.html">الرئيسية</a> / <a href="shop.html?cat=' + p.cat + '">' + esc(catName(p.cat)) + '</a> / ' + esc(p.name) + '</div>' +
      '<div class="pd">' +
        '<div class="gal"><div class="main"><img id="galMain" src="' + p.imgs[0] + '" alt="' + esc(p.name) + '">' +
          (p.imgs.length > 1 ? '<button class="ar p" id="galNext" aria-label="التالي"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><button class="ar n" id="galPrev" aria-label="السابق"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' : '') +
        '</div><div class="thumbs" id="thumbs">' + p.imgs.map(function (u, i) { return '<button class="' + (i === 0 ? 'on' : '') + '" data-i="' + i + '"><img src="' + u + '" alt="" loading="lazy"></button>'; }).join('') + '</div></div>' +
        '<div class="pinfo"><h1>' + esc(p.name) + '</h1>' +
          '<div class="meta"><span class="st">★★★★★</span><span>' + p.rating + ' (' + p.reviews + ' تقييم)</span>' + (p.stock ? '<span style="color:#1f9d55;font-weight:700">' + esc(p.stock) + '</span>' : '') + '</div>' +
          '<div class="pprice"><b>' + money(p.price) + '</b>' + (p.old ? '<s>' + money(p.old) + '</s><span class="off">وفّر ' + money(p.old - p.price) + '</span>' : '') + '</div>' +
          '<p class="pshort">' + esc(p.short) + '</p>' +
          (p.opt ? '<div class="opt"><h4>' + esc(p.opt.label) + '</h4><div class="optrow" id="optRow">' + p.opt.values.map(function (v, i) {
            return '<button class="optbtn ' + (i === 0 ? 'on' : '') + '" data-opt="' + esc(v.n) + '">' + esc(v.n) + (v.d ? ' <span style="color:#8b8391;font-weight:600">+' + money(v.d) + '</span>' : '') + '</button>';
          }).join('') + '</div></div>' : '') +
          (p.addons && p.addons.length ? '<div class="opt"><h4>إضافات</h4><div class="addons">' + p.addons.map(function (a) {
            return '<label><input type="checkbox" data-addon="' + esc(a.n) + '">' + esc(a.n) + '<span class="adp">+' + money(a.p) + '</span></label>';
          }).join('') + '</div></div>' : '') +
          '<div class="buybox"><div class="qty"><span style="font-size:12.5px;color:#8b8391">الكمية</span><div class="n"><button id="qMinus">−</button><b id="qVal">1</b><button id="qPlus">+</button></div></div>' +
            '<div class="total"><span>الإجمالي</span><b id="pdTotal">' + money(p.price) + '</b></div>' +
            '<button class="btn btn-brand btn-block" id="addCart">أضف للسلة</button>' +
            '<a class="btn btn-wa btn-block" id="orderNow" href="' + wa('عايز أطلب: ' + p.name) + '">اطلب على واتساب</a>' +
            '<a class="btn btn-line btn-block" href="tel:' + SITE.phone + '">اتصل بالمتجر <span class="ltr">' + SITE.phoneText + '</span></a>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="tabs"><button class="on" data-tab="0">الوصف</button><button data-tab="1">المواصفات</button><button data-tab="2">الشحن والاستبدال</button></div>' +
      '<div class="tabpane on" data-pane="0"><p>' + esc(p.desc) + '</p>' + (p.includes ? '<ul>' + p.includes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '</div>' +
      '<div class="tabpane" data-pane="1"><table class="tbl"><tbody>' + (p.specs || []).map(function (s) { return '<tr><th style="width:40%">' + esc(s[0]) + '</th><td>' + esc(s[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="tabpane" data-pane="2"><ul>' + (SITE.shipping || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<section class="sec"><div class="sec-head"><h2>منتجات مشابهة</h2><a href="shop.html?cat=' + p.cat + '">كل ' + esc(catName(p.cat)) + '</a></div><div class="grid" id="related"></div></section>';

    var rel = PRODUCTS.filter(function (x) { return x.cat === p.cat && x.id !== p.id; }).slice(0, 4);
    if (rel.length < 4) rel = rel.concat(PRODUCTS.filter(function (x) { return x.id !== p.id && rel.indexOf(x) < 0; }).slice(0, 4 - rel.length));
    $('#related').innerHTML = rel.map(cardHTML).join('');

    function setImg(i) {
      gi = (i + p.imgs.length) % p.imgs.length;
      $('#galMain').src = p.imgs[gi];
      $$('#thumbs button').forEach(function (b, k) { b.classList.toggle('on', k === gi); });
    }
    $$('#thumbs button').forEach(function (b) { b.onclick = function () { setImg(Number(b.getAttribute('data-i'))); }; });
    if ($('#galNext')) $('#galNext').onclick = function () { setImg(gi + 1); };
    if ($('#galPrev')) $('#galPrev').onclick = function () { setImg(gi - 1); };

    $$('[data-opt]').forEach(function (b) {
      b.onclick = function () {
        opt = b.getAttribute('data-opt');
        $$('[data-opt]').forEach(function (x) { x.classList.toggle('on', x === b); });
        paintTotal(); syncWa();
      };
    });
    $$('[data-addon]').forEach(function (c) {
      c.onchange = function () {
        var n = c.getAttribute('data-addon'), i = addons.indexOf(n);
        if (c.checked && i < 0) addons.push(n); else if (!c.checked && i >= 0) addons.splice(i, 1);
        paintTotal(); syncWa();
      };
    });
    $('#qPlus').onclick = function () { qty = Math.min(20, qty + 1); $('#qVal').textContent = qty; paintTotal(); syncWa(); };
    $('#qMinus').onclick = function () { qty = Math.max(1, qty - 1); $('#qVal').textContent = qty; paintTotal(); syncWa(); };
    $('#addCart').onclick = function () { addItem({ id: p.id, opt: opt, addons: addons.slice(), qty: qty }); };
    function syncWa() {
      var a = [];
      if (opt) a.push(opt);
      if (addons.length) a.push(addons.join(' + '));
      var msg = 'عايز أطلب: ' + p.name + (a.length ? ' (' + a.join(' — ') + ')' : '') + ' × ' + qty + ' = ' + money(total());
      var el = $('#orderNow'); if (el) el.href = wa(msg);
      var sw = $('#stickyWa'); if (sw) sw.href = wa(msg);
    }
    syncWa();
    $$('.tabs button').forEach(function (b) {
      b.onclick = function () {
        var i = b.getAttribute('data-tab');
        $$('.tabs button').forEach(function (x) { x.classList.toggle('on', x === b); });
        $$('.tabpane').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-pane') === i); });
      };
    });
    var sp = $('#stickyPrice'); if (sp) sp.textContent = money(p.price);
    var sa = $('#stickyAdd');
    if (sa) sa.onclick = function () { addItem({ id: p.id, opt: opt, addons: addons.slice(), qty: qty }); };
  }

  /* ---------------- boot ---------------- */
  function boot() {
    paintCount(); renderCart();
    var cb = $('#cartBtn'); if (cb) cb.onclick = function (e) { e.preventDefault(); openCart(); };
    var cl = $('#closeCart'); if (cl) cl.onclick = closeCart;
    var d = $('#drawer');
    if (d) d.onclick = function (e) { if (e.target === d) closeCart(); };
    var co = $('#checkout');
    if (co) co.onclick = function () {
      var m = orderMessage();
      if (!m) { toast('السلة فاضية'); return; }
      window.open(wa(m), '_blank');
    };
    var page = document.body.getAttribute('data-page');
    if (page === 'home') initHome();
    if (page === 'shop') initShop();
    if (page === 'product') initProduct();
    if (document.body.classList.contains('has-sticky')) {
      var b = $('#stickyBar');
      if (b) b.style.display = 'flex';
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
