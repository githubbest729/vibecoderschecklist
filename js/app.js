/* 2026 Checklist PWA App v3.0 — application logic */
(function () {
  "use strict";

  var APP_VERSION = "3.0.0";
  var STORE_KEY = "vcc.projects.v2";
  var LEGACY_KEY = "vcc.state.v1";
  var THEME_KEY = "vcc.theme";
  var ACCENT_KEY = "vcc.accent";
  var DENSITY_KEY = "vcc.density";
  var THEME_COLORS = { light: "#f3f4f8", dark: "#171b26" };
  var RING_LEN = 2 * Math.PI * 52;
  var PRIORITY_LABEL = { "must-have": "Must Have", "recommended": "Recommended", "pro": "Pro" };
  var MAX_PROJECTS = 25;
  var ACCENTS = {
    indigo:  { label: "Indigo",  light: "#4b45d6", dark: "#8f8bff" },
    emerald: { label: "Emerald", light: "#0f7a54", dark: "#5fd6a2" },
    amber:   { label: "Amber",   light: "#a15c00", dark: "#f2b84b" },
    rose:    { label: "Rose",    light: "#c2255c", dark: "#ff8fb0" },
    cyan:    { label: "Cyan",    light: "#0b7a9a", dark: "#5fd3f0" },
    slate:   { label: "Slate",   light: "#4b5870", dark: "#a9b6cc" }
  };
  var DENSITIES = ["compact", "comfortable", "spacious"];
  var CHART_LABEL = { core: "PWA", layout: "Lay", type: "Typ", color: "Clr", components: "UI", touch: "Tch", nav: "Nav", offline: "Off", a11y: "A11y", launch: "Ship" };
  var CARD_LABEL = { core: "PWA Core", layout: "Layout", type: "Typography", color: "Color & Theming", components: "Components", touch: "Touch & Motion", nav: "Navigation & IA", offline: "Offline & Perf", a11y: "Accessibility", launch: "Security & Launch" };

  var ITEMS = window.CHECKLIST_ITEMS || [];
  var CATS = window.CHECKLIST_CATEGORIES || [];
  var TOTAL = ITEMS.length;
  var catByKey = {};
  CATS.forEach(function (c) { catByKey[c.key] = c; });
  var itemById = {};
  ITEMS.forEach(function (i) { itemById[i.id] = i; });

  var store = null;
  var state = null;
  var preview = false;
  var filters = { q: "", category: "all", priority: "all", status: "all" };
  var cursorId = null;
  var deferredPrompt = null;
  var reloading = false;
  var userRequestedUpdate = false;
  var accentPrefs = { light: "indigo", dark: "indigo" };
  var undoStack = [];
  var pendingNote = null;
  var noteTimer = null;
  var relistTimer = null;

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
  function removeToast(t) {
    if (!t.parentNode || t.hasAttribute("data-out")) return;
    t.setAttribute("data-out", "1");
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 280);
  }
  function toast(msg, opts) {
    opts = opts || {};
    var region = $("toast-region");
    if (opts.action) region.querySelectorAll(".toast.has-action").forEach(removeToast);
    var t = el("div", "toast" + (opts.action ? " has-action" : ""));
    t.appendChild(el("span", null, msg));
    if (opts.action) {
      var b = el("button", "toast-btn", opts.action);
      b.type = "button";
      b.addEventListener("click", function () { removeToast(t); if (opts.onAction) opts.onAction(); });
      t.appendChild(b);
    }
    region.appendChild(t);
    setTimeout(function () { removeToast(t); }, opts.ms || (opts.action ? 5000 : 2800));
  }
  function haptic() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* optional */ } }
  function transition(fn) {
    if (document.startViewTransition && !reducedMotion()) {
      try { document.startViewTransition(fn); return; } catch (e) { /* fall through */ }
    }
    fn();
  }
  function slug(s) { return String(s || "project").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project"; }
  function today() { return new Date().toISOString().slice(0, 10); }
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
  function downloadBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function guardWrite() {
    if (!preview) return false;
    toast("Read-only preview. Use “Clone to My Projects” to edit.");
    return true;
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
  function persist() { return safeSet(STORE_KEY, JSON.stringify(store)); }
  function saveState() {
    if (preview) return;
    state.updated = new Date().toISOString();
    if (!persist()) toast("Could not save: browser storage is full or blocked.");
  }
  function setActive(id) {
    flushNote();
    if (preview) leavePreviewState();
    store.active = id;
    state = store.projects[id];
    undoStack = [];
    cursorId = null;
    closeInspector(false);
    persist();
  }
  function snapshotProject() {
    return { checked: JSON.parse(JSON.stringify(state.checked)), notes: JSON.parse(JSON.stringify(state.notes)) };
  }
  function restoreSnapshot(snap) {
    state.checked = snap.checked; state.notes = snap.notes;
    saveState(); renderAll();
  }

  /* ---------- undo stack ---------- */
  function pushUndo(label, fn) {
    undoStack.push({ label: label, fn: fn });
    if (undoStack.length > 50) undoStack.shift();
    toast(label, { action: "Undo", onAction: undo });
  }
  function undo() {
    if (guardWrite()) return;
    var u = undoStack.pop();
    if (!u) { toast("Nothing to undo"); return; }
    u.fn();
    toast("Undid: " + u.label);
  }

  /* ---------- theme, accent, density ---------- */
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function resolvedTheme() { return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"; }
  function accentName() { var a = accentPrefs[resolvedTheme()]; return ACCENTS[a] ? a : "indigo"; }
  function applyAccent() {
    var name = accentName();
    document.documentElement.setAttribute("data-accent", name);
    document.querySelectorAll("[data-accent-value]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-accent-value") === name));
    });
  }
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
    applyAccent();
  }
  function setTheme(v) {
    safeSet(THEME_KEY, v);
    transition(function () { applyTheme(v); });
    toast("Theme: " + (v === "system" ? "System auto" : v.charAt(0).toUpperCase() + v.slice(1)));
  }
  function setAccent(name) {
    if (!ACCENTS[name]) return;
    accentPrefs[resolvedTheme()] = name;
    safeSet(ACCENT_KEY, JSON.stringify(accentPrefs));
    applyAccent();
    toast("Accent: " + ACCENTS[name].label + " (" + resolvedTheme() + " theme)");
  }
  function setDensity(v) {
    if (DENSITIES.indexOf(v) < 0) return;
    safeSet(DENSITY_KEY, v);
    document.documentElement.setAttribute("data-density", v);
    document.querySelectorAll("[data-density-value]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-density-value") === v));
    });
  }
  function initAppearance() {
    var pref = safeGet(THEME_KEY) || "system";
    if (["light", "dark", "system"].indexOf(pref) < 0) pref = "system";
    try {
      var a = JSON.parse(safeGet(ACCENT_KEY) || "{}") || {};
      if (ACCENTS[a.light]) accentPrefs.light = a.light;
      if (ACCENTS[a.dark]) accentPrefs.dark = a.dark;
    } catch (e) { /* defaults */ }
    applyTheme(pref);
    var dn = safeGet(DENSITY_KEY);
    setDensity(DENSITIES.indexOf(dn) >= 0 ? dn : "comfortable");
    document.querySelectorAll(".theme-opt").forEach(function (b) {
      b.addEventListener("click", function () { setTheme(b.getAttribute("data-theme-value")); });
    });
    document.querySelectorAll("[data-accent-value]").forEach(function (b) {
      b.addEventListener("click", function () { setAccent(b.getAttribute("data-accent-value")); });
    });
    document.querySelectorAll("[data-density-value]").forEach(function (b) {
      b.addEventListener("click", function () { setDensity(b.getAttribute("data-density-value")); });
    });
    if (mq) {
      var onChange = function () { if ((safeGet(THEME_KEY) || "system") === "system") applyTheme("system"); };
      if (mq.addEventListener) mq.addEventListener("change", onChange); else if (mq.addListener) mq.addListener(onChange);
    }
  }
  function updateStick() {
    var h = document.querySelector(".app-header");
    if (h) document.documentElement.style.setProperty("--stick-top", h.offsetHeight + "px");
  }

  /* ---------- guidance: verification + AI fix prompts ---------- */
  var VERIFY = {
    core: "Chrome DevTools → Application (Manifest, Service Workers) plus a Lighthouse installability audit",
    layout: "DevTools device toolbar from 320px to 1280px+, a real phone, and landscape orientation",
    type: "Lighthouse accessibility audit, a contrast checker, and browser zoom at 200%",
    color: "DevTools → Rendering (emulate prefers-color-scheme, forced-colors) and a contrast checker",
    components: "Each screen in every state: default, hover, focus, disabled, loading, error and empty",
    touch: "A real touch device, DevTools → Rendering (prefers-reduced-motion) and keyboard-only testing",
    nav: "A click-through of every journey on mobile and desktop, including Back/Forward and deep links in a fresh tab",
    offline: "DevTools → Network (Offline), Application → Cache Storage, Lighthouse performance and airplane mode on a device",
    a11y: "Keyboard-only run-through, a screen reader (VoiceOver, TalkBack or NVDA), axe DevTools and Lighthouse accessibility",
    launch: "Lighthouse on the live URL, the DevTools Console (CSP violations), social card validators and a fresh-clone deploy"
  };
  var FOCUS_HINT = {
    core: "Concentrate on manifest.webmanifest, sw.js and the <head> of index.html, and keep every URL relative for a GitHub Pages sub-path.",
    layout: "Concentrate on the CSS layout rules and the viewport meta tag; prefer mobile-first, Grid/Flexbox and logical properties.",
    type: "Concentrate on the type scale, font loading and text contrast tokens in the CSS.",
    color: "Concentrate on the design tokens (semantic colors, theme switching, theme-color meta) and verify both light and dark.",
    components: "Concentrate on the shared component styles and markup so every instance stays consistent across states.",
    touch: "Concentrate on interaction states, target sizes and motion, and honor prefers-reduced-motion.",
    nav: "Concentrate on the navigation structure, URL/hash handling and the history API so Back never traps the user.",
    offline: "Concentrate on sw.js caching strategies, cache versioning and render performance (LCP, INP, CLS).",
    a11y: "Concentrate on semantic HTML first, then ARIA only where native elements fall short, plus focus management.",
    launch: "Concentrate on security headers/meta (CSP, referrer), social/SEO tags and a repeatable GitHub Pages deploy."
  };
  var TAG_HINT = {
    https: "The page must be served from an https:// origin with no mixed-content warnings.",
    manifest: "The manifest parses cleanly and DevTools shows no manifest warnings.",
    "service-worker": "The service worker is activated and controls the page (DevTools → Application).",
    cache: "Expected assets appear in Cache Storage and are served from the service worker.",
    offline: "The feature still works with the network switched off.",
    contrast: "Measured text and UI contrast meets WCAG AA in every theme.",
    wcag: "The relevant WCAG 2.2 success criterion passes in a manual check.",
    focus: "A visible focus indicator appears on every interactive element in a logical order.",
    keyboard: "Everything is reachable and operable with the keyboard alone.",
    aria: "Names, roles and states are exposed correctly in the accessibility tree.",
    csp: "The Console shows no CSP violations while using the whole app.",
    xss: "Untrusted text is rendered with textContent or escaped, never as raw HTML.",
    seo: "Title, description and canonical tags are present and unique.",
    social: "Open Graph and Twitter tags resolve to an absolute image URL that loads.",
    forms: "Each field has a label, a correct input type and a clear error message.",
    touch: "Targets measure at least 44×44 CSS pixels with enough spacing.",
    motion: "Animations stop or simplify when prefers-reduced-motion is enabled.",
    "dark-mode": "Dark mode is checked screen by screen, not just inverted.",
    "theme-color": "The browser UI colour matches the current theme.",
    "github-pages": "All URLs resolve under the repository sub-path with no 404s.",
    images: "Images have dimensions, alt text and appropriate formats.",
    fonts: "Fonts load without invisible text or layout jumps.",
    cls: "Cumulative Layout Shift stays below 0.1 in Lighthouse.",
    lcp: "Largest Contentful Paint stays below 2.5 s.",
    inp: "Interaction to Next Paint stays below 200 ms.",
    ai: "The change was read, run and understood before committing."
  };
  function verifyFor(item) {
    var tool = VERIFY[item.category] || "your browser DevTools and Lighthouse";
    var steps = [
      "Open the app (or the relevant code) and prepare: " + tool + ".",
      "Check the requirement: " + item.description
    ];
    var hints = [];
    item.tags.forEach(function (t) { if (TAG_HINT[t] && hints.length < 2) hints.push(TAG_HINT[t]); });
    if (hints.length) steps.push("Look for this signal: " + hints.join(" "));
    steps.push("Capture evidence (a screenshot, Lighthouse result or short note) in “My note”, then tick the item.");
    return { tool: tool, steps: steps };
  }
  function buildAiPrompt(item) {
    var cat = catByKey[item.category];
    var v = verifyFor(item);
    var L = [];
    L.push("You are a senior front-end engineer helping me ship a production-grade PWA in 2026.", "");
    L.push("CONTEXT");
    L.push("- Stack: dependency-free HTML, CSS and JavaScript (ES2020+), hosted statically on GitHub Pages under a sub-path, so use relative URLs (./).");
    L.push("- Project: \"" + state.name + "\"");
    L.push("- Checklist item #" + item.id + " of " + TOTAL + " — " + cat.name + " (" + PRIORITY_LABEL[item.priority] + ")", "");
    L.push("REQUIREMENT");
    L.push(item.title + ".");
    L.push(item.description, "");
    L.push("TASK");
    L.push("1. Audit my current code for this requirement. State whether it is met, partly met or missing, and cite the exact files and lines.");
    L.push("2. Propose the smallest change that fully satisfies it. Show a unified diff, or complete replacement snippets, only for files you change.");
    L.push("3. " + (FOCUS_HINT[item.category] || ""));
    L.push("4. Explain how I verify the fix using: " + v.tool + ".", "");
    L.push("CONSTRAINTS");
    L.push("- Keep a strict Content Security Policy working: no inline scripts, no eval, no unsafe-inline.");
    L.push("- Add no new dependencies and leave unrelated code alone; keep keyboard, screen-reader and reduced-motion support intact.");
    L.push("- If you need a file or fact you cannot see, ask me instead of guessing or inventing APIs.");
    L.push("- Related topics: " + item.tags.join(", ") + ".");
    if (state.notes[item.id]) { L.push("", "MY NOTES", state.notes[item.id]); }
    return L.join("\n");
  }
  function copyAiPrompt(id) {
    var item = itemById[id];
    if (!item) return;
    copyText(buildAiPrompt(item), "AI fix prompt copied for #" + id);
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
  function updateBadge(blockers) {
    if (preview) return;
    try {
      if (blockers > 0 && navigator.setAppBadge) {
        var p = navigator.setAppBadge(blockers);
        if (p && p.catch) p.catch(function () { /* not installed */ });
      } else if (blockers === 0 && navigator.clearAppBadge) {
        var q = navigator.clearAppBadge();
        if (q && q.catch) q.catch(function () { /* not installed */ });
      }
    } catch (e) { /* feature-detected, ignore */ }
  }

  function renderChart(s) {
    var NS = "http://www.w3.org/2000/svg";
    var svg = $("readiness-chart");
    svg.textContent = "";
    var weakest = weakestCategory(s);
    var baseY = 96, maxH = 70, padL = 6, gap = 6;
    var bw = (320 - padL * 2 - gap * 9) / 10;
    var summary = [];
    CATS.forEach(function (c, i) {
      var v = s.byCat[c.key];
      var pct = Math.round((v.done / v.total) * 100);
      summary.push(c.name + " " + pct + "%");
      var x = padL + i * (bw + gap);
      var h = pct === 0 ? 0 : Math.max(3, Math.round((pct / 100) * maxH));
      var g = document.createElementNS(NS, "g");
      g.setAttribute("class", "rc-col");
      g.setAttribute("role", "button");
      g.setAttribute("tabindex", "0");
      g.setAttribute("aria-label", c.name + ": " + pct + " percent complete. Show this category.");
      g.setAttribute("data-cat", c.key);
      var title = document.createElementNS(NS, "title");
      title.textContent = c.name + ": " + v.done + "/" + v.total + " (" + pct + "%)";
      g.appendChild(title);
      var track = document.createElementNS(NS, "rect");
      track.setAttribute("class", "rc-track");
      track.setAttribute("x", String(x)); track.setAttribute("y", String(baseY - maxH));
      track.setAttribute("width", String(bw)); track.setAttribute("height", String(maxH)); track.setAttribute("rx", "5");
      g.appendChild(track);
      var bar = document.createElementNS(NS, "rect");
      bar.setAttribute("class", "rc-bar" + (pct === 100 ? " full" : (weakest && weakest.cat.key === c.key ? " weak" : "")));
      bar.setAttribute("x", String(x)); bar.setAttribute("y", String(baseY - h));
      bar.setAttribute("width", String(bw)); bar.setAttribute("height", String(h)); bar.setAttribute("rx", "5");
      g.appendChild(bar);
      var tp = document.createElementNS(NS, "text");
      tp.setAttribute("class", "rc-pct");
      tp.setAttribute("x", String(x + bw / 2)); tp.setAttribute("y", String(baseY - maxH - 5));
      tp.textContent = String(pct);
      g.appendChild(tp);
      var tl = document.createElementNS(NS, "text");
      tl.setAttribute("class", "rc-lab");
      tl.setAttribute("x", String(x + bw / 2)); tl.setAttribute("y", String(baseY + 13));
      tl.textContent = CHART_LABEL[c.key] || String(i + 1);
      g.appendChild(tl);
      var go = function () { showCategory(c.key, "all"); };
      g.addEventListener("click", go);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
      svg.appendChild(g);
    });
    svg.setAttribute("aria-label", "Readiness by category. " + summary.join("; "));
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
    updateBadge(blockers);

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
    renderChart(s);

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
    var li = el("article", "item" + (done ? " done" : "") + (cursorId === item.id ? " cursor" : ""));
    li.id = "item-" + item.id;
    li.setAttribute("data-id", String(item.id));

    var row = el("div", "item-row");
    var wrap = el("label", "check-wrap");
    var cb = el("input", "check");
    cb.type = "checkbox";
    cb.checked = done;
    cb.disabled = preview;
    cb.id = "cb-" + item.id;
    cb.setAttribute("aria-label", "Mark item " + item.id + " complete: " + item.title);
    cb.addEventListener("change", function () { setCursor(item.id, { noFocus: true }); userToggle(item.id, cb.checked); });
    wrap.appendChild(cb);

    var main = el("div", "item-main");
    var meta = el("div", "item-meta");
    meta.appendChild(el("span", "item-id", "#" + item.id));
    meta.appendChild(el("span", "chip " + item.priority, PRIORITY_LABEL[item.priority]));
    meta.appendChild(el("span", "done-flag", "✓ Done"));
    var title = el("h3", "item-title");
    var open = el("button", "item-open");
    open.type = "button";
    open.setAttribute("aria-label", "Open details for item " + item.id + ": " + item.title);
    appendHighlighted(open, item.title);
    open.addEventListener("click", function () { openInspector(item.id, open); });
    title.appendChild(open);
    main.appendChild(meta);
    main.appendChild(title);
    var flag = el("p", "dash-sub note-flag", "📝 Has a note");
    flag.hidden = !state.notes[item.id];
    main.appendChild(flag);
    main.appendChild(el("p", "item-desc-print", item.description));

    var actions = el("div", "item-actions");
    var ai = el("button", "icon-btn ai-btn", "🤖");
    ai.type = "button";
    ai.title = "Copy AI fix prompt";
    ai.setAttribute("aria-label", "Copy AI fix prompt for item " + item.id);
    ai.addEventListener("click", function () { copyAiPrompt(item.id); });
    var insp = el("button", "icon-btn inspect-btn", "▸");
    insp.type = "button";
    insp.title = "Open inspector";
    insp.setAttribute("aria-label", "Open inspector for item " + item.id);
    insp.addEventListener("click", function () { openInspector(item.id, insp); });
    actions.appendChild(ai); actions.appendChild(insp);

    row.appendChild(wrap); row.appendChild(main); row.appendChild(actions);
    li.appendChild(row);
    return li;
  }

  function renderList() {
    var list = $("list");
    list.textContent = "";
    list.classList.toggle("sticky-heads", filters.category === "all");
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
    if (focus.on) buildFocusQueue();
  }
  function renderAll() { renderPreviewBanner(); renderDashboard(); renderList(); if (insp.open) renderInspector(); }

  function syncItemDom(id) {
    var li = $("item-" + id);
    var done = !!state.checked[id];
    if (li) {
      li.classList.toggle("done", done);
      var cb = li.querySelector(".check");
      if (cb) cb.checked = done;
      var group = li.closest(".group");
      if (group) {
        var c = stats().byCat[itemById[id].category];
        var gc = group.querySelector(".group-count");
        if (gc) gc.textContent = c.done + "/" + c.total + " done";
      }
    }
  }
  function scheduleRelist() {
    if (filters.status === "all" || focus.on) return;
    clearTimeout(relistTimer);
    relistTimer = setTimeout(renderList, 350);
  }
  function setChecked(id, val) {
    if (!!state.checked[id] === val) return;
    if (val) state.checked[id] = true; else delete state.checked[id];
    saveState();
    syncItemDom(id);
    renderDashboard();
    if (insp.open && insp.id === id) renderInspector();
    if (focus.on) focusSync(id, val);
    scheduleRelist();
  }
  function userToggle(id, val) {
    if (guardWrite()) { syncItemDom(id); return; }
    var prev = !!state.checked[id];
    setChecked(id, val);
    haptic();
    pushUndo((val ? "Checked #" : "Unchecked #") + id, function () { setChecked(id, prev); });
  }

  /* ---------- cursor + J/K navigation ---------- */
  function visibleIds() {
    return Array.prototype.map.call($("list").querySelectorAll(".item"), function (n) { return Number(n.getAttribute("data-id")); });
  }
  function setCursor(id, opts) {
    opts = opts || {};
    var prev = cursorId !== null ? $("item-" + cursorId) : null;
    if (prev) prev.classList.remove("cursor");
    cursorId = id;
    var node = $("item-" + id);
    if (node) {
      node.classList.add("cursor");
      if (!opts.noFocus) {
        node.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
        var cb = node.querySelector(".check");
        if (cb) cb.focus({ preventScroll: true });
      }
    }
    if (insp.open && !opts.keepInspector) { insp.id = id; renderInspector(); }
  }
  function moveCursor(dir) {
    var ids = visibleIds();
    if (!ids.length) return;
    var i = ids.indexOf(cursorId);
    var next = i < 0 ? (dir > 0 ? 0 : ids.length - 1) : Math.min(ids.length - 1, Math.max(0, i + dir));
    setCursor(ids[next]);
  }

  /* ---------- inspector (right drawer / bottom sheet) ---------- */
  var insp = { open: false, id: null, opener: null };
  function renderInspector() {
    flushNote();
    var item = itemById[insp.id];
    if (!item) return;
    var cat = catByKey[item.category];
    $("insp-cat").textContent = cat.icon + " " + cat.name;
    $("insp-id").textContent = "#" + item.id + " of " + TOTAL;
    var pri = $("insp-pri");
    pri.className = "chip " + item.priority;
    pri.textContent = PRIORITY_LABEL[item.priority];
    $("insp-title").textContent = item.title;
    $("insp-desc").textContent = item.description;
    var tags = $("insp-tags");
    tags.textContent = "";
    item.tags.forEach(function (t) { tags.appendChild(el("span", "tag", "#" + t)); });
    var v = verifyFor(item);
    $("insp-tool").textContent = "Best tools: " + v.tool + ".";
    var ol = $("insp-verify");
    ol.textContent = "";
    v.steps.forEach(function (s) { ol.appendChild(el("li", null, s)); });
    var note = $("insp-note");
    note.value = state.notes[item.id] || "";
    note.readOnly = preview;
    var done = !!state.checked[item.id];
    var chk = $("insp-check");
    chk.setAttribute("aria-pressed", String(done));
    chk.textContent = done ? "✓ Completed (click to undo)" : "Mark complete";
    chk.disabled = preview;
    var ids = visibleIds(), i = ids.indexOf(item.id);
    $("insp-prev").disabled = i <= 0;
    $("insp-next").disabled = i < 0 || i >= ids.length - 1;
  }
  function openInspector(id, opener) {
    if (focus.on) exitFocus(true);
    var was = insp.open;
    insp.id = id; insp.opener = opener || insp.opener;
    setCursor(id, { noFocus: true, keepInspector: true });
    insp.open = true;
    $("inspector").classList.add("open");
    $("inspector-scrim").classList.add("open");
    renderInspector();
    if (!was || opener) $("insp-title").focus({ preventScroll: true });
  }
  function closeInspector(restoreFocus) {
    if (!insp.open) return;
    flushNote();
    insp.open = false;
    $("inspector").classList.remove("open");
    $("inspector-scrim").classList.remove("open");
    if (restoreFocus) {
      var o = insp.opener;
      if (o && document.contains(o)) o.focus({ preventScroll: true });
      else if (cursorId !== null) { var n = $("item-" + cursorId); var c = n && n.querySelector(".check"); if (c) c.focus({ preventScroll: true }); }
    }
  }
  function stepInspector(dir) {
    var ids = visibleIds(), i = ids.indexOf(insp.id);
    var n = i + dir;
    if (i < 0 || n < 0 || n >= ids.length) return;
    setCursor(ids[n], { noFocus: false });
  }
  function initInspector() {
    $("insp-close").addEventListener("click", function () { closeInspector(true); });
    $("inspector-scrim").addEventListener("click", function () { closeInspector(true); });
    $("insp-prev").addEventListener("click", function () { stepInspector(-1); });
    $("insp-next").addEventListener("click", function () { stepInspector(1); });
    $("insp-ai").addEventListener("click", function () { if (insp.id) copyAiPrompt(insp.id); });
    $("insp-check").addEventListener("click", function () { if (insp.id) userToggle(insp.id, !state.checked[insp.id]); });
    bindNote($("insp-note"), function () { return insp.id; });
  }

  /* ---------- notes ---------- */
  function saveNote(id, value) {
    if (preview || !itemById[id]) return;
    if (value.trim()) state.notes[id] = value.slice(0, 2000); else delete state.notes[id];
    saveState();
    var li = $("item-" + id);
    var flag = li && li.querySelector(".note-flag");
    if (flag) flag.hidden = !state.notes[id];
  }
  function flushNote() {
    clearTimeout(noteTimer);
    if (!pendingNote) return;
    var p = pendingNote;
    pendingNote = null;
    saveNote(p.id, p.value);
  }
  function bindNote(ta, getId) {
    ta.addEventListener("input", function () {
      if (preview) return;
      var id = getId();
      if (id == null) return;
      if (pendingNote && pendingNote.id !== id) flushNote();
      pendingNote = { id: id, value: ta.value };
      clearTimeout(noteTimer);
      noteTimer = setTimeout(flushNote, 300);
    });
    ta.addEventListener("blur", flushNote);
  }

  /* ---------- Speed Audit focus mode ---------- */
  var focus = { on: false, queue: [], idx: 0, passed: 0, skipped: 0 };
  function buildFocusQueue() {
    focus.queue = ITEMS.filter(function (i) { return matches(i) && !state.checked[i.id]; }).map(function (i) { return i.id; });
    focus.idx = 0;
    renderFocus();
  }
  function renderFocus() {
    var card = $("focus-card");
    card.textContent = "";
    var n = focus.queue.length;
    var total = focus.passed + n;
    $("focus-fill").style.width = (total ? Math.round((focus.passed / total) * 100) : 100) + "%";
    ["focus-pass", "focus-skip", "focus-notebtn", "focus-ai", "focus-prev", "focus-next"].forEach(function (id) { $(id).disabled = !n; });
    if (!n) {
      $("focus-meta").textContent = "Passed " + focus.passed + " · Skipped " + focus.skipped;
      card.appendChild(el("h3", null, "All caught up 🎉"));
      card.appendChild(el("p", "item-desc", "No unchecked items match the current filters. Clear the filters or exit to review your list."));
      $("focus-note-box").hidden = true;
      return;
    }
    if (focus.idx >= n) focus.idx = 0;
    if (focus.idx < 0) focus.idx = n - 1;
    var id = focus.queue[focus.idx];
    var item = itemById[id];
    $("focus-meta").textContent = "Item " + (focus.idx + 1) + " of " + n + " remaining · Passed " + focus.passed + " · Skipped " + focus.skipped;
    var meta = el("div", "item-meta");
    meta.appendChild(el("span", "item-id", "#" + item.id));
    meta.appendChild(el("span", "chip " + item.priority, PRIORITY_LABEL[item.priority]));
    meta.appendChild(el("span", "tag", catByKey[item.category].icon + " " + catByKey[item.category].name));
    card.appendChild(meta);
    card.appendChild(el("h3", null, item.title));
    card.appendChild(el("p", "item-desc", item.description));
    var v = verifyFor(item);
    card.appendChild(el("p", "dash-sub", "How to verify — " + v.tool + "."));
    var note = $("focus-note");
    note.value = state.notes[id] || "";
    note.readOnly = preview;
  }
  function focusSync(id, val) {
    var pos = focus.queue.indexOf(id);
    if (val && pos >= 0) {
      focus.queue.splice(pos, 1);
      focus.passed++;
      if (pos < focus.idx) focus.idx--;
      if (focus.idx >= focus.queue.length) focus.idx = 0;
    } else if (!val && pos < 0 && matches(itemById[id])) {
      focus.queue.splice(Math.min(focus.idx, focus.queue.length), 0, id);
      focus.passed = Math.max(0, focus.passed - 1);
    }
    renderFocus();
  }
  function enterFocus() {
    if (focus.on) return;
    closeInspector(false);
    focus.on = true; focus.passed = 0; focus.skipped = 0;
    document.body.classList.add("focus-on");
    $("focus-panel").hidden = false;
    $("btn-focus").setAttribute("aria-pressed", "true");
    buildFocusQueue();
    var p = $("focus-panel");
    p.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
    p.focus({ preventScroll: true });
  }
  function exitFocus(quiet) {
    if (!focus.on) return;
    flushNote();
    focus.on = false;
    document.body.classList.remove("focus-on");
    $("focus-panel").hidden = true;
    $("focus-note-box").hidden = true;
    $("btn-focus").setAttribute("aria-pressed", "false");
    renderList();
    if (!quiet) $("btn-focus").focus({ preventScroll: true });
  }
  function toggleFocus() { if (focus.on) exitFocus(); else enterFocus(); }
  function focusPass() {
    if (!focus.queue.length || guardWrite()) return;
    userToggle(focus.queue[focus.idx], true);
  }
  function focusSkip() {
    if (!focus.queue.length) return;
    focus.skipped++;
    focus.idx = (focus.idx + 1) % focus.queue.length;
    $("focus-note-box").hidden = true;
    renderFocus();
  }
  function focusStep(dir) {
    var n = focus.queue.length;
    if (!n) return;
    focus.idx = (focus.idx + dir + n) % n;
    $("focus-note-box").hidden = true;
    renderFocus();
  }
  function focusNote() {
    if (!focus.queue.length) return;
    $("focus-note-box").hidden = false;
    $("focus-note").focus();
  }
  function initFocus() {
    $("btn-focus").addEventListener("click", toggleFocus);
    ["qa-focus", "bn-focus"].forEach(function (id) { $(id).addEventListener("click", function () { if (!focus.on) enterFocus(); else $("focus-panel").scrollIntoView({ block: "start" }); }); });
    $("focus-exit").addEventListener("click", function () { exitFocus(); });
    $("focus-pass").addEventListener("click", focusPass);
    $("focus-skip").addEventListener("click", focusSkip);
    $("focus-notebtn").addEventListener("click", focusNote);
    $("focus-prev").addEventListener("click", function () { focusStep(-1); });
    $("focus-next").addEventListener("click", function () { focusStep(1); });
    $("focus-ai").addEventListener("click", function () { if (focus.queue.length) copyAiPrompt(focus.queue[focus.idx]); });
    var note = $("focus-note");
    bindNote(note, function () { return focus.queue.length ? focus.queue[focus.idx] : null; });
    note.addEventListener("keydown", function (e) {
      if (e.key === "Escape" || ((e.ctrlKey || e.metaKey) && e.key === "Enter")) {
        e.preventDefault(); e.stopPropagation();
        flushNote();
        $("focus-note-box").hidden = true;
        $("focus-panel").focus({ preventScroll: true });
      }
    });
  }

  /* ---------- filters + routing ---------- */
  function syncControls() {
    $("search").value = filters.q;
    $("filter-category").value = filters.category;
    $("filter-priority").value = filters.priority;
    $("filter-status").value = filters.status;
  }
  function syncHash() {
    if (preview) return;
    var h = filters.category !== "all" ? "#category=" + filters.category : "";
    try { history.replaceState(null, "", location.pathname + location.search + h); } catch (e) { /* ignore */ }
  }
  function setFilters(next) {
    var run = function () {
      filters = { q: next.q || "", category: next.category || "all", priority: next.priority || "all", status: next.status || "all" };
      syncControls(); syncHash(); renderList();
    };
    transition(run);
  }
  function scrollToList() {
    if (focus.on) { $("focus-panel").scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" }); return; }
    $("list").scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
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
    if (focus.on) exitFocus(true);
    filters = { q: "", category: "all", priority: "all", status: "all" };
    syncControls(); syncHash(); renderList();
    setCursor(id);
    var node = $("item-" + id);
    if (node) {
      node.classList.add("flash");
      setTimeout(function () { node.classList.remove("flash"); }, 1800);
    }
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
    syncControls();
  }

  /* ---------- zero-backend snapshot (200-bit Base64URL) ---------- */
  function encodeSnap(checked) {
    var bytes = new Uint8Array(25);
    for (var id = 1; id <= 200; id++) {
      if (checked[id]) { var bit = id - 1; bytes[bit >> 3] |= 1 << (7 - (bit & 7)); }
    }
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodeSnap(str) {
    if (!/^[A-Za-z0-9_-]{34}$/.test(str)) return null;
    try {
      var b64 = str.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      var bin = atob(b64);
      if (bin.length !== 25) return null;
      var checked = {};
      for (var id = 1; id <= 200; id++) {
        var bit = id - 1;
        if (bin.charCodeAt(bit >> 3) & (1 << (7 - (bit & 7)))) { if (itemById[id]) checked[id] = true; }
      }
      return checked;
    } catch (e) { return null; }
  }
  function snapshotUrl() { return location.href.split("#")[0] + "#snap=" + encodeSnap(state.checked); }
  function copySnapshotLink() { copyText(snapshotUrl(), "Snapshot link copied (checked states only, no notes)"); }

  var previewState = null;
  function enterPreview(checked) {
    flushNote();
    closeInspector(false);
    if (focus.on) exitFocus(true);
    previewState = { name: "Shared snapshot", checked: checked, notes: {}, updated: null };
    preview = true;
    state = previewState;
    document.body.classList.add("previewing");
    renderAll();
  }
  function leavePreviewState() {
    preview = false;
    previewState = null;
    document.body.classList.remove("previewing");
    if (/snap=/.test(location.hash)) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* ignore */ } }
  }
  function exitPreview() {
    if (!preview) return;
    leavePreviewState();
    state = store.projects[store.active];
    renderAll();
  }
  function renderPreviewBanner() {
    var b = $("preview-banner");
    b.hidden = !preview;
    if (preview) {
      var s = stats();
      var mh = s.byPri["must-have"];
      $("preview-text").textContent = "👁 Read-only preview of a shared snapshot: " + s.done + " / " + TOTAL + " done, " + (mh.total - mh.done) + " Must-Have blockers left.";
    }
  }
  function clonePreview() {
    if (!preview) return;
    if (store.order.length >= MAX_PROJECTS) { toast("Project limit reached (" + MAX_PROJECTS + ")."); return; }
    var checked = JSON.parse(JSON.stringify(state.checked));
    promptName("Clone to My Projects", "Shared snapshot " + today()).then(function (name) {
      if (!name) return;
      var id = newId();
      var p = sanitizeProject({ name: name, checked: checked }, name);
      store.projects[id] = p;
      store.order.push(id);
      setActive(id);
      renderProjects(); renderAll();
      toast("Cloned into “" + name + "”");
    });
  }
  function handleHash() {
    var m = /snap=([A-Za-z0-9_-]+)/.exec(location.hash || "");
    if (m) {
      var checked = decodeSnap(m[1]);
      if (checked) { enterPreview(checked); return; }
      toast("That snapshot link is invalid.");
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* ignore */ }
      return;
    }
    if (preview) { exitPreview(); return; }
    var c = /category=([a-z0-9]+)/.exec(location.hash || "");
    var next = c && catByKey[c[1]] ? c[1] : "all";
    if (next !== filters.category) setFilters({ q: filters.q, category: next, priority: filters.priority, status: filters.status });
  }

  /* ---------- reports ---------- */
  function scoreEmoji(pct) { return pct === 100 ? "✅" : pct >= 80 ? "🟢" : pct >= 50 ? "🟡" : "🔴"; }
  function buildMarkdown() {
    var s = stats();
    var pct = Math.round((s.done / TOTAL) * 100);
    var lines = ["# 2026 Vibe Coder's PWA Checklist — " + state.name, "", "**Progress:** " + s.done + " / " + TOTAL + " (" + pct + "%)  ", "**Date:** " + today(), ""];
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
    L.push("**Date:** " + today() + "  ");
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

  /* ---------- PNG audit scorecard (canvas) ---------- */
  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
  function fit(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    while (text.length > 1 && ctx.measureText(text + "…").width > maxW) text = text.slice(0, -1);
    return text + "…";
  }
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function drawScorecard(ctx) {
    var W = 1200, H = 630;
    var s = stats();
    var pct = Math.round((s.done / TOTAL) * 100);
    var mh = s.byPri["must-have"];
    var blockers = mh.total - mh.done;
    var acc = ACCENTS[accentName()].dark;
    var FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillStyle = "#12151c"; ctx.fillRect(0, 0, W, H);
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, hexA(acc, 0.28)); g.addColorStop(0.6, "rgba(18,21,28,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
    ctx.fillStyle = hexA("#e8eaf2", 0.7); ctx.font = "700 20px " + FONT;
    ctx.fillText("2026 VIBE CODER'S PWA CHECKLIST", 60, 70);
    ctx.fillStyle = "#e8eaf2"; ctx.font = "800 40px " + FONT;
    ctx.fillText(fit(ctx, state.name, 440), 60, 126);
    var cx = 210, cy = 300, r = 108;
    ctx.lineWidth = 24; ctx.lineCap = "round";
    ctx.strokeStyle = "#242938"; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    if (pct > 0) {
      ctx.strokeStyle = acc; ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (s.done / TOTAL)); ctx.stroke();
    }
    ctx.textAlign = "center"; ctx.fillStyle = "#e8eaf2"; ctx.font = "800 64px " + FONT;
    ctx.fillText(pct + "%", cx, cy + 14);
    ctx.fillStyle = hexA("#e8eaf2", 0.7); ctx.font = "600 20px " + FONT;
    ctx.fillText("complete", cx, cy + 46);
    ctx.fillStyle = "#e8eaf2"; ctx.font = "800 34px " + FONT;
    ctx.fillText(s.done + " / " + TOTAL + " checks", cx, 462);
    var ready = blockers === 0;
    var label = ready ? "Ready to ship" : blockers + " Must-Have blocker" + (blockers === 1 ? "" : "s");
    ctx.font = "800 24px " + FONT;
    var pw = ctx.measureText(label).width + 44;
    rrect(ctx, cx - pw / 2, 488, pw, 50, 25);
    ctx.fillStyle = ready ? "rgba(111,220,155,0.2)" : "rgba(255,141,146,0.2)"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = ready ? "#6fdc9b" : "#ff8d92"; ctx.stroke();
    ctx.fillStyle = ready ? "#6fdc9b" : "#ff8d92";
    ctx.fillText(label, cx, 522);
    ctx.textAlign = "left";
    var y0 = 130, step = 44;
    CATS.forEach(function (c, i) {
      var v = s.byCat[c.key];
      var p = Math.round((v.done / v.total) * 100);
      var y = y0 + i * step;
      ctx.fillStyle = "#e8eaf2"; ctx.font = "650 21px " + FONT;
      ctx.fillText(fit(ctx, CARD_LABEL[c.key] || c.name, 270), 520, y + 22);
      rrect(ctx, 810, y + 6, 250, 18, 9); ctx.fillStyle = "#242938"; ctx.fill();
      if (p > 0) { rrect(ctx, 810, y + 6, Math.max(18, 250 * p / 100), 18, 9); ctx.fillStyle = p === 100 ? "#6fdc9b" : acc; ctx.fill(); }
      ctx.textAlign = "right"; ctx.fillStyle = "#e8eaf2"; ctx.font = "800 21px " + FONT;
      ctx.fillText(p + "%", 1140, y + 22);
      ctx.textAlign = "left";
    });
    ctx.fillStyle = hexA("#e8eaf2", 0.6); ctx.font = "500 20px " + FONT;
    ctx.fillText("githubbest729.github.io/vibecoderschecklist", 520, 590);
    ctx.textAlign = "right"; ctx.fillText(today(), 1140, 590);
    ctx.textAlign = "left";
  }
  function makeScorecardBlob() {
    var canvas = document.createElement("canvas");
    canvas.width = 1200; canvas.height = 630;
    drawScorecard(canvas.getContext("2d"));
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (b) { if (b) resolve(b); else reject(new Error("toBlob failed")); }, "image/png");
    });
  }
  function shareScorecard() {
    makeScorecardBlob().then(function (blob) {
      var name = "pwa-audit-scorecard-" + slug(state.name) + ".png";
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) { file = null; }
      var s = stats();
      var text = state.name + ": " + s.done + " / " + TOTAL + " on the 2026 Vibe Coder's PWA Checklist";
      if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "PWA audit scorecard", text: text }).then(function () {
          toast("Scorecard shared");
        }, function (err) {
          if (err && err.name === "AbortError") return;
          downloadBlob(blob, name); toast("Scorecard downloaded");
        });
      } else {
        downloadBlob(blob, name);
        toast("Scorecard downloaded (1200×630 PNG)");
      }
    }).catch(function () { toast("Could not create the scorecard."); });
  }

  /* ---------- backup, import, drag & drop ---------- */
  function exportJson() {
    var payload = {
      app: "2026-checklist-pwa", version: APP_VERSION, project: state.name, exportedAt: new Date().toISOString(),
      total: TOTAL, checked: Object.keys(state.checked).map(Number).sort(function (a, b) { return a - b; }), notes: state.notes
    };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), "vibecoders-checklist-" + slug(state.name) + "-" + today() + ".json");
    toast("Progress exported");
  }
  function importJson(file) {
    if (!file || guardWrite()) return;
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
      confirmDialog("Import progress?", "This replaces the progress of \"" + state.name + "\" with the backup (" + n + " items checked). You can undo it with Ctrl+Z.", "Import").then(function (ok) {
        if (!ok || guardWrite()) return;
        var before = snapshotProject();
        state.checked = clean.checked; state.notes = clean.notes;
        saveState(); renderAll();
        pushUndo("Imported " + n + " items", function () { restoreSnapshot(before); });
      });
    };
    reader.readAsText(file);
  }
  function resetProgress() {
    if (guardWrite()) return;
    confirmDialog("Reset all progress?", "This clears every checkmark and note in \"" + state.name + "\". You can undo it with Ctrl+Z.", "Reset").then(function (ok) {
      if (!ok || guardWrite()) return;
      var before = snapshotProject();
      state.checked = {}; state.notes = {};
      saveState(); renderAll();
      pushUndo("Progress reset", function () { restoreSnapshot(before); });
    });
  }
  function printReport() {
    var prev = { f: filters };
    filters = { q: "", category: "all", priority: "all", status: "all" };
    renderList();
    var restore = function () {
      window.removeEventListener("afterprint", restore);
      filters = prev.f; renderList();
    };
    window.addEventListener("afterprint", restore);
    setTimeout(function () { window.print(); }, 60);
  }
  function initDragDrop() {
    var overlay = $("drop-overlay");
    var depth = 0;
    function hasFiles(e) { return !!(e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") >= 0); }
    window.addEventListener("dragenter", function (e) { if (hasFiles(e)) { depth++; overlay.hidden = false; } });
    window.addEventListener("dragover", function (e) { if (hasFiles(e)) e.preventDefault(); });
    window.addEventListener("dragleave", function (e) { if (hasFiles(e)) { depth = Math.max(0, depth - 1); if (!depth) overlay.hidden = true; } });
    window.addEventListener("drop", function (e) {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0; overlay.hidden = true;
      var f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f) return;
      if (!/\.json$/i.test(f.name) && f.type !== "application/json") { toast("Drop a .json backup file."); return; }
      importJson(f);
    });
  }
  function initActions() {
    ["btn-export"].forEach(function (id) { $(id).addEventListener("click", exportJson); });
    ["btn-pr", "qa-pr"].forEach(function (id) { $(id).addEventListener("click", copyPrAudit); });
    ["btn-png", "qa-png"].forEach(function (id) { $(id).addEventListener("click", shareScorecard); });
    $("btn-snap").addEventListener("click", copySnapshotLink);
    $("btn-import").addEventListener("click", function () { if (!guardWrite()) $("import-file").click(); });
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
    $("preview-clone").addEventListener("click", clonePreview);
    $("preview-exit").addEventListener("click", exitPreview);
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
    if (guardWrite()) return;
    promptName("Rename project", state.name).then(function (name) {
      if (!name || guardWrite()) return;
      state.name = name;
      saveState(); renderProjects(); renderAll();
      toast("Renamed to “" + name + "”");
    });
  }
  function deleteProject() {
    if (guardWrite()) return;
    if (store.order.length <= 1) { toast("You need at least one project."); return; }
    var name = state.name;
    confirmDialog("Delete project?", "“" + name + "” and its progress and notes will be removed from this device. You can undo it with Ctrl+Z.", "Delete").then(function (ok) {
      if (!ok || guardWrite()) return;
      var id = store.active;
      var pos = store.order.indexOf(id);
      var removed = store.projects[id];
      store.order = store.order.filter(function (x) { return x !== id; });
      delete store.projects[id];
      setActive(store.order[Math.min(pos, store.order.length - 1)]);
      renderProjects(); renderAll();
      pushUndo("Deleted project “" + name + "”", function () {
        store.projects[id] = removed;
        store.order.splice(Math.min(pos, store.order.length), 0, id);
        setActive(id);
        renderProjects(); renderAll();
      });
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
  var palette = { results: [], index: 0, trigger: null };
  function paletteCommands() {
    var cmds = [];
    function add(group, label, hint, run) { cmds.push({ group: group, label: label, hint: hint, run: run }); }
    add("Actions", "Start Speed Audit (focus mode)", "Triage", function () { if (!focus.on) enterFocus(); });
    add("Actions", "Copy GitHub PR audit report", "Markdown", copyPrAudit);
    add("Actions", "Download PNG audit scorecard", "1200×630", shareScorecard);
    add("Actions", "Copy shareable snapshot link", "Share", copySnapshotLink);
    add("Actions", "Copy AI fix prompt for current item", "AI", function () { var id = cursorId || (focus.queue[focus.idx]); if (id) copyAiPrompt(id); else toast("Select an item first (J / K)."); });
    add("Actions", "Undo last change", "Ctrl Z", undo);
    add("Actions", "Export progress as JSON", "Backup", exportJson);
    add("Actions", "Import progress from JSON", "Backup", function () { if (!guardWrite()) $("import-file").click(); });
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
    Object.keys(ACCENTS).forEach(function (k) { add("Appearance", "Accent: " + ACCENTS[k].label, "Hue", function () { setAccent(k); }); });
    DENSITIES.forEach(function (d) { add("Appearance", "Density: " + d.charAt(0).toUpperCase() + d.slice(1), "Layout", function () { setDensity(d); }); });
    CATS.forEach(function (c) { add("Jump to category", c.icon + " " + c.name, "Category", function () { showCategory(c.key, "all"); }); });
    store.order.forEach(function (id) {
      if (id !== store.active) add("Projects", "Switch to " + store.projects[id].name, "Project", function () { switchProject(id); });
    });
    return cmds;
  }
  function paletteSearch(q) {
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    var cmds = paletteCommands();
    if (!terms.length) return cmds.slice(0, 26);
    var out = cmds.filter(function (c) {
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
    ["palette-btn", "bn-palette"].forEach(function (id) { $(id).addEventListener("click", openPalette); });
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

  /* ---------- global keyboard shortcuts ---------- */
  function isTyping(t) {
    if (!t || !t.tagName) return false;
    var tag = t.tagName;
    if (tag === "TEXTAREA" || tag === "SELECT" || t.isContentEditable) return true;
    if (tag === "INPUT") return ["checkbox", "button", "radio", "submit"].indexOf(t.type) < 0;
    return false;
  }
  function isInteractive(t) {
    return !!t && ["BUTTON", "A", "INPUT", "SELECT", "TEXTAREA", "SUMMARY"].indexOf(t.tagName) >= 0;
  }
  function initKeyboard() {
    document.addEventListener("keydown", function (e) {
      var key = e.key;
      var mod = e.metaKey || e.ctrlKey;
      var dialogOpen = !!document.querySelector("dialog[open]");
      if (mod && !e.altKey && !e.shiftKey && (key === "k" || key === "K")) {
        e.preventDefault();
        var pd = $("palette");
        if (pd.open) closePalette(); else if (!dialogOpen) openPalette();
        return;
      }
      if (mod && !e.altKey && !e.shiftKey && (key === "z" || key === "Z")) {
        if (isTyping(e.target) || dialogOpen) return;
        e.preventDefault();
        undo();
        return;
      }
      if (mod || e.altKey || dialogOpen) return;
      if (key === "Escape") {
        if (insp.open) { e.preventDefault(); closeInspector(true); return; }
        if (focus.on) { e.preventDefault(); exitFocus(); return; }
        return;
      }
      if (isTyping(e.target)) return;
      var k = key.length === 1 ? key.toLowerCase() : key;
      if (focus.on) {
        switch (k) {
          case "y": e.preventDefault(); focusPass(); return;
          case "s": e.preventDefault(); focusSkip(); return;
          case "n": e.preventDefault(); focusNote(); return;
          case "ArrowLeft": case "ArrowUp": e.preventDefault(); focusStep(-1); return;
          case "ArrowRight": case "ArrowDown": e.preventDefault(); focusStep(1); return;
          default: break;
        }
      }
      if (k === "/") { e.preventDefault(); if (focus.on) exitFocus(true); $("search").focus(); $("search").select(); return; }
      if (focus.on) return;
      if (k === "j") { e.preventDefault(); moveCursor(1); }
      else if (k === "k") { e.preventDefault(); moveCursor(-1); }
      else if (k === " " && cursorId !== null && !isInteractive(e.target)) { e.preventDefault(); userToggle(cursorId, !state.checked[cursorId]); }
      else if (k === "i" && cursorId !== null) { e.preventDefault(); if (insp.open) closeInspector(true); else openInspector(cursorId, null); }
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
      if (online) hideTimer = setTimeout(function () { banner.hidden = true; updateStick(); }, 2500);
      updateStick();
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
  window.addEventListener("pagehide", flushNote);

  /* ---------- init ---------- */
  function init() {
    if (!TOTAL) {
      $("list").appendChild(el("p", "empty-state card", "Checklist data failed to load. Please reload the page."));
      return;
    }
    $("app-version").textContent = "v" + APP_VERSION;
    initAppearance();
    store = loadStore();
    state = store.projects[store.active];
    persist();
    initFilters();
    applyShortcutParams();
    var c = /category=([a-z0-9]+)/.exec(location.hash || "");
    if (c && catByKey[c[1]]) { filters.category = c[1]; syncControls(); }
    initProjects();
    initActions();
    initInspector();
    initFocus();
    initPalette();
    initKeyboard();
    initDragDrop();
    initInstall();
    initStatus();
    initServiceWorker();
    window.addEventListener("hashchange", handleHash);
    window.addEventListener("resize", debounce(updateStick, 100));
    if (window.ResizeObserver) { try { new ResizeObserver(updateStick).observe(document.querySelector(".app-header")); } catch (e) { /* ignore */ } }
    updateStick();
    renderAll();
    if (/snap=/.test(location.hash || "")) handleHash();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
