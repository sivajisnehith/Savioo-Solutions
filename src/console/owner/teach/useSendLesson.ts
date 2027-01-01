import { useState } from 'react'
import { errorMessage } from '../../api/errors'
import { FileProblem } from './files'
import { useTeach, type Lesson } from './teach-queries'

/** Prepares something on the device and sends it. Pressing again after a lost answer sends
 * the same request, so it is read once. */
export function useSendLesson(onSent?: () => void) {
  const teach = useTeach()
  const [preparing, setPreparing] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [last, setLast] = useState<{ what: string; key: string } | null>(null)

  async function send(prepare: () => Lesson | Promise<Lesson>) {
    setProblem(null)
    setPreparing(true)
    try {
      const lesson = await prepare()
      const what = JSON.stringify(lesson)
      const key = last?.what === what ? last.key : crypto.randomUUID()
      setLast({ what, key })
      await teach.mutateAsync({ lesson, key })
      setLast(null)
      onSent?.()
    } catch (error) {
      setProblem(error instanceof FileProblem ? error.message : errorMessage(error))
    } finally {
      setPreparing(false)
    }
  }

  return { send, sending: preparing, problem, setProblem }
}
