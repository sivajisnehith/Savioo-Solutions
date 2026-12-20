import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button, IconButton } from './Button'
import type { ButtonSize } from './button-classes'

const CONFIRM_MS = 2000

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false // permission denied or no secure context: the text stays selectable
  }
}

type CopyButtonProps = {
  value: string
  /** What is copied, for the accessible name: "Copy reference". */
  label: string
  size?: ButtonSize
  /** Visible text next to the icon ("Copy all"); without it the button is icon-only. */
  text?: string
}

/** Copies a value and confirms in place ("Copied"), announced politely. */
export function CopyButton({ value, label, size = 'sm', text }: CopyButtonProps) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(() => setState('idle'), CONFIRM_MS)
    return () => clearTimeout(timer)
  }, [state])

  const onClick = async () => setState((await writeClipboard(value)) ? 'copied' : 'failed')
  const icon =
    state === 'copied' ? (
      <Check aria-hidden="true" className="size-4" />
    ) : (
      <Copy aria-hidden="true" className="size-4" />
    )
  const status =
    state === 'copied'
      ? 'Copied'
      : state === 'failed'
        ? 'Could not copy. Select the text instead.'
        : ''

  return (
    <>
      {text ? (
        // The visible text is the name; `label` stays for the icon-only form.
        <Button size={size} icon={icon} onClick={onClick}>
          {state === 'copied' ? 'Copied' : text}
        </Button>
      ) : (
        <IconButton size={size} label={label} icon={icon} onClick={onClick} />
      )}
      <output aria-live="polite" className="sr-only">
        {status}
      </output>
    </>
  )
}
