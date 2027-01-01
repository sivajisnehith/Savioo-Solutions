import { useEffect, useRef, useState } from 'react'
import { FileProblem, VOICE_MAX_SECONDS } from './files'

type Options = {
  readonly onRecorded: (recording: Blob) => void
  readonly onProblem: (problem: string) => void
}

async function openMicrophone(): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true })
  } catch {
    throw new FileProblem('The microphone is not allowed. Allow it in your browser and try again.')
  }
}

/** Records from the microphone, for at most VOICE_MAX_SECONDS. */
export function useRecorder({ onRecorded, onProblem }: Options) {
  const [seconds, setSeconds] = useState<number | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const left = useRef(false)

  useEffect(() => {
    left.current = false
    return () => {
      left.current = true
      recorder.current?.stop()
    }
  }, [])

  const recording = seconds !== null
  useEffect(() => {
    if (!recording) return
    const started = Date.now()
    const timer = setInterval(() => {
      const passed = Math.floor((Date.now() - started) / 1000)
      setSeconds(passed)
      if (passed >= VOICE_MAX_SECONDS) recorder.current?.stop()
    }, 250)
    return () => clearInterval(timer)
  }, [recording])

  async function start() {
    try {
      const stream = await openMicrophone()
      const release = () => stream.getTracks().forEach((track) => track.stop())
      if (left.current) return release()
      const parts: Blob[] = []
      const current = new MediaRecorder(stream)
      current.ondataavailable = (event) => parts.push(event.data)
      current.onstop = () => {
        release()
        recorder.current = null
        if (left.current) return
        setSeconds(null)
        onRecorded(new Blob(parts, { type: current.mimeType }))
      }
      recorder.current = current
      current.start()
      setSeconds(0)
    } catch (error) {
      onProblem(error instanceof FileProblem ? error.message : 'Recording did not start.')
    }
  }

  return { seconds, start, stop: () => recorder.current?.stop() }
}
