import { readableOn } from '@/lib/colors'
import { emailLink, escapeHtml, fontFamily, phoneLink, type SignatureDesign } from '@/lib/signature'

export const design: SignatureDesign = {
  id: 'colour-block',
  order: 2,
  name: 'Colour block',
  html: ({ person, brand }) => {
    const { primary, accent, ink } = brand.colors
    const color = readableOn(primary, ['#ffffff', ink, '#000000'])
    const lines = [
      person.name && `<strong style="font-size:22px;line-height:30px">${escapeHtml(person.name)}</strong>`,
      escapeHtml(person.jobTitle),
      person.phone && phoneLink(person.phone, color),
      emailLink(person.email, color),
      `<strong style="color:${readableOn(primary, [accent, color])}">${escapeHtml(brand.name)}</strong>`,
    ]
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse">
<tr>
<td bgcolor="${primary}" style="background-color:${primary};padding:20px 24px;font-family:${fontFamily(brand)};font-size:15px;line-height:22px;color:${color};word-break:break-word;overflow-wrap:anywhere">${lines.filter(Boolean).join('<br>')}</td>
</tr>
</table>`
  },
}
