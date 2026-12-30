import type { PriceVersion } from '../../api/types.ts'
import { Table, TBody, Td, Th, THead, Tr } from '../../components/ui/index.ts'
import { formatRupees } from '../../lib/billing.ts'
import { formatDateTime } from '../../lib/format.ts'

export function PriceHistory({
  items,
  caption,
}: {
  readonly items: readonly PriceVersion[]
  readonly caption: string
}) {
  return (
    <Table caption={caption}>
      <THead>
        <Tr>
          <Th>Price per minute</Th>
          <Th>Starts</Th>
          <Th>Ends</Th>
          <Th>Reason</Th>
        </Tr>
      </THead>
      <TBody>
        {items.map((price) => (
          <Tr key={price.id}>
            <Td className="font-medium">
              {price.rate_paise_per_minute === null
                ? 'The plan’s price'
                : formatRupees(price.rate_paise_per_minute)}
            </Td>
            <Td className="whitespace-nowrap">{formatDateTime(price.starts_at)}</Td>
            <Td className="whitespace-nowrap">
              {price.ends_at ? formatDateTime(price.ends_at) : 'When another price starts'}
            </Td>
            <Td>{price.reason}</Td>
          </Tr>
        ))}
      </TBody>
    </Table>
  )
}
