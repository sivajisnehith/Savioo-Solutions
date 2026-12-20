import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Skeleton } from '../../components/ui'

/** QR code drawn in the browser from the otpauth:// URI (the secret never leaves the
 * page for an image service). Black on white with a quiet zone, whatever the theme, so
 * every phone camera reads it. */
export function QrCode({ value }: { value: string }) {
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let current = true
    QRCode.toString(value, { type: 'svg', margin: 4, errorCorrectionLevel: 'M' })
      .then((svg) => {
        if (current) setSrc(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)
      })
      .catch(() => {
        if (current) setFailed(true)
      })
    return () => {
      current = false
    }
  }, [value])

  if (failed) {
    return (
      <p className="text-text-muted">
        The QR code could not be drawn. Enter the key below instead.
      </p>
    )
  }
  if (!src) return <Skeleton className="size-48" />
  return (
    <img
      src={src}
      alt="QR code for your authenticator app"
      width={192}
      height={192}
      className="size-48 rounded-md border border-border bg-white"
    />
  )
}
