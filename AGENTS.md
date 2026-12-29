# Instructions for AI code builders

This is a template for one company's private toolbox site. The person you help may not be a developer, so use plain
words, do one step at a time, and show the result.

**When someone says "let's get started", follow `.claude/skills/get-started/SKILL.md`.**

| They ask for | Follow |
|---|---|
| Setting up, or going online | `.claude/skills/get-started/SKILL.md` |
| New logo, colours, fonts or voice | `.claude/skills/refresh-brand/SKILL.md` |
| A new post design | `.claude/skills/new-design/SKILL.md` |
| A new scene for Product photos | `.claude/skills/new-scene/SKILL.md` |
| A new tool | `.claude/skills/new-tool/SKILL.md` |

## What to change, and what to leave

- Change freely: `brands/`, `designs/`, `scenes/`, `tools/` and the pages of each tool.
- Leave alone unless asked: sign-in, `lib/db/`, `lib/access.ts`, `lib/session.ts` and `lib/ai-limit.ts`.

Next.js changes often. Its guides for the installed version are in `node_modules/next/dist/docs/`.

## One brand or several

Each folder in `brands/` is one brand, and its name is the first part of the address: `/brekka/social-post`. With more
than one, people switch at the top of the page. Everyone on the site can use every brand on it. When the brands have
different staff, make one site for each.

## Rules that keep the site safe

1. Every page and server action starts with `requirePerson`, `requireBrand`, `requireTool` or `requireAdmin`. Every API
   route starts with `requireToolApi` and returns its `refused` answer. If the request names a brand, get it with
   `brandOf`. A layout does not protect the pages inside it. `tests/protected.test.ts` checks this.
2. Keys live in environment settings. Never write one in the code, print one, or ask for one in the chat.
3. Every AI call goes through `answerWithAi` in `lib/ai.ts`, after `readInput` has checked the input. It handles the key,
   the limits and the errors.
4. The database code must work on Postgres and MySQL. Change both `lib/db/schema.pg.ts` and `lib/db/schema.mysql.ts`,
   then run `pnpm db:generate`. Do not use `returning` or `onConflict`. Only add tables and columns: the version that
   is online keeps running on the new tables until the next one is ready.
5. Use nothing that works on only one host. The site must run with `pnpm build` and `pnpm start`.
6. The server never opens a web address that a visitor sends.

## Before you say it is done

Run `pnpm typecheck`, `pnpm test` and `pnpm build`. Then open the page and look at it, on a wide screen and at phone
width. Tests need `pnpm db:start`. Without Docker, run `pnpm test:unit`, and say that
the database tests did not run.
