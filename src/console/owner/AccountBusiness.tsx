import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client.ts'
import { errorMessage } from '../api/errors.ts'
import type { Me } from '../api/types.ts'
import { Alert, Button, Field, Select, useToast } from '../components/ui/index.ts'
import { sessionKeys } from '../features/session/session.ts'
import { NoBusiness } from './NoBusiness.tsx'
import { activeBusiness } from './owner-session.ts'
import { Section, Details } from './AccountSection.tsx'

export function BusinessSection({ me }: { readonly me: Me }) {
  const business = activeBusiness(me)
  return (
    <Section title="Business">
      {business ? (
        <Details
          rows={[
            ['Name', business.display_name],
            [
              'Code',
              <span key="code" className="font-mono text-sm">
                {business.code}
              </span>,
            ],
          ]}
        />
      ) : (
        <NoBusiness />
      )}
      {me.businesses.length > 1 && <SwitchBusiness me={me} />}
    </Section>
  )
}

function SwitchBusiness({ me }: { readonly me: Me }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [chosen, setChosen] = useState(me.active_business_id ?? me.businesses[0]?.id ?? '')
  const change = useMutation({
    mutationFn: (businessId: string) => api.put('/me/business', { business_id: businessId }, {}),
    onSuccess: (updated) => {
      api.setSession(updated)
      queryClient.setQueryData(sessionKeys.me, updated)
      // Everything else on screen belonged to the previous business.
      void queryClient.invalidateQueries({
        predicate: (q) => q.queryKey[0] !== sessionKeys.me[0],
      })
      toast({ title: `Now working on ${activeBusiness(updated)?.display_name ?? 'it'}` })
    },
  })
  return (
    <form
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      onSubmit={(event) => {
        event.preventDefault()
        if (!chosen) return
        change.mutate(chosen)
      }}
    >
      <div className="sm:flex-1">
        <Field label="Work on">
          {(control) => (
            <Select {...control} value={chosen} onChange={(e) => setChosen(e.target.value)}>
              {me.businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.display_name}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <Button type="submit" loading={change.isPending} disabled={chosen === me.active_business_id}>
        Switch business
      </Button>
      {change.isError && <Alert tone="danger" title={errorMessage(change.error)} />}
    </form>
  )
}
