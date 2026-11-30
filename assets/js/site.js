/* The Lost & Found Department — shared behaviour (catalogue, search, sound, shortcuts).
   No dependencies, no network calls, no storage, no tracking. */
(function () {
  "use strict";

  // Work out the site root from this script's own URL, so the same code runs on
  // GitHub Pages (/hackathon-404-2026/) and on a local server.
  var scriptUrl = document.currentScript ? document.currentScript.src : location.href;
  var BASE = new URL("../../", scriptUrl).pathname;

  var PAGES = [
    {
      slug: "",
      title: "Front Desk (home)",
      summary: "The start of the department. Ring the bell, read the notices, find your way.",
      words: ["home", "index", "main", "start", "front", "desk", "welcome", "lobby", "default"]
    },
    {
      slug: "catalogue.html",
      title: "The Catalogue",
      summary: "Every page we actually have, plus a search box. The closest thing to a map.",
      words: ["catalogue", "catalog", "sitemap", "map", "pages", "search", "index", "list", "inventory", "items", "archive", "all"]
    },
    {
      slug: "about.html",
      title: "About the Department",
      summary: "Who we are, why lost URLs deserve a home, and how this page was made (including the AI disclosure).",
      words: ["about", "about-us", "aboutus", "story", "who", "team", "info", "history", "staff", "clerk", "ai", "credits", "colophon"]
    },
    {
      slug: "hours.html",
      title: "Opening Hours & Contact",
      summary: "When the counter is staffed (always), and how to tell us about a broken link.",
      words: ["hours", "opening", "open", "time", "times", "contact", "contact-us", "contactus", "visit", "location", "help", "support", "report", "email"]
    }
  ];

  function url(slug) { return BASE + slug; }

  /* ---------- fuzzy matching ---------- */
  // Optimal string alignment distance (Levenshtein + adjacent transpositions),
  // so "abuot" -> "about" costs 1, not 2.
  function distance(a, b) {
    var m = a.length, n = b.length, i, j;
    if (!m) return n;
    if (!n) return m;
    var d = [];
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 0; j <= n; j++) { d[0][j] = j; }
    for (i = 1; i <= m; i++) {
      for (j = 1; j <= n; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[m][n];
  }

  function similarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    var s = 1 - distance(a, b) / Math.max(a.length, b.length);
    if (a.length >= 3 && b.length >= 3 && (a.indexOf(b) !== -1 || b.indexOf(a) !== -1)) {
      s = Math.max(s, 0.82);
    }
    return s;
  }

  function tokens(text) {
    return String(text).toLowerCase()
      .replace(/\.(html?|php\d?|aspx?|jsp|cgi)$/g, "")
      .split(/[^a-z0-9]+/)
      .filter(function (t) { return t.length > 0; });
  }

  // Score every real page against the words found in a broken URL.
  function rankPages(words) {
    var joined = words.join("-");
    var squashed = words.join("");
    return PAGES.map(function (page) {
      var best = 0;
      page.words.forEach(function (w) {
        best = Math.max(best, similarity(joined, w), similarity(squashed, w.replace(/-/g, "")));
        words.forEach(function (t) { best = Math.max(best, similarity(t, w) * (t.length < 3 ? 0.7 : 1)); });
      });
      return { page: page, score: best };
    }).sort(function (x, y) { return y.score - x.score; });
  }

  function search(query) {
    var words = tokens(query);
    if (!words.length) return [];
    return PAGES.map(function (page) {
      var hay = (page.title + " " + page.summary + " " + page.words.join(" ")).toLowerCase();
      var hayWords = tokens(hay);
      var score = 0;
      words.forEach(function (q) {
        if (hay.indexOf(q) !== -1) { score += 1; return; }
        var near = 0;
        hayWords.forEach(function (h) { near = Math.max(near, similarity(q, h)); });
        if (near >= 0.7) score += near * 0.8;
      });
      return { page: page, score: score / words.length };
    }).filter(function (r) { return r.score >= 0.5; })
      .sort(function (x, y) { return y.score - x.score; });
  }

  function renderResults(list, query, results) {
    list.textContent = "";
    var status = document.getElementById(list.getAttribute("data-status"));
    if (!query.trim()) {
      if (status) status.textContent = "";
      return;
    }
    if (!results.length) {
      if (status) status.textContent = "Nothing on our shelves matches \u201c" + query + "\u201d. Try \u201chours\u201d, \u201cabout\u201d, or browse the whole catalogue.";
      return;
    }
    if (status) status.textContent = results.length + (results.length === 1 ? " page matches" : " pages match") + " \u201c" + query + "\u201d.";
    results.forEach(function (r) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = url(r.page.slug);
      a.textContent = r.page.title;
      var p = document.createElement("p");
      p.textContent = r.page.summary;
      li.appendChild(a);
      li.appendChild(p);
      list.appendChild(li);
    });
  }

  function wireSearch(form) {
    var input = form.querySelector("input[type=search]");
    var list = document.getElementById(form.getAttribute("data-results"));
    if (!input || !list) return;
    var timer;
    function run() { renderResults(list, input.value, search(input.value)); }
    form.addEventListener("submit", function (e) { e.preventDefault(); run(); });
    input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(run, 180); });
    if (input.value) run();
  }

  /* ---------- sound (Web Audio, generated, off by default) ---------- */
  var Sound = (function () {
    var ctx = null, master = null, ambience = null, tickTimer = null, on = false;
    var listeners = [];

    function ensure() {
      if (ctx) return true;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      return true;
    }

    function noiseBuffer(seconds, brown) {
      var len = Math.floor(ctx.sampleRate * seconds);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0), last = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        if (brown) { last = (last + 0.02 * white) / 1.02; data[i] = last * 3.5; } else { data[i] = white; }
      }
      return buf;
    }

    function startAmbience() {
      // Soft room tone: looping brown noise through a low-pass filter.
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer(4, true);
      src.loop = true;
      var lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 420;
      var g = ctx.createGain();
      g.gain.value = 0.22;
      src.connect(lp); lp.connect(g); g.connect(master);
      src.start();
      ambience = src;
      // A wall clock that ticks once a second.
      tickTimer = setInterval(function () { tick(); }, 1000);
    }

    function stopAmbience() {
      if (ambience) { try { ambience.stop(); } catch (e) { /* already stopped */ } ambience = null; }
      clearInterval(tickTimer);
      tickTimer = null;
    }

    function tick() {
      if (!on) return;
      var t = ctx.currentTime;
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer(0.03, false);
      var bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 3200;
      bp.Q.value = 6;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(t);
    }

    function tone(freq, start, dur, vol, type) {
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = type || "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(vol, start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g); g.connect(master);
      o.start(start);
      o.stop(start + dur + 0.05);
    }

    var effects = {
      bell: function (t) { tone(1318.5, t, 1.6, 0.35); tone(2637, t, 0.9, 0.12); tone(3951, t, 0.4, 0.05); },
      stamp: function (t) { tone(90, t, 0.18, 0.6, "triangle"); tone(60, t, 0.25, 0.4, "sine"); },
      pick: function (t) { tone(880, t, 0.12, 0.15, "triangle"); },
      key: function (t) { tone(1567.98, t, 0.25, 0.2); tone(2093, t + 0.08, 0.35, 0.2); },
      fanfare: function (t) { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, t + i * 0.12, 0.5, 0.2, "triangle"); }); },
      thud: function (t) { tone(130, t, 0.2, 0.3, "square"); }
    };

    function play(name) {
      if (!on || !ctx || !effects[name]) return;
      effects[name](ctx.currentTime + 0.01);
    }

    function set(value) {
      if (value && !ensure()) return;
      on = !!value;
      if (ctx) {
        if (on) {
          ctx.resume();
          if (!ambience) startAmbience();
          master.gain.setTargetAtTime(0.5, ctx.currentTime, 0.2);
        } else {
          master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
          stopAmbience();
        }
      }
      listeners.forEach(function (fn) { fn(on); });
    }

    return {
      toggle: function () { set(!on); },
      play: play,
      isOn: function () { return on; },
      onChange: function (fn) { listeners.push(fn); }
    };
  })();

  function wireSoundToggle(btn) {
    var label = btn.querySelector("[data-sound-label]");
    function sync(on) {
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (label) label.textContent = on ? "Sound on (mute)" : "Sound off";
    }
    btn.addEventListener("click", Sound.toggle);
    Sound.onChange(sync);
    sync(false);
  }

  /* ---------- keyboard shortcuts ---------- */
  var shortcuts = {};
  function isTyping(el) {
    return el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  }
  document.addEventListener("keydown", function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
    var fn = shortcuts[e.key.toLowerCase()];
    if (fn) { e.preventDefault(); fn(e); }
  });

  function goHome() { location.href = url(""); }
  function goBack() {
    if (history.length > 1) { history.back(); } else { goHome(); }
  }

  document.addEventListener("DOMContentLoaded", function () {
    Array.prototype.forEach.call(document.querySelectorAll("form[data-search]"), wireSearch);
    Array.prototype.forEach.call(document.querySelectorAll("[data-sound-toggle]"), wireSoundToggle);
    Array.prototype.forEach.call(document.querySelectorAll("[data-go-back]"), function (b) {
      b.addEventListener("click", function (e) { e.preventDefault(); goBack(); });
    });
    var params = new URLSearchParams(location.search);
    var q = params.get("q");
    var input = document.querySelector("form[data-search] input[type=search]");
    if (q && input && !input.value) {
      input.value = q;
      input.dispatchEvent(new Event("input"));
    }
  });

  window.LostAndFound = {
    BASE: BASE,
    PAGES: PAGES,
    url: url,
    tokens: tokens,
    rankPages: rankPages,
    search: search,
    Sound: Sound,
    shortcuts: shortcuts,
    goHome: goHome,
    goBack: goBack
  };

  shortcuts.h = goHome;
  shortcuts.b = goBack;
  shortcuts["/"] = function () {
    var input = document.querySelector("form[data-search] input[type=search]");
    if (input) { input.focus(); input.select(); }
  };
  shortcuts.s = shortcuts["/"];
})();
