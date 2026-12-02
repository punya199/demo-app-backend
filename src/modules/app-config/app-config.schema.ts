import { z } from 'zod'

// To add a setting: add a field here with .default(...) and .meta({ title, description }).
// Secrets must NOT live here - this object is editable from the UI.
const fields = {
  AUTH_PASSWORD_ENABLED: z.boolean().default(true).meta({
    title: 'Password login',
    description:
      'Allow POST /auth/login. When off, only Google sign-in and the super-admin break-glass login work.',
    confirmWhen: false,
    confirmMessage:
      'Turning off password login means users can only sign in with Google. Continue?',
  }),
  AUTH_GOOGLE_ENABLED: z.boolean().default(true).meta({
    title: 'Google sign-in',
    description:
      'Allow Google sign-in and linking a Google account. Unlinking and the link status stay available.',
    confirmWhen: false,
    confirmMessage: 'Turning off Google sign-in blocks every Google login and new link. Continue?',
  }),
  AUTH_LINE_ENABLED: z.boolean().default(false).meta({
    title: 'LINE sign-in',
    description:
      'Allow LINE sign-in and linking a LINE account. Unlinking and the link status stay available. Needs LINE_CHANNEL_ID and LINE_CHANNEL_SECRET.',
    confirmWhen: false,
    confirmMessage: 'Turning off LINE sign-in blocks every LINE login and new link. Continue?',
  }),
  LINE_AUTO_CREATE_USERS: z.boolean().default(false).meta({
    title: 'LINE auto-create users',
    description:
      'The first LINE sign-in of an unknown account creates a USER named after its (unverified) LINE email, if no user has that username. Open signup: any LINE account with an email can get in.',
    confirmWhen: true,
    confirmMessage:
      'This opens signup to ANY LINE account that has an email. Are you sure you want to turn it on?',
  }),
  GOOGLE_AUTO_CREATE_USERS: z.boolean().default(false).meta({
    title: 'Google auto-create users',
    description:
      'The first Google sign-in of an unknown account creates a USER. Open signup: any verified Google account can get in.',
    confirmWhen: true,
    confirmMessage:
      'This opens signup to ANY verified Google account. Are you sure you want to turn it on?',
  }),
}

export const appConfigSchema = z.object(fields)
export type AppConfig = z.infer<typeof appConfigSchema>

// Derived from the .default()s above, so there is one place to change a default.
export const appConfigDefaults: AppConfig = appConfigSchema.parse({})

// Built from each field WITHOUT its default: with defaults, .partial() would fill a missing key
// back in, so PATCH {} would reset every setting. Here a missing key stays "not changed".
export const appConfigPatchSchema = z.strictObject(
  Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.unwrap().optional()]))
) as unknown as z.ZodType<Partial<AppConfig>>

// JSON Schema for the UI form; each field carries title, description and default.
export const appConfigJsonSchema = () => z.toJSONSchema(appConfigSchema)
