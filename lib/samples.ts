import type { PostDesign } from './design'

export const texts = {
  short: { headline: 'Fresh roast on Saturday', small: 'Free tasting from 13:00 to 15:00', stamp: 'New roast', corner: 'Left', product: 'House blend, 500 g', price: '$12', until: 'This week only', quote: 'The first cup of the day decides the rest.', who: 'Erik, head roaster' },
  // Every text here is exactly as long as its field allows.
  long: { headline: 'Our biggest coffee tasting of the whole winter is on Sundays', small: 'Free entry all day for you, your friends and whole family!!!', stamp: 'Limited winter roast now', corner: 'Right', product: 'Single origin Ethiopian beans, one kilo!', price: '1.249.990 kr', until: 'Valid until Sunday the 31st of December!', quote: 'The first cup of the day decides the rest, so we roast every single bean slowly, taste every batch twice, and never sell one we do not love!', who: 'Aleksandra Wisniewska, our head roaster!' },
  icelandic: { headline: 'Þorláksmessukaffi á föstudaginn', small: 'Ókeypis smökkun frá kl. 13 til 15, öll velkomin', stamp: 'Ný íslensk brennsla', corner: 'Left', product: 'Húsblandan okkar, ½ kíló', price: '2.490 kr.', until: 'Gildir út desember', quote: 'Góður kaffibolli í morgunsárið bætir, hressir og kætir. Það vita Ægir, Þórður og Æsa.', who: 'Ásgerður Öxndal, kaffibrennari' },
}

export type TextId = keyof typeof texts
export const textIds = Object.keys(texts) as TextId[]

const filler = {
  long: 'Our biggest and warmest coffee tasting of the whole winter is on Sundays, so bring all your friends. ',
  icelandic: 'Þorláksmessukaffi og ókeypis smökkun fyrir æsta kaffiunnendur á föstudaginn, öll velkomin. ',
}

/** Something for every field of any design, also for field ids that have no text above. The long version fills each field to its limit. */
export function sampleValues({ fields }: Pick<PostDesign, 'fields'>, id: TextId = 'short'): Record<string, string> {
  return Object.fromEntries(
    fields.map((field) => {
      if (field.type === 'photo') return [field.id, '/sample/photo.jpg']
      if (field.type === 'choice') return [field.id, field.options.at(id === 'long' ? -1 : 0)!]
      const max = field.maxLength
      const text = (texts[id] as Record<string, string>)[field.id]
      if (text && (id === 'long' ? text.length === max : text.length <= max)) return [field.id, text]
      if (id === 'short') return [field.id, field.label.slice(0, max)]
      return [field.id, filler[id].repeat(Math.ceil(max / filler[id].length)).slice(0, max).replace(/ $/, '!')]
    }),
  )
}
