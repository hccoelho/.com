# hccoelho.com

Henrique Coelho’s personal website. The Workbench homepage includes the Spectrum animation, featured writing, selected work, and social links.

## Preview locally

From the repository root, run:

    python3 -m http.server 8000

Open http://localhost:8000/. There is no build step or package installation.

## Easter egg analytics

In the production Vercel project, open **Analytics → Events → easter_egg** and filter by `egg` and `trigger`. Each combination counts once per page load. Events never include names, form contents, pointer coordinates, or IDs.

| Easter egg | Triggers |
| --- | --- |
| `name_reveal` | `hover`, `click` (includes tap), `keyboard` |
| `work_timeline` | `hover`, `click` (includes tap), `keyboard` |
| `header_boy` | `hover`, `click` (includes tap), `double_click` |
| `rope_drop` | `idle` (automatic, not a deliberate discovery) |

Vercel Web Analytics must be enabled on the project. Custom events require Pro or Enterprise. In an authenticated preview, check for the event in the browser network panel. A request is not proof of a dashboard count. Verify that separately in Vercel after release.

Additional events count each action as it occurs:

| Event | What it measures | Properties |
| --- | --- | --- |
| `work_expand` | A company row opens | `company` |
| `article_click` | A reader follows a tagged article link | `article`, `placement` (home or writing) |
| `social_click` | A reader follows a tagged social profile link | `network` |
| `contact_open` | Say hi opens | None |
| `contact_sent` | The contact endpoint returns a success receipt | None |

On new article links, add a fixed article slug and placement to the link and allowlist the slug in the tracking script. Do not send URLs, text, or contact fields as event properties.

## Speed Insights

The homepage and Writing load Vercel's deferred Speed Insights script separately from Web Analytics. On a Vercel deployment with Speed Insights enabled, check that the script returns JavaScript and that the browser posts to `/_vercel/speed-insights/vitals` after switching tabs or leaving the page. View collected data in the project's **Speed Insights** tab and select the deployment environment.

## Search, AI answers, and link previews

- **Search.** Treat the homepage as the profile and `/writing/` as the index. Publish new articles as standalone HTML at `/writing/<slug>/`. Use a self-referencing canonical URL, one descriptive title, a useful description, a visible author and publish date, and matching Article structured data. Link to each piece from Writing and add its canonical URL to the sitemap. After production release, submit the sitemap in Google Search Console and use URL Inspection for new pages.
- **AI answers.** Start from a real question. For “The Engineer’s Job Starts Before the Ticket,” answer what a product engineer should do before writing code, then show what changed when a team did it. Use concrete examples and only numbers you can substantiate publicly. Put the answer and evidence in the article HTML, not an interactive overlay. Keep pages open to search crawlers. No special AI markup or `llms.txt` is required for Google’s AI features.
- **Sharing.** The homepage and Writing use one static builder’s notebook card. For articles, make a card in the same style with the article headline up front and the brushstroke as a signature. Use a versioned, publicly accessible image URL, image alt text, and Open Graph plus an X large-image card. After production release, check the live homepage and article URLs in LinkedIn Post Inspector and in a draft X post. Publish the full article on the site and share a useful excerpt and link on LinkedIn and X.
- **Measure.** Use Search Console for indexing, impressions, and search queries. Use Vercel Analytics for visits to individual articles and referrals, and use `easter_egg` for the interactions above. Treat occasional checks for citations in AI answers as spot checks, not a ranking metric.
