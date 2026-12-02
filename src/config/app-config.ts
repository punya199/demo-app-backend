import 'dotenv/config'
import { CookieOptions } from 'express'
import Joi from 'joi'
import ms from 'ms'
import fs from 'fs'

export const ALLOW_LOG_LEVEL = ['debug', 'production'] as const

export const appConfig = {
  PORT: process.env.PORT || 3000,
  LOG_LEVEL: process.env.LOG_LEVEL as (typeof ALLOW_LOG_LEVEL)[number],
  IS_WORKER: process.env.IS_WORKER === 'true',
  APP_VERSION: process.env.APP_VERSION ?? '',

  ORIGIN_ALLOWED: process.env.ORIGIN_ALLOWED?.split(',') ?? [],

  JWT_SECRET: process.env.JWT_SECRET ?? '',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN as ms.StringValue,
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN as ms.StringValue,
  JWT_RENEW_REFRESH_TOKEN: process.env.JWT_RENEW_REFRESH_TOKEN === 'true',

  // 32-byte key, hex-encoded (64 hex chars), used to AES-256-GCM encrypt TOTP secrets at rest.
  TOTP_ENCRYPTION_KEY: process.env.TOTP_ENCRYPTION_KEY ?? '',

  COOKIE_HTTP_ONLY: process.env.COOKIE_HTTP_ONLY === 'true',
  COOKIE_SECURE: process.env.COOKIE_SECURE === 'true',
  COOKIE_SAME_SITE: process.env.COOKIE_SAME_SITE as CookieOptions['sameSite'],

  DATABASE_HOST: process.env.DATABASE_HOST,
  DATABASE_USER: process.env.DATABASE_USER,
  DATABASE_PASSWORD: process.env.DATABASE_PASSWORD,
  DATABASE_NAME: process.env.DATABASE_NAME,
  DATABASE_PORT: +(process.env.DATABASE_PORT || 5432),
  DATABASE_SSL: process.env.DATABASE_SSL === 'true' || false,

  AWS_ENDPOINT: process.env.AWS_ENDPOINT ?? '',
  AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID ?? '',
  AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY ?? '',
  AWS_BUCKET_NAME: process.env.AWS_BUCKET_NAME ?? '',
  AWS_REGION: process.env.AWS_REGION ?? '',

  ATTACHMENT_MAX_FILE_SIZE_MB: +(process.env.ATTACHMENT_MAX_FILE_SIZE_MB || 10),

  // Optional - paojiao-ledger falls back to its static Phase A snapshot when these aren't set.
  GOOGLE_SHEETS_SPREADSHEET_ID: process.env.GOOGLE_SHEETS_SPREADSHEET_ID ?? '',
  GOOGLE_SHEETS_CLIENT_EMAIL: process.env.GOOGLE_SHEETS_CLIENT_EMAIL ?? '',
  GOOGLE_SHEETS_PRIVATE_KEY: fs.readFileSync('private/secret/google_sheets.key', 'utf8'),

  // Optional - Google sign-in is disabled (503) while GOOGLE_CLIENT_ID is empty.
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ?? '',

  // Google-only cutover switches (see docs/superpowers/plans/2026-12-02-google-only-phase2.md).
  // false = POST /auth/login answers 403; only POST /auth/login/admin (SUPER_ADMIN) still works.
  AUTH_PASSWORD_ENABLED: process.env.AUTH_PASSWORD_ENABLED?.toLowerCase() !== 'false',
  // true = the first Google sign-in of an unknown account creates a USER. Open signup: any
  // verified Google account can get in, so keep it off until you accept that.
  GOOGLE_AUTO_CREATE_USERS: process.env.GOOGLE_AUTO_CREATE_USERS?.toLowerCase() === 'true',

  // Number of reverse proxies in front of the app (0 = none). Needed so req.ip is the real client.
  TRUST_PROXY_HOPS: Number(process.env.TRUST_PROXY_HOPS ?? 0),
}

type IConfigKey = keyof typeof appConfig
type IJoiObject = { [p in IConfigKey]: Joi.Schema<unknown> }

const joiObject: IJoiObject = {
  PORT: Joi.number().default(3000).description('Port'),
  LOG_LEVEL: Joi.string()
    .valid(...ALLOW_LOG_LEVEL)
    .description('Log level'),

  APP_VERSION: Joi.string().allow(null, '').optional().description('App version'),
  IS_WORKER: Joi.optional().description('Is worker'),

  ORIGIN_ALLOWED: Joi.string().required().description('Allow origin'),

  JWT_SECRET: Joi.string().required().description('JWT secret'),
  JWT_EXPIRES_IN: Joi.string().required().description('JWT expires in'),
  JWT_REFRESH_EXPIRES_IN: Joi.string().required(),
  JWT_RENEW_REFRESH_TOKEN: Joi.boolean().required(),

  TOTP_ENCRYPTION_KEY: Joi.string()
    .length(64)
    .hex()
    .required()
    .description('32-byte hex key for encrypting TOTP secrets at rest'),

  DATABASE_HOST: Joi.string().required().description('Database host'),
  DATABASE_USER: Joi.string().required().description('Database user'),
  DATABASE_PASSWORD: Joi.string().required().description('Database password'),
  DATABASE_NAME: Joi.string().required().description('Database name'),
  DATABASE_PORT: Joi.number().default(5432).description('Database port'),
  DATABASE_SSL: Joi.boolean().default(false).description('Use SSL for database connection'),

  AWS_ENDPOINT: Joi.string().required().description('AWS endpoint'),
  AWS_ACCESS_KEY_ID: Joi.string().required().description('AWS access key ID'),
  AWS_SECRET_ACCESS_KEY: Joi.string().required().description('AWS secret access key'),
  AWS_BUCKET_NAME: Joi.string().required().description('AWS bucket name'),
  AWS_REGION: Joi.string().required().description('AWS region'),

  ATTACHMENT_MAX_FILE_SIZE_MB: Joi.number()
    .positive()
    .default(10)
    .description('Max attachment upload size in MB'),

  COOKIE_HTTP_ONLY: Joi.boolean().required().default(true).description('Cookie http only'),
  COOKIE_SECURE: Joi.boolean().required().default(true).description('Cookie secure'),
  COOKIE_SAME_SITE: Joi.string()
    .valid('lax', 'strict', 'none')
    .required()
    .description('Cookie same site'),

  GOOGLE_SHEETS_SPREADSHEET_ID: Joi.string()
    .allow('')
    .optional()
    .description('Spreadsheet ID for the paojiao-ledger Google Sheet (Phase B)'),
  GOOGLE_SHEETS_CLIENT_EMAIL: Joi.string()
    .allow('')
    .optional()
    .description('Service account email for the paojiao-ledger Google Sheet (Phase B)'),
  GOOGLE_SHEETS_PRIVATE_KEY: Joi.string()
    .allow('')
    .optional()
    .description('Service account private key for the paojiao-ledger Google Sheet (Phase B)'),

  TRUST_PROXY_HOPS: Joi.number()
    .integer()
    .min(0)
    .optional()
    .description('Reverse proxies in front'),
  GOOGLE_CLIENT_ID: Joi.string().allow('').optional().description('Google OAuth web client id'),
  AUTH_PASSWORD_ENABLED: Joi.boolean().default(true).description('Allow password login'),
  GOOGLE_AUTO_CREATE_USERS: Joi.boolean()
    .default(false)
    .description('Create a user on first Google sign-in'),
}

export const validationSchema = Joi.object<IJoiObject>(joiObject)

export default appConfig
