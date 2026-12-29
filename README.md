# MINICMO Toolbox

One private website where your team makes marketing material in your company's look. Open source, and made to be
changed.

| Tool | What your team does | Needs an AI key |
|---|---|---|
| Social post | Picks a design, fills in the fields, downloads the image | No |
| Email signature | Fills in their details and copies the signature | No |
| Post text | Describes the news and gets a text in the brand voice | Yes, Google Gemini |
| Product photos | Puts a product in a new scene | Yes, Google Gemini |

People sign in with an emailed link, so there are no passwords. An admin invites people and chooses the tools.

## Start

1. Press **Use this template** on GitHub, and open your copy in Claude Code or another AI code builder.
2. Say **let's get started**.

It asks about your brand, sets up the site and helps you put it online.

## Start by hand

You need [Node.js](https://nodejs.org) 22.18 or newer, [pnpm](https://pnpm.io) and
[Docker](https://www.docker.com). A free [Neon](https://neon.com) database works instead of Docker.

```bash
pnpm install
cp .env.example .env.local   # then fill it in, see below
pnpm db:start                # databases on your own computer
pnpm db:migrate              # makes the tables
pnpm dev                     # http://localhost:3000
```

For work on your own computer, `.env.local` needs only these four:

```
DATABASE_URL=postgres://postgres:local@127.0.0.1:5544/toolbox
SITE_URL=http://localhost:3000
BETTER_AUTH_SECRET=      # the result of: openssl rand -base64 32
FIRST_ADMIN_EMAIL=       # your email
```

**More than one toolbox on this computer?** Each needs its own databases and address. `pnpm db:start` says so when the
ports are taken. Then set these in `.env.local`, and start the site with `pnpm dev -p 3100`:

```
LOCAL_PORTS=555
DATABASE_URL=postgres://postgres:local@127.0.0.1:5554/toolbox
SITE_URL=http://localhost:3100
```

Ask for a sign-in link, then open http://localhost:3000/dev-inbox. Emails stay there until you add an email key.

## Make it yours

Say these to your AI code builder:

- "Refresh the brand" changes the logo, colours, fonts and voice. By hand: edit `brands/<name>/brand.json`, then run
  `pnpm brand`.
- "Add another brand" is for one team with several brands. A switch at the top of the site changes everything to the
  other brand. Everyone on the site can use every brand.
- "Make a new design" adds a folder in `designs/posts/`. The form builds itself from the fields.
- "Make a new scene" adds a folder in `scenes/` for Product photos.
- "Make a new tool" adds a page and a menu item.

## Where it runs

| Host | Database |
|---|---|
| Vercel | Neon (Postgres) |
| Hostinger or another Node.js host | Neon (Postgres) |
| Hostinger | Its own MySQL |

The address in `DATABASE_URL` decides which database is used. The site runs with the normal `pnpm build` and
`pnpm start`. Run `pnpm db:migrate` against the live database before the first visit and after each update.

On Hostinger, use the build command `build:live` instead. It updates the tables and then builds with webpack, because
Hostinger's servers cannot run Turbopack, the normal way Next.js builds.

Vercel's free plan is for non-commercial use only, so a company needs a paid one.

Put the site on the company's own domain, as `toolbox.example.com`. Please do not use MINICMO in the address, see
[NAME.md](NAME.md).

## What is stored

- People: email, name, job title, phone and when they last signed in
- For each brand: the job title, phone and email a person shows in that signature
- Email addresses of people you removed, so they stay out
- Which tools are on, and the monthly AI limit
- For AI: who, which tool, when, and whether it worked

Texts, photos and finished images are not stored. Post text and Product photos send what people type or upload to
Google Gemini with your own key.

## Checks

```bash
pnpm typecheck
pnpm test           # needs pnpm db:start. Without Docker: pnpm test:unit
pnpm build
pnpm test:browser   # needs pnpm db:start, the build, and once: pnpm exec playwright install chromium
pnpm test:brands    # the same needs. Tests a copy of the site with two made-up brands
```

## Licence

The code is [MIT](LICENSE). The bundled font Figtree has its own [licence](brands/brekka/fonts/LICENSE-Figtree.txt). The MINICMO
name and logo are not part of the licence, see [NAME.md](NAME.md).
