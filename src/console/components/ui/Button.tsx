import type { ComponentProps, ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { buttonClasses, type ButtonSize, type ButtonVariant } from './button-classes'
import { Spinner } from './Spinner'

export type ButtonProps = ComponentProps<'button'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Shows a spinner, keeps the button's width, blocks clicks and sets aria-busy. */
  loading?: boolean
  icon?: ReactNode
}

/** Labels say the outcome ("Log in", "Create business"), never "Submit" or "OK". */
export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(buttonClasses(variant, size), className)}
      {...rest}
    >
      {/* Transparent, not hidden, while loading: it keeps the width and the accessible name. */}
      <span className={cx('inline-flex items-center gap-2', loading && 'opacity-0')}>
        {icon}
        {children}
      </span>
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner />
        </span>
      )}
    </button>
  )
}

export type IconButtonProps = Omit<ButtonProps, 'children' | 'icon' | 'aria-label'> & {
  /** Required: an icon-only button needs a name for screen readers. */
  label: string
  icon: ReactNode
}

export function IconButton({
  label,
  icon,
  size = 'md',
  variant = 'ghost',
  className,
  ...rest
}: IconButtonProps) {
  const square = size === 'sm' ? 'w-8 px-0' : size === 'md' ? 'w-9 px-0' : 'w-10 px-0'
  return (
    <Button
      aria-label={label}
      title={label}
      size={size}
      variant={variant}
      className={cx(square, className)}
      {...rest}
    >
      {icon}
    </Button>
  )
}
