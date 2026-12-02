# AT Mobile Mechanics

Marketing site for AT Mobile Mechanics, a mobile auto mechanic based in Manor, Texas. It is a static site (Astro) and is set up to publish on GitHub Pages at:

https://objectivedj.github.io/at-mobile-mechanics/

Most of the words a customer sees are in the components under `src/components/`. The facts you are likely to change live in two files:

- `src/data/site.json` — name, phone, public email, Facebook link, hours, services, and **where the request form is emailed**
- `src/data/reviews.json` — review cards

## Edit contact info

Open `src/data/site.json`.

| What you want to change | Field |
| --- | --- |
| Business name | `name` |
| Phone number customers see | `phoneDisplay` |
| Click-to-call number | `phoneTel` (digits only, starting with `+1`, no spaces) |
| Email shown on the site | `email` |
| Facebook link | `socials.facebook` |
| Hours line | `hours` |
| City shown as the home base | `city` |

`phoneDisplay` and `phoneTel` must describe the same number. Example: `(512) 360-7874` and `+15123607874`.

The footer Facebook link currently goes to the generic homepage, `https://www.facebook.com/`, because a business page may not exist yet. When the page is ready, replace `socials.facebook` in `src/data/site.json` with that URL. Do not add the generic facebook.com link to schema.org `sameAs`.

The headline is in `src/components/Hero.astro`. Colors are the variables at the top of `src/styles/global.css`.

## Edit services

In `src/data/site.json`, the `services` list is both the grid on the page and the checkboxes on the request form. Each item has:

- `name` — the label customers see. The current names match the business card, in this order: AC, Diesel, Gas, Boat, Brakes, Performance Tuning, Aftermarket Installation, Diagnostics, Trailer, Rebuilds, Suspension, Electrical.
- `summary` — one short line. Keep it general.

The form also always offers **Other / not sure**. That option is added in `src/components/RequestForm.astro`, not in the services list.

Do not add prices, a license number, a street address, or “years in business” unless those are real and you want them public. This site was built without those facts.

## Edit reviews

Open `src/data/reviews.json`.

The cards shipped with the site are **placeholders**. They are not real customer quotes. The page says so. The Google badge says “4.8 on Google” and links to the shop’s Google Maps listing (`rating.mapsUrl` in `src/data/site.json`). That rating is **not** copied into the structured data, and there is no review count there. The listing URL is also the only `sameAs` link.

To add a real review, edit an item (or add one) like this:

```json
{
  "placeholder": false,
  "quote": "Paste the Google review text here.",
  "name": "Name as shown on Google",
  "detail": "Optional, such as the service",
  "stars": 5
}
```

Set `placeholder` to `false` only when the quote is a real review. Delete sample cards you are not using. Do not invent a quote and attach it to a real person.

To change the badge, edit `rating` in `src/data/site.json`:

- `mapsUrl` — the Google Maps listing. The badge number comes from `src/data/rating.json`, not from this file.

## Automatic Google rating

A daily job reads the public Google rating and, only when the number or review count changed, updates `src/data/rating.json`. The site shows that number as “4.8 on Google”, and “(N reviews)” when a count is present. If the file is missing or the job fails, the page falls back to 4.8. The number is not added to the structured data as `aggregateRating`.

The workflow is `.github/workflows/update-rating.yml`. It runs every day at 11:00 UTC (about 5–6 AM US Central) and can also be started by hand from the Actions tab. A commit on the default branch does not by itself start the Pages workflow when GitHub’s own token made the commit, so this job calls the Pages workflow after a real change.

Two repository secrets, under **Settings → Secrets and variables → Actions**:

| Secret | Required | What it is |
| --- | --- | --- |
| `GOOGLE_PLACES_API_KEY` | Yes, or the job skips | API key for Places API (New) |
| `PLACE_ID` | No | Google place id. If it is empty, the script searches for “AT Mobile Mechanics Manor TX” and keeps the listing whose Maps link matches this shop. |

If `GOOGLE_PLACES_API_KEY` is not set, the workflow logs that and exits without changing the site.

Create the key in Google Cloud, enable **Places API (New)** on that project, then restrict the key:

- Application restriction: none is fine for GitHub-hosted runners, or restrict by the way you call it. Do not put the key in the repository.
- API restriction: **Places API (New)** only.

Places API (New) bills a small amount per search or details request. This job makes one request a day. At current public list prices that is well under a dollar a month, and Google’s monthly credit often covers it. Check the current price in the Google Cloud console before you rely on it. The script does not send the key anywhere except Google, and it does not print the key.

## Request form

The form emails the shop directly. There is no custom server. It uses [FormSubmit](https://formsubmit.co/).

**Who receives requests** is only this field:

```json
"form": {
  "recipient": "nero.industries.it@gmail.com"
}
```

Right now that inbox is `nero.industries.it@gmail.com`, so requests are not sent to the public business address. The address customers see in the footer and in the request section stays `email` (`atmobilemechanics259@gmail.com`).

The form is built so that:

- Reply goes to the **customer’s** email (`_replyto`), so you can hit Reply in the inbox.
- The customer gets a short confirmation email (`_autoresponse`). FormSubmit only does this on a normal form submit, with its spam check left on. The page tells people they will see a short “not a robot” step, then the thank-you page.
- A hidden honeypot field (`_honey`) catches simple bots. Leave that field in the form.
- Do not switch this form to a background (AJAX) submit, and do not add `_captcha` set to `false`, if you still want the customer confirmation. FormSubmit’s documentation says the autoresponse does not work in those cases.

### Activate FormSubmit (one time per inbox)

1. Leave `form.recipient` as the inbox that should receive mail.
2. The first real submission makes FormSubmit email that inbox an activation link. Check spam.
3. Open the message and click **Activate**. Until that click, submissions are not delivered.
4. After activation, later submissions arrive as a table, the reply-to is the customer, and the customer gets the confirmation note.

This repository’s automated tests never send that first email. Someone with access to the inbox has to submit the form once (or use a real customer request) and click the link.

### Switch the form to the business inbox at handoff

1. In `src/data/site.json`, change `form.recipient` from `nero.industries.it@gmail.com` to `atmobilemechanics259@gmail.com`.
2. Do not change `email` unless the public contact address itself changes. `email` is what the site displays. `form.recipient` is where requests are delivered.
3. Commit and push to `main`. GitHub Actions rebuilds the site. The form’s address is baked in at build time, so a push is required.
4. Repeat the activation click in `atmobilemechanics259@gmail.com`.

No other file should hardcode the delivery address. The form action is `https://formsubmit.co/` plus `form.recipient`.

## Preview on your computer

You need Node.js 22 (20 or newer also works).

```bash
npm install
npm run dev
```

Open http://localhost:4321/at-mobile-mechanics/

The `/at-mobile-mechanics/` part is required. It matches the GitHub Pages project URL.

```bash
npm test
npm run build
npm run test:built
npm run preview
```

`npm test` checks the form rules and the structured data. It does **not** send email. `npm run test:e2e` opens the built site in Chrome, checks the layout, and submits the form into a blocked request so the payload can be inspected. That command also does not email anyone. Do not point a test at the live FormSubmit address.

## Publish on GitHub Pages

The workflow in `.github/workflows/pages.yml` builds the site and deploys it when changes land on `main`.

**One-time setup** the repo owner must do, or the workflow has nothing to deploy to:

1. On GitHub, open this repository.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.

Push to `main` (or run the “Deploy to GitHub Pages” workflow from the Actions tab). The site should show up at:

https://objectivedj.github.io/at-mobile-mechanics/

The first successful deploy may ask you to approve the `github-pages` environment under Actions. If the repository is private, GitHub Pages may require a plan that allows private Pages.

You can also edit `src/data/site.json` or `src/data/reviews.json` in GitHub’s web editor and commit to `main`. That push publishes the change. You do not have to build it on your own computer.

## Add a custom domain later

GitHub project sites are served from `/at-mobile-mechanics/`. A custom domain is served from the root of the domain, so the base path has to change too.

1. In the repository, go to **Settings → Pages → Custom domain** and enter the domain (for example `atmobilemechanics.com`).
2. At your DNS host:
   - For a `www` name, add a **CNAME** record pointing at `objectivedj.github.io`.
   - For an apex domain (`atmobilemechanics.com` with no `www`), add **A** records for `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, and `185.199.111.153`.
3. Add a file named `public/CNAME` whose only line is the domain. The deploy includes that file so GitHub keeps the domain setting.
4. In `astro.config.mjs`, set `site` to `https://your-domain.com` and `base` to `'/'`.
5. In `src/data/site.json`, set `siteUrl` to `https://your-domain.com/` (include the trailing slash). The thank-you redirect, canonical link, and social image URL all come from `siteUrl`.
6. Update `public/robots.txt` and `public/sitemap.xml` if they still mention `objectivedj.github.io`.
7. Push to `main`. After the workflow finishes, turn on **Enforce HTTPS** in the Pages settings.

## What is where

| Path | Role |
| --- | --- |
| `src/pages/index.astro` | Homepage |
| `src/pages/thanks.astro` | Confirmation page after a request |
| `src/components/` | Each section of the page |
| `src/data/site.json` | Contact, services, form inbox |
| `src/data/reviews.json` | Review cards |
| `src/styles/global.css` | Colors and layout |
| `public/favicon.svg` | Gear / AT icon |
| `.github/workflows/pages.yml` | Build and deploy |
