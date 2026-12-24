export const places = ['Facebook', 'Instagram', 'LinkedIn'] as const
export type Place = (typeof places)[number]

export const MAX_NEWS = 1000
