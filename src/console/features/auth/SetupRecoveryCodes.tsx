import { useEffect, useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Download } from 'lucide-react'
import { Button } from '../../components/ui/Button.tsx'
import { CopyButton } from '../../components/ui/CopyButton.tsx'

export function SetupRecoveryCodes({ codes }: { readonly codes: readonly string[] }) {
  const state = useRecoveryCodes(codes)
  const { all, handleDownload, handleFinish } = state
  return (
    <form noValidate onSubmit={handleFinish} className="flex flex-col gap-5">
      <p className="text-text-muted">
        If you lose your phone, each of these codes lets you log in once. Store them somewhere safe,
        like a password manager. They are shown only now.
      </p>
      <ul
        aria-label="Recovery codes"
        className="grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-md bg-subtle p-4 font-mono text-base"
      >
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <CopyButton value={all} label="Copy all codes" text="Copy all" />
        <Button
          size="sm"
          icon={<Download aria-hidden="true" className="size-4" />}
          onClick={handleDownload}
        >
          Download .txt
        </Button>
      </div>
      <RecoveryConfirmation state={state} />
      <Button type="submit" variant="primary" size="lg">
        Finish
      </Button>
    </form>
  )
}

function useRecoveryCodes(codes: readonly string[]) {
  const navigate = useNavigate()
  const [saved, setSaved] = useState(false)
  const [showRequired, setShowRequired] = useState(false)
  const confirmErrorId = useId()
  const missing = showRequired && !saved
  const all = codes.join('\n')

  // Leaving before saving them loses them for good: ask the browser to warn.
  useEffect(() => {
    if (saved) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saved])

  function handleDownload() {
    const blob = new Blob([`Vaani recovery codes. Each code works once.\n\n${all}\n`], {
      type: 'text/plain',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'vaani-recovery-codes.txt'
    link.click()
    URL.revokeObjectURL(url)
  }

  function handleFinish(event: FormEvent) {
    event.preventDefault()
    if (!saved) {
      setShowRequired(true)
      return
    }
    void navigate('/login?reason=setup-done', { replace: true })
  }

  return { saved, setSaved, missing, confirmErrorId, all, handleDownload, handleFinish }
}

function RecoveryConfirmation({ state }: { readonly state: ReturnType<typeof useRecoveryCodes> }) {
  const { saved, setSaved, missing, confirmErrorId } = state
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex items-start gap-2 text-base">
        <input
          type="checkbox"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
          aria-invalid={missing || undefined}
          aria-describedby={missing ? confirmErrorId : undefined}
          className="mt-0.5 size-4 accent-accent"
        />
        I have saved my recovery codes
      </label>
      {missing && (
        <p id={confirmErrorId} className="text-sm text-danger-fg">
          Confirm that you saved the codes.
        </p>
      )}
    </div>
  )
}
