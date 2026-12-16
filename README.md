# Aditya Mitra — Personal Portfolio

A fast, dependency-free personal portfolio built with vanilla HTML, CSS, and JavaScript — designed for software engineering roles.

🌐 **Live site:** [adityamitra.vercel.app](https://adityamitra.vercel.app)

---

## Portfolio tour

Serve the repository root with a static web server. No compile step or API keys are required. The standalone HTML file supplied separately has embedded assets and repository data for offline review.

- The pixel art is an illustration of Boston at dusk. The clock uses America/New_York local time, independently of the illustration.
- index.html holds the public profile, résumé link, experience, recommendations, contact details and page structure.
- portfolio.css and overlays.css control the layout. The two WebP illustrations are local. The project covers use three equal panels of a single spritesheet. Local Inter and Manrope fonts include their licenses.
- portfolio.js contains the three original interactive samples and the project grid. These are local demonstrations, independent of the live applications. The sample workflow cannot send messages.
- extras.js preserves the terminal, table tennis, case studies, lightbox and traffic attribution. Use the backtick key to open the terminal and type help.
- data/projects.json contains curated project information, case studies and links. ByteScroll, SomethingAI and AlgoSensei are featured by ID. More projects contains the remaining entries, including Orbitloom.
- github.js refreshes the additional list when More projects is first opened. It reads public GitHub metadata with no access token. The local data/github.json snapshot is available during an outage.
- To opt in an additional public project, add the GitHub topic named `portfolio` to an original, unarchived adityaamitra repository. Authored entries remain independent of the metadata feed. Update the snapshot during a portfolio refresh. See AGENTS.md.

## Toolkit and writing

The skills in index.html include a category, a color, a project or experience reference and a short example. The selectors in portfolio.js connect those examples to blog posts, project repositories and sections. The inline brand icons are from Simple Icons 16.41.0 under CC0. See SIMPLE-ICONS-LICENSE.md. Custom line icons represent SQL, AWS and retrieval.

The deployed blog is static HTML with search and local examples in journal.js. To edit an article, update its Markdown file in posts. A new post needs a unique lowercase filename, a one-line JSON header following the existing examples and a body with level-two headings. The filename becomes the URL slug. The optional interactive placeholder connects to the matching exercise in journal.js. Use a verified Git revision and paths for the code references. Only use trusted, reviewed Markdown because the generator accepts HTML.

Run these commands from the website root when updating posts, the shared header or the footer. Python and Markdown are needed only for editing.

```bash
python3 -m venv .venv
.venv/bin/python -m pip install Markdown==3.9
.venv/bin/python scripts/build_blog.py
```

Save the generated blog directory, index.html and sitemap.xml along with the Markdown sources. Check each post locally. The generator updates the list and pages for current posts. Remove the old generated subdirectory if you rename or remove a post.

## Footer visits

The shared.js script uses the existing Abacus namespace on the two listed Vercel domains. It attempts one increment per browser tab session and reads the count on later page views. A cloned tab may inherit that session. Blocked storage or failed requests can undercount. Reloading a page, navigating between articles or trying the offline preview does not generate another hit. This is an approximate visit count and cannot identify distinct people.

Local and standalone previews show the read-only snapshot from December 15, 2026. If the service is unavailable, the site labels the last saved value as cached or keeps the dated snapshot. When updating that snapshot, read the existing count using the get endpoint, update the value and date in index.html and the cache floor in shared.js, then regenerate the blog. Check the host allowlist if you change the deployment domain.

## Local preview

```bash
python3 -m http.server 8000 --bind 127.0.0.1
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

## Contact

- Email: mitraditya23@gmail.com
- LinkedIn: [linkedin.com/in/mitraditya23](https://www.linkedin.com/in/mitraditya23/)
- GitHub: [github.com/adityaamitra](https://github.com/adityaamitra)

## Animated Boston homepage

The two controls beside the Boston clock switch the scene between sunset and moonlight and pause or resume decorative motion. A visitor can tap the sky or river for a shooting star or water ripples. The sky preference and pause state stay in local storage when available. A reduced-motion preference starts the page still. Visitors can explicitly play the scene while the OS preference keeps entrance and hover transitions disabled.

- motion.js uses transparent canvas layers, one for Boston and one per featured project. Geometry follows the responsive crops of the original artwork. The animation loop skips layers outside the viewport and stops when all layers are offscreen or the tab is hidden.
- motion.css handles the entrance, hover effects and the timeline path. All text and links remain in the document. The filters and demos are independent of the animation loop.
- After changing the art, check the train and tower alignment, moon position on narrow displays, and each project's overlay. Test with and without reduced motion. Test both versions of the skyline while paused.
