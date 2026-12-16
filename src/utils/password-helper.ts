import { hash, verify } from '@node-rs/argon2'

// argon2id with the library defaults: 19 MiB memory, 2 iterations, 1 lane (the OWASP minimum).
// ponytail: defaults on purpose; pass memoryCost/timeCost to hash() here to raise the cost.
export const hashPassword = (plainPassword: string) => hash(plainPassword)

// A malformed or non-argon2 hash (e.g. an old bcrypt one) makes verify() throw: treat it as "no match".
export const comparePassword = async (plainPassword: string, hashedPassword: string) => {
  try {
    return await verify(hashedPassword, plainPassword)
  } catch {
    return false
  }
}

// Passwords hashed before the move to argon2. They can't be verified any more, so the owner needs a
// reset link; login checks this first so those attempts never count towards the 5-strike block.
export const isLegacyBcryptHash = (hashedPassword: string) => /^\$2[aby]\$/.test(hashedPassword)
