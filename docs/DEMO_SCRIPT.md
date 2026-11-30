# 60-second demo script — The Lost & Found Department

Live site: https://zq051031.github.io/hackathon-404-2026/
Record at 1280×720 (or a phone held upright). Have a terminal ready for the `curl` shot.

| Time | On screen | Say (voice-over) |
|------|-----------|------------------|
| 0:00–0:06 | Front desk home page. | "Every website has a 404 page. This one is a lost-property office for lost URLs." |
| 0:06–0:14 | Click the demo link **/abuot** (or type it in the address bar). The 404 desk loads. | "I've mistyped *about*. Instead of a dead end, the Lost & Found Department hands my URL a claim ticket." |
| 0:14–0:22 | Point at the ticket: ticket number, shelf, condition, "arrived via". Then the green **"Yes, take me to About the Department — 80% resemblance"** card. | "It explains what went wrong in plain words, and the clerk compares my address against every real page. It spotted the swapped letters." |
| 0:22–0:28 | Show the three buttons **Take me home / Go back / Search the site**, and the search box pre-filled with "abuot". | "Home, back and search are always visible, and one key away: H, B and slash." |
| 0:28–0:34 | Go to **/contact-us.php**, then **/OPENING-HOURS**. Show the condition line changing ("smells faintly of a server from 2009", "written in CAPITALS"). | "Every lost URL gets its own description. Old PHP links, shouty capitals, a full stop pasted on the end — it notices." |
| 0:34–0:42 | Click **Sound off** to turn sound on (clock ticking), ring the **bell**, show the clerk's line. Click the button again to mute. | "There's optional ambient sound, generated in the browser, with a visible mute button. Ring the bell and M. Pennywhistle talks back." |
| 0:42–0:50 | On the unclaimed shelf, click a couple of items (cookie, rubber duck), then **Something small and shiny** → key found → **Unlock Drawer 404** → certificate + confetti. | "The shelf hides a key. It's somewhere different for every lost URL. Find it, and Drawer 404 gives you a Certificate of Being Found." |
| 0:50–0:56 | Terminal: `curl -sI https://zq051031.github.io/hackathon-404-2026/this-does-not-exist \| head -1` → `HTTP/2 404`. | "And it's honest: every missing page returns a real 404 status, not a fake 200." |
| 0:56–1:00 | Back to the page; press **H** to go home. | "Keyboard and screen-reader friendly, reduced-motion aware, no trackers. Lost? Come to the desk." |

Tips
- Use a fresh tab for the first visit so the "Go back" button falls back to home cleanly.
- If you want to show reduced motion, toggle it in the OS settings; the stamp, bell and confetti animations switch off.
