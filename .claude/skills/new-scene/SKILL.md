---
name: new-scene
description: Add, change or remove a scene in Product photos, such as "put our products on a beach". Use when someone wants a new background or place for product photos.
---

# Make a new scene

A scene is one folder: `scenes/<id>/index.ts`. Staff pick it in Product photos. The type is in `lib/scene.ts`.

1. Ask where the product should stand and what is behind it, if the person has not said so.
2. Copy `scenes/kitchen` to `scenes/<id>`. Use small letters, numbers and dashes. Set `id` to the folder name.
   Set `order` higher than in the other scenes. The lowest one comes first and is chosen when staff do not pick.
3. Write `name` and `about` in short, plain words. Staff read these.
4. Write `prompt` in two or three sentences: what the product stands on, then what is behind it.
   - Leave out light and colours. The mood picker adds those.
   - Leave out rules about the product. `app/api/product-photo/prompt.ts` already says to keep it unchanged.
   - Do not name other brands, real people or places the company may not use.
5. Set `preview` to a CSS background that hints at the scene, such as a gradient with a wall and a table.
6. Run `pnpm lists`, then `pnpm typecheck`. Never edit `scenes/index.ts` by hand.
7. Open `/product-photo` and check that the scene shows up and its name fits on a phone.

Creating a photo costs money and counts towards the monthly limit. Ask before you try the scene with a real photo.

To remove a scene, delete its folder and run `pnpm lists`. Keep at least one scene.
