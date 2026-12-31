// Example API data for tests, typed by the generated contract so it cannot drift.
import type {
  BillingSummary,
  AgentOptions,
  AgentProfile,
  AuditPage,
  Business,
  BusinessListItem,
  BusinessPage,
  CallerId,
  Knowledge,
  KnowledgeOptions,
  Me,
  OwnerAccount,
  Owner,
  PendingLogin,
  RatePlan,
  Readiness,
} from '../../api/types'

export const CSRF_TOKEN = 'csrf-token-example-0000000000000000000000'

export const staffMe: Me = {
  user: {
    id: '0b9c2f4e-8d61-4a51-9a7e-3f0d2c1b5a60',
    display_name: 'Example Admin',
    email: 'admin@example.test',
    user_type: 'staff',
    staff_role: 'platform_admin',
  },
  csrf_token: CSRF_TOKEN,
  auth_methods: ['password', 'totp'],
  permissions: ['admin:audit:read', 'admin:business:read'],
  session_expires_at: '2026-12-09T20:00:00Z',
  businesses: [],
  active_business_id: null,
}

export const pendingLogin: PendingLogin = {
  second_factor_required: true,
  pending_id: '5f1d8a7c-2e3b-4c9d-8f6a-1b2c3d4e5f60',
  expires_at: '2026-12-09T12:05:00Z',
}

export const auditPage: AuditPage = {
  items: [
    {
      id: 2,
      created_at: '2026-12-09T12:01:00Z',
      actor: { type: 'staff', user_id: staffMe.user.id, display_name: 'Example Admin' },
      business_id: null,
      action: 'auth.login',
      entity: { type: 'staff_user', id: staffMe.user.id },
      before: null,
      after: null,
      ip: '203.0.113.7',
      request_id: 'req-example-0002',
    },
  ],
  next_cursor: null,
}

export const business: BusinessListItem = {
  id: '3f6c1e2a-9b4d-4c8e-a1f2-5d6e7f809a1b',
  code: 'BIZ-7K3QF9',
  status: 'draft',
  status_reason: null,
  display_name: 'Example Kirana',
  legal_name: null,
  category: null,
  website_url: null,
  timezone: 'Asia/Kolkata',
  calling_window_start: '10:00',
  calling_window_end: '19:00',
  default_caller_id: null,
  calling_enabled: true,
  campaigns_enabled: false,
  daily_call_cap: 30,
  max_call_seconds: 300,
  monthly_spend_cap_paise: null,
  created_at: '2026-12-09T06:30:00Z',
  updated_at: '2026-12-09T06:30:00Z',
  approved_at: null,
  owner_name: null,
}

export const businessPage: BusinessPage = {
  items: [
    {
      ...business,
      status: 'active',
      owner_name: 'Example Owner',
      approved_at: '2026-12-10T05:00:00Z',
    },
  ],
  next_cursor: null,
}

const { owner_name: _ownerName, ...businessFields } = business
void _ownerName
export const draftBusiness: Business = businessFields

export const callerId: CallerId = {
  id: '7c1e2d3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f',
  phone_e164: '+918044554758',
  label: 'ExoPhone',
  is_active: true,
}

export const standardPlan: RatePlan = {
  id: '5e1b7c4a-2f0d-4a51-9d0e-3b8f6a2c9e10',
  name: 'Standard',
  rate_paise_per_minute: 1000,
  pulse_seconds: 60,
  currency: 'INR',
  is_active: true,
}

export const owner: Owner = {
  user_id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
  display_name: 'Ravi Kumar',
  phone_e164: '+919876543210',
  email: null,
  status: 'invited',
  business_count: 1,
  password_set: false,
  google_linked: false,
  pending_link_expires_at: null,
}

const CHECK_KEYS = [
  'profile_complete',
  'caller_id_assigned',
  'agent_published',
  'knowledge_published',
  'rate_plan_assigned',
  'owner_present',
]

/** Readiness with the given checks failing (with a hint each). */
export function readiness(...failing: string[]): Readiness {
  return {
    ready: failing.length === 0,
    checks: CHECK_KEYS.map((key) => ({
      key,
      ok: !failing.includes(key),
      hint: failing.includes(key) ? `Hint for ${key}.` : null,
    })),
  }
}

export const agentOptions: AgentOptions = {
  voices: [
    { tts_model: 'bulbul:v3', tts_speaker: 'shubh' },
    { tts_model: 'bulbul:v3', tts_speaker: 'priya' },
  ],
  llm_models: ['apac.amazon.nova-pro-v1:0', 'openai.gpt-oss-120b-1:0'],
  llm_model_options: [
    {
      id: 'apac.amazon.nova-pro-v1:0',
      label: 'Amazon Nova Pro',
      price: { input_usd_per_million: '0.94', output_usd_per_million: '3.76', as_of: '2026-12-22' },
    },
    {
      id: 'openai.gpt-oss-120b-1:0',
      label: 'OpenAI GPT-oss 120B',
      price: { input_usd_per_million: '0.18', output_usd_per_million: '0.71', as_of: '2026-12-22' },
    },
  ],
  languages: ['hi-IN', 'te-IN', 'en-IN'],
  language_policies: ['match_customer', 'business_instructions'],
  placeholders: ['agent_name', 'business_name', 'customer_name'],
  limits: {
    agent_name: 60,
    greeting_template: 300,
    closing_text: 200,
    system_instructions: 4000,
    max_turns_min: 4,
    max_turns_max: 60,
  },
}

export const publishedAgent: AgentProfile = {
  id: '11111111-2222-4333-8444-555555555555',
  business_id: business.id,
  version_no: 1,
  status: 'published',
  agent_name: 'Priya',
  greeting_template: 'Namaste {customer_name}, this is {agent_name} from {business_name}.',
  closing_text: 'Thank you, goodbye.',
  system_instructions: 'Be brief and polite.',
  default_language: 'hi-IN',
  language_policy: 'match_customer',
  tts_model: 'bulbul:v3',
  tts_speaker: 'shubh',
  llm_model_id: 'apac.amazon.nova-pro-v1:0',
  max_turns: 20,
  call_type: 'enquiry',
  created_at: '2026-12-09T06:40:00Z',
  created_by: staffMe.user.id,
  updated_at: '2026-12-09T06:45:00Z',
  published_at: '2026-12-09T06:45:00Z',
  published_by: staffMe.user.id,
}

const HEADINGS = ['ABOUT THE BUSINESS', 'PRODUCTS AND SERVICES', 'TIMINGS']

export const knowledgeOptions: KnowledgeOptions = {
  headings: HEADINGS,
  template: HEADINGS.join('\n\n\n') + '\n',
  publish_max_chars: 24000,
  warn_from_chars: 21600,
  draft_max_chars: 60000,
}

export const publishedBrief: Knowledge = {
  id: '22222222-3333-4444-8555-666666666666',
  business_id: business.id,
  version_no: 1,
  status: 'published',
  origin: 'manual',
  content_text: 'ABOUT THE BUSINESS\nA kirana in Indiranagar.\n\nTIMINGS\n9 to 9.',
  content_chars: 54,
  created_at: '2026-12-09T06:40:00Z',
  created_by: staffMe.user.id,
  updated_at: '2026-12-09T06:45:00Z',
  published_at: '2026-12-09T06:45:00Z',
  published_by: staffMe.user.id,
}

export const ownerMe: Me = {
  user: {
    id: '7d4e1a2b-3c5d-4e6f-8a9b-0c1d2e3f4a5b',
    display_name: 'Ravi Kumar',
    email: 'ravi@example.test',
    user_type: 'owner',
    staff_role: null,
  },
  csrf_token: CSRF_TOKEN,
  auth_methods: ['password'],
  permissions: [],
  session_expires_at: '2027-01-08T12:00:00Z',
  businesses: [
    {
      id: '2f6c8e1a-4b3d-4c5e-9f7a-8b9c0d1e2f3a',
      code: 'BIZ-K7Q2MX',
      display_name: 'Demo Kirana',
      status: 'active',
    },
  ],
  active_business_id: '2f6c8e1a-4b3d-4c5e-9f7a-8b9c0d1e2f3a',
}

export const ownerAccount: OwnerAccount = {
  display_name: 'Ravi Kumar',
  email: 'ravi@example.test',
  phone_e164: '+919876543210',
  password_set: true,
  google_linked: false,
}

export const billingSummary: BillingSummary = {
  month: '2026-12',
  timezone: 'Asia/Kolkata',
  starts_at: '2026-11-30T18:30:00Z',
  ends_at: '2026-12-31T18:30:00Z',
  calls_charged: 2,
  billable_seconds: 290,
  charged_paise: 6000,
  adjustments_paise: 0,
  recharged_paise: 50_000,
  spent_paise: 6000,
  balance_paise: 44_000,
  spend_cap_paise: null,
  rate_plan: standardPlan,
}
