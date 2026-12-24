/** The designs one brand may use. A design without a "brands" list is for every brand. */
export const forBrand = <T extends { brands?: string[] }>(designs: T[], brandId: string) => designs.filter(({ brands }) => !brands || brands.includes(brandId))
