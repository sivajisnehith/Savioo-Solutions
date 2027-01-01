import { useState } from 'react'
import { errorMessage, isApiError } from '../../api/errors.ts'
import { Alert, Button, DialogClose, Field, Input } from '../../components/ui/index.ts'
import { urlProblem, withScheme } from './import-utils.ts'

export function ImportForm({
  pending,
  error,
  onStart,
}: {
  readonly pending: boolean
  readonly error: unknown
  readonly onStart: (url: string) => void
}) {
  const [url, setUrl] = useState('')
  const [problem, setProblem] = useState<string>()
  const fieldError =
    problem ?? (isApiError(error) && error.code === 'URL_NOT_ALLOWED' ? error.message : undefined)
  const otherError = error && !fieldError ? error : undefined
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        const found = urlProblem(url)
        setProblem(found)
        if (!found) onStart(withScheme(url))
      }}
    >
      {otherError !== undefined && (
        <Alert tone="danger" title="The import did not start.">
          {errorMessage(otherError)}
        </Alert>
      )}
      <Field
        label="Website"
        hint="The business’s own site. Up to 8 of its pages are read once. Nothing is published by an import."
        error={fieldError}
      >
        {(control) => (
          <Input
            {...control}
            type="url"
            inputMode="url"
            autoComplete="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        )}
      </Field>
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button>Cancel</Button>
        </DialogClose>
        <Button type="submit" variant="primary" loading={pending}>
          Start import
        </Button>
      </div>
    </form>
  )
}
