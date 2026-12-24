---
name: new-tool
description: Add a new tool to the toolbox site, with its own page, home card and menu item. Use when someone asks for a new tool, a new page for staff, or "can it also make ...".
---

# Make a new tool

If the request is only a new look for a social post, use the `new-design` skill instead. It is much less work.

1. Ask what staff put in and what they get out. Ask one question at a time, and only what you cannot guess.
2. Pick an id with small letters and dashes, such as `price-list`. Add one line to `tools/index.ts`. The home page, the
   menu and Settings read that list.
3. Add the picture for its home card in `components/tool-art.tsx`, and its line under "Tools your staff can use" in
   `app/(site)/(admin)/settings/page.tsx`. The type check names these two places if you forget.
4. Make `app/(site)/[brand]/<id>/page.tsx`. The page starts with the check, which also gives the brand to use:

   ```tsx
   export default async function PriceList({ params }: { params: Promise<{ brand: string }> }) {
     const { person, brand } = await requireTool('price-list', (await params).brand)
   ```

   Keep what people type with `useDraft` from `components/drafts.tsx`, so it is still there when they switch brand.
5. If the browser must call the server, use a server action that starts with `await requireTool('<id>', brandId)`, or a route in
   `app/api/<id>/route.ts`. A route starts with these two lines, and the second one matters just as much:

   ```ts
   const { person, refused } = await requireToolApi(request, '<id>')
   if (refused) return refused
   ```

   Check all input with zod. If the browser sends a brand, get it with `await brandOf(person, id)`, and refuse when that
   is null.
6. Use the ready styles in `app/globals.css` (`btn`, `field`, `input`, `panel`) and the brand colours, never fixed ones.
7. If it uses AI, set `ai: true` and do it like `app/api/post-text/route.ts`: check the input with `readInput`, then return
   `answerWithAi(person, '<id>', ...)`. That handles the key, the limits and the errors. Say on the page that people must
   check the result.
8. If it makes images, draw them on the server with `renderPost`, as Social post does.

Finish with `pnpm typecheck`, `pnpm test` (without Docker: `pnpm test:unit`) and `pnpm build`. Then sign in as staff, use the tool with short and very long
input, and look at it at phone width.
