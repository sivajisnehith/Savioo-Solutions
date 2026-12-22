import { type ReactNode, useState } from 'react'
import { useSearchParams } from 'react-router'
import { errorMessage, isApiError } from '../../api/errors.ts'
import { Alert, Button, EmptyState, ErrorState, Skeleton } from '../../components/ui/index.ts'
import { can } from '../../lib/permissions.ts'
import { useCurrentUser } from '../session/current-user.ts'
import { useBusinessContext } from './business-context.ts'
import { ImportNotice } from './ImportNotice.tsx'
import { useImportDialog } from './useImportDialog.tsx'
import { KnowledgeEditor } from './KnowledgeEditor.tsx'
import { useKnowledgeData } from './useKnowledgeData.ts'
import { useLoadFoundText } from './useLoadFoundText.ts'
import { VersionList } from './Versions.tsx'

function Frame({
  children,
  action,
}: {
  readonly children: ReactNode
  readonly action?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-md font-semibold">Knowledge</h2>
          <p className="text-text-muted">
            What the agent knows about the business: products, prices, offers, hours. Write it as it
            should be spoken. Calls use the published version.
          </p>
        </div>
        {action}
      </div>
      {children}
    </div>
  )
}

export function KnowledgeSection() {
  const { business } = useBusinessContext()
  const me = useCurrentUser()
  const [params, setParams] = useSearchParams()
  const data = useKnowledgeData(business.id, params.get('version'))
  const [writing, setWriting] = useState(false)
  const draft = data.items.find((v) => v.status === 'draft')
  const load = useLoadFoundText(business.id, data.items, draft)
  const imports = useImportDialog({
    businessId: business.id,
    draft,
    models: data.agentOptions.data?.llm_model_options ?? [],
    onOpenVersion: (id) => setParams({ version: id }),
    onLoadText: load.loadText,
  })
  const canWrite = can(me, 'admin:business:write')
  // The dialog stays mounted while the page under it reloads (the first draft appearing
  // shows the loading state for a moment).
  return (
    <>
      {imports.dialog}
      {body()}
    </>
  )

  function body() {
    if (data.error)
      return (
        <Frame>
          <ErrorState
            message={errorMessage(data.error)}
            requestId={isApiError(data.error) ? (data.error.requestId ?? undefined) : undefined}
            onRetry={data.refetch}
          />
        </Frame>
      )
    if (!data.ready || !data.options.data)
      return (
        <Frame>
          <Skeleton className="h-96 w-full max-w-form" />
        </Frame>
      )
    if (!data.selected && !canWrite)
      return (
        <Frame>
          <EmptyState title="No knowledge brief yet">
            Staff who can edit businesses write the first one here.
          </EmptyState>
        </Frame>
      )
    const choosing = !data.selected && !writing && !load.loaded
    return (
      <Frame
        action={
          canWrite && !choosing && <Button onClick={imports.startNew}>Import from website</Button>
        }
      >
        <ImportNotice latest={data.latest.data ?? null} onShow={imports.showJob} />
        {load.error !== null && (
          <Alert tone="danger" title="The found text was not loaded.">
            {errorMessage(load.error)}
          </Alert>
        )}
        {data.items.length > 0 && (
          <VersionList
            caption="Knowledge versions"
            versions={data.items}
            selectedId={data.selected?.id}
          />
        )}
        {choosing ? (
          <EmptyState
            title="No brief yet"
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="primary" onClick={imports.startNew}>
                  Import from website
                </Button>
                <Button onClick={() => setWriting(true)}>Write it myself</Button>
              </div>
            }
          >
            Read the business’s website for a first draft to check, or fill in the headings by hand.
          </EmptyState>
        ) : (
          <KnowledgeEditor
            key={`${data.selected?.id ?? 'new'}-${load.loaded?.nonce ?? 0}`}
            business={business}
            options={data.options.data}
            version={data.full.data}
            initialText={load.textFor(data.selected?.id)}
            published={data.items.find((v) => v.status === 'published')}
            draft={draft}
          />
        )}
      </Frame>
    )
  }
}
