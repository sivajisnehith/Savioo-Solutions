export const AUDIT_PAGE_SIZE = 50

export const auditKeys = {
  list: (action: string | null, cursor: string | null) =>
    ['audit', 'list', { action, cursor }] as const,
}
