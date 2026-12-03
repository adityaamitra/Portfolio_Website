# Aditya Mitra — Personal Portfolio

A fast, dependency-free personal portfolio built with vanilla HTML, CSS, and JavaScript — designed for software engineering roles.

🌐 **Live site:** [adityamitra.vercel.app](https://adityamitra.vercel.app)

---

## Features

- **Single-column scroll** — fixed top nav with scroll-spy and a reading-progress bar; below 860px it collapses to a slide-down menu, with a back-to-top button once you're past the hero.
- **Data-driven projects** — project cards render from [`data/projects.json`](data/projects.json), each with metrics, tech tags, links, and a full case study (sourced from the project READMEs) shown in a modal. If the fetch fails, the section falls back to a card pointing at GitHub.
- **Interactive terminal** — press `` ` `` (or the `>_` button) for a shell with `help`, `projects`, `open <n>`, `source`, `matrix`, and a table-tennis easter egg.
- **Motion** — hero name rises letter by letter, section titles decode out of scrambled glyphs, project terminals type themselves out on scroll, the experience timeline draws itself as you read, plus card spotlights, button shine/ripple, and a spark burst on "copy email". Every one of these is disabled under `prefers-reduced-motion`.
- **Accessibility** — AA contrast throughout, focus-trapped overlays with focus restore, visible focus rings, 44px touch targets, skip link.
- **SEO ready** — Open Graph tags and JSON-LD `Person` schema.
- **A photographed hero scene** — the facade of Ell Hall sits behind a cut-out of me, both
  taken from the same frame, so the two layers share one light. Both are WebP and come to
  160KB together. A CSS gradient close to the photo's own colours sits under them, so a slow
  or failed load still looks deliberate.
- **Fully static** — no build step, no framework, no dependencies beyond Google Fonts.

## Structure

```
portfolio/
├── index.html               # Entire site (HTML + CSS + JS)
├── data/projects.json       # Project data + case-study content
├── images/                  # Hero photo (full + cut-out) + project screenshots
├── Aditya_Mitra_Resume.pdf  # Resume served by the site
├── 404.html
├── robots.txt, sitemap.xml
└── README.md
```

## Sections

Home · About · What I build · Experience · Skills · Projects · References · Contact

## Editing projects

Each entry in `data/projects.json` supports:

```jsonc
{
  "id": "slug",
  "order": 1,
  "cardArt": "terminal",           // optional - force the terminal even with screenshots
  "title": "...",
  "period": "2025 — Present",
  "description": "Card blurb",
  "metrics": [{ "value": "175+", "label": "LeetCode problems" }],
  "tags": ["Python", "FastAPI"],
  "repo": "https://github.com/...",
  "demo": "https://...",            // optional
  "demoLabel": "Live demo",         // optional
  "extraLinks": [{ "href": "...", "label": "Demo video" }],
  "screenshots": [                  // optional - enables the gallery + lightbox
    { "src": "/images/<id>/shot.jpg", "w": 946, "h": 2048,
      "caption": "Short caption", "alt": "Described for screen readers" }
  ],
  "caseStudy": {                    // optional - enables the modal
    "intro": "...",
    "sections": [{ "heading": "...", "paragraphs": ["..."] }]
  }
}
```

Cards render in `order`. `demo`, `demoLabel`, `screenshots` and `caseStudy` can be
`null` or omitted, and the card degrades to repo link only.

**Card art:** a project with `screenshots` shows the first one. Everything else falls
back to a hand-written mini terminal from the `VISUALS` map in `index.html`, keyed by
project id, so the grid never shows an empty frame. A screenshot that fails to load
swaps itself for a terminal too. Set `"cardArt": "terminal"` to keep the terminal on
the card even when the project has screenshots. The gallery in the modal still shows
all of them. Cards show the first two `metrics`, clamp the
description to four lines and cap tags at five, so a row stays level. The case study
modal shows all of them.

**Copy rule:** no em dashes and no semicolons anywhere in site copy.

## Local preview

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

(A server is needed for the `fetch` of `projects.json`; opening `index.html` directly won't load projects.)

## Traffic sources

Two layers, because on the free plan neither one is enough on its own.

### 1. Vercel Web Analytics

Cookieless, no personal data. The loader sits in `<head>` in `index.html` and skips
localhost, so the dev console stays clean.

> **One-time setup:** Vercel dashboard -> this project -> **Analytics** -> **Enable**.
> Until that is on, the script 404s and nothing is recorded. Enabling it is also what
> creates the route, so if `/_vercel/insights/script.js` still 404s after a redeploy,
> check the dashboard for this project's own script path and update the `src`.

On the **Hobby** plan this gives referrers, page paths, countries, devices, browsers
and OS, with a one month reporting window and 50,000 events a month.

What Hobby does **not** give, and why layer 2 exists:

| | Hobby | Pro |
| --- | --- | --- |
| Referrers, pages, countries, devices | yes | yes |
| Custom events (`visit-source`) | no | yes |
| UTM parameters panel | no | Plus / Enterprise |
| Query strings in the Pages panel | stripped | stripped |

So on Hobby a `?ref=` tag is invisible to Vercel. The code still sends a `visit-source`
custom event, which starts working if the plan is ever upgraded, but nothing depends
on it.

### 2. A `?ref=` tag counted on Abacus

Plenty of traffic arrives with no referrer at all (a resume PDF, an email signature,
a job application form, a DM), and all of it lands in the dashboard as "direct".
Tagging the links I hand out splits that bucket up, and each visit bumps one counter
on Abacus, the same free no-account service already behind the visitor count and the
pong scoreboard. No plan tier, no dashboard, nothing to log into.

| Where the link lives | Use this URL |
| --- | --- |
| LinkedIn profile, website field | `https://adityamitra.vercel.app/?ref=linkedin` |
| A LinkedIn post or comment | `https://adityamitra.vercel.app/?ref=linkedin-post` |
| GitHub profile README or bio | `https://adityamitra.vercel.app/?ref=github` |
| Resume PDF | `https://adityamitra.vercel.app/?ref=resume` |
| Email signature | `https://adityamitra.vercel.app/?ref=email` |
| Job application forms | `https://adityamitra.vercel.app/?ref=application` |
| QR code or business card | `https://adityamitra.vercel.app/?ref=card` |
| A write-up or newsletter | `https://adityamitra.vercel.app/?ref=article` |

`utm_source` works the same way if a tool adds it automatically.

**Use a tag from this list.** Anything else is counted under `other`, so new tags have
to be added to the `TRACKED` array in `index.html` first.

How it behaves: the tag wins over the referrer, a bare referrer is normalised to a
short name (`linkedin`, `github`, `google`), a visit with neither is `direct`, and the
first source ever seen in a browser is kept in `localStorage` so a bookmark return
still credits whatever originally found me. One count per tab, not per page view, and
the tag is stripped from the address bar afterwards so a copied link does not mislabel
the next person.

### Reading it

- **The tally, on the site itself:** press `` ` `` and type `sources`. Prints every
  source with a bar chart and a percentage. Deliberately left out of `help`.
- **This visit:** type `source`. Useful for checking a freshly tagged link works.
- **Referrers, pages, countries, devices:** Vercel dashboard -> **Analytics**.

## Deployment

Static site — deploys as-is on Vercel, Netlify, or GitHub Pages.

## Design

- **Fonts:** Space Grotesk (display) + Inter (body) + JetBrains Mono (labels, tags)
- **Hero scene:** both layers come out of one photograph, which is why the light matches.
  `images/aditya-cutout.webp` is a cut-out with a real alpha channel, made by running the
  original through Vision's foreground-instance mask. `images/hero-scene.webp` is the facade
  behind him, with his original position cloned over from three window bays to the left: the
  building is periodic, so the clone lines up, and it stops below the lettering and the flag
  because neither of those repeats. Without that plate there is no ground under him and he
  reads as floating.
- The portrait is lit as shot and carries a `drop-shadow`, which follows the alpha so the
  light falls off his actual edge rather than off a rectangle, plus a small elliptical
  contact shadow at his shoes. The facade behind is pulled down hard in CSS, because it was
  shot in full midday sun and the scrim alone could not reconcile that without crushing him.
- The `.scrim` darkens leftward on wide screens and downward on narrow ones, since the copy
  sits beside the photo in one case and on top of it in the other. On narrow screens the
  scene layer is also grown past its container, because the crop fits vertically there and
  the lettering would otherwise be sliced into stray capitals.
- `images/aditya.jpg` keeps the full frame, background and all, for Open Graph and the
  JSON-LD schema, where a transparent cut-out would sit on whatever a link preview paints.
- **Palette:** `#091422` background, blue `#2f7fff` to cyan `#38bdf8` accents, `#63a4ff` for
  links and terminal output. One blue family runs through the nav, the hero scene, the skyline
  above the footer and the two canvas easter eggs, so nothing reads as borrowed from elsewhere.
- **Layout:** fixed nav with a centred link row and a Hire me pill, a hero that sits inside a
  drawn evening landscape with the portrait masked into it, a strip of where I've worked and
  studied, a scrolling marquee of the stack, a two-column About with a facts card, a 4-up
  "What I build" row, a timeline whose rail fills as you read, skill bars, a 3-up project grid
  with numbered cards, quote cards, and a closing band with a city skyline under the call to
  action.
- Skill bars carry no percentages on purpose. The `core` badge marks the day-to-day stack
  instead, since a self-assigned "Python 90%" means nothing to a reader.
- The logo strip is titled **Where I've worked and studied** and lists only places I have
  actually been. A row of company logos I have no connection to would read as a credential
  claim, so there isn't one.
- Dark only. There's no light theme at the moment.

## Contact

- Email: mitraditya23@gmail.com
- LinkedIn: [linkedin.com/in/mitraditya23](https://www.linkedin.com/in/mitraditya23/)
- GitHub: [github.com/adityaamitra](https://github.com/adityaamitra)
