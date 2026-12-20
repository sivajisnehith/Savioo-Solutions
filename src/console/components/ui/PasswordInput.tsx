import { useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input, type InputSize } from './Input'

type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'> & { inputSize?: InputSize }

/** Password with a Show/Hide toggle; paste and password managers always work. */
export function PasswordInput({ inputSize = 'lg', ...rest }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input
        type={visible ? 'text' : 'password'}
        inputSize={inputSize}
        spellCheck={false}
        autoCapitalize="none"
        className="pr-20"
        {...rest}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-pressed={visible}
        className="absolute inset-y-1 right-1 inline-flex items-center gap-1.5 rounded-sm px-2 text-sm font-medium text-text-muted hover:bg-subtle hover:text-text"
      >
        {visible ? (
          <EyeOff aria-hidden="true" className="size-4" />
        ) : (
          <Eye aria-hidden="true" className="size-4" />
        )}
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}
