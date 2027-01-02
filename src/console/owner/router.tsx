// Routes of the business owners' app at /app (Phase 3 plan E5): the same build as the
// staff console at /admin, picked by the address the page was opened at.
import type { RouteObject } from 'react-router'
import { createBrowserRouter } from 'react-router'
import { Blank } from '../app/PlaceholderPage'
import { OwnerLoginPage } from './OwnerLoginPage'
import { RequireOwner } from './RequireOwner'

import { OWNER_BASENAME } from '../lib/app-kind'

export const ownerRoutes: RouteObject[] = [
  { path: '/login', element: <OwnerLoginPage /> },
  {
    path: '/forgot',
    HydrateFallback: Blank,
    lazy: async () => ({
      Component: (await import('./ForgotPasswordPage')).ForgotPasswordPage,
    }),
  },
  {
    path: '/setup',
    HydrateFallback: Blank,
    lazy: async () => ({ Component: (await import('./OwnerSetupPage')).OwnerSetupPage }),
  },
  {
    path: '/',
    HydrateFallback: Blank,
    lazy: async () => {
      const { OwnerShell } = await import('./OwnerShell')
      return {
        Component: () => <RequireOwner>{(me) => <OwnerShell me={me} />}</RequireOwner>,
      }
    },
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import('./OverviewPage')).OverviewPage }),
      },
      {
        path: 'history',
        lazy: async () => ({ Component: (await import('./HistoryPage')).HistoryPage }),
      },
      {
        path: 'history/:callId',
        lazy: async () => ({ Component: (await import('./CallDetailPage')).CallDetailPage }),
      },
      {
        path: 'lists',
        lazy: async () => ({ Component: (await import('./lists/ListsPage')).ListsPage }),
      },
      {
        path: 'lists/new',
        lazy: async () => ({ Component: (await import('./lists/NewListPage')).NewListPage }),
      },
      {
        path: 'lists/calling/:campaignId',
        lazy: async () => ({ Component: (await import('./lists/CampaignPage')).CampaignPage }),
      },
      {
        path: 'lists/:listId',
        lazy: async () => ({ Component: (await import('./lists/ListPage')).ListPage }),
      },
      {
        path: 'teach',
        lazy: async () => ({ Component: (await import('./teach/TeachPage')).TeachPage }),
      },
      {
        path: 'voice',
        lazy: async () => ({ Component: (await import('./voice/VoicePage')).VoicePage }),
      },
      {
        path: 'usage',
        lazy: async () => ({ Component: (await import('./UsagePage')).UsagePage }),
      },
      {
        path: 'account',
        lazy: async () => ({ Component: (await import('./AccountPage')).AccountPage }),
      },
    ],
  },
  {
    path: '*',
    HydrateFallback: Blank,
    lazy: async () => ({ Component: (await import('./OwnerNotFound')).OwnerNotFound }),
  },
]

export function createOwnerRouter() {
  return createBrowserRouter(ownerRoutes, { basename: OWNER_BASENAME })
}

/** True when the page was opened under /app (the owner app), not /admin. */
