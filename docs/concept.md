# MINICMO Toolbox: concept

Status: version 1 is built and tested on the founder's computer, and a test site is online. See the results in [build-plan.md](build-plan.md). Last updated 2026-12-23.

## Vision (founder, voice call, 2026-12-23)

**MINICMO is the brain. The toolbox is the hands.** MINICMO holds the brand guide, the plan and the chat.
The toolbox is where people make things with them.

- **Like Google AI Studio or Lovable, but open source:** it comes with ready-made blueprints for useful
  tools, for marketing and for other work.
- **Starts with "let's get started":** a starter skill shows what it can build, asks what you want, and
  asks whether you use MINICMO.
- **For any AI code builder:** instructions ship for Claude Code (`CLAUDE.md`) and for other AI code builders.
- **For freelancers, owners and employees** who want a small tool site for a company.
- **Better together:** with MINICMO connected, the brand guide carries over, and planned posts can become
  finished images here instead of in Illustrator or Canva.
- **Limits are a feature:** the company offers a fixed set of designs with set layouts and fonts, and staff
  only fill in the fields.

See it as pictures: the top row of the mockup.

## In one paragraph

An open-source GitHub template for "vibe coders", for any kind of business. Anyone copies it, opens it in
Claude Code or another AI code builder and says "let's get started", then makes it their own. Claude reads the brand guide from MINICMO (or asks for the brand), applies it, and helps
publish one private toolbox site for that company. The company's staff sign in with an emailed link
and make on-brand marketing material themselves.

It is a generalised, rebrandable successor to ViltuToolbox.

## Decided by the founder (2026-12-23)

1. The template is open source on GitHub. Anyone can take it and make it their own.
2. Each company gets one toolbox site, used by several staff members.
3. AI images are paid for with the company's own AI key.
4. Staff have user accounts with magic sign-in links. No passwords.
5. It is a micro-SaaS for ONE company: no organizations, billing, or plans.
6. b2b-boilerplate is licensed, so it is inspiration only.
7. It is general, not built around real estate or any other single industry.
8. It is "moldable like clay". Who sets it up: a vibe coder for a client, or a tech-savvy client.
9. Social media sizes are standard and built in, and a basic headline design is included.
10. Custom designs are made in code by the vibe coder. Staff cannot edit designs in the UI.
11. This is a separate project from MINICMO. Work here never changes the MINICMO folder or its docs, and
    MINICMO's product rules do not apply here. The brand guide connection is optional.
12. Small apps being removed from MINICMO may live here. Email signature does. Email marketing is NOT part
    of the toolbox.
13. Email signature stays simple: the vibe coder makes the design in code; staff fill in their details
    and copy the result into their email program.
14. Licence: MIT (agreed on a voice call).
15. Post text is in version 1 (agreed on a voice call).
16. Vercel is the default host, but nothing may stop people from using another one, such as Hostinger, with
    Neon as the database (agreed on a voice call).
17. People who host on Hostinger can choose its own MySQL database instead of Neon (asked for on a voice call).

## Proposed, not yet confirmed

**Tools in version 1**

| Tool | Needs an AI key |
|---|---|
| Social Post (a set of designs) | No |
| Email Signature (a set of designs) | No |
| Post Text (text for each platform in the brand voice) | Yes (Google Gemini) |
| Product Photos (put a product in a new scene) | Yes (Google Gemini) |

Suggested, waiting for the founder's yes:

- **Scenes work like designs** in Product Photos: each company gets its own small scene files.
- **Logo on a product** as a later blueprint.
- **Headlines from the MINICMO plan** as a later connection. Version 1 connects the brand only.

Later: optional industry examples, such as Home Staging and "listing to image" for real estate.

**What is fixed and what is clay**

- Fixed: sign-in, staff, brand, social media sizes, image export.
- Clay: the designs and the tools. A design is a small folder with its look, the fields staff may fill
  in, and the sizes it supports. The form is built from the fields, so a new design needs no new screen.
- Starter designs are examples to copy or delete: Headline, Photo with stamp, Weekly offer, Team quote.
  The ViltuToolbox stamps become a design like this, not a tool everyone gets.
- Ship Claude Code instructions for "make a new design" and "make a new tool", with a check of every
  size using short and long text.

**Two roles**

- Admin: invites and removes staff, chooses which tools are on, refreshes the brand.
- Staff: uses the tools and edits their own profile (which fills in their email signature).

**Brand data**

- Version 1: Claude reads the brand guide through the MINICMO MCP during setup and saves it as a file
  in the project. The site reads the file. A brand change means "refresh the brand" and publish again.
- Leave `shareToken` and other internal fields out of that file.
- Without a MINICMO account, the brand file can be filled in by hand.
- Later: read-only brand keys in MINICMO, so sites pick up changes by themselves.

**Home page**

- The "Brand files" section (colours and logo download) was removed from the mockup, so it is not in version 1.

## Rules

- Copy no code from MINICMO, b2b-boilerplate or ViltuToolbox unless the founder confirms the rights.
- Ship no client content: no Viltu logo, badges, prices, staff photos, prompts or Adobe Fonts kit.
- Check sign-in on the server for every page and every API route.
- Keep keys in environment settings, never in the code.

## Open questions

- A short note on how others may use the MINICMO name and logo, which MIT does not cover.
- Email service for the default setup (the plan suggests Resend).

## Mockup

https://claude.ai/artifact/AyxfaPREQGvpDCyxiujF7G (private to the founder; fourteen boards, sample company "Brekka Coffee")
