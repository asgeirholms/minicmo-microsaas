import { boolean, index, integer, pgTable, primaryKey, text, timestamp, varchar } from 'drizzle-orm/pg-core'

// Keep this file and schema.mysql.ts the same: same tables, same columns, same names.
const id = (name = 'id') => varchar(name, { length: 36 })
const time = (name: string) => timestamp(name, { precision: 3, withTimezone: true })

export const user = pgTable('user', {
  id: id().primaryKey(),
  name: varchar('name', { length: 100 }).notNull().default(''),
  email: varchar('email', { length: 255 }).notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: varchar('image', { length: 255 }),
  role: varchar('role', { length: 10 }).notNull().default('staff'),
  jobTitle: varchar('job_title', { length: 100 }).notNull().default(''),
  phone: varchar('phone', { length: 40 }).notNull().default(''),
  lastSignInAt: time('last_sign_in_at'),
  createdAt: time('created_at').notNull(),
  updatedAt: time('updated_at').notNull(),
})

export const session = pgTable('session', {
  id: id().primaryKey(),
  token: varchar('token', { length: 255 }).notNull().unique(),
  userId: id('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  expiresAt: time('expires_at').notNull(),
  ipAddress: varchar('ip_address', { length: 100 }),
  userAgent: text('user_agent'),
  createdAt: time('created_at').notNull(),
  updatedAt: time('updated_at').notNull(),
}, (t) => [index('session_user_idx').on(t.userId)])

// Better Auth expects this table. It stays empty, because nobody has a password.
export const account = pgTable('account', {
  id: id().primaryKey(),
  accountId: varchar('account_id', { length: 255 }).notNull(),
  providerId: varchar('provider_id', { length: 255 }).notNull(),
  userId: id('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: time('access_token_expires_at'),
  refreshTokenExpiresAt: time('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: time('created_at').notNull(),
  updatedAt: time('updated_at').notNull(),
}, (t) => [index('account_user_idx').on(t.userId)])

export const verification = pgTable('verification', {
  id: varchar('id', { length: 255 }).primaryKey(),
  identifier: varchar('identifier', { length: 255 }).notNull(),
  value: text('value').notNull(),
  expiresAt: time('expires_at').notNull(),
  createdAt: time('created_at').notNull(),
  updatedAt: time('updated_at').notNull(),
}, (t) => [index('verification_identifier_idx').on(t.identifier)])

/** Job title, phone and email in a person's signature, for each brand. */
export const brandDetails = pgTable('brand_details', {
  userId: id('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  brand: varchar('brand', { length: 40 }).notNull(),
  jobTitle: varchar('job_title', { length: 100 }).notNull(),
  phone: varchar('phone', { length: 40 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.brand] })])

/** People who were removed. They stay out even when the whole email domain may sign in. */
export const removed = pgTable('removed', {
  email: varchar('email', { length: 255 }).primaryKey(),
  createdAt: time('created_at').notNull(),
})

/** One row, with id 1. */
export const settings = pgTable('settings', {
  id: integer('id').primaryKey(),
  toolsOff: text('tools_off').notNull(),
  domainSignIn: boolean('domain_sign_in').notNull().default(false),
  aiMonthlyLimit: integer('ai_monthly_limit').notNull(),
})

export const attempt = pgTable('attempt', {
  id: id().primaryKey(),
  key: varchar('key', { length: 64 }).notNull(),
  createdAt: time('created_at').notNull(),
}, (t) => [index('attempt_key_idx').on(t.key, t.createdAt)])

/** Who used AI, in which tool, when, and whether it worked. Never what they wrote or made. */
export const aiUse = pgTable('ai_use', {
  id: id().primaryKey(),
  userId: id('user_id').references(() => user.id, { onDelete: 'set null' }),
  tool: varchar('tool', { length: 40 }).notNull(),
  status: varchar('status', { length: 10 }).notNull(),
  createdAt: time('created_at').notNull(),
}, (t) => [index('ai_use_created_idx').on(t.createdAt)])
