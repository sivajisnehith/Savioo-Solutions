import { Alert, Spinner } from '../../components/ui'

export function Problem({ text }: { text: string | null }) {
  return text && <Alert tone="danger" title={text} />
}

export function Sending() {
  return (
    <output className="flex items-center gap-2 text-text-muted">
      <Spinner /> Sending…
    </output>
  )
}
