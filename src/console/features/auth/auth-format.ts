// Pure helpers for the login and setup pages.

export const TOTP_LENGTH = 6
export const RECOVERY_LENGTH = 11 // "abcde-fghjk"
export const PASSWORD_MIN = 10
export const PASSWORD_MAX = 256

export type CodeKind = 'totp' | 'recovery'

/** What to send: digits only for an authenticator code; lower case, no spaces for a
 * recovery code. People paste "123 456" or "ABCDE-FGHJK"; both work. */
export function normaliseCode(kind: CodeKind, raw: string): string {
  return kind === 'totp' ? raw.replace(/\D/g, '') : raw.replace(/\s/g, '').toLowerCase()
}

/** "asha@example.com" -> "a••••@example.com": confirms the account without showing it. */
export function maskEmail(email: string): string {
  const [local = '', domain = ''] = email.split('@')
  return domain ? `${local.slice(0, 1)}••••@${domain}` : email
}

/** The token from "#token=...", or null. */
export function readSetupToken(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, '')).get('token')
  return token && token.length <= 128 ? token : null
}

/** "JBSWY3DPEHPK3PXP" -> "JBSW Y3DP EHPK 3PXP", easier to type by hand. */
export function groupKey(secret: string): string {
  return secret.replace(/(.{4})(?=.)/g, '$1 ')
}
