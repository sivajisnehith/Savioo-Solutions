import { fileURLToPath } from 'node:url'

/** Written by the disposable backend (backend/tests/e2e_server.py): email + setup link. */
export const STAFF_FILE = fileURLToPath(new URL('./.run/staff.json', import.meta.url))
