/* The Lost & Found Department — the 404 desk.
   Reads the missing address, writes a claim ticket for it, guesses where the
   visitor meant to go, and runs the unclaimed-shelf secret. */
(function () {
  "use strict";

  var LF = window.LostAndFound;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(id) { return document.getElementById(id); }

  // Small deterministic hash so the same lost URL always gets the same ticket.
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function safeDecode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }

  /* ---------- 1. What was lost ---------- */
  var rawPath = location.pathname;
  var lostPath = rawPath.indexOf(LF.BASE) === 0 ? "/" + rawPath.slice(LF.BASE.length) : rawPath;
  var display = safeDecode(lostPath) + location.search + location.hash;
  var words = LF.tokens(safeDecode(lostPath).replace(/\/index$/i, ""));
  var seed = hash(display);
  var ticketNo = "No. 404-" + String(seed % 100000).padStart(5, "0");

  function describe() {
    var notes = [];
    var path = safeDecode(lostPath);
    if (/[A-Z]/.test(path)) notes.push("Partly written in CAPITALS, as if it was shouting. Our addresses are lowercase.");
    if (/\/\//.test(path)) notes.push("Cracked: it has a double slash in it.");
    if (/[.,;:!)\]'"]$/.test(path)) notes.push("Has punctuation stuck to the end, probably picked up while being copied out of a sentence.");
    if (/\s|%20/.test(lostPath)) notes.push("Contains spaces, which web addresses don't get along with.");
    if (/\.(php\d?|aspx?|jsp|cgi)$/i.test(path)) notes.push("Smells faintly of a server from 2009 (" + path.match(/\.[a-z0-9]+$/i)[0] + "). We're a static site.");
    if (/\d/.test(path)) notes.push("Has numbers scratched into it (" + path.replace(/\D+/g, " ").trim().split(" ").slice(0, 3).join(", ") + ").");
    if (location.search) notes.push("Rattles when shaken; there's a ?query inside.");
    if (location.hash) notes.push("Has a sticky note attached (" + location.hash.slice(0, 24) + ").");
    if (path.length > 40) notes.push("Unusually long. We had to fold it twice to fit it on the shelf.");
    if (!notes.length) notes.push("URL-shaped, " + path.length + " characters, " + Math.max(0, path.split("/").length - 1) + " slash" + (path.split("/").length === 2 ? "" : "es") + ". In good condition, apart from not existing.");
    return notes.join(" ");
  }

  function arrivedVia() {
    if (!document.referrer) return { label: "typed in, pasted, or an old bookmark", kind: "direct" };
    var ref;
    try { ref = new URL(document.referrer); } catch (e) { return { label: "a link somewhere", kind: "external" }; }
    if (ref.origin === location.origin) return { label: "a link on this very site (that's on us)", kind: "internal" };
    return { label: "a link on " + ref.hostname, kind: "external", host: ref.hostname };
  }

  function fillTicket() {
    var now = new Date();
    var aisle = "ABCDEFGHJK".charAt(seed % 10);
    var via = arrivedVia();
    $("ticket-no").textContent = ticketNo;
    $("ticket-item").textContent = display || "/";
    $("ticket-found").textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) + " today, at the front desk";
    $("ticket-shelf").textContent = "Aisle " + aisle + ", Bin " + String((seed >>> 8) % 97 + 1).padStart(2, "0");
    $("ticket-condition").textContent = describe();
    $("ticket-via").textContent = via.label;
    $("cert-no").textContent = ticketNo;
    $("cert-item").textContent = display || "/";
    $("cert-code").textContent = "FOUND-" + (seed % 9000 + 1000);
    return via;
  }

  /* ---------- 2. Explain, in human words ---------- */
  function explain(via, best) {
    var el = $("explain-detail");
    var msg;
    if (best && best.score >= 0.99) {
      msg = "We recognise this address: you asked for \u201c" + (display || "/") + "\u201d, and what you're after now lives at \u201c" + best.page.title + "\u201d.";
    } else if (best) {
      msg = "It looks like a small typo: you asked for \u201c" + (display || "/") + "\u201d, and the closest thing we have is \u201c" + best.page.title + "\u201d.";
    } else if (via.kind === "internal") {
      msg = "A link on our own site sent you here, so this one is our mistake. You can tell us using the \u201cReport a broken link\u201d page.";
    } else if (via.kind === "external") {
      msg = "A link on " + via.host + " pointed here, but there is no page at that address (or it has been taken away).";
    } else {
      msg = "This usually happens when an address is typed or pasted slightly wrong, or comes from an old bookmark.";
    }
    el.textContent = msg;
    el.hidden = false;
  }

  /* ---------- 3. Guess what they meant ---------- */
  // 0.72 is roughly "one or two wrong letters in a word of six or more"; below that the guesses are noise.
  var STRONG = 0.72;

  function renderGuesses() {
    var ranked = LF.rankPages(words);
    var list = $("suggestions");
    var best = ranked[0];
    var strong = best && best.score >= STRONG;
    list.textContent = "";
    $("guess-intro").textContent = strong
      ? "Our clerk compared your lost address with every page we actually have. This one looks like a match:"
      : words.length
        ? "Nothing on our shelves looks much like \u201c" + words.join(" ") + "\u201d. These are the best places to start:"
        : "These are the best places to start:";
    var shown = strong ? ranked.filter(function (r, i) { return i === 0 || r.score >= STRONG - 0.1; }).slice(0, 3) : ranked.slice(0, 3);
    if (!strong) {
      // Weak guesses are noise; lead with the always-useful pages instead.
      shown = ["", "catalogue.html", "hours.html"].map(function (slug) {
        return ranked.filter(function (r) { return r.page.slug === slug; })[0];
      });
    }
    shown.forEach(function (r, i) {
      var li = document.createElement("li");
      li.className = "suggestion" + (i === 0 && strong ? " suggestion--best" : "");
      var left = document.createElement("div");
      var a = document.createElement("a");
      a.href = LF.url(r.page.slug);
      a.textContent = (i === 0 && strong ? "Yes, take me to " : "") + r.page.title;
      if (i === 0 && strong) a.addEventListener("click", claim);
      var p = document.createElement("div");
      p.className = "suggestion__path";
      p.textContent = LF.url(r.page.slug) + " \u2014 " + r.page.summary;
      left.appendChild(a);
      left.appendChild(p);
      li.appendChild(left);
      if (strong) {
        var meter = document.createElement("span");
        meter.className = "suggestion__meter";
        meter.textContent = Math.round(r.score * 100) + "% resemblance";
        li.appendChild(meter);
      }
      list.appendChild(li);
    });
    return strong ? best : null;
  }

  // Stamp the ticket CLAIMED before leaving, so taking the suggestion feels like closing the case.
  function claim(e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var stamp = $("stamp");
    stamp.textContent = "Claimed";
    stamp.classList.remove("stamp--fresh");
    void stamp.offsetWidth;
    stamp.classList.add("stamp--fresh");
    LF.Sound.play("stamp");
    if (reduceMotion) return;
    e.preventDefault();
    var href = e.currentTarget.href;
    setTimeout(function () { location.href = href; }, 380);
  }

  /* ---------- 4. The clerk ---------- */
  var lines = [
    "You rang? I'm afraid that page was never handed in. The green button above is my best guess.",
    "Press H to go home, B to go back, or / to search. I memorised them for you.",
    "We get about one lost URL a minute. Most of them are just missing a letter.",
    "Before you ask: no, we don't keep your address after you leave. It's returned to the void.",
    "If someone else's link sent you here, the \u201cHours\u201d page explains how to tell them.",
    "Psst. The shelf has something small and shiny on it. I'm not supposed to say.",
    "I've worked here since 1999. That was the year /index.htm went missing. Never found it."
  ];
  var lineIndex = 0;
  function say(text) { $("clerk-line").textContent = text; }
  function ring() {
    var bell = $("bell");
    bell.classList.remove("bell-btn--ding");
    void bell.offsetWidth;
    bell.classList.add("bell-btn--ding");
    LF.Sound.play("bell");
    say(lines[lineIndex % lines.length]);
    lineIndex++;
  }

  /* ---------- 5. The unclaimed shelf + Drawer 404 ---------- */
  var items = [
    { icon: "\u2602\ufe0f", name: "Umbrella", tag: "One umbrella, black. Lost at /weather during a 0% chance of rain." },
    { icon: "\ud83e\udde6", name: "Single sock", tag: "A single sock. Its partner was last seen at /laundry, which also doesn't exist." },
    { icon: ";", name: "Semicolon", tag: "A semicolon, handed in by a JavaScript developer who swears they never needed it." },
    { icon: "\ud83d\ude82", name: "Train of thought", tag: "Somebody's train of thought. It left the station halfway through a sentence and" },
    { icon: "\ud83e\uddf8", name: "Teddy bear", tag: "A teddy bear belonging to /home. It misses you. Press H and it'll be delighted." },
    { icon: "\ud83c\udf6a", name: "Cookie", tag: "A cookie. Not a tracking cookie, just a biscuit. This site doesn't track you at all." },
    { icon: "\ud83d\udcfc", name: "Video tape", tag: "A tape labelled /blog-2007. Please be kind and rewind." },
    { icon: "\ud83e\udd86", name: "Rubber duck", tag: "A rubber duck. It has helped debug 4,004 websites and is not for adoption." },
    { icon: "\ud83e\udded", name: "Compass", tag: "A compass that always points to the front desk. Try the \u201cTake me home\u201d button; it's the same thing, but bigger." },
    { icon: "\ud83c\udfa9", name: "Top hat", tag: "A magician's hat from /magic. The page disappeared during the trick. The rabbit is fine." },
    { icon: "\u2328\ufe0f", name: "Caps Lock key", tag: "A CAPS LOCK KEY. WE THINK IT'S STILL ON." },
    { key: true, icon: "\ud83d\udd11", name: "Something small and shiny", found: "Small brass key", tag: "A small brass key on a paper tag that reads \u201cDRAWER 404\u201d. You put it in your pocket." }
  ];
  var hasKey = false;

  function buildShelf() {
    var shelf = $("shelf");
    // Shuffle deterministically per lost URL, so the key hides somewhere different for every address.
    var order = items.map(function (it, i) { return { it: it, k: hash(seed + ":" + i) }; })
      .sort(function (a, b) { return a.k - b.k; })
      .map(function (x) { return x.it; });
    var half = Math.ceil(order.length / 2);
    [order.slice(0, half), order.slice(half)].forEach(function (rowItems) {
      var row = document.createElement("div");
      row.className = "shelf__row";
      rowItems.forEach(function (item) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "shelf-item" + (item.key ? " shelf-item--tiny" : "");
        b.setAttribute("aria-pressed", "false");
        var icon = document.createElement("span");
        icon.className = "shelf-item__icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = item.icon;
        var label = document.createElement("span");
        label.textContent = item.name;
        b.appendChild(icon);
        b.appendChild(label);
        b.addEventListener("click", function () { inspect(item, b, label); });
        row.appendChild(b);
      });
      shelf.appendChild(row);
    });
  }

  function inspect(item, btn, label) {
    Array.prototype.forEach.call(document.querySelectorAll(".shelf-item"), function (other) { other.setAttribute("aria-pressed", "false"); });
    btn.setAttribute("aria-pressed", "true");
    $("shelf-tag").textContent = item.tag;
    if (item.key && !hasKey) {
      hasKey = true;
      label.textContent = item.found;
      LF.Sound.play("key");
      var drawerBtn = $("drawer-btn");
      drawerBtn.setAttribute("aria-disabled", "false");
      $("drawer-state").textContent = "KEY FOUND";
      drawerBtn.textContent = "Unlock Drawer 404";
      say("Ah. You found the key to Drawer 404. Nobody ever finds the key. Go on, open it.");
    } else {
      LF.Sound.play("pick");
    }
  }

  function openDrawer() {
    var btn = $("drawer-btn");
    if (!hasKey) {
      LF.Sound.play("thud");
      $("shelf-tag").textContent = "Drawer 404 is locked. The key is somewhere on the shelf above, smaller than everything else.";
      return;
    }
    var inside = $("drawer-inside");
    var opening = inside.hidden;
    inside.hidden = !opening;
    $("drawer").classList.toggle("drawer--open", opening);
    btn.setAttribute("aria-expanded", opening ? "true" : "false");
    btn.textContent = opening ? "Close the drawer" : "Open the drawer";
    $("drawer-state").textContent = opening ? "OPEN" : "UNLOCKED";
    if (opening) {
      LF.Sound.play("fanfare");
      say("Inside Drawer 404 we keep the one thing everybody loses here: their way. Consider it returned.");
      $("certificate").focus();
      confetti();
    }
  }

  function confetti() {
    if (reduceMotion) return;
    var layer = document.createElement("div");
    layer.className = "confetti";
    layer.setAttribute("aria-hidden", "true");
    var bits = ["\ud83d\udd11", "\u2728", "\ud83c\udff7\ufe0f", "4", "0", "4"];
    for (var i = 0; i < 36; i++) {
      var s = document.createElement("span");
      s.textContent = bits[i % bits.length];
      s.style.left = Math.random() * 100 + "vw";
      s.style.animationDelay = Math.random() * 0.6 + "s";
      layer.appendChild(s);
    }
    document.body.appendChild(layer);
    setTimeout(function () { layer.remove(); }, 3200);
  }

  /* ---------- 6. Wire it up ---------- */
  function init() {
    var via = fillTicket();
    var best = renderGuesses();
    explain(via, best);
    buildShelf();

    var input = $("q");
    if (input && !input.value && words.length) {
      input.value = words.join(" ");
      input.dispatchEvent(new Event("input"));
    }

    $("bell").addEventListener("click", ring);
    $("drawer-btn").addEventListener("click", openDrawer);
    $("jump-search").addEventListener("click", function (e) { e.preventDefault(); input.focus(); input.select(); });
    $("what-happened").focus({ preventScroll: true });

    // Type 4-0-4 anywhere for a hint.
    var typed = "";
    LF.shortcuts["4"] = LF.shortcuts["0"] = function (e) {
      typed = (typed + e.key).slice(-3);
      if (typed === "404") {
        say(hasKey ? "You already have the key. Drawer 404 is at the bottom of the shelf." : "Ah, a professional. The key is on the shelf, and it is smaller than everything else.");
        LF.Sound.play("bell");
      }
    };

    LF.Sound.onChange(function (on) {
      if (on) say("Sound on: that's the wall clock and the radiator. The mute button is at the top right.");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
