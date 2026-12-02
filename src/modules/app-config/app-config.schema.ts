import { z } from 'zod'

// To add a setting: add a field here (with .meta title/description) and a default below.
// Secrets must NOT live here - this object is editable from the UI.
const fields = {
  AUTH_PASSWORD_ENABLED: z.boolean().meta({
    title: 'Password login',
    description:
      'Allow POST /auth/login. When off, only Google sign-in and the super-admin break-glass login work.',
    confirmWhen: false,
    confirmMessage:
      'Turning off password login means users can only sign in with Google. Continue?',
  }),
  GOOGLE_AUTO_CREATE_USERS: z.boolean().meta({
    title: 'Google auto-create users',
    description:
      'The first Google sign-in of an unknown account creates a USER. Open signup: any verified Google account can get in.',
    confirmWhen: true,
    confirmMessage:
      'This opens signup to ANY verified Google account. Are you sure you want to turn it on?',
  }),
}

export const appConfigDefaults = {
  AUTH_PASSWORD_ENABLED: true,
  GOOGLE_AUTO_CREATE_USERS: false,
}

export const appConfigSchema = z.object(fields)
// Partial WITHOUT defaults: a missing key must stay "not changed", never reset to default.
export const appConfigPatchSchema = z.strictObject(fields).partial()

export type AppConfig = z.infer<typeof appConfigSchema>

export function appConfigJsonSchema() {
  const schema = z.toJSONSchema(appConfigSchema) as {
    properties: Record<string, Record<string, unknown>>
  }
  for (const [key, value] of Object.entries(appConfigDefaults)) {
    schema.properties[key].default = value
  }
  return schema
}
