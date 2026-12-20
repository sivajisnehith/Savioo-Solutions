import type { ComponentProps } from 'react'
import { cx } from '../../lib/cx'

export type InputSize = 'md' | 'lg'

const SIZES: Record<InputSize, string> = {
  md: 'h-8 text-base',
  lg: 'h-10 text-md', // auth screens
}

export const INPUT_CLASSES =
  'w-full rounded-md border border-border-strong bg-surface px-3 text-text shadow-xs placeholder:text-text-faint transition-colors duration-100 hover:border-text-faint focus-visible:border-focus disabled:cursor-not-allowed disabled:bg-subtle disabled:text-text-faint aria-invalid:border-danger-fg max-sm:text-md'

/** Styled input. Put it inside <Field> so it gets a label, hint and error. */
export function Input({
  inputSize = 'md',
  className,
  ...rest
}: ComponentProps<'input'> & { inputSize?: InputSize }) {
  return <input className={cx(INPUT_CLASSES, SIZES[inputSize], className)} {...rest} />
}
