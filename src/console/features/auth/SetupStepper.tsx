import { Check } from 'lucide-react'
import { cx } from '../../lib/cx.ts'

export type SetupStep = 'password' | 'authenticator' | 'codes'
const STEPS = [
  { id: 'password', label: 'Password' },
  { id: 'authenticator', label: 'Authenticator' },
  { id: 'codes', label: 'Recovery codes' },
] as const satisfies ReadonlyArray<{ readonly id: SetupStep; readonly label: string }>

export function SetupStepper({ current }: { readonly current: SetupStep }) {
  const index = STEPS.findIndex((s) => s.id === current)
  return (
    <ol className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {STEPS.map((step, i) => (
        <li
          key={step.id}
          aria-current={i === index ? 'step' : undefined}
          className={cx(
            'flex items-center gap-1.5',
            i === index ? 'font-semibold text-text' : 'text-text-muted',
          )}
        >
          <span
            aria-hidden="true"
            className={cx(
              'inline-flex size-5 items-center justify-center rounded-full border text-xs',
              i < index
                ? 'border-success-border bg-success-bg text-success-fg'
                : i === index
                  ? 'border-link text-link'
                  : 'border-border-strong',
            )}
          >
            {i < index ? <Check className="size-3" /> : i + 1}
          </span>
          {step.label}
          {i < index && <span className="sr-only"> (done)</span>}
        </li>
      ))}
    </ol>
  )
}
