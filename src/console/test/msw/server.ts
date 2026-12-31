// Fake backend for tests (MSW). Default handlers answer the happy path; a test overrides
// one with server.use(...) to force an error or empty state.
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { ErrorCode } from '../../api/errors'
import {
  agentOptions,
  auditPage,
  billingSummary,
  businessPage,
  callerId,
  draftBusiness,
  pendingLogin,
  readiness,
  staffMe,
  standardPlan,
} from './fixtures'

/** Absolute, because Node's fetch needs one; matches window.location in jsdom. */
export const apiUrl = (path: string): string => `${window.location.origin}/api/v1${path}`

export function apiError(
  status: number,
  code: ErrorCode,
  message: string,
  details: Record<string, unknown> = {},
  headers: Record<string, string> = {},
): HttpResponse<{ error: { code: string; message: string; details: object; request_id: string } }> {
  return HttpResponse.json(
    { error: { code, message, details, request_id: 'req-test-0001' } },
    { status, headers },
  )
}

export const defaultHandlers = [
  // What the owner's Overview reads besides the call in progress.
  http.get(apiUrl('/calls'), () => HttpResponse.json({ items: [], next_cursor: null })),
  http.get(apiUrl('/billing/summary'), () => HttpResponse.json(billingSummary)),
  http.get(apiUrl('/billing/recharges'), () => HttpResponse.json({ items: [], available: true })),
  http.get(apiUrl('/me'), () => HttpResponse.json(staffMe)),
  http.post(apiUrl('/auth/password/login'), () => HttpResponse.json(pendingLogin)),
  http.post(apiUrl('/auth/second-factor/verify'), () => HttpResponse.json(staffMe)),
  http.post(apiUrl('/auth/logout'), () => new HttpResponse(null, { status: 204 })),
  http.get(apiUrl('/admin/audit'), () => HttpResponse.json(auditPage)),
  http.get(apiUrl('/admin/businesses'), () => HttpResponse.json(businessPage)),
  http.get(apiUrl('/admin/businesses/:id'), () => HttpResponse.json(draftBusiness)),
  http.get(apiUrl('/admin/businesses/:id/readiness'), () =>
    HttpResponse.json(readiness('agent_published', 'knowledge_published')),
  ),
  http.get(apiUrl('/admin/businesses/:id/owner'), () => HttpResponse.json({ owner: null })),
  http.get(apiUrl('/admin/businesses/:id/rate-plan'), () =>
    HttpResponse.json({ current: null, history: [] }),
  ),
  http.get(apiUrl('/admin/caller-ids'), () => HttpResponse.json({ items: [callerId] })),
  http.get(apiUrl('/admin/system/calling'), () =>
    HttpResponse.json({ enabled: true, live_calls: 0, updated_at: null, updated_by: null }),
  ),
  http.get(apiUrl('/admin/system/call-queue'), () =>
    HttpResponse.json({ enabled: false, waiting_calls: 0, updated_at: null, updated_by: null }),
  ),
  http.get(apiUrl('/admin/system/test-hours'), () =>
    HttpResponse.json({
      enabled: false,
      start: '00:00',
      end: '23:59',
      phones: [],
      updated_at: null,
      updated_by: null,
    }),
  ),
  http.get(apiUrl('/admin/rate-plans'), () => HttpResponse.json({ items: [standardPlan] })),
  http.get(apiUrl('/admin/businesses/:id/prices'), () =>
    HttpResponse.json({
      rate_paise_per_minute: 1000,
      pulse_seconds: 60,
      source: 'plan',
      items: [],
    }),
  ),
  http.get(apiUrl('/admin/provider-costs'), () => HttpResponse.json({ items: [] })),
  http.get(apiUrl('/admin/profit'), () =>
    HttpResponse.json({
      month: '2026-12',
      items: [],
      total_income_paise: 0,
      total_cost_paise: 0,
      total_left_paise: 0,
    }),
  ),
  http.get(apiUrl('/admin/agent-options'), () => HttpResponse.json(agentOptions)),
  // No website import yet (the API answers 404 for a business that never had one).
  http.get(apiUrl('/admin/businesses/:id/knowledge/imports/latest'), () =>
    apiError(404, 'NOT_FOUND', 'This business has no website import.'),
  ),
  // Owner app: no call going on or waiting.
  http.get(apiUrl('/calls/active'), () => HttpResponse.json({ call: null })),
  http.get(apiUrl('/call-requests'), () => HttpResponse.json({ items: [] })),
  http.get(apiUrl('/calls'), () => HttpResponse.json({ items: [], next_cursor: null })),
]

export const server = setupServer(...defaultHandlers)
