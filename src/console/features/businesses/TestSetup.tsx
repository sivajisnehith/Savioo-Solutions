import { useState } from 'react'
import type { AgentProfile, KnowledgeSummary, LlmModel } from '../../api/types.ts'
import { Button, Field, Input, Select } from '../../components/ui/index.ts'
import { defaultVersion } from './preview-utils.ts'
import type { PreviewSetup } from './useAgentPreview.ts'
import { VERSION_LABELS } from './version-utils.ts'
import { modelOption } from './model-price.ts'

type Versioned = Pick<KnowledgeSummary, 'id' | 'version_no' | 'status'>

function label(v: Versioned) {
  return `Version ${v.version_no} · ${VERSION_LABELS[v.status]}`
}

/** Which versions to test and the customer's name; starting again resets the chat. */
export function TestSetup({
  agents,
  briefs,
  models,
  started,
  pending,
  onStart,
}: {
  readonly agents: readonly AgentProfile[]
  readonly briefs: readonly KnowledgeSummary[]
  readonly models: readonly LlmModel[]
  readonly started: boolean
  readonly pending: boolean
  readonly onStart: (setup: PreviewSetup) => void
}) {
  const [agentVersionId, setAgent] = useState(defaultVersion(agents)?.id ?? '')
  const [knowledgeVersionId, setBrief] = useState(defaultVersion(briefs)?.id ?? '')
  const [customerName, setName] = useState('')
  const agent = agents.find((a) => a.id === agentVersionId)
  const model = models.find((m) => m.id === agent?.llm_model_id)
  return (
    <form
      noValidate
      className="flex max-w-form flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        onStart({ agentVersionId, knowledgeVersionId, customerName })
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Agent"
          hint={
            agent &&
            `Answers with ${model ? modelOption(model) : agent.llm_model_id}. The cost of each reply shows under it.`
          }
        >
          {(control) => (
            <Select {...control} value={agentVersionId} onChange={(e) => setAgent(e.target.value)}>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {label(a)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Knowledge">
          {(control) => (
            <Select
              {...control}
              value={knowledgeVersionId}
              onChange={(e) => setBrief(e.target.value)}
            >
              {briefs.map((b) => (
                <option key={b.id} value={b.id}>
                  {label(b)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <Field label="Customer’s name" optional hint="As the business would type it for a call.">
        {(control) => (
          <Input
            {...control}
            value={customerName}
            maxLength={60}
            autoComplete="off"
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </Field>
      <div className="flex justify-end">
        <Button type="submit" variant={started ? 'secondary' : 'primary'} loading={pending}>
          {started ? 'Start again' : 'Start the test'}
        </Button>
      </div>
    </form>
  )
}
