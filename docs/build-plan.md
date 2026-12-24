# MINICMO Toolbox: build plan

Status on 2026-12-23: all six steps are built and tested on the founder's computer.
A test site with the made-up brand is online on Vercel with Neon. The founder signed in there
from a real email, sent with Resend.
What is left needs accounts, real devices or the founder. See "What is left" below.

Read [concept.md](concept.md) for the vision and rules. See it as a picture: "The build plan" in the top row
of the [mockup](https://claude.ai/artifact/AyxfaPREQGvpDCyxiujF7G).

## Six steps

Each step ends with something the founder can open and try. Do not start a step before the one before it passes.

| Step | What gets built | Done when |
|---|---|---|
| 1 | Test the images | 4 designs in 4 sizes export correctly |
| 2 | Sign-in and staff | An invited person signs in from a real email |
| 3 | Social posts | Staff make and download a post on a phone and a computer |
| 4 | Email signature | It looks right in Gmail and Outlook |
| 5 | AI tools: Post text, Product photos | Both work, and the monthly limit stops them |
| 6 | Starter and launch | A new person goes from an empty copy to a live site |

## What is left

| Step | Still to do | Who |
|---|---|---|
| 3 | Make a post on a real phone, and in Safari | Founder's devices |
| 4 | Paste the signature into Gmail, Outlook on the web and the Outlook desktop app | Founder's email |
| 5 | One real post text and one real product photo, with a real Gemini key | Founder's key |
| 6 | One real launch for each of the three host and database choices, and a setup in a second AI code builder | Founder's accounts |

The package check (`pnpm audit`) lists one moderate problem, in `esbuild`'s development server. It comes in through
Better Auth's `drizzle-kit`, and the site does not run that server.

**Live test, Vercel with Neon (23 December 2026):** a temporary admin signed in on the test site, using a sign-in link made on the
founder's computer, because email was not set up there yet. All four post sizes downloaded with the right pixel size, mostly in 1 to 4 seconds.
Saving the signature details worked, and every page opened. Of 24 more downloads, 3 failed at the same moment
because the testing computer's network changed (`ERR_NETWORK_CHANGED`). Later the same day the founder added
the Resend settings and signed in from a real email. Not tested there: the AI tools.

Also open: whether `docs/` is public, a read of the name and logo note in `NAME.md`, and publishing the template.

**Tested so far:** automated tests on Postgres, MySQL and MariaDB. A browser test in Chromium of the finished build,
once on Postgres and once on MySQL, with a pretend email service and a pretend Gemini. A build in a clean copy without
a database.

## Technology: same as MINICMO, but smaller

The founder asked on a voice call to use the same technology ("tech" and "MINICMO" were misheard, so confirm it).
This means the same tools, not copied code. Use the current stable versions when step 1 starts.

| Part | Choice | Same as MINICMO? |
|---|---|---|
| Website | Next.js, React, TypeScript | Yes |
| Look | Tailwind CSS and Radix (shadcn/ui) | Yes |
| Database | Postgres on Neon by default, or MySQL on Hostinger. Both with Drizzle | Yes for Neon. MySQL is extra |
| Hosting | Vercel by default (agreed on a voice call). A company needs a paid plan, because the free one is only for non-commercial use. Other Node.js hosts must work too | Yes |
| Email | Resend. The company needs a domain it can verify | Yes, one of the email services there |
| AI | Google Gemini, with `@google/genai` | Yes |
| Image export | Drawn on the server with `next/og` (`@vercel/og` inside Next.js). Step 1 decided this | Yes, `@vercel/og` is there |
| Checks | Zod, Vitest, Playwright, pnpm | Yes |
| Sign-in | Better Auth with email links | **No.** MINICMO uses a beta version of Auth.js |

Left out to keep setup simple: Paddle billing, Inngest, Upstash, file storage, Sentry and translations.
Rate limits use the site's own database.

A monthly AI limit covers the whole company, so costs cannot surprise anyone. It starts at 200 and admins can change it.

Keep email and AI each behind one small file, so someone can swap the service.

**Works on other hosts too (agreed on a voice call).** Someone can use Hostinger or another Node.js host and
still keep Neon as the database. To keep that true:

- The site runs with the normal `next build` and `next start`. No features that only exist on Vercel.
- The database uses a standard connection address, so Neon works from any host.
- People can choose Hostinger's own MySQL database instead (asked for on a voice call). See below.
- All keys and addresses are environment settings.
- `@vercel/og` is a normal package. Step 1 also tests it in a plain Node.js server, away from Vercel.

**Two databases, one choice.** The starter asks once, and the project then uses that database.

| Choice | Host | Database |
|---|---|---|
| Default | Vercel | Neon (Postgres) |
| Mixed | Hostinger | Neon (Postgres) |
| All in one place | Hostinger | Hostinger (MySQL) |

- All database code lives in `lib/db/`. Pages and tools never talk to the database directly.
- Postgres and MySQL each need their own table definitions and migrations. The same tests run on both.
- Use only features that both databases have.
- Moving a live site from one database to the other is not part of version 1.
- Vercel with Hostinger's MySQL is not offered. It would mean opening that database to the internet.

## How the project is laid out

```
AGENTS.md            Instructions for any AI code builder
CLAUDE.md            Points Claude Code to AGENTS.md
.claude/skills/      get-started, new-design, new-tool, refresh-brand
brands/              One folder per brand: brand.json, logo, fonts, voice
designs/posts/       One folder per post design
designs/signatures/  One folder per signature design
scenes/              One file per product photo scene (suggested, see below)
tools/               One folder per tool, listed on the home page
app/                 Pages and API routes
lib/                 Sign-in, database, email, AI, image export
```

**One design folder** holds the look, the fields and the sizes. The form builds itself from the fields.

- Field types: short text, long text, photo, choice.
- Every text field has a maximum length.
- Post sizes: Square 1080 x 1080, Portrait 1080 x 1350, Story 1080 x 1920, Wide 1200 x 630.

**Several brands** (added 24 December 2026): one site can hold more than one brand, for one team that works on all of
them. The brand is the first part of the address, and a switch at the top changes it. Everyone can use every brand.
Brands with separate staff get separate sites for now. `brandsFor` in `lib/session.ts` is the one place to change that.

**The database** stores only what it must:

- People, sessions and sign-in links
- Profile: name, job title, phone
- For each brand: the job title, phone and email in that signature
- Settings: which tools are on, allowed email domain, monthly AI limit
- AI use: who, which tool, when, and whether it worked. No prompts and no pictures

Photos and finished images are not stored in version 1. Staff download them.

## Step 1: Test the images

This is the biggest technical risk, so it comes first, before any sign-in or menus.

1. Create the project, the sample brand "Brekka Coffee" and the four sample designs.
2. Export every design in all four sizes in two ways: drawn on the server (`next/og`) and captured in the browser.
3. Try short text, the longest allowed text, and Icelandic letters (á, ð, þ, æ, ö).
4. Run the server way with plain `next start` too, so it is not tied to Vercel.
5. Compare in Chrome, Safari and on a phone. Pick one way and write down why.

What to watch: the server way supports only part of CSS and has a size limit that includes fonts. The browser
way allows more freedom but can differ between browsers.

**Done when:** 16 images have the exact pixel size, the right fonts and no cut-off text.
**The founder checks:** one page with all 16 images.

**Result (23 December 2026): images are drawn on the server.**

- Why: everyone gets the same image, whatever browser or phone they use. Browser capture depends on the browser.
- Checked: 48 images (16 designs and sizes, three texts each) from plain `next start`. All had the exact size.
  The middle time was 120 ms and the slowest 639 ms, on the founder's computer.
- Browser capture also worked in Chrome, Firefox and a simulated Android phone. Up to 5.9% of the pixels
  differed clearly from the server image. The line breaks were the same in the images compared by eye.
- Not tested: Safari, iPhone or any real phone, and hosting on Vercel or Hostinger.
- What this means for designs: use flexbox and inline styles only, and brand fonts as TTF, OTF or WOFF (not WOFF2).
- What this means for photos: Vercel accepts at most 4.5 MB per request, so shrink photos in the browser first.

## Step 2: Sign-in and staff

1. Build the page frame, home page and menu from the mockup, in the company's brand.
2. Add email sign-in. Only invited people, or people on the allowed email domain, get in.
3. The emailed link opens a page with a "Sign in" button. Email scanners that open links then cannot use it up.
   The link works once and lasts 15 minutes.
4. Build Staff: invite, choose a role, remove. Removing someone ends their sessions at once.
5. Set up `lib/db/` for Postgres and MySQL, and run the tests on both from the start.
6. Build Settings. Staff do not see Staff or Settings in the menu, and the server refuses them too.

Rules:

- The first admin comes from an environment setting.
- The last admin cannot be removed.
- The sign-in page gives the same answer whether or not an email has access.
- Sign-in requests are rate limited.

**Done when:** automated tests cover both roles, a removed person, a used link and an expired link, on both databases.
**The founder checks:** invite yourself on a second email address and sign in.

## Step 3: Social posts

1. Build the form that comes from a design's fields.
2. Add the live preview, using the same design code as the export.
3. Add move and zoom for photos, remembered per size while the page is open.
4. Add PNG download with a clear file name.
5. Write the `new-design` skill, including the check of every size with short and long text.

**Done when:** a new design folder appears in the tool with no other code changes.
**The founder checks:** ask for a new design in plain words, then make a post with it.

## Step 4: Email signature

1. Build two designs as simple table-based HTML with a safe fallback font.
2. Serve the logo as a PNG at a public address. Nothing else from the private site is public.
3. Add "Save my details" so the form is filled in next time.
4. Add Copy, which keeps the formatting when pasted.

**Done when:** it is checked by hand in Gmail, Outlook on the web and the Outlook desktop app.
**The founder checks:** paste it into your own email and send yourself a message.

## Step 5: AI tools

Build the shared part first: the key stays on the server, every request checks sign-in, and the monthly limit
is checked before each call. Failed calls do not count.

**Post text**

1. Staff describe the news and pick Facebook, Instagram or LinkedIn.
2. The text follows the voice in the brand file. Staff can edit and copy it.
3. The AI is told not to invent dates, prices or facts. The page reminds staff to check them.

**Product photos**

1. Shrink the photo in the browser first. Vercel accepts 4.5 MB per request by default.
2. Pick a scene, a mood and an image shape. Show before and after, then download.
3. Keep "Made with AI" on by default.

Both tools need a waiting state, a clear error, and "limit reached".

The AI model names live in settings, never in the design of a page. The image model in the old AI Studio tools
(`gemini-2.5-flash-image`) had a listed earliest shutdown date of 2 October 2026, so do not use it. Google's
listed replacement was `gemini-3.1-flash-image-preview`. MINICMO's code also names `gemini-3.1-flash-image`.
Check Google's current list when this step starts.

**Checked on 23 December 2026:** the defaults are now `gemini-3.8-flash` for text and `gemini-nano-banana-3` for pictures.
The picture model has no free tier.

**Done when:** tests prove that the limit stops calls and that the key never reaches the browser.
**The founder checks:** write one post and change the scene of one real product photo.

## Step 6: Starter and launch

1. Write the `get-started` skill. It asks: do you use MINICMO, what is the brand, which blueprints, who is the admin.
2. With MINICMO: read the brand guide, and leave out `shareToken` and other internal fields.
   Without it: ask for the logo, colours, fonts and voice.
3. Ask where to host: Vercel (default) or another Node.js host such as Hostinger.
   On Hostinger, also ask: Neon or Hostinger's own MySQL database.
   Guide the person through the accounts: hosting, database, email domain and AI key.
   Keys go in the settings file, never in the chat.
4. Write AGENTS.md, the README and the MIT licence, and a note about the MINICMO name and logo.
5. Run a security review, then publish the GitHub template.

**Done when:** a fresh copy goes live by following only the starter, in Claude Code and one other AI code builder.
All three host and database choices are tested with one real launch each.
**The founder checks:** set up a toolbox for a second, made-up company.

## Before anything goes on GitHub

- Keep `Old Aistudio tools/` out of the repository from the first commit. It holds client brand instructions.
- Build new code. Copy nothing from the old tools, MINICMO, b2b-boilerplate or ViltuToolbox.
- Decide whether `docs/` is public. It names clients and private projects.
- Publish from a fresh history if `docs/` stays private. Deleted files stay readable in the old history.
- Keep the repository private until step 6.

## Not in version 1

Logo on a product, headlines from the MINICMO plan, an image library, posting straight to social media, blog
posts, email marketing, video, and industry examples.

## Questions for the founder

The build used the suggested answer for each. Say so if one should change.

1. Is Better Auth OK for sign-in? Used: yes.
2. Should each company have its own product photo scenes, made in code like the designs? Used: yes.
3. What should the monthly AI limit start at? Used: 200 results.

## Sources checked on 2026-12-23

- [Vercel terms](https://vercel.com/legal/terms) and [function limits](https://vercel.com/docs/functions/limitations)
- [Better Auth email links](https://better-auth.com/docs/plugins/magic-link)
- [Next.js image export](https://nextjs.org/docs/app/api-reference/functions/image-response)
- [Google model shutdown dates](https://ai.google.dev/gemini-api/docs/deprecations)
- [Resend limits](https://resend.com/docs/knowledge-base/account-quotas-and-limits)
