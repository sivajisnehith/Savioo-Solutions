import { useState } from 'react'
import type { LlmModel } from '../../api/types.ts'
import { errorMessage, isApiError } from '../../api/errors.ts'
import { Alert, Button, DialogClose, Field, Input, Select } from '../../components/ui/index.ts'
import { urlProblem, withScheme } from './import-utils.ts'
import { modelOption } from './model-price.ts'

export function ImportForm({
  models,
  pending,
  error,
  onStart,
}: {
  readonly models: readonly LlmModel[]
  readonly pending: boolean
  readonly error: unknown
  readonly onStart: (url: string, modelId: string | undefined) => void
}) {
  const [url, setUrl] = useState('')
  const [model, setModel] = useState('') // '': the server's default draft model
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
        if (!found) onStart(withScheme(url), model || undefined)
      }}
    >
      {otherError !== undefined && (
        <Alert tone="danger" title="The import did not start.">
          {errorMessage(otherError)}
        </Alert>
      )}
      <Field
        label="Website"
        hint="The business’s own site. Up to 8 of its pages are read once."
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
      {models.length > 0 && (
        <Field label="Model that writes the draft" hint="Nothing is published by an import.">
          {(control) => (
            <Select {...control} value={model} onChange={(e) => setModel(e.target.value)}>
              <option value="">Server default</option>
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {modelOption(m)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}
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
