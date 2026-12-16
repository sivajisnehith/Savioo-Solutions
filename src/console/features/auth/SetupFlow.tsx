import { useState } from 'react'
import type { SetupInfo } from '../../api/types.ts'
import { AuthLayout } from './AuthLayout.tsx'
import { SetupAuthenticatorStep } from './SetupAuthenticatorStep.tsx'
import { SetupPasswordStep } from './SetupPasswordStep.tsx'
import { SetupRecoveryCodes } from './SetupRecoveryCodes.tsx'
import { SetupStepper, type SetupStep } from './SetupStepper.tsx'

type State =
  | { readonly step: 'password'; readonly password: string; readonly error?: string }
  | { readonly step: 'authenticator'; readonly password: string }
  | { readonly step: 'codes'; readonly codes: readonly string[] }

const titles = {
  password: 'Choose a password',
  authenticator: 'Set up your authenticator',
  codes: 'Save your recovery codes',
} as const satisfies Record<SetupStep, string>

type StepProps = {
  readonly token: string
  readonly who: SetupInfo
  readonly state: State
  readonly onChange: (state: State) => void
}

function CurrentStep({ token, who, state, onChange }: StepProps) {
  switch (state.step) {
    case 'password':
      return (
        <SetupPasswordStep
          who={who}
          initial={state.password}
          serverError={state.error}
          onDone={(password) => onChange({ step: 'authenticator', password })}
        />
      )
    case 'authenticator':
      return (
        <SetupAuthenticatorStep
          token={token}
          password={state.password}
          onPasswordRejected={(error) =>
            onChange({ step: 'password', password: state.password, error })
          }
          onDone={(codes) => onChange({ step: 'codes', codes })}
        />
      )
    case 'codes':
      return <SetupRecoveryCodes codes={state.codes} />
  }
}

export function SetupFlow({ token, who }: { readonly token: string; readonly who: SetupInfo }) {
  const [state, setState] = useState<State>({ step: 'password', password: '' })
  return (
    <AuthLayout title={titles[state.step]}>
      <SetupStepper current={state.step} />
      <CurrentStep token={token} who={who} state={state} onChange={setState} />
    </AuthLayout>
  )
}
