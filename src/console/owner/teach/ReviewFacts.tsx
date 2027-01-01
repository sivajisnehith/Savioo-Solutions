// The facts read from what the owner sent, to correct before the agent uses them.
import { useState } from 'react'
import { errorMessage } from '../../api/errors'
import type { TaughtFact, Teaching } from '../../api/types'
import { Alert, Button, Field, Select, useToast } from '../../components/ui'
import { INPUT_CLASSES } from '../../components/ui/Input'
import { cx } from '../../lib/cx'
import { Panel } from '../Panel'
import { useApprove, useDiscard } from './teach-queries'
import { isRule, plainLine, sectionName, teachingName } from './teach-text'

const FACT_MAX = 500

type Props = { readonly teaching: Teaching; readonly headings: readonly string[] }
type Draft = TaughtFact & { readonly id: number }

const factCount = (n: number) => (n === 1 ? '1 fact' : `${n} facts`)

export function ReviewFacts({ teaching, headings }: Props) {
  const toast = useToast()
  const approve = useApprove(teaching.id)
  const discard = useDiscard(teaching.id)
  const [facts, setFacts] = useState<Draft[]>(() => teaching.facts.map((f, id) => ({ ...f, id })))
  const [tried, setTried] = useState(false)
  const busy = approve.isPending || discard.isPending

  function save() {
    setTried(true)
    if (facts.some((f) => !f.text.trim())) return
    approve.mutate(
      facts.map(({ heading, text, replaces }) => ({ heading, text, replaces })),
      { onSuccess: () => toast({ title: 'Your agent knows this from the next call' }) },
    )
  }

  return (
    <Panel title="Check these facts" note={teachingName(teaching)}>
      <ul className="flex flex-col divide-y divide-border">
        {facts.map((fact, i) => (
          <FactFields
            key={fact.id}
            number={i + 1}
            fact={fact}
            headings={headings}
            missing={tried && !fact.text.trim()}
            onChange={(next) =>
              setFacts(facts.map((f) => (f.id === fact.id ? { ...f, ...next } : f)))
            }
            onLeaveOut={() => setFacts(facts.filter((f) => f.id !== fact.id))}
          />
        ))}
      </ul>
      {teaching.sent_text && teaching.source !== 'text' && (
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer font-medium text-link sm:min-h-7">
            What we read
          </summary>
          <p className="mt-2 max-h-64 overflow-y-auto rounded-md bg-subtle p-3 break-words whitespace-pre-wrap">
            {teaching.sent_text}
          </p>
        </details>
      )}
      {approve.isError && <Alert tone="danger" title={errorMessage(approve.error)} />}
      {discard.isError && <Alert tone="danger" title={errorMessage(discard.error)} />}
      <div className="flex flex-wrap gap-2">
        {facts.length > 0 && (
          <Button variant="primary" loading={approve.isPending} disabled={busy} onClick={save}>
            Add {factCount(facts.length)}
          </Button>
        )}
        <Button loading={discard.isPending} disabled={busy} onClick={() => discard.mutate()}>
          Throw away
        </Button>
      </div>
    </Panel>
  )
}

type FactFieldsProps = {
  readonly number: number
  readonly fact: TaughtFact
  readonly headings: readonly string[]
  readonly missing: boolean
  readonly onChange: (change: Partial<TaughtFact>) => void
  readonly onLeaveOut: () => void
}

function FactFields({ number, fact, headings, missing, onChange, onLeaveOut }: FactFieldsProps) {
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0">
      <Field
        label={`Fact ${number}`}
        error={missing ? 'Write the fact, or leave it out.' : undefined}
        hint={fact.replaces ? `Replaces: ${plainLine(fact.replaces)}` : undefined}
      >
        {(control) => (
          <textarea
            {...control}
            rows={2}
            maxLength={FACT_MAX}
            value={fact.text}
            onChange={(event) => onChange({ text: event.target.value })}
            className={cx(INPUT_CLASSES, 'py-2')}
          />
        )}
      </Field>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Field
          label={`Section of fact ${number}`}
          hint={isRule(fact.heading) ? 'Only Savioo can remove this later.' : undefined}
        >
          {(control) => (
            <Select
              {...control}
              value={fact.heading}
              onChange={(event) => onChange({ heading: event.target.value })}
            >
              {headings.map((heading) => (
                <option key={heading} value={heading}>
                  {sectionName(heading)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="flex flex-wrap gap-2">
          {fact.replaces && (
            <Button
              aria-label={`Keep the old line too, fact ${number}`}
              onClick={() => onChange({ replaces: null })}
            >
              Keep the old line too
            </Button>
          )}
          <Button aria-label={`Leave out fact ${number}`} onClick={onLeaveOut}>
            Leave out
          </Button>
        </div>
      </div>
    </li>
  )
}
