// Routes under /admin. Login and setup are public; everything else needs a staff session.
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { LoginPage } from '../features/auth/LoginPage'
import { AppShell } from './AppShell'
import { RequirePermission, RequireSession } from './guards'
import { Blank, NotFoundPage, PlaceholderPage } from './PlaceholderPage'

export const BASENAME = '/admin'

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  {
    path: '/forgot',
    HydrateFallback: Blank,
    lazy: async () => ({
      Component: (await import('../features/auth/ForgotPasswordPage')).ForgotPasswordPage,
    }),
  },
  {
    path: '/reset',
    HydrateFallback: Blank,
    lazy: async () => ({
      Component: (await import('../features/auth/ResetPasswordPage')).ResetPasswordPage,
    }),
  },
  // Loaded on demand: the QR code library is only needed here.
  {
    path: '/setup',
    HydrateFallback: Blank,
    lazy: async () => ({ Component: (await import('../features/auth/SetupPage')).SetupPage }),
  },
  {
    path: '/',
    HydrateFallback: Blank,
    element: <RequireSession>{(me) => <AppShell me={me} />}</RequireSession>,
    children: [
      // Every staff role can read businesses: the onboarding work starts there.
      { index: true, element: <Navigate to="/businesses" replace /> },
      {
        element: <RequirePermission permission="admin:audit:read" what="the audit log" />,
        children: [
          {
            path: 'audit',
            lazy: async () => ({
              Component: (await import('../features/audit/AuditPage')).AuditPage,
            }),
          },
        ],
      },
      {
        element: <RequirePermission permission="admin:business:read" what="businesses" />,
        children: [
          {
            path: 'businesses',
            lazy: async () => ({
              Component: (await import('../features/businesses/BusinessesPage')).BusinessesPage,
            }),
          },
          {
            element: (
              <RequirePermission permission="admin:business:write" what="creating businesses" />
            ),
            children: [
              {
                path: 'businesses/new',
                lazy: async () => ({
                  Component: (await import('../features/businesses/NewBusinessPage'))
                    .NewBusinessPage,
                }),
              },
            ],
          },
          {
            path: 'businesses/:businessId',
            lazy: async () => ({
              Component: (await import('../features/businesses/BusinessLayout')).BusinessLayout,
            }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('../features/businesses/OverviewSection'))
                    .OverviewSection,
                }),
              },
              {
                path: 'profile',
                lazy: async () => ({
                  Component: (await import('../features/businesses/ProfileSection')).ProfileSection,
                }),
              },
              {
                path: 'agent',
                lazy: async () => ({
                  Component: (await import('../features/businesses/AgentSection')).AgentSection,
                }),
              },
              {
                path: 'knowledge',
                lazy: async () => ({
                  Component: (await import('../features/businesses/KnowledgeSection'))
                    .KnowledgeSection,
                }),
              },
              {
                path: 'test',
                lazy: async () => ({
                  Component: (await import('../features/businesses/TestAgentSection'))
                    .TestAgentSection,
                }),
              },
              {
                path: 'telephony',
                lazy: async () => ({
                  Component: (await import('../features/businesses/TelephonySection'))
                    .TelephonySection,
                }),
              },
              {
                path: 'rate-plan',
                lazy: async () => ({
                  Component: (await import('../features/businesses/RatePlanSection'))
                    .RatePlanSection,
                }),
              },
              {
                path: 'owner',
                lazy: async () => ({
                  Component: (await import('../features/businesses/OwnerSection')).OwnerSection,
                }),
              },
              {
                path: 'billing',
                lazy: async () => ({
                  Component: (await import('../features/businesses/BillingSection')).BillingSection,
                }),
              },
              {
                path: 'audit',
                lazy: async () => ({
                  Component: (await import('../features/businesses/AuditSection')).AuditSection,
                }),
              },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
          {
            path: 'billing',
            lazy: async () => ({
              Component: (await import('../features/billing/BillingPage')).BillingPage,
            }),
          },
        ],
      },
      {
        element: <RequirePermission permission="admin:calls:read" what="calls" />,
        children: [
          {
            path: 'calls',
            element: (
              <PlaceholderPage
                title="Calls"
                description="Calls across all businesses appear here once businesses are onboarded."
              />
            ),
          },
        ],
      },
      {
        element: <RequirePermission permission="admin:system:flags" what="system settings" />,
        children: [
          {
            path: 'system',
            lazy: async () => ({
              Component: (await import('../features/system/SystemPage')).SystemPage,
            }),
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export function createAppRouter() {
  return createBrowserRouter(routes, { basename: BASENAME })
}
