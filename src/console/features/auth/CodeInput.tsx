import type { ComponentProps } from 'react'
import { Input } from '../../components/ui'
import { cx } from '../../lib/cx'
import { RECOVERY_LENGTH, TOTP_LENGTH, type CodeKind } from './auth-format'

type CodeInputProps = Omit<ComponentProps<'input'>, 'type' | 'onChange' | 'value'> & {
  kind: CodeKind
  value: string
  onChange: (value: string) => void
}

/** One field for the whole code (never six boxes: they break paste and autofill). */
export function CodeInput({ kind, value, onChange, className, ...rest }: CodeInputProps) {
  const totp = kind === 'totp'
  return (
    <Input
      type="text"
      inputSize="lg"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      autoComplete={totp ? 'one-time-code' : 'off'}
      inputMode={totp ? 'numeric' : 'text'}
      pattern={totp ? '[0-9 ]*' : undefined}
      maxLength={totp ? TOTP_LENGTH + 1 : RECOVERY_LENGTH + 2}
      spellCheck={false}
      autoCapitalize="none"
      className={cx('font-mono text-lg tracking-widest', className)}
      {...rest}
    />
  )
}
