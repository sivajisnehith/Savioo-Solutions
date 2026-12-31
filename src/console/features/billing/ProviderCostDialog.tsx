import { errorMessage } from '../../api/errors.ts'
import type { CostItem } from '../../api/types.ts'
import {
  Alert,
  Button,
  Dialog,
  DialogContent,
  Field,
  Input,
  Select,
} from '../../components/ui/index.ts'
import { NOTE_MAX } from './adjustment-values.ts'
import { COST_ITEMS, COST_LABELS, needsModel } from './cost-labels.ts'
import { useProviderCostForm, type ProviderCostForm } from './useProviderCostForm.ts'

export function ProviderCostDialog({ onClose }: { readonly onClose: () => void }) {
  const form = useProviderCostForm(onClose)
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title="Add a provider cost"
        description="For the profit estimate only; it changes no customer's price. Costs are never edited: a new one takes over from its date."
      >
        <form noValidate onSubmit={form.submit} className="flex flex-col gap-4">
          {form.add.isError && (
            <Alert tone="danger" title="The cost was not added.">
              {errorMessage(form.add.error)}
            </Alert>
          )}
          <WhatFields form={form} />
          <AmountFields form={form} />
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={form.add.isPending}>
              Add cost
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

type FieldsProps = { readonly form: ProviderCostForm }

function WhatFields({ form: { values, errors, set } }: FieldsProps) {
  return (
    <>
      <Field label="Cost">
        {(control) => (
          <Select
            {...control}
            value={values.item}
            onChange={(e) => set({ item: e.target.value as CostItem })}
          >
            {COST_ITEMS.map((item) => (
              <option key={item} value={item}>
                {COST_LABELS[item]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {needsModel(values.item) && (
        <Field
          label="Model"
          hint="Exactly as in the agent profile, for example sonic-3.6."
          error={errors.model}
        >
          {(control) => (
            <Input
              {...control}
              value={values.model}
              maxLength={200}
              autoComplete="off"
              onChange={(e) => set({ model: e.target.value })}
            />
          )}
        </Field>
      )}
    </>
  )
}

function AmountFields({ form: { values, errors, set } }: FieldsProps) {
  return (
    <>
      <Field label="Amount (₹)" error={errors.amount}>
        {(control) => (
          <Input
            {...control}
            inputMode="decimal"
            autoComplete="off"
            value={values.amount}
            onChange={(e) => set({ amount: e.target.value })}
          />
        )}
      </Field>
      <Field label="From" optional hint="Empty: from now. A past date corrects older months.">
        {(control) => (
          <Input
            {...control}
            type="date"
            value={values.from}
            onChange={(e) => set({ from: e.target.value })}
          />
        )}
      </Field>
      <Field label="Source" hint="For example the quote or price list." error={errors.source}>
        {(control) => (
          <Input
            {...control}
            value={values.source}
            maxLength={NOTE_MAX}
            onChange={(e) => set({ source: e.target.value })}
          />
        )}
      </Field>
    </>
  )
}
