import { useId, useState } from 'react'
import { errorMessage, isApiError } from '../../api/errors.ts'
import { Alert, Button, Field, Input, Spinner } from '../../components/ui/index.ts'
import { cx } from '../../lib/cx.ts'
import { MAX_MESSAGE_CHARS, MAX_MESSAGES, type Turn } from './preview-utils.ts'
import type { useAgentPreview } from './useAgentPreview.ts'

type Chat = ReturnType<typeof useAgentPreview>

function Bubble({ turn }: { readonly turn: Turn }) {
  const agent = turn.role === 'agent'
  return (
    <li className={cx('flex flex-col gap-1', agent ? 'items-start' : 'items-end')}>
      <span className="text-xs text-text-muted">{agent ? 'Agent' : 'Customer'}</span>
      <p
        className={cx(
          'max-w-prose rounded-lg border px-3 py-2 whitespace-pre-wrap',
          agent ? 'border-border bg-surface' : 'border-info-border bg-info-bg',
        )}
      >
        {turn.text}
      </p>
      {turn.meta && <span className="text-xs text-text-muted tabular-nums">{turn.meta}</span>}
    </li>
  )
}

export function TestChat({ chat }: { readonly chat: Chat }) {
  const [text, setText] = useState('')
  const [problem, setProblem] = useState<string>()
  const logId = useId()
  const full = chat.turns.length >= MAX_MESSAGES
  const canSend = !chat.endedBecause && !full
  const failed = chat.error

  function submit() {
    const message = text.trim()
    if (!message) return setProblem('Type what the customer says.')
    if (message.length > MAX_MESSAGE_CHARS)
      return setProblem(`At most ${MAX_MESSAGE_CHARS} characters in one message.`)
    setProblem(undefined)
    setText('')
    chat.send(message)
  }

  return (
    <div className="flex flex-col gap-4">
      <div id={logId} role="log" aria-label="Test conversation">
        <ol className="flex flex-col gap-3">
          {chat.turns.map((turn) => (
            <Bubble key={turn.id} turn={turn} />
          ))}
        </ol>
      </div>
      {chat.pending && (
        <p className="flex items-center gap-2 text-text-muted" aria-live="polite">
          <Spinner /> The agent is answering…
        </p>
      )}
      {failed !== null && (
        <Alert
          tone="danger"
          title="No reply."
          action={
            chat.turns.length === 0 ? (
              <Button onClick={chat.restart}>Try again</Button>
            ) : (
              <Button onClick={() => setText(chat.takeBack() ?? text)}>
                Edit the last message
              </Button>
            )
          }
        >
          {errorMessage(failed)}
          {isApiError(failed) && failed.requestId && ` Reference: ${failed.requestId}`}
        </Alert>
      )}
      {chat.endedBecause && (
        <Alert tone="info" title="The call would end here.">
          {chat.endedBecause}
        </Alert>
      )}
      {full && !chat.endedBecause && (
        <Alert tone="info" title="This test is as long as it can be.">
          Start again to try more.
        </Alert>
      )}
      {canSend && chat.turns.length > 0 && failed === null && (
        <form
          noValidate
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <div className="flex-1">
            <Field label="The customer says" error={problem}>
              {(control) => (
                <Input
                  {...control}
                  value={text}
                  maxLength={MAX_MESSAGE_CHARS}
                  autoComplete="off"
                  onChange={(e) => setText(e.target.value)}
                />
              )}
            </Field>
          </div>
          <Button type="submit" variant="primary" loading={chat.pending}>
            Send
          </Button>
        </form>
      )}
    </div>
  )
}
