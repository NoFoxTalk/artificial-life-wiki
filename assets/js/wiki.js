/* 人造生命 · 多页面百科 — 通用交互（离线可用，无外部依赖） */
(function () {
  "use strict";
  var rootEl = document.documentElement;
  var root = rootEl.getAttribute("data-root") || "";
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function norm(s) { return String(s || "").toLowerCase().replace(/\s+/g, " ").trim(); }

  /* ---------------- sidebar drawer ---------------- */
  var side = $("#wikiSide");
  var toggle = $("#sideToggle");
  var backdrop = $("#sideBackdrop");
  var closeBtn = $("#sideClose");
  function setSide(open) {
    if (!side) return;
    side.classList.toggle("open", open);
    if (backdrop) backdrop.classList.toggle("show", open);
    if (toggle) toggle.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.style.overflow = open && window.innerWidth <= 1060 ? "hidden" : "";
  }
  if (toggle) toggle.addEventListener("click", function () { setSide(!side.classList.contains("open")); });
  if (backdrop) backdrop.addEventListener("click", function () { setSide(false); });
  if (closeBtn) closeBtn.addEventListener("click", function () { setSide(false); });
  if (side) side.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a")) setSide(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      setSide(false);
      var drop = $("#searchDrop"); if (drop) drop.hidden = true;
    }
  });
  window.addEventListener("resize", function () { if (window.innerWidth > 1060) setSide(false); });

  /* ---------------- global search ---------------- */
  var entries = window.AL_SEARCH || [];
  var searchInput = $("#globalSearch");
  var drop = $("#searchDrop");
  var TYPE_ORDER = ["物品", "方块", "野生幻形者", "首领", "小首领", "分类", "配方", "页面"];
  var ITEMISH = { "物品": 1, "方块": 1, "野生幻形者": 1, "首领": 1, "小首领": 1 };

  function relevance(e, nq) {
    var n = norm(e.n || ""), k = norm(e.k || "");
    var s = 0;
    if (n === nq) s += 100;
    else if (n.indexOf(nq) === 0) s += 55;
    else if (n.indexOf(nq) !== -1) s += 35;
    else if (k.indexOf(nq) !== -1) s += 12;
    var ti = TYPE_ORDER.indexOf(e.t);
    s += (TYPE_ORDER.length - (ti < 0 ? 20 : ti)) * 0.5;
    return s;
  }

  function filterEntries(q) {
    var tokens = norm(q).split(" ").filter(Boolean);
    if (!tokens.length) return [];
    var list = entries.filter(function (e) {
      var hay = norm((e.n || "") + " " + (e.d || "") + " " + (e.t || "") + " " + (e.k || ""));
      return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
    });
    var nq = norm(q);
    list.sort(function (a, b) { return relevance(b, nq) - relevance(a, nq); });
    return list;
  }

  function goSearch(q) {
    if (!norm(q)) return;
    window.location.href = root + "pages/search.html?q=" + encodeURIComponent(q);
  }

  if (searchInput && drop) {
    var renderDrop = function () {
      var q = searchInput.value;
      if (!norm(q)) { drop.hidden = true; drop.innerHTML = ""; return; }
      var list = filterEntries(q);
      if (!list.length) {
        drop.innerHTML = '<div class="sd-empty">没有找到与“' + esc(q) + '”匹配的条目。试试“钛锭”“首领”“阿瓦利”等关键词。</div>';
        drop.hidden = false;
        return;
      }
      var top = list.slice(0, 8).map(function (e) {
        return '<a class="sd-item" href="' + esc(root + e.u) + '"><span class="sd-badge">' + esc(e.t) + '</span><span class="sd-txt"><div class="sd-name">' + esc(e.n) + '</div><div class="sd-desc">' + esc(e.d || "") + '</div></span></a>';
      }).join("");
      var more = '<div class="sd-more"><a href="' + esc(root + "pages/search.html?q=" + encodeURIComponent(q)) + '">查看全部 ' + list.length + ' 条结果 →</a></div>';
      drop.innerHTML = top + more;
      drop.hidden = false;
    };
    searchInput.addEventListener("input", renderDrop);
    searchInput.addEventListener("focus", function () { if (norm(searchInput.value)) renderDrop(); });
    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); goSearch(searchInput.value); }
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest || !e.target.closest(".wt-search")) drop.hidden = true;
    });
  }

  /* ---------------- random entry ---------------- */
  var randomBtn = $("#randomEntry");
  if (randomBtn) {
    randomBtn.addEventListener("click", function () {
      var pool = entries.filter(function (e) { return ITEMISH[e.t]; });
      if (!pool.length) return;
      var pick = pool[Math.floor(Math.random() * pool.length)];
      window.location.href = root + pick.u;
    });
  }

  /* ---------------- catalog filters (items / recipes) ---------------- */
  function initCatalog(opts) {
    var chips = $(opts.chips), input = $(opts.input), clear = $(opts.clear), count = $(opts.count), grid = $(opts.grid), empty = $(opts.empty);
    if (!chips || !grid) return;
    var cards = $$(opts.card, grid);
    var state = { filter: "全部", q: "" };
    var total = cards.length;
    function apply() {
      var q = norm(state.q);
      var shown = 0;
      cards.forEach(function (card) {
        var okFilter = state.filter === "全部" || card.getAttribute(opts.attr) === state.filter;
        var okQ = !q || (card.getAttribute("data-search") || "").indexOf(q) !== -1;
        var show = okFilter && okQ;
        card.hidden = !show;
        if (show) shown++;
      });
      if (count) {
        count.innerHTML = "显示 <b>" + shown + "</b> / " + total + " " + esc(count.getAttribute("data-unit") || "条") + esc(count.getAttribute("data-note") || "");
      }
      if (empty) empty.hidden = shown !== 0;
      if (clear) clear.classList.toggle("show", !!state.q);
    }
    chips.addEventListener("click", function (e) {
      var chip = e.target.closest(".chip");
      if (!chip) return;
      state.filter = chip.getAttribute("data-filter") || "全部";
      $$(".chip", chips).forEach(function (c) {
        var on = c === chip;
        c.classList.toggle("active", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
      apply();
    });
    if (input) input.addEventListener("input", function () { state.q = input.value; apply(); });
    if (clear) clear.addEventListener("click", function () {
      if (input) { input.value = ""; input.focus(); }
      state.q = ""; apply();
    });
    apply();
  }
  initCatalog({ chips: "#itemChips", input: "#itemSearch", clear: "#itemClear", count: "#itemCount", grid: "#itemGrid", empty: "#itemEmpty", card: ".item-card", attr: "data-cat" });
  initCatalog({ chips: "#recipeChips", input: "#recipeSearch", clear: "#recipeClear", count: "#recipeCount", grid: "#recipeGrid", empty: "#recipeEmpty", card: ".recipe-card", attr: "data-station" });

  /* ---------------- search page ---------------- */
  var searchPage = $("#searchPage");
  if (searchPage) {
    var spInput = $("#searchPageInput");
    var spResults = $("#searchResults");
    var spCount = $("#searchCount");
    var spEmpty = $("#searchEmpty");
    var params = new URLSearchParams(window.location.search);
    var initialQ = params.get("q") || "";
    if (spInput) spInput.value = initialQ;

    function renderSearchPage() {
      var q = spInput ? spInput.value : "";
      var list = filterEntries(q);
      if (!norm(q)) {
        spResults.innerHTML = "";
        if (spCount) spCount.innerHTML = "";
        if (spEmpty) {
          spEmpty.hidden = false;
          spEmpty.innerHTML = '在上方输入关键词开始搜索。可以搜索物品名称或注册名（如“钛锭”“boss_enact”）、方块、生物、首领，以及指南、机制与配方页面。';
        }
        return;
      }
      if (!list.length) {
        spResults.innerHTML = "";
        if (spCount) spCount.innerHTML = "找到 <b>0</b> 条与“" + esc(q) + "”相关的结果。";
        if (spEmpty) {
          spEmpty.hidden = false;
          spEmpty.innerHTML = '没有找到匹配的条目。可以换个更短的关键词，或直接浏览 <a href="' + esc(root + "pages/items.html") + '" style="color:#6a3cc7;text-decoration:underline">物品图鉴</a> 与 <a href="' + esc(root + "pages/entities.html") + '" style="color:#6a3cc7;text-decoration:underline">生物与首领</a>。';
        }
        return;
      }
      if (spEmpty) spEmpty.hidden = true;
      if (spCount) spCount.innerHTML = "找到 <b>" + list.length + "</b> 条与“" + esc(q) + "”相关的结果。";
      var groups = TYPE_ORDER.slice();
      list.forEach(function (e) { if (groups.indexOf(e.t) === -1) groups.push(e.t); });
      var html = "";
      groups.forEach(function (type) {
        var sub = list.filter(function (e) { return e.t === type; });
        if (!sub.length) return;
        html += '<div class="search-group-title">' + esc(type) + " · " + sub.length + "</div>";
        html += sub.map(function (e) {
          return '<a class="sr-item" href="' + esc(root + e.u) + '"><span class="sr-badge">' + esc(e.t) + '</span><span class="sr-body"><div class="sr-name">' + esc(e.n) + '</div><div class="sr-desc">' + esc(e.d || "") + '</div></span></a>';
        }).join("");
      });
      spResults.innerHTML = html;
    }
    if (initialQ) renderSearchPage(); else renderSearchPage();
    if (spInput) {
      spInput.addEventListener("input", renderSearchPage);
      var spForm = $("#searchForm");
      if (spForm) spForm.addEventListener("submit", function (e) { e.preventDefault(); renderSearchPage(); });
    }
  }
})();
