import type { ReactNode } from 'react'
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { cx } from '../../lib/cx'

export type Tone = 'info' | 'success' | 'warning' | 'danger'

const TONES: Record<Tone, { box: string; text: string; Icon: typeof Info }> = {
  info: { box: 'border-info-border bg-info-bg', text: 'text-info-fg', Icon: Info },
  success: {
    box: 'border-success-border bg-success-bg',
    text: 'text-success-fg',
    Icon: CircleCheck,
  },
  warning: {
    box: 'border-warning-border bg-warning-bg',
    text: 'text-warning-fg',
    Icon: TriangleAlert,
  },
  danger: { box: 'border-danger-border bg-danger-bg', text: 'text-danger-fg', Icon: CircleAlert },
}

type AlertProps = {
  tone: Tone
  title: string
  children?: ReactNode
  action?: ReactNode
  className?: string
}

/** An inline message that stays where the problem is until it is fixed. Danger alerts
 * are announced at once (role="alert"); the others politely (role="status"). */
export function Alert({ tone, title, children, action, className }: AlertProps) {
  const { box, text, Icon } = TONES[tone]
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cx('flex gap-3 rounded-md border p-3', box, className)}
    >
      <Icon aria-hidden="true" className={cx('mt-0.5 size-4 shrink-0', text)} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className={cx('font-semibold', text)}>{title}</p>
        {children && <div className="text-text">{children}</div>}
        {action && <div className="mt-1">{action}</div>}
      </div>
    </div>
  )
}
