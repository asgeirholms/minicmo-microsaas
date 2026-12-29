---
name: new-design
description: Make or change a social post design from a description in plain words. Use when someone asks for a new post design, template, layout, stamp, offer, quote or event picture for the Social post tool, or wants an existing design to look different.
---

# Make a new post design

A design is one folder: `designs/posts/<id>/index.tsx`. It holds the look, the fields staff may fill in, and the
sizes. The form, the preview, the picture export and the tests all read it. Do not change any other code.

## 1. Agree on the design

Work out these things from the description. Ask only when you cannot make a good guess.

- What is always the same, and what do staff fill in? Use as few fields as possible.
- How long can each text be?
- Which sizes? All four, unless the person says otherwise.
- With several brands: is it for all of them, or for one? For one, add `brands: ['its-folder-name']` to the design.

Read `brands/<name>/brand.json` for the colours and `lib/design.tsx` for the parts you can use. Then open the design in
`designs/posts/` that is closest to the wish, and start from that.

## 2. Make the folder

The folder name is the id: small letters, numbers and dashes. This is a complete design:

```tsx
import { readableOn } from '@/lib/colors'
import { BrandMark, FitText, Photo, type PostDesign } from '@/lib/design'

export const design: PostDesign = {
  id: 'event', // the same as the folder name
  order: 50, // lower numbers come first
  name: 'Event',
  sizes: ['square', 'portrait', 'story', 'wide'],
  fields: [
    { id: 'photo', label: 'Photo', type: 'photo' },
    { id: 'title', label: 'Event name', type: 'text', maxLength: 50 },
    { id: 'when', label: 'Day and time', type: 'text', maxLength: 40 },
  ],
  Look({ size, width, height, brand, values, places }) {
    const wide = size === 'wide'
    const pad = 64
    const photoWidth = wide ? 480 : width
    const photoHeight = wide ? height : height - (size === 'story' ? 860 : 560)
    const ink = readableOn(brand.colors.soft, [brand.colors.ink, brand.colors.paper])
    const inner = (wide ? width - photoWidth : width) - pad * 2
    return (
      <div style={{ display: 'flex', flexDirection: wide ? 'row' : 'column', width, height, background: brand.colors.soft, fontFamily: brand.font }}>
        <Photo id="photo" values={values} places={places} width={photoWidth} height={photoHeight} />
        <div style={{ display: 'flex', flexDirection: 'column', padding: pad }}>
          <FitText brand={brand} text={values.title} color={ink} width={inner} height={220} max={96} min={36} weight={700} />
          <div style={{ display: 'flex', height: 24 }} />
          <FitText brand={brand} text={values.when} color={ink} width={inner} height={64} max={44} min={24} weight={600} />
          <div style={{ display: 'flex', height: 36 }} />
          <BrandMark brand={brand} color={ink} width={inner} />
        </div>
      </div>
    )
  },
}
```

Field types:

- `text` needs a `maxLength`. Over 80 letters, the form shows a bigger box.
- `photo` is shown with `<Photo id="the field id" ...>`. Always pass `values` and `places`, or staff cannot move it.
- `choice` needs `options`. The value is the text of the option.

The form starts with example texts and an example photo. Staff cannot download the picture until they have changed or
emptied every text and chosen their own photo, so nothing made up gets published. Words that are always the same belong in
`Look`, not in a field.

A field may be empty. The look must still work then. Hide a badge that has no text in it.

## 3. Rules for the look

The export understands only a small part of CSS. What it does not know, it ignores or refuses.

- Every `div` with more than one child needs `display: 'flex'`. Give it to every `div`. No grid, no floats.
- Inline `style` only. No class names, no Tailwind, no CSS files.
- Fixed sizes in pixels, worked out from `size`, `width` and `height`. No `%`, `vw`, `rem` or media queries.
- To lay things on top of each other, use `position: 'absolute'` inside a `position: 'relative'` box.
- `Look` is a plain function of its props. No hooks, no dates, no random numbers.
- Put text that staff write in `<FitText brand={brand} ...>`. Its box must have room for the longest text at the `min` size.
  Keep `min` at 24 or more, so it can be read on a phone.
- Story: keep text and logos out of the top 270 and bottom 270 pixels. The apps put their own buttons there.
  Photos and colours may fill the whole height.
- Take colours from `brand.colors`, never as fixed values, so the design follows the brand.
  Pick text colours with `readableOn(background, [first choice, second choice])`, so they stay readable when the brand changes.
- No web addresses for pictures. Draw shapes with `div`, or with an inline `<svg>` without `<text>`.
- Fixed words may use only letters in the brand font. No emoji and no arrows. The tests check this.
- Never use a client's logo, photo or price from somewhere else without a yes from the person.

## 4. Test it

Run `pnpm test:unit`. It finds the new design by itself, and checks every size with short, longest, Icelandic, very wide and empty text.
If text does not fit, make its box bigger, or lower `min` or `maxLength`. Do not change the test.

## 5. Look at it

The tests cannot see an ugly picture. Run `pnpm dev`, sign in, and open Social posts. If the site was already
running, run `pnpm lists` to make the design show up.

For **every size**, look at the preview and at a downloaded PNG, with:

1. short text
2. text that fills every field to its limit
3. empty fields that staff may leave out
4. a photo that is moved and zoomed, if there is a photo
5. every brand that may use the design

If you have a browser tool, take screenshots and open them. Check that nothing is cut off, overlaps or touches the
edge, that the main message is the biggest thing, and that the story has its free space at the top and bottom.
Fix what you see and look again.

If you cannot sign in or see the pictures, say so. Do not say that you checked them.

## 6. Tell the person

Say in plain words what the design is called, what staff fill in, which sizes it has, and what you checked. It is in the
design list on this computer now. Staff see it after the site is published.
