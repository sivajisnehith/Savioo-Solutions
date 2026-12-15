// Emails the disposable backend "sent" (backend/tests/e2e_server.py FileMailer).
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const MAIL_FILE = fileURLToPath(new URL('./.run/mail.jsonl', import.meta.url))

export type SentMail = { to: string; subject: string; text: string }

export function sentMail(): SentMail[] {
  if (!existsSync(MAIL_FILE)) return []
  return readFileSync(MAIL_FILE, 'utf-8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as SentMail)
}

/** The setup link in an email, as a path on the local dev server. */
export function linkIn(mail: SentMail): string {
  const match = /https?:\/\/\S+\/app\/setup#token=\S+/.exec(mail.text)
  if (!match) throw new Error(`no setup link in: ${mail.text}`)
  const url = new URL(match[0])
  return url.pathname + url.hash
}

/** The staff reset link in an email, as a path on the local dev server. */
export function staffResetLinkIn(mail: SentMail): string {
  const match = /https?:\/\/\S+\/admin\/reset#token=\S+/.exec(mail.text)
  if (!match) throw new Error(`no reset link in: ${mail.text}`)
  const url = new URL(match[0])
  return url.pathname + url.hash
}
