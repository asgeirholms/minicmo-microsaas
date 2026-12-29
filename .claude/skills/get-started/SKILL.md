---
name: get-started
description: Set up this toolbox for a company, from an empty copy to a live site. Use when someone says "let's get started", asks how to begin or set up the project, or wants to put the site online.
---

# Let's get started

Help one person go from this template to a working site for their company. They may not be a developer.

- Ask **one question at a time**, and wait for the answer. Skip what you already know.
- Use short, plain words. Say what you are going to do, do it, and show the result.
- **Keys and passwords never go in the chat.** The person types them into a file or a website. Never ask for one, open
  a filled-in `.env` file, or print one. If someone pastes a key, tell them to make a new one and delete the old one.
- Ask before anything that costs money, publishes something or changes a live site.
- If you were stopped halfway, check what is already done and continue there.

Start by saying what they get: a private site where staff make social posts, email signatures, post texts and product
photos in the company's own look.

## Part 1: The questions

1. **Do you use MINICMO?** If yes, you can read the brand from there. If it is not connected, help them connect it, or
   go on without it.
2. **What is the brand?** Follow `.claude/skills/refresh-brand/SKILL.md`, steps 1 to 3. Checking comes later.
   If they have more than one, ask if the same people work on all of them. If yes, add each brand to this site. If not,
   make one site for each.
3. **Which tools do you want?** All four are ready: Social post, Email signature, Post text and Product photos. The last
   two need a Google Gemini key, which the company pays for. Remember which ones to turn off.
4. **Who is the admin?** One email address. That person invites the others.
5. **Where should the site live?**
   - **Vercel with a Neon database.** The default. A company needs a paid plan, because the free one is for
     non-commercial use only.
   - **Hostinger, or another host that runs Node.js.** For Hostinger, also ask which database: **Neon**, or
     **Hostinger's own MySQL**, which keeps everything in one place. MySQL takes a few more steps.

   Do not combine Vercel with Hostinger's MySQL. That would open the database to the internet.

## Part 2: See it on this computer

1. Check `node --version`. It must be 22.18 or newer. If `pnpm` is missing, follow https://pnpm.io/installation.
2. Run `pnpm install`, then `pnpm brand`. Fix what it says.
3. If `.env.local` does not exist, copy `.env.example` to `.env.local`. Never write over a filled-in file.
4. Pick a database for this computer. Use the same kind as the live site.
   - **With Docker:** run `pnpm db:start`. These local addresses are not secret, so you may write one into
     `.env.local` yourself:
     - Postgres, for Neon: `postgres://postgres:local@127.0.0.1:5544/toolbox`
     - MySQL, for Hostinger's database: `mysql://root:local@127.0.0.1:5545/toolbox`

     If it says that another project uses the ports, there is already a toolbox on this computer. Set `LOCAL_PORTS` in
     `.env.local` to the number it suggests, use the same number in `DATABASE_URL`, and run it again. Never start or stop
     the other toolbox's databases.
   - **Without Docker:** make a free project at https://neon.com. Press **Connect** and copy the address. The person
     pastes it after `DATABASE_URL=` in `.env.local` and saves. Use another project or branch for the live site.
5. Write the admin's email after `FIRST_ADMIN_EMAIL=`. Leave the email settings empty. Leave `SITE_URL` as it
   is, unless another toolbox uses port 3000. Then choose another port, such as `SITE_URL=http://localhost:3100`.
6. Make the secret for sign-in. This writes it to the file without showing it, and leaves an old one alone:

   ```bash
   node -e "const fs=require('fs'),f=process.argv[1],s=fs.readFileSync(f,'utf8'),r=/^BETTER_AUTH_SECRET=[ \t]*(?=\r?$)/m;if(r.test(s)){fs.writeFileSync(f,s.replace(r,'BETTER_AUTH_SECRET='+require('crypto').randomBytes(32).toString('base64')));console.log('Secret made')}else console.log('Nothing changed')" .env.local
   ```

7. Run `pnpm db:migrate` to make the tables, and then `pnpm dev`. With another port: `pnpm dev -p 3100`.
8. Ask the person to open the address in `SITE_URL`, type the admin's email and ask for a link. The email shows at
   the same address, with `/dev-inbox` at the end. Open the link there and press **Sign in**.
9. Do step 4 of the refresh-brand skill, so the brand looks right everywhere.
10. Turn off the tools they do not want, in **Settings** on the site.

To try the AI tools now, the person adds a Gemini key to `.env.local` (Part 3, step 3) and you restart `pnpm dev`.

Then say what they can ask for next: a new design, a new scene or a new tool. Ask if they want to go online.

## Part 3: Get ready to go online

Websites change their menus. If a name below is not there, check the company's own help pages. Do not guess.

Copy `.env.example` to `.env.live`. Git ignores this file. The person fills it in during these steps and saves it.
Fill in what is not secret yourself: `SITE_URL`, `FIRST_ADMIN_EMAIL` and `EMAIL_FROM`.

1. **Address and secret.** Suggest `toolbox.` on the company's own domain, such as `toolbox.example.com`, and ask if that
   is right. Do not put MINICMO in the address, see `NAME.md`. Write it as `SITE_URL=https://toolbox.example.com`.
   Run the command from Part 2, step 6 again, with `.env.live` at the end. The live site needs its own secret.
2. **Email, with Resend.** Sign-in links do not arrive without it. The company needs a domain it can change.
   1. Make an account at https://resend.com and add the company's domain under **Domains**.
   2. Copy the DNS records that Resend shows to where the domain is managed. Keep the records that are there. It often
      takes 15 minutes, and sometimes up to 72 hours.
   3. When the domain is verified, make a key under **API Keys**. Choose permission to send only, for this domain
      only. The person pastes it after `RESEND_API_KEY=`.
   4. Set the sender, with the same domain: `EMAIL_FROM="Company toolbox <toolbox@example.com>"`.
3. **Google Gemini,** only for Post text and Product photos.
   1. Make a key at https://aistudio.google.com/apikey. The person pastes it after `GEMINI_API_KEY=`.
   2. Set up billing for that Google project. Without billing, Google may use what staff send to improve its products,
      and people may read it. In the EEA, Switzerland and the UK, Google's terms require the paid service for a site
      like this. Ask the person to read https://ai.google.dev/gemini-api/terms and the prices first.
   3. The site has its own monthly limit in Settings. A budget alert at Google is a good extra.
4. **Company email ending,** optional. With `COMPANY_EMAIL_DOMAIN=example.com`, the admin can let in everyone with that
   ending. Use only a domain the company owns, never one like gmail.com.
5. **Database.** For Neon, make a project for the live site at https://neon.com, in a region near the company. Press
   **Connect** and copy the address. The person pastes it after `DATABASE_URL=`. For Hostinger's MySQL, see below.
6. **Check the names, not the values.** This prints only which settings are filled in:

   ```bash
   node --env-file=.env.live -e "for (const k of ['DATABASE_URL','SITE_URL','BETTER_AUTH_SECRET','FIRST_ADMIN_EMAIL','COMPANY_EMAIL_DOMAIN','RESEND_API_KEY','EMAIL_FROM','GEMINI_API_KEY']) console.log(k, process.env[k] ? 'filled in' : 'empty')"
   ```

   Only `COMPANY_EMAIL_DOMAIN` and `GEMINI_API_KEY` may be empty. `DATABASE_URL` may wait if you use Hostinger's MySQL.
7. **Test and save.** Run `pnpm typecheck` and `pnpm build`. For Hostinger, also run `pnpm exec next build --webpack`,
   because the site is built that way there. Check that `git status` shows no `.env` file. Ask, and then commit and push
   to a **private** GitHub repository.

**Making the tables in the live database** is the same command every time. It uses the address in `.env.live`:

```bash
node --env-file=.env.live scripts/migrate.mjs
```

Ask before you run it. Run it before the first visit, and again before you publish an update that adds a file in
`drizzle/`. Hostinger does this by itself with the build command `build:live`.

**After the first launch, every push to the `main` branch publishes the site.** Run the checks first, and ask before you
push.

## Part 4: Go online

### Vercel with Neon

1. Make the tables with the command above.
2. The person signs in at https://vercel.com, with a paid plan for the company.
3. Open https://vercel.com/new, connect GitHub, and pick the repository.
4. Before pressing Deploy, open the environment variables and paste the contents of `.env.live`, or import the file. The
   person does this. Choose **Production**. Test versions should not use the live database.
5. Press **Deploy**.
6. In the project, open **Settings**, then **Domains**. Add the address from `SITE_URL`, and add the DNS record that Vercel
   shows where the domain is managed.
7. After a change in the settings, deploy again. The old version keeps the old values.

### Hostinger with Neon

1. Put the address from Neon in `.env.live`. The build makes the tables.
2. In Hostinger, open **Websites**, click **Add website**, and choose the option for a **web app** (Node.js).
3. Pick the domain from `SITE_URL`.
4. Choose **Import your Git repository**, connect GitHub and pick the repository.
5. In the build settings, check: framework Next.js, Node version **24.x**, package manager **pnpm**, build
   command `build:live`, output `.next`. The normal `build` fails there, because Hostinger's servers cannot run Turbopack.
   `build:live` updates the tables and then builds in a way that works.
6. Under **Environment variables**, the person pastes the contents of `.env.live` or drops the file there.
7. Press **Deploy**. If it fails, read the build logs.
8. To change a setting later, use **Environment variables** in the app's dashboard, then restart the app.

### Hostinger with its own MySQL

The app and the database are on the same server, so the app uses `127.0.0.1`. Do not use `localhost`: it can fail with
"Access denied".

1. Follow steps 2 to 7 above, without `DATABASE_URL`. This first build stops with "DATABASE_URL is missing". That is
   expected, because the database does not exist yet.
2. In Hostinger, open **Websites**, **Manage site**, **Databases**. On the **Hostinger MySQL** card, click **Create**. Choose
   your own password: long, with only letters and numbers, because other signs can break the address. Save it in a
   password manager and click **Add to app**. Hostinger then sets `DATABASE_URL` for the app.
3. Deploy again. The build makes the tables, and then the site starts.

The tables are also updated by themselves each time the site is published, so nobody needs to reach the database from
another computer. Do not open it to every address.

### Another host

It must run Node.js 22.18 or newer all the time. Set the values from `.env.live` as environment settings,
make the tables, then run `pnpm install`, `pnpm build` and `pnpm start`. The site needs https.

If the host's proxy puts the visitor's address in a header of its own, such as `cf-connecting-ip`, set `CLIENT_IP_HEADER` to
that name. Leave it empty for `x-forwarded-for`. The site uses it to stop people who ask for too many sign-in links.

## Part 5: The first sign-in

1. Open the live address. The admin types their email, opens the link in the email, and presses **Sign in**.
   - No email? Check that the domain is verified in Resend, that `EMAIL_FROM` uses it, and that the address is the same
     as `FIRST_ADMIN_EMAIL`. Look in spam, and in the logs at Resend. The site never says if an address has no access.
   - The link opens the wrong site? Correct `SITE_URL` and publish again.
2. In **Settings**, turn off the tools they do not want and set the monthly AI limit.
3. Make and download one post. Copy one signature, and check that the logo shows in a test email.
4. If there is a Gemini key, try Post text once.
5. In **Staff**, invite one other person and let them sign in.
6. Offer to delete `.env.live` when the values are safe in a password manager. The person does not need it every day.

End with a short summary: the address, who the admin is, what costs money, and what to say for changes: "refresh the
brand", "make a new design", "make a new scene" or "make a new tool".
