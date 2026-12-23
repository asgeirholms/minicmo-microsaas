import { emailLink, escapeHtml, fontFamily, logoSize, phoneLink, textColor, type SignatureDesign } from '@/lib/signature'

export const design: SignatureDesign = {
  id: 'with-logo',
  order: 1,
  name: 'With logo',
  html: ({ person, brand, logoUrl }) => {
    const { width, height } = logoSize(brand.logo)
    const link = textColor(brand)
    const top = `border-top:3px solid ${brand.colors.accent}`
    const lines = [
      person.name && `<strong style="font-size:20px;line-height:28px">${escapeHtml(person.name)}</strong>`,
      escapeHtml([person.jobTitle, brand.name].filter(Boolean).join(', ')),
      person.phone && phoneLink(person.phone, brand.colors.ink),
      emailLink(person.email, link),
    ]
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse">
<tr>
<td valign="middle" width="${width}" style="${top};padding:20px 20px 0 0"><img src="${escapeHtml(logoUrl)}" width="${width}" height="${height}" alt="${escapeHtml(brand.name)}" style="display:block;border:0;width:${width}px;height:${height}px;max-width:none"></td>
<td valign="middle" style="${top};padding:20px 0 0 0;font-family:${fontFamily(brand)};font-size:15px;line-height:22px;color:${brand.colors.ink};word-break:break-word;overflow-wrap:anywhere">${lines.filter(Boolean).join('<br>')}</td>
</tr>
</table>`
  },
}
