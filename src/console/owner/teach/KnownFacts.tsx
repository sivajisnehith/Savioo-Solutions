// What the agent knows now, by topic, with a way to take a fact out.
import { useState } from 'react'
import { ChevronDown, Trash2 } from 'lucide-react'
import { errorMessage } from '../../api/errors'
import type { Known } from '../../api/types'
import { Alert, ConfirmDialog, IconButton, useToast } from '../../components/ui'
import { Panel } from '../Panel'
import { knownTopics, type Topic } from './known-topics'
import { useForget } from './teach-queries'
import { plainLine } from './teach-text'

// Few topics are shown open; with more, the titles alone fit on the screen.
const OPEN_UP_TO = 4
const NEARLY_FULL = 0.8

const inIndia = (n: number) => n.toLocaleString('en-IN')

export function KnownFacts({ known }: { known: Known }) {
  const [chosen, setChosen] = useState<string | null>(null)
  const topics = knownTopics(known.sections)
  const nearlyFull = known.chars >= known.max_chars * NEARLY_FULL
  return (
    <Panel
      title="What your agent knows"
      note={
        nearlyFull
          ? `Nearly full: ${inIndia(known.chars)} of ${inIndia(known.max_chars)} characters used`
          : undefined
      }
    >
      {topics.length === 0 && (
        <p className="text-text-muted">Nothing yet. Teach the first facts.</p>
      )}
      <div className="-mx-2 flex flex-col divide-y divide-border px-2 xl:max-h-[calc(100dvh-14rem)] xl:overflow-y-auto">
        {topics.map((topic) => (
          <TopicFacts
            key={topic.key}
            topic={topic}
            startsOpen={topics.length <= OPEN_UP_TO}
            onRemove={setChosen}
          />
        ))}
      </div>
      <RemoveFact line={chosen} onClose={() => setChosen(null)} />
    </Panel>
  )
}

type TopicFactsProps = {
  readonly topic: Topic
  readonly startsOpen: boolean
  readonly onRemove: (line: string) => void
}

function TopicFacts({ topic, startsOpen, onRemove }: TopicFactsProps) {
  const [open, setOpen] = useState(startsOpen)
  return (
    <details className="group" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-2 font-medium [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 text-sm break-words uppercase">{topic.title}</span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-text-muted group-open:rotate-180"
        />
      </summary>
      <ul className="flex flex-col gap-1 pb-3">
        {topic.lines.map((line, i) => (
          <li key={`${i}-${line}`} className="flex items-start justify-between gap-2">
            <span className="min-w-0 py-1 text-sm break-words">{plainLine(line)}</span>
            {topic.canRemove && (
              <IconButton
                size="sm"
                label={`Remove: ${plainLine(line)}`}
                icon={<Trash2 aria-hidden="true" className="size-4" />}
                onClick={() => onRemove(line)}
              />
            )}
          </li>
        ))}
      </ul>
    </details>
  )
}

function RemoveFact({ line, onClose }: { line: string | null; onClose: () => void }) {
  const toast = useToast()
  const forget = useForget()
  return (
    <ConfirmDialog
      open={line !== null}
      onOpenChange={() => {
        onClose()
        forget.reset()
      }}
      title="Remove this from what your agent knows?"
      description={plainLine(line ?? '')}
      confirmLabel="Remove"
      pending={forget.isPending}
      onConfirm={() => {
        if (line === null) return
        forget.mutate(line, {
          onSuccess: () => {
            onClose()
            toast({ title: 'Removed' })
          },
        })
      }}
    >
      {forget.isError && <Alert tone="danger" title={errorMessage(forget.error)} />}
    </ConfirmDialog>
  )
}
