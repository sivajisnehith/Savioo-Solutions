import { Alert } from '../components/ui'

/** An owner whose business was taken away (or not yet given): nothing to work on. */
export function NoBusiness() {
  return (
    <Alert tone="info" title="Your account is not linked to a business. Ask your Savioo contact." />
  )
}
