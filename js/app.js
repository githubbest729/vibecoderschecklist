/* 2026 Checklist PWA App v2.0 — application logic */
(function () {
  "use strict";

  var APP_VERSION = "2.0.0";
  var STORE_KEY = "vcc.projects.v2";
  var LEGACY_KEY = "vcc.state.v1";
  var THEME_KEY = "vcc.theme";
  var THEME_COLORS = { light: "#f3f4f8", dark: "#171b26" };
  var RING_LEN = 2 * Math.PI * 52;
  var PRIORITY_LABEL = { "must-have": "Must Have", "recommended": "Recommended", "pro": "Pro" };
  var MAX_PROJECTS = 25;

  var ITEMS = window.CHECKLIST_ITEMS || [];
  var CATS = window.CHECKLIST_CATEGORIES || [];
  var TOTAL = ITEMS.length;
  var catByKey = {};
  CATS.forEach(function (c) { catByKey[c.key] = c; });
  var itemById = {};
  ITEMS.forEach(function (i) { itemById[i.id] = i; });

  var store = null;      // { v, active, order[], projects{} }
  var state = null;      // active project: { name, checked, notes, updated }
  var filters = { q: "", category: "all", priority: "all", status: "all" };
  var expanded = {};
  var allExpanded = false;
  var deferredPrompt = null;
  var reloading = false;
  var userRequestedUpdate = false;

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function debounce(fn, ms) {
    var t;
    return function () {
      var a = arguments, c = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(c, a); }, ms);
    };
  }
  function reducedMotion() { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function toast(msg) {
    var region = $("toast-region");
    var t = el("div", "toast", msg);
    region.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2800);
  }
  function haptic() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* optional */ } }
  /* View Transitions with graceful fallback */
  function transition(fn) {
    if (document.startViewTransition && !reducedMotion()) {
      try { document.startViewTransition(fn); return; } catch (e) { /* fall through */ }
    }
    fn();
  }
  function confirmDialog(title, text, okLabel) {
    return new Promise(function (resolve) {
      var d = $("confirm-dialog");
      if (!d || typeof d.showModal !== "function") { resolve(window.confirm(text)); return; }
      $("confirm-title").textContent = title;
      $("confirm-text").textContent = text;
      $("confirm-ok").textContent = okLabel || "Confirm";
      var onClose = function () { d.removeEventListener("close", onClose); resolve(d.returnValue === "ok"); };
      d.addEventListener("close", onClose);
      d.returnValue = "cancel";
      d.showModal();
    });
  }
  function promptName(title, initial) {
    return new Promise(function (resolve) {
      var d = $("name-dialog");
      $("name-title").textContent = title;
      var input = $("name-input");
      input.value = initial || "";
      var onClose = function () {
        d.removeEventListener("close", onClose);
        var v = input.value.trim().slice(0, 40);
        resolve(d.returnValue === "ok" && v ? v : null);
      };
      d.addEventListener("close", onClose);
      d.returnValue = "cancel";
      d.showModal();
      input.focus(); input.select();
    });
  }

  /* ---------- persistence: multi-project store ---------- */
  function newId() { return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function sanitizeProject(s, fallbackName) {
    var out = { name: fallbackName || "My project", checked: {}, notes: {}, updated: null };
    if (!s || typeof s !== "object") return out;
    if (typeof s.name === "string" && s.name.trim()) out.name = s.name.trim().slice(0, 40);
    var checked = s.checked && typeof s.checked === "object" ? s.checked : {};
    var notes = s.notes && typeof s.notes === "object" ? s.notes : {};
    Object.keys(checked).forEach(function (k) {
      var id = Number(k);
      if (itemById[id] && checked[k] === true) out.checked[id] = true;
    });
    Object.keys(notes).forEach(function (k) {
      var id = Number(k);
      if (itemById[id] && typeof notes[k] === "string" && notes[k].trim()) out.notes[id] = notes[k].slice(0, 2000);
    });
    out.updated = typeof s.updated === "string" ? s.updated.slice(0, 40) : null;
    return out;
  }
  function defaultStore(first) {
    var id = newId();
    var st = { v: 2, active: id, order: [id], projects: {} };
    st.projects[id] = first || sanitizeProject(null, "My project");
    return st;
  }
  function loadStore() {
    var raw = safeGet(STORE_KEY);
    if (raw) {
      try {
        var s = JSON.parse(raw);
        if (s && s.projects && typeof s.projects === "object") {
          var st = { v: 2, active: null, order: [], projects: {} };
          var ids = Array.isArray(s.order) ? s.order : Object.keys(s.projects);
          ids.slice(0, MAX_PROJECTS).forEach(function (id) {
            if (typeof id === "string" && s.projects[id] && !st.projects[id]) {
              st.projects[id] = sanitizeProject(s.projects[id], "Project " + (st.order.length + 1));
              st.order.push(id);
            }
          });
          if (st.order.length) {
            st.active = st.projects[s.active] ? s.active : st.order[0];
            return st;
          }
        }
      } catch (e) { /* fall through to migration */ }
    }
    var legacy = safeGet(LEGACY_KEY);
    if (legacy) {
      try { return defaultStore(sanitizeProject(JSON.parse(legacy), "My project")); } catch (e) { /* ignore */ }
    }
    return defaultStore();
  }
  function saveState() {
    state.updated = new Date().toISOString();
    if (!safeSet(STORE_KEY, JSON.stringify(store))) toast("Could not save: browser storage is full or blocked.");
  }
  function setActive(id) {
    store.active = id;
    state = store.projects[id];
    expanded = {};
    safeSet(STORE_KEY, JSON.stringify(store));
  }

  /* ---------- theme ---------- */
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function applyTheme(pref) {
    var dark = pref === "dark" || (pref === "system" && mq && mq.matches);
    var root = document.documentElement;
    root.setAttribute("data-theme-pref", pref);
    root.setAttribute("data-theme", dark ? "dark" : "light");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? THEME_COLORS.dark : THEME_COLORS.light);
    document.querySelectorAll(".theme-opt").forEach(function (b) {
      b.setAttribute("aria-checked", String(b.getAttribute("data-theme-value") === pref));
    });
  }
  function setTheme(v) {
    safeSet(THEME_KEY, v);
    transition(function () { applyTheme(v); });
    toast("Theme: " + (v === "system" ? "System auto" : v.charAt(0).toUpperCase() + v.slice(1)));
  }
  function initTheme() {
    var pref = safeGet(THEME_KEY) || "system";
    if (["light", "dark", "system"].indexOf(pref) < 0) pref = "system";
    applyTheme(pref);
    document.querySelectorAll(".theme-opt").forEach(function (b) {
      b.addEventListener("click", function () { setTheme(b.getAttribute("data-theme-value")); });
    });
    if (mq) {
      var onChange = function () { if ((safeGet(THEME_KEY) || "system") === "system") applyTheme("system"); };
      if (mq.addEventListener) mq.addEventListener("change", onChange); else if (mq.addListener) mq.addListener(onChange);
    }
  }

  /* ---------- stats ---------- */
  function stats() {
    var done = 0, byCat = {}, byPri = {};
    CATS.forEach(function (c) { byCat[c.key] = { done: 0, total: 0, must: 0, mustDone: 0 }; });
    Object.keys(PRIORITY_LABEL).forEach(function (p) { byPri[p] = { done: 0, total: 0 }; });
    ITEMS.forEach(function (i) {
      var d = state.checked[i.id] ? 1 : 0;
      done += d;
      var bc = byCat[i.category];
      bc.total++; bc.done += d;
      if (i.priority === "must-have") { bc.must++; bc.mustDone += d; }
      byPri[i.priority].total++; byPri[i.priority].done += d;
    });
    return { done: done, byCat: byCat, byPri: byPri };
  }
  function weakestCategory(s) {
    var best = null;
    CATS.forEach(function (c) {
      var v = s.byCat[c.key];
      if (v.done === v.total) return;
      var pct = v.done / v.total;
      if (!best || pct < best.pct) best = { cat: c, pct: pct, v: v };
    });
    return best;
  }
  function firstBlocker() {
    for (var i = 0; i < ITEMS.length; i++) {
      if (ITEMS[i].priority === "must-have" && !state.checked[ITEMS[i].id]) return ITEMS[i];
    }
    return null;
  }

  function renderDashboard() {
    var s = stats();
    var pct = TOTAL ? Math.round((s.done / TOTAL) * 100) : 0;
    $("count-done").textContent = String(s.done);
    $("ring-percent").textContent = pct + "%";
    $("ring-fg").style.strokeDashoffset = String(RING_LEN * (1 - s.done / TOTAL));
    $("overall-bar-fill").style.width = pct + "%";
    var bar = $("overall-bar");
    bar.setAttribute("aria-valuenow", String(s.done));
    bar.setAttribute("aria-valuetext", s.done + " of " + TOTAL + " complete, " + pct + " percent");

    var mh = s.byPri["must-have"];
    var blockers = mh.total - mh.done;
    $("blockers-count").textContent = String(blockers);
    $("tile-blockers").classList.toggle("clear", blockers === 0);
    $("blockers-sub").textContent = blockers === 0 ? "All Must-Have items are done. Ship-ready basics. ✅" : "Resolve these before you ship.";
    $("btn-show-blockers").hidden = blockers === 0;
    $("qa-next").disabled = blockers === 0;
    $("dash-sub").textContent = s.done === TOTAL
      ? "Everything is checked. Your PWA is ready to ship. 🎉"
      : blockers > 0 ? "Finish the Must Have items first." : "Must Haves done. Keep going with Recommended and Pro.";

    var w = weakestCategory(s);
    var wb = $("weakest-btn");
    if (w) {
      var wp = Math.round(w.pct * 100);
      $("weakest-name").textContent = w.cat.icon + " " + w.cat.name;
      $("weakest-score").textContent = wp + "%";
      $("weakest-fill").style.width = wp + "%";
      wb.disabled = false;
      wb.setAttribute("data-cat", w.cat.key);
      wb.setAttribute("aria-label", "Lowest-scoring category: " + w.cat.name + ", " + wp + " percent. Show remaining items.");
      $("weakest-hint").textContent = w.v.done + " of " + w.v.total + " done. Tap to see what is left.";
    } else {
      $("weakest-name").textContent = "All categories complete 🎉";
      $("weakest-score").textContent = "100%";
      $("weakest-fill").style.width = "100%";
      wb.disabled = true;
      wb.removeAttribute("data-cat");
      wb.setAttribute("aria-label", "All categories complete");
      $("weakest-hint").textContent = "Nothing left to do.";
    }

    var chips = $("priority-stats");
    chips.textContent = "";
    Object.keys(PRIORITY_LABEL).forEach(function (p) {
      chips.appendChild(el("span", "chip " + p, PRIORITY_LABEL[p] + ": " + s.byPri[p].done + "/" + s.byPri[p].total));
    });

    var meters = $("cat-meters");
    meters.textContent = "";
    CATS.forEach(function (c) {
      var v = s.byCat[c.key];
      var p = v.total ? Math.round((v.done / v.total) * 100) : 0;
      var b = el("button", "cat-meter");
      b.type = "button";
      b.setAttribute("aria-label", c.name + ": " + v.done + " of " + v.total + " done. Show this category.");
      var top = el("div", "cat-meter-top");
      top.appendChild(el("span", null, c.icon + " " + c.name));
      top.appendChild(el("span", null, v.done + "/" + v.total));
      var bar2 = el("div", "bar");
      bar2.setAttribute("role", "presentation");
      var fill = el("div", "bar-fill");
      fill.style.width = p + "%";
      bar2.appendChild(fill);
      b.appendChild(top); b.appendChild(bar2);
      b.addEventListener("click", function () { showCategory(c.key, "all"); });
      meters.appendChild(b);
    });
  }

  /* ---------- list rendering ---------- */
  function matches(item) {
    if (filters.category !== "all" && item.category !== filters.category) return false;
    if (filters.priority !== "all" && item.priority !== filters.priority) return false;
    var done = !!state.checked[item.id];
    if (filters.status === "completed" && !done) return false;
    if (filters.status === "remaining" && done) return false;
    if (filters.q) {
      var hay = (item.title + " " + item.description + " " + item.tags.join(" ") + " " + (state.notes[item.id] || "") + " " + item.id).toLowerCase();
      var terms = filters.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < terms.length; i++) if (hay.indexOf(terms[i]) < 0) return false;
    }
    return true;
  }
  function appendHighlighted(parent, text) {
    var terms = filters.q ? filters.q.split(/\s+/).filter(Boolean) : [];
    if (!terms.length) { parent.appendChild(document.createTextNode(text)); return; }
    var lower = text.toLowerCase();
    var ranges = [];
    terms.forEach(function (t) {
      var tl = t.toLowerCase(), from = 0, idx;
      while ((idx = lower.indexOf(tl, from)) >= 0) { ranges.push([idx, idx + tl.length]); from = idx + tl.length; }
    });
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [];
    ranges.forEach(function (r) {
      var last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push(r.slice());
    });
    var pos = 0;
    merged.forEach(function (r) {
      if (r[0] > pos) parent.appendChild(document.createTextNode(text.slice(pos, r[0])));
      var m = document.createElement("mark");
      m.textContent = text.slice(r[0], r[1]);
      parent.appendChild(m);
      pos = r[1];
    });
    if (pos < text.length) parent.appendChild(document.createTextNode(text.slice(pos)));
  }

  function buildItem(item) {
    var done = !!state.checked[item.id];
    var isOpen = allExpanded || !!expanded[item.id];
    var li = el("article", "item" + (done ? " done" : ""));
    li.id = "item-" + item.id;
    li.setAttribute("data-id", String(item.id));

    var row = el("div", "item-row");
    var wrap = el("label", "check-wrap");
    var cb = el("input", "check");
    cb.type = "checkbox";
    cb.checked = done;
    cb.id = "cb-" + item.id;
    cb.setAttribute("aria-label", "Mark item " + item.id + " complete: " + item.title);
    cb.addEventListener("change", function () { toggleItem(item.id, cb.checked, li); });
    wrap.appendChild(cb);

    var main = el("div", "item-main");
    var meta = el("div", "item-meta");
    meta.appendChild(el("span", "item-id", "#" + item.id));
    meta.appendChild(el("span", "chip " + item.priority, PRIORITY_LABEL[item.priority]));
    meta.appendChild(el("span", "done-flag", "✓ Done"));
    var title = el("h3", "item-title");
    appendHighlighted(title, item.title);
    main.appendChild(meta);
    main.appendChild(title);
    if (state.notes[item.id]) main.appendChild(el("p", "dash-sub", "📝 Has a note"));

    var btn = el("button", "expand-btn", "▾");
    btn.type = "button";
    btn.setAttribute("aria-expanded", String(isOpen));
    btn.setAttribute("aria-controls", "detail-" + item.id);
    btn.setAttribute("aria-label", "Details and notes for item " + item.id);
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      detail.hidden = !open;
      expanded[item.id] = open;
    });

    row.appendChild(wrap); row.appendChild(main); row.appendChild(btn);

    var detail = el("div", "item-detail");
    detail.id = "detail-" + item.id;
    detail.hidden = !isOpen;
    var desc = el("p", "item-desc");
    appendHighlighted(desc, item.description);
    var tags = el("div", "tags");
    item.tags.forEach(function (t) { tags.appendChild(el("span", "tag", "#" + t)); });
    var noteWrap = el("div", "note-box");
    var noteLabel = el("label", "note-label", "My note");
    noteLabel.setAttribute("for", "note-" + item.id);
    var ta = document.createElement("textarea");
    ta.id = "note-" + item.id;
    ta.maxLength = 2000;
    ta.placeholder = "Add a private note, link or decision for this item…";
    ta.value = state.notes[item.id] || "";
    ta.addEventListener("input", debounce(function () {
      var v = ta.value.trim();
      if (v) state.notes[item.id] = ta.value; else delete state.notes[item.id];
      saveState();
    }, 400));
    noteWrap.appendChild(noteLabel); noteWrap.appendChild(ta);
    detail.appendChild(desc); detail.appendChild(tags); detail.appendChild(noteWrap);

    li.appendChild(row); li.appendChild(detail);
    return li;
  }

  function renderList() {
    var list = $("list");
    list.textContent = "";
    var shown = 0;
    var frag = document.createDocumentFragment();
    var st = stats();
    CATS.forEach(function (c) {
      var items = ITEMS.filter(function (i) { return i.category === c.key && matches(i); });
      if (!items.length) return;
      shown += items.length;
      var s = st.byCat[c.key];
      var g = el("section", "group");
      g.id = "cat-" + c.key;
      g.setAttribute("aria-labelledby", "cat-h-" + c.key);
      var head = el("div", "group-head");
      var h = el("h2", null, c.icon + " " + c.name);
      h.id = "cat-h-" + c.key;
      head.appendChild(h);
      head.appendChild(el("span", "group-count", s.done + "/" + s.total + " done"));
      g.appendChild(head);
      items.forEach(function (i) { g.appendChild(buildItem(i)); });
      frag.appendChild(g);
    });
    list.appendChild(frag);
    $("result-count").textContent = "Showing " + shown + " of " + TOTAL + " items";
    $("empty-state").hidden = shown !== 0;
    $("btn-toggle-all").textContent = allExpanded ? "Collapse all" : "Expand all";
  }
  function renderAll() { renderDashboard(); renderList(); }

  function toggleItem(id, checked, li) {
    if (checked) state.checked[id] = true; else delete state.checked[id];
    saveState();
    haptic();
    li.classList.toggle("done", checked);
    renderDashboard();
    var group = li.closest(".group");
    if (group) {
      var c = stats().byCat[itemById[id].category];
      var gc = group.querySelector(".group-count");
      if (gc) gc.textContent = c.done + "/" + c.total + " done";
    }
    if (filters.status !== "all") setTimeout(renderList, 350);
  }

  /* ---------- filters + routing ---------- */
  function syncControls() {
    $("search").value = filters.q;
    $("filter-category").value = filters.category;
    $("filter-priority").value = filters.priority;
    $("filter-status").value = filters.status;
  }
  function syncHash() {
    var h = filters.category !== "all" ? "#category=" + filters.category : "";
    try { history.replaceState(null, "", location.pathname + location.search + h); } catch (e) { /* ignore */ }
  }
  function setFilters(next, opts) {
    opts = opts || {};
    var run = function () {
      filters = { q: next.q || "", category: next.category || "all", priority: next.priority || "all", status: next.status || "all" };
      syncControls(); syncHash(); renderList();
    };
    if (opts.noTransition) run(); else transition(run);
  }
  function scrollToList() {
    var t = $("list");
    t.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  }
  function showCategory(key, status) {
    setFilters({ category: key, status: status || "all" });
    setTimeout(scrollToList, 60);
  }
  function showBlockers() {
    setFilters({ priority: "must-have", status: "remaining" });
    setTimeout(scrollToList, 60);
  }
  function jumpToItem(id) {
    var run = function () {
      filters = { q: "", category: "all", priority: "all", status: "all" };
      expanded[id] = true;
      syncControls(); syncHash(); renderList();
    };
    var after = function () {
      var node = $("item-" + id);
      if (!node) return;
      node.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
      var cb = node.querySelector(".check");
      if (cb) cb.focus({ preventScroll: true });
      node.classList.add("flash");
      setTimeout(function () { node.classList.remove("flash"); }, 1800);
    };
    run();
    setTimeout(after, 50);
  }
  function readHash() {
    var m = /category=([a-z0-9]+)/.exec(location.hash || "");
    if (m && catByKey[m[1]]) filters.category = m[1];
  }
  function applyShortcutParams() {
    var p = new URLSearchParams(location.search);
    var f = p.get("filter");
    if (f === "remaining" || f === "completed") filters.status = f;
    if (p.get("action") === "export") setTimeout(exportJson, 300);
  }
  function initFilters() {
    var sel = $("filter-category");
    var all = document.createElement("option");
    all.value = "all"; all.textContent = "All categories (10)";
    sel.appendChild(all);
    CATS.forEach(function (c) {
      var o = document.createElement("option");
      o.value = c.key; o.textContent = c.icon + " " + c.name;
      sel.appendChild(o);
    });
    $("search").addEventListener("input", debounce(function (e) { filters.q = e.target.value.trim(); renderList(); }, 120));
    sel.addEventListener("change", function (e) { setFilters({ q: filters.q, category: e.target.value, priority: filters.priority, status: filters.status }); });
    $("filter-priority").addEventListener("change", function (e) { setFilters({ q: filters.q, category: filters.category, priority: e.target.value, status: filters.status }); });
    $("filter-status").addEventListener("change", function (e) { setFilters({ q: filters.q, category: filters.category, priority: filters.priority, status: e.target.value }); });
    var clear = function () { setFilters({}); };
    $("btn-clear-filters").addEventListener("click", clear);
    $("btn-empty-clear").addEventListener("click", clear);
    $("btn-toggle-all").addEventListener("click", function () {
      allExpanded = !allExpanded;
      if (!allExpanded) expanded = {};
      renderList();
    });
    window.addEventListener("hashchange", function () {
      var m = /category=([a-z0-9]+)/.exec(location.hash || "");
      var next = m && catByKey[m[1]] ? m[1] : "all";
      if (next !== filters.category) setFilters({ q: filters.q, category: next, priority: filters.priority, status: filters.status });
    });
    syncControls();
  }

  /* ---------- reports ---------- */
  function scoreEmoji(pct) { return pct === 100 ? "✅" : pct >= 80 ? "🟢" : pct >= 50 ? "🟡" : "🔴"; }
  function buildMarkdown() {
    var s = stats();
    var pct = Math.round((s.done / TOTAL) * 100);
    var lines = ["# 2026 Vibe Coder's PWA Checklist — " + state.name, "", "**Progress:** " + s.done + " / " + TOTAL + " (" + pct + "%)  ", "**Date:** " + new Date().toISOString().slice(0, 10), ""];
    CATS.forEach(function (c) {
      var v = s.byCat[c.key];
      lines.push("## " + c.name + " (" + v.done + "/" + v.total + ")", "");
      ITEMS.filter(function (i) { return i.category === c.key; }).forEach(function (i) {
        lines.push("- [" + (state.checked[i.id] ? "x" : " ") + "] **#" + i.id + " " + i.title + "** _(" + PRIORITY_LABEL[i.priority] + ")_");
        if (state.notes[i.id]) lines.push("  - Note: " + state.notes[i.id].replace(/\s*\n\s*/g, " "));
      });
      lines.push("");
    });
    return lines.join("\n");
  }
  function buildPrAudit() {
    var s = stats();
    var pct = Math.round((s.done / TOTAL) * 100);
    var mh = s.byPri["must-have"];
    var blockers = mh.total - mh.done;
    var verdict = blockers === 0 ? "✅ **Ready to ship** — all Must-Have items are complete." : "🚫 **Not ready** — " + blockers + " Must-Have blocker" + (blockers === 1 ? "" : "s") + " remaining.";
    var L = [];
    L.push("## 🧾 PWA Audit Report — " + state.name, "");
    L.push("**Checklist:** 2026 Vibe Coder's PWA Checklist (v" + APP_VERSION + ")  ");
    L.push("**Date:** " + new Date().toISOString().slice(0, 10) + "  ");
    L.push("**Overall score:** " + s.done + " / " + TOTAL + " (" + pct + "%) " + scoreEmoji(pct) + "  ");
    L.push("**Must Have:** " + mh.done + " / " + mh.total + " · **Recommended:** " + s.byPri.recommended.done + " / " + s.byPri.recommended.total + " · **Pro:** " + s.byPri.pro.done + " / " + s.byPri.pro.total, "");
    L.push("### Verdict", "", verdict, "");
    L.push("### Score by category", "");
    L.push("| Category | Done | Total | Score | Must-Have left | Status |");
    L.push("| --- | ---: | ---: | ---: | ---: | :---: |");
    CATS.forEach(function (c) {
      var v = s.byCat[c.key];
      var p = Math.round((v.done / v.total) * 100);
      L.push("| " + c.name + " | " + v.done + " | " + v.total + " | " + p + "% | " + (v.must - v.mustDone) + " | " + scoreEmoji(p) + " |");
    });
    L.push("| **Total** | **" + s.done + "** | **" + TOTAL + "** | **" + pct + "%** | **" + blockers + "** | " + scoreEmoji(pct) + " |", "");
    var open = ITEMS.filter(function (i) { return i.priority === "must-have" && !state.checked[i.id]; });
    if (open.length) {
      L.push("<details>", "<summary>🚫 Must-Have blockers (" + open.length + ")</summary>", "");
      CATS.forEach(function (c) {
        var inCat = open.filter(function (i) { return i.category === c.key; });
        if (!inCat.length) return;
        L.push("**" + c.name + "**", "");
        inCat.forEach(function (i) { L.push("- [ ] #" + i.id + " " + i.title); });
        L.push("");
      });
      L.push("</details>", "");
    }
    var noted = ITEMS.filter(function (i) { return state.notes[i.id]; });
    if (noted.length) {
      L.push("### Notes", "");
      noted.forEach(function (i) { L.push("- **#" + i.id + " " + i.title + ":** " + state.notes[i.id].replace(/\s*\n\s*/g, " ")); });
      L.push("");
    }
    L.push("_Generated by 2026 Checklist PWA App — https://githubbest729.github.io/vibecoderschecklist/_");
    return L.join("\n");
  }
  function copyText(text, okMsg) {
    var done = function () { toast(okMsg); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, cb) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    ta.remove();
    if (ok) cb(); else toast("Copy failed. Use Export JSON instead.");
  }
  function copyMarkdown() { copyText(buildMarkdown(), "Markdown summary copied"); }
  function copyPrAudit() { copyText(buildPrAudit(), "GitHub PR audit report copied"); }

  /* ---------- backup ---------- */
  function exportJson() {
    var payload = {
      app: "2026-checklist-pwa", version: APP_VERSION, project: state.name, exportedAt: new Date().toISOString(),
      total: TOTAL, checked: Object.keys(state.checked).map(Number).sort(function (a, b) { return a - b; }), notes: state.notes
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    var slug = state.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project";
    a.href = url;
    a.download = "vibecoders-checklist-" + slug + "-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast("Progress exported");
  }
  function importJson(file) {
    if (!file) return;
    if (file.size > 1024 * 1024) { toast("File is too large to be a valid backup."); return; }
    var reader = new FileReader();
    reader.onerror = function () { toast("Could not read that file."); };
    reader.onload = function () {
      var data;
      try { data = JSON.parse(String(reader.result)); } catch (e) { toast("That file is not valid JSON."); return; }
      if (!data || data.app !== "2026-checklist-pwa" || !Array.isArray(data.checked)) { toast("This is not a 2026 Checklist backup."); return; }
      var incoming = { name: state.name, checked: {}, notes: data.notes && typeof data.notes === "object" ? data.notes : {} };
      data.checked.forEach(function (id) { if (itemById[id]) incoming.checked[id] = true; });
      var clean = sanitizeProject(incoming, state.name);
      var n = Object.keys(clean.checked).length;
      confirmDialog("Import progress?", "This replaces the progress of \"" + state.name + "\" with the backup (" + n + " items checked). This cannot be undone.", "Import").then(function (ok) {
        if (!ok) return;
        store.projects[store.active] = clean;
        state = clean;
        saveState(); renderAll();
        toast("Imported " + n + " completed items");
      });
    };
    reader.readAsText(file);
  }
  function printReport() {
    var prev = { f: filters, a: allExpanded };
    filters = { q: "", category: "all", priority: "all", status: "all" };
    allExpanded = true;
    renderList();
    var restore = function () {
      window.removeEventListener("afterprint", restore);
      filters = prev.f; allExpanded = prev.a; renderList();
    };
    window.addEventListener("afterprint", restore);
    setTimeout(function () { window.print(); }, 60);
  }
  function resetProgress() {
    confirmDialog("Reset all progress?", "This clears every checkmark and note in \"" + state.name + "\". Export a backup first if you may need it.", "Reset").then(function (ok) {
      if (!ok) return;
      state.checked = {}; state.notes = {};
      saveState(); renderAll();
      toast("Progress reset");
    });
  }
  function initActions() {
    ["btn-export", "qa-export"].forEach(function (id) { $(id).addEventListener("click", exportJson); });
    ["btn-pr", "qa-pr", "bn-pr"].forEach(function (id) { $(id).addEventListener("click", copyPrAudit); });
    $("btn-import").addEventListener("click", function () { $("import-file").click(); });
    $("import-file").addEventListener("change", function (e) { importJson(e.target.files[0]); e.target.value = ""; });
    $("btn-copy-md").addEventListener("click", copyMarkdown);
    $("btn-print").addEventListener("click", printReport);
    $("btn-reset").addEventListener("click", resetProgress);
    $("btn-show-blockers").addEventListener("click", showBlockers);
    $("weakest-btn").addEventListener("click", function () {
      var k = $("weakest-btn").getAttribute("data-cat");
      if (k) showCategory(k, "remaining");
    });
    $("qa-next").addEventListener("click", function () { var b = firstBlocker(); if (b) jumpToItem(b.id); else toast("No Must-Have blockers left 🎉"); });
    $("bn-dash").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" }); });
    $("bn-list").addEventListener("click", scrollToList);
  }

  /* ---------- projects ---------- */
  function renderProjects() {
    var sel = $("project-select");
    sel.textContent = "";
    store.order.forEach(function (id) {
      var o = document.createElement("option");
      o.value = id; o.textContent = store.projects[id].name;
      sel.appendChild(o);
    });
    sel.value = store.active;
    $("project-delete").disabled = store.order.length <= 1;
  }
  function switchProject(id) {
    if (!store.projects[id]) return;
    transition(function () { setActive(id); renderProjects(); renderAll(); });
  }
  function createProject() {
    if (store.order.length >= MAX_PROJECTS) { toast("Project limit reached (" + MAX_PROJECTS + ")."); return; }
    promptName("New project", "Project " + (store.order.length + 1)).then(function (name) {
      if (!name) return;
      var id = newId();
      store.projects[id] = sanitizeProject(null, name);
      store.order.push(id);
      setActive(id);
      renderProjects(); renderAll();
      toast("Created project “" + name + "”");
    });
  }
  function renameProject() {
    promptName("Rename project", state.name).then(function (name) {
      if (!name) return;
      state.name = name;
      saveState(); renderProjects(); renderAll();
      toast("Renamed to “" + name + "”");
    });
  }
  function deleteProject() {
    if (store.order.length <= 1) { toast("You need at least one project."); return; }
    var name = state.name;
    confirmDialog("Delete project?", "“" + name + "” and its progress and notes will be removed from this device. This cannot be undone.", "Delete").then(function (ok) {
      if (!ok) return;
      var id = store.active;
      store.order = store.order.filter(function (x) { return x !== id; });
      delete store.projects[id];
      setActive(store.order[0]);
      renderProjects(); renderAll();
      toast("Deleted “" + name + "”");
    });
  }
  function initProjects() {
    renderProjects();
    $("project-select").addEventListener("change", function (e) { switchProject(e.target.value); });
    $("project-new").addEventListener("click", createProject);
    $("project-rename").addEventListener("click", renameProject);
    $("project-delete").addEventListener("click", deleteProject);
  }

  /* ---------- command palette (native <dialog>) ---------- */
  var palette = { open: false, results: [], index: 0, trigger: null };
  function paletteCommands() {
    var cmds = [];
    function add(group, label, hint, run) { cmds.push({ group: group, label: label, hint: hint, run: run }); }
    add("Actions", "Copy GitHub PR audit report", "Markdown", copyPrAudit);
    add("Actions", "Export progress as JSON", "Backup", exportJson);
    add("Actions", "Import progress from JSON", "Backup", function () { $("import-file").click(); });
    add("Actions", "Copy Markdown summary", "Report", copyMarkdown);
    add("Actions", "Print / Save as PDF", "Report", printReport);
    add("Actions", "Show Must-Have blockers", "Filter", showBlockers);
    add("Actions", "Jump to next blocker", "Go", function () { var b = firstBlocker(); if (b) jumpToItem(b.id); else toast("No Must-Have blockers left 🎉"); });
    add("Actions", "Clear all filters", "Filter", function () { setFilters({}); });
    add("Actions", "New project", "Projects", createProject);
    add("Actions", "Rename current project", "Projects", renameProject);
    add("Actions", "Reset progress in this project", "Danger", resetProgress);
    add("Theme", "Switch to Light theme", "Theme", function () { setTheme("light"); });
    add("Theme", "Switch to Dark theme", "Theme", function () { setTheme("dark"); });
    add("Theme", "Switch to System theme", "Theme", function () { setTheme("system"); });
    CATS.forEach(function (c) { add("Jump to category", c.icon + " " + c.name, "Category", function () { showCategory(c.key, "all"); }); });
    if (store.order.length > 1) {
      store.order.forEach(function (id) {
        if (id !== store.active) add("Projects", "Switch to " + store.projects[id].name, "Project", function () { switchProject(id); });
      });
    }
    return cmds;
  }
  function paletteSearch(q) {
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    var cmds = paletteCommands();
    var out;
    if (!terms.length) {
      out = cmds.filter(function (c) { return c.group !== "Jump to category" || true; }).slice(0, 24);
      return out;
    }
    out = cmds.filter(function (c) {
      var hay = (c.label + " " + c.group).toLowerCase();
      return terms.every(function (t) { return hay.indexOf(t) >= 0; });
    });
    var itemHits = [];
    for (var i = 0; i < ITEMS.length && itemHits.length < 8; i++) {
      var it = ITEMS[i];
      var hay2 = (it.title + " " + it.tags.join(" ") + " " + it.id + " " + it.description).toLowerCase();
      if (terms.every(function (t) { return hay2.indexOf(t) >= 0; })) {
        (function (item) {
          itemHits.push({ group: "Checklist items", label: "#" + item.id + " " + item.title, hint: catByKey[item.category].name, run: function () { jumpToItem(item.id); } });
        })(it);
      }
    }
    return out.concat(itemHits).slice(0, 30);
  }
  function renderPalette() {
    var q = $("palette-input").value;
    var list = $("palette-list");
    list.textContent = "";
    palette.results = paletteSearch(q);
    if (palette.index >= palette.results.length) palette.index = Math.max(0, palette.results.length - 1);
    if (!palette.results.length) {
      var li0 = el("li", "palette-empty", "No matches. Try “https”, “contrast” or “export”.");
      li0.setAttribute("role", "presentation");
      list.appendChild(li0);
      $("palette-input").removeAttribute("aria-activedescendant");
      return;
    }
    var lastGroup = null;
    palette.results.forEach(function (r, idx) {
      if (r.group !== lastGroup) {
        var gh = el("li", "palette-group", r.group);
        gh.setAttribute("role", "presentation");
        list.appendChild(gh);
        lastGroup = r.group;
      }
      var li = el("li", "palette-opt");
      li.id = "po-" + idx;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(idx === palette.index));
      li.appendChild(el("span", "po-label", r.label));
      li.appendChild(el("span", "po-hint", r.hint));
      li.addEventListener("click", function () { runPaletteResult(idx); });
      li.addEventListener("mousemove", function () { if (palette.index !== idx) { palette.index = idx; markSelected(); } });
      list.appendChild(li);
    });
    $("palette-input").setAttribute("aria-activedescendant", "po-" + palette.index);
  }
  function markSelected() {
    var opts = $("palette-list").querySelectorAll(".palette-opt");
    opts.forEach(function (o, i) { o.setAttribute("aria-selected", String(i === palette.index)); });
    var cur = opts[palette.index];
    if (cur) { cur.scrollIntoView({ block: "nearest" }); $("palette-input").setAttribute("aria-activedescendant", cur.id); }
  }
  function runPaletteResult(idx) {
    var r = palette.results[idx];
    if (!r) return;
    closePalette();
    setTimeout(function () { r.run(); }, 30);
  }
  function openPalette() {
    var d = $("palette");
    if (!d || typeof d.showModal !== "function") { $("search").focus(); return; }
    if (d.open) return;
    palette.trigger = document.activeElement;
    palette.index = 0;
    $("palette-input").value = "";
    renderPalette();
    d.showModal();
    $("palette-input").focus();
  }
  function closePalette() {
    var d = $("palette");
    if (d && d.open) d.close();
  }
  function initPalette() {
    var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");
    $("palette-kbd").textContent = isMac ? "⌘ K" : "Ctrl K";
    var d = $("palette"), input = $("palette-input");
    ["palette-btn", "qa-palette", "bn-palette"].forEach(function (id) { $(id).addEventListener("click", openPalette); });
    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        if (d.open) closePalette(); else openPalette();
      }
    });
    input.addEventListener("input", function () { palette.index = 0; renderPalette(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); if (palette.results.length) { palette.index = (palette.index + 1) % palette.results.length; markSelected(); } }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (palette.results.length) { palette.index = (palette.index - 1 + palette.results.length) % palette.results.length; markSelected(); } }
      else if (e.key === "Enter") { e.preventDefault(); runPaletteResult(palette.index); }
      else if (e.key === "Home") { e.preventDefault(); palette.index = 0; markSelected(); }
      else if (e.key === "End") { e.preventDefault(); palette.index = Math.max(0, palette.results.length - 1); markSelected(); }
    });
    d.addEventListener("click", function (e) { if (e.target === d) closePalette(); });
    d.addEventListener("close", function () {
      var t = palette.trigger;
      palette.trigger = null;
      if (t && t.focus && document.contains(t) && !document.querySelector("dialog[open]")) { try { t.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
    });
  }

  /* ---------- PWA: install, status, service worker ---------- */
  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  }
  function isIOS() {
    var ua = navigator.userAgent || "";
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  function initInstall() {
    var installBtn = $("install-btn"), iosBtn = $("ios-install-btn");
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferredPrompt = e;
      if (!isStandalone()) installBtn.hidden = false;
    });
    installBtn.addEventListener("click", function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function (c) {
        if (c && c.outcome === "accepted") toast("Installing…");
        deferredPrompt = null;
        installBtn.hidden = true;
      });
    });
    window.addEventListener("appinstalled", function () {
      deferredPrompt = null; installBtn.hidden = true; iosBtn.hidden = true;
      toast("App installed. Launch it from your home screen.");
    });
    if (isIOS() && !isStandalone()) iosBtn.hidden = false;
    iosBtn.addEventListener("click", function () {
      var d = $("ios-dialog");
      if (d && d.showModal) d.showModal();
    });
  }
  function initStatus() {
    var banner = $("status-banner"), text = $("status-text");
    var hideTimer;
    function show(online) {
      clearTimeout(hideTimer);
      banner.hidden = false;
      banner.classList.toggle("online", online);
      text.textContent = online ? "Back online." : "You are offline. Everything still works and your progress is saved on this device.";
      if (online) hideTimer = setTimeout(function () { banner.hidden = true; }, 2500);
    }
    window.addEventListener("online", function () { show(true); });
    window.addEventListener("offline", function () { show(false); });
    if (navigator.onLine === false) show(false);
  }
  function promptUpdate(worker) {
    var t = $("update-toast");
    t.hidden = false;
    $("update-reload").onclick = function () { userRequestedUpdate = true; worker.postMessage({ type: "SKIP_WAITING" }); };
    $("update-dismiss").onclick = function () { t.hidden = true; };
  }
  function initServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (reloading || !userRequestedUpdate) return;
      reloading = true;
      window.location.reload();
    });
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).then(function (reg) {
        if (reg.waiting && navigator.serviceWorker.controller) promptUpdate(reg.waiting);
        reg.addEventListener("updatefound", function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", function () {
            if (nw.state === "installed" && navigator.serviceWorker.controller) promptUpdate(nw);
          });
        });
        setInterval(function () { reg.update().catch(function () { /* offline */ }); }, 60 * 60 * 1000);
      }).catch(function (err) {
        if (window.console) console.warn("Service worker registration failed:", err);
      });
    });
  }

  /* ---------- global error handling ---------- */
  window.addEventListener("error", function () { toast("Something went wrong. Your saved progress is safe."); });
  window.addEventListener("unhandledrejection", function () { toast("An action failed. Please try again."); });

  /* ---------- init ---------- */
  function init() {
    if (!TOTAL) {
      $("list").appendChild(el("p", "empty-state card", "Checklist data failed to load. Please reload the page."));
      return;
    }
    $("app-version").textContent = "v" + APP_VERSION;
    initTheme();
    store = loadStore();
    state = store.projects[store.active];
    safeSet(STORE_KEY, JSON.stringify(store));
    initFilters();
    readHash();
    applyShortcutParams();
    syncControls();
    initProjects();
    initActions();
    initPalette();
    initInstall();
    initStatus();
    initServiceWorker();
    renderAll();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
