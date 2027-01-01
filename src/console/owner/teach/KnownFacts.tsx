// Everything the agent knows now, with a way to take a line out.
import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { errorMessage } from '../../api/errors'
import type { Known } from '../../api/types'
import { Alert, ConfirmDialog, IconButton, useToast } from '../../components/ui'
import { Panel } from '../Panel'
import { useForget } from './teach-queries'
import { plainLine, sectionName } from './teach-text'

const inIndia = (n: number) => n.toLocaleString('en-IN')

export function KnownFacts({ known }: { known: Known }) {
  const toast = useToast()
  const forget = useForget()
  const [chosen, setChosen] = useState<string | null>(null)
  const empty = known.sections.length === 0
  return (
    <Panel
      title="What your agent knows"
      note={`${inIndia(known.chars)} of ${inIndia(known.max_chars)} characters used`}
    >
      {empty && <p className="text-text-muted">Nothing yet. Teach the first facts above.</p>}
      {known.sections.map((section) => (
        <section key={section.heading} aria-label={sectionName(section.heading)}>
          <h3 className="font-semibold">{sectionName(section.heading)}</h3>
          <ul className="flex flex-col divide-y divide-border">
            {section.lines.map((line, i) => (
              <li key={`${i}-${line}`} className="flex items-start justify-between gap-3 py-2">
                <span className="min-w-0 break-words">{plainLine(line)}</span>
                {section.can_remove && (
                  <IconButton
                    size="sm"
                    label={`Remove: ${plainLine(line)}`}
                    icon={<Trash2 aria-hidden="true" className="size-4" />}
                    onClick={() => setChosen(line)}
                  />
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <ConfirmDialog
        open={chosen !== null}
        onOpenChange={() => {
          setChosen(null)
          forget.reset()
        }}
        title="Remove this from what your agent knows?"
        description={plainLine(chosen ?? '')}
        confirmLabel="Remove"
        pending={forget.isPending}
        onConfirm={() => {
          if (chosen === null) return
          forget.mutate(chosen, {
            onSuccess: () => {
              setChosen(null)
              toast({ title: 'Removed' })
            },
          })
        }}
      >
        {forget.isError && <Alert tone="danger" title={errorMessage(forget.error)} />}
      </ConfirmDialog>
    </Panel>
  )
}
