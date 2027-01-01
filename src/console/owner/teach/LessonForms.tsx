// Teaching by typing and with a web page.
import { useState, type FormEvent } from 'react'
import { Button, Field, Input } from '../../components/ui'
import { INPUT_CLASSES } from '../../components/ui/Input'
import { cx } from '../../lib/cx'
import { Problem } from './LessonStatus'
import { useSendLesson } from './useSendLesson'

const TEXT_MAX = 5_000
export function TextLesson() {
  const [text, setText] = useState('')
  const [tried, setTried] = useState(false)
  const { send, sending, problem } = useSendLesson(() => {
    setText('')
    setTried(false)
  })
  function submit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (text.trim()) void send(() => ({ source: 'text', text }))
  }
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <Field
        label="What should your agent know?"
        hint="Write as you speak, in any language. For example: Hostel fee is now ₹8,000 a month."
        error={tried && !text.trim() ? 'Write something first.' : undefined}
      >
        {(control) => (
          <textarea
            {...control}
            rows={5}
            maxLength={TEXT_MAX}
            value={text}
            onChange={(event) => setText(event.target.value)}
            className={cx(INPUT_CLASSES, 'py-2')}
          />
        )}
      </Field>
      <Problem text={problem} />
      <Button type="submit" variant="primary" loading={sending} className="self-start">
        Send
      </Button>
    </form>
  )
}

export function WebpageLesson() {
  const [url, setUrl] = useState('')
  const [tried, setTried] = useState(false)
  const { send, sending, problem } = useSendLesson(() => {
    setUrl('')
    setTried(false)
  })
  function submit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    const address = url.trim()
    if (!address) return
    const full = /^[a-z]+:\/\//i.test(address) ? address : `https://${address}`
    void send(() => ({ source: 'webpage', url: full }))
  }
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <Field
        label="Link of the page"
        hint="Only this one page is read."
        error={tried && !url.trim() ? 'Paste a link first.' : undefined}
      >
        {(control) => (
          <Input
            {...control}
            type="url"
            inputMode="url"
            autoComplete="off"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        )}
      </Field>
      <Problem text={problem} />
      <Button type="submit" variant="primary" loading={sending} className="self-start">
        Read this page
      </Button>
    </form>
  )
}
