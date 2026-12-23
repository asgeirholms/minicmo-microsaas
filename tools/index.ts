/** Every tool in the toolbox, in menu order. Settings lets an admin turn each one off. */
export const tools = [
  { id: 'social-post', name: 'Social post', menu: 'Social posts', about: 'Pick a design, fill in the fields, download.', ai: false },
  { id: 'post-text', name: 'Post text', menu: 'Post text', about: 'Words for your post, in the brand voice.', ai: true },
  { id: 'signature', name: 'Email signature', menu: 'Signature', about: 'Your details in the company signature.', ai: false },
  { id: 'product-photo', name: 'Product photos', menu: 'Product photos', about: 'Put your product in a new scene with AI.', ai: true },
] as const

export type ToolId = (typeof tools)[number]['id']
export const isToolId = (id: unknown): id is ToolId => tools.some((tool) => tool.id === id)
