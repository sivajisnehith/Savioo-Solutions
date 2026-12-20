import { useId, type ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'

export type FieldControlProps = {
  id: string
  'aria-describedby'?: string
  'aria-invalid'?: true
}

type FieldProps = {
  label: string
  hint?: ReactNode
  /** Shown in place of the hint; marks the control invalid. */
  error?: string
  optional?: boolean
  /** Something beside the label, e.g. a "Forgot password?" link. */
  labelAside?: ReactNode
  children: (control: FieldControlProps) => ReactNode
}

/** A visible label, hint and error wired to one control (admin-console-ui patterns §6). */
export function Field({ label, hint, error, optional, labelAside, children }: FieldProps) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error ?? hint
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-text">
          {label}
          {optional && <span className="font-normal text-text-muted"> (optional)</span>}
        </label>
        {labelAside}
      </div>
      {children({
        id,
        'aria-describedby': message ? messageId : undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {error ? (
        <p id={messageId} className="flex items-start gap-1.5 text-sm text-danger-fg">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={messageId} className="text-sm text-text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
