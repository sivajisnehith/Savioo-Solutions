import { Dialog } from '../../components/ui/index.ts'
import { AdjustmentForm } from './AdjustmentForm.tsx'

export function AdjustmentDialog({
  businessId,
  businessName,
  open,
  onOpenChange,
}: {
  readonly businessId: string
  readonly businessName: string
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <AdjustmentForm
          businessId={businessId}
          businessName={businessName}
          onDone={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  )
}
