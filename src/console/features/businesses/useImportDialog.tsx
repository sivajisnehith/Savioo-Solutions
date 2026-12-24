import { useState } from 'react'
import type { KnowledgeSummary, LlmModel } from '../../api/types.ts'
import { Dialog } from '../../components/ui/index.ts'
import { ImportDialog } from './ImportDialog.tsx'

type Props = {
  readonly businessId: string
  readonly draft: KnowledgeSummary | undefined
  readonly models: readonly LlmModel[]
  readonly onOpenVersion: (versionId: string) => void
  readonly onLoadText: (text: string) => void
}

/** Opens the import dialog, from the header button or a notice about the last import. */
export function useImportDialog(props: Props) {
  const [open, setOpen] = useState(false)
  const [jobId, setJobId] = useState<string>()
  const show = (id: string | undefined) => {
    setJobId(id)
    setOpen(true)
  }
  const dialog = (
    <Dialog open={open} onOpenChange={setOpen}>
      {open && (
        <ImportDialog
          businessId={props.businessId}
          jobId={jobId}
          draft={props.draft}
          models={props.models}
          onOpenVersion={(id) => {
            setOpen(false)
            props.onOpenVersion(id)
          }}
          onLoadText={(text) => {
            setOpen(false)
            props.onLoadText(text)
          }}
        />
      )}
    </Dialog>
  )
  return { dialog, startNew: () => show(undefined), showJob: show }
}
