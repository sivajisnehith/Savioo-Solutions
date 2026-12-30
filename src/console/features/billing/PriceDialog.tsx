import { errorMessage, isApiError } from '../../api/errors.ts'
import { Alert, Button, Dialog, DialogContent, Field, Input } from '../../components/ui/index.ts'
import { NOTE_MAX } from './adjustment-values.ts'
import type { PriceTarget } from './price-api.ts'
import { PriceDates } from './PriceDates.tsx'
import { PriceEffectNote } from './PriceEffectNote.tsx'
import { usePriceForm, type PriceForm } from './usePriceForm.ts'

type Props = { readonly target: PriceTarget; readonly onClose: () => void }

export function PriceDialog({ target, onClose }: Props) {
  const form = usePriceForm(target, onClose)
  const { save, belowCost } = form
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={`Change the call price for ${target.name}`}
        description={
          target.kind === 'business'
            ? 'For this business only. Its owners get an email. Calls already started keep their price.'
            : 'For every business on this plan without its own price. Their owners get an email. Calls already started keep their price.'
        }
      >
        <form noValidate onSubmit={form.submit} className="flex flex-col gap-4">
          {save.isError && !belowCost && (
            <Alert tone="danger" title="The price was not saved.">
              {errorMessage(save.error)}
              {isApiError(save.error) && save.error.requestId && (
                <span className="mt-1 block text-sm">Reference: {save.error.requestId}</span>
              )}
            </Alert>
          )}
          <PriceFields form={form} canUsePlan={target.kind === 'business'} />
          <PriceEffectNote form={form} />
          <PriceDates form={form} />
          <Field
            label="Reason"
            hint="For staff and the audit log. The owner does not see it."
            error={form.errors.reason}
          >
            {(control) => (
              <Input
                {...control}
                value={form.values.reason}
                maxLength={NOTE_MAX}
                onChange={(e) => form.set({ reason: e.target.value })}
              />
            )}
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={save.isPending}>
              Save price
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function PriceFields({
  form: { values, errors, setRate },
  canUsePlan,
}: {
  readonly form: PriceForm
  readonly canUsePlan: boolean
}) {
  return (
    <>
      {canUsePlan && (
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={values.usePlan}
            onChange={(e) => setRate({ usePlan: e.target.checked })}
            className="mt-0.5 size-4 shrink-0 accent-accent"
          />
          <span>Use the rate plan’s price, not one of its own</span>
        </label>
      )}
      {!values.usePlan && (
        <Field
          label="Price per minute (₹)"
          hint="Before GST. 0 makes calls free."
          error={errors.rate}
        >
          {(control) => (
            <Input
              {...control}
              inputMode="decimal"
              autoComplete="off"
              value={values.rate}
              onChange={(e) => setRate({ rate: e.target.value })}
            />
          )}
        </Field>
      )}
    </>
  )
}
