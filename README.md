# The Lost & Found Department

A creative 404 page for the **404 Hackathon (haX.baby)**: a whimsical lost-property office for lost URLs.

**Live site:** https://zq051031.github.io/hackathon-404-2026/
**Try a missing page:** https://zq051031.github.io/hackathon-404-2026/abuot (returns a real `HTTP 404`)

## The idea

Most 404 pages shrug. A real lost-property office writes down what you lost, looks at it carefully, and helps you get it back. So this one does too.

When an address on the site doesn't exist, the visitor's URL is handed in at the counter:

- **Claim ticket.** The missing URL is written on a ticket with a number, a shelf location, where it arrived from (typed in, an internal link, or another site), and a description of its condition. The description is generated from the URL itself: "partly written in CAPITALS", "smells faintly of a server from 2009 (.php)", "has punctuation stuck to the end", "rattles when shaken; there's a ?query inside".
- **Plain-words explanation.** A sentence that says what probably went wrong (a typo, a broken link on our site, a link from another site, an old bookmark) and that it isn't the visitor's fault.
- **"Is this what you were looking for?"** The clerk, M. Pennywhistle, compares the lost URL with every real page using an edit distance that counts swapped letters as one mistake (`/abuot` → About, `/catalouge` → Catalogue, `/contact-us.php` → Contact). Weak guesses are hidden, and the visitor gets home, catalogue and contact instead.
- **Ways out, always visible.** *Take me home*, *Go back* and *Search the site* buttons, with keyboard shortcuts <kbd>H</kbd>, <kbd>B</kbd> and <kbd>/</kbd>. The search box is pre-filled with the words from the broken URL.
- **The unclaimed shelf (a hidden secret).** Twelve lost items with their own tags (a single sock, a semicolon, someone's train of thought, a cookie that is "not a tracking cookie, just a biscuit"). One of them is a tiny brass key, shuffled to a different spot for every lost URL. It unlocks **Drawer 404**, which issues a *Certificate of Being Found* with a secret claim code. Typing <kbd>4</kbd><kbd>0</kbd><kbd>4</kbd> gets a hint from the clerk.
- **Service bell and ambient sound.** Ring the bell to hear from the clerk. Optional room tone and a ticking wall clock are generated live with the Web Audio API. Sound is **off by default**, with a visible on/mute toggle in the header.

## Requirements checklist

| Requirement | How it's met |
|---|---|
| Missing route returns real HTTP 404 | GitHub Pages serves `404.html` with status 404 for any missing path. Checked with `curl` (see below). |
| Home, back, search + human explanation | Three buttons at the top of the page, shortcuts, a pre-filled search, and a plain-language explanation tailored to the referrer. |
| Public URL + repo + README | GitHub Pages from `main` (root), this README. |
| Accessibility & performance | Semantic landmarks, skip link, labelled controls, `aria-live` updates, visible focus rings, keyboard-only playable, `prefers-reduced-motion` honoured (no stamp/bell/confetti animation, no delayed navigation), forced-colours support, readable contrast, responsive down to 320 px. No frameworks, no web fonts, no images except one SVG icon: under 70 KB uncompressed in total (no external requests). |
| Kind | No cookies, no analytics, no storage, no third-party requests, no pop-ups. Sound only plays after you switch it on. |

## Run it locally

You need Python 3 (nothing to install).

```bash
git clone https://github.com/ZQ051031/hackathon-404-2026.git
cd hackathon-404-2026
python3 serve.py
```

Open http://localhost:8404/hackathon-404-2026/ and try a missing page such as http://localhost:8404/hackathon-404-2026/abuot.

`serve.py` behaves like GitHub Pages: it serves the site under `/hackathon-404-2026/` and answers missing paths with `404.html` and a real 404 status. (A plain `python3 -m http.server` serves the pages but doesn't do the 404 routing.)

Check the status code:

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8404/hackathon-404-2026/this-does-not-exist   # 404
curl -s -o /dev/null -w "%{http_code}\n" https://zq051031.github.io/hackathon-404-2026/this-does-not-exist  # 404
```

## Deploying

GitHub Pages: *Settings → Pages → Deploy from a branch → `main` / root*. `.nojekyll` makes Pages serve the files as they are.

`404.html` can be served at any depth (for example `/a/b/c`), so its CSS, JS and links use absolute paths starting with `/hackathon-404-2026/`. If you fork the repo under another name, change that prefix in `404.html` and `PREFIX` in `serve.py`.

## Project layout

```
index.html          Front desk (home), with demo links to broken URLs
404.html            The Lost & Found desk (served for every missing path)
catalogue.html      Every real page + search (also the no-JS search fallback)
hours.html          Opening hours + how to report a broken link
about.html          The story, how it's built, AI disclosure
assets/css/style.css
assets/js/site.js       Page catalogue, fuzzy search, Web Audio sound, shortcuts
assets/js/lostfound.js  Claim ticket, URL guessing, clerk, shelf + Drawer 404
assets/favicon.svg
serve.py            Local server that mimics GitHub Pages' 404 handling
docs/DEMO_SCRIPT.md 60-second demo video script
```

## A note on the browser console

When any page is served with a 404 status, Chrome writes one network line to the console for the document itself: `Failed to load resource: the server responded with a status of 404`. That's the browser reporting the (required) 404 status, not a script error. github.com's own 404 page logs the same line. The page itself logs no JavaScript errors and requests no missing assets.

## AI disclosure

This project was built with AI assistance, and that is disclosed here as the hackathon rules require.

- **Who built it:** **Devin AI**, an AI coding agent made by Cognition, built this page under the direction of the builder (GitHub [ZQ051031](https://github.com/ZQ051031)), the solo entrant.
- **What the builder did:** chose the concept ("The Lost & Found Department"), set the requirements and constraints, and reviewed the result. The builder records the demo video and makes the submission.
- **What Devin AI was used for:** writing all of the HTML, CSS and JavaScript (claim ticket, URL-guessing logic, search, Web Audio sound, the shelf and Drawer 404 secret); writing the page copy and the clerk's lines; writing `serve.py`, this README and `docs/DEMO_SCRIPT.md`; and testing (checking the HTTP 404 status with `curl`, and checking the pages in headless Chrome for console errors, broken assets and mobile layout).
- **No AI at runtime:** the live page calls no AI service. Everything runs as plain static files in your browser.
- **Originality:** all code and copy were written for this hackathon, within the event window (after 29 Nov 2026, 17:17 IST). No templates or third-party libraries are used.

## License

MIT
