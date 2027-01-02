// Plays one voice's sample at a time.
import { useEffect, useRef, useState } from 'react'

const sampleUrl = (voiceId: string) => `/savioo/voices/agent/${encodeURIComponent(voiceId)}.wav`

export type VoiceSample = {
  readonly playing: string | null
  readonly failed: string | null
  readonly toggle: (voiceId: string) => void
}

export function useVoiceSample(): VoiceSample {
  const player = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  // Leaving the page stops the sound.
  useEffect(() => () => player.current?.pause(), [])

  async function play(voiceId: string) {
    player.current?.pause()
    const audio = new Audio(sampleUrl(voiceId))
    player.current = audio
    const isLatest = () => player.current === audio
    audio.addEventListener('ended', () => {
      if (isLatest()) setPlaying(null)
    })
    setFailed(null)
    setPlaying(voiceId)
    try {
      await audio.play()
    } catch {
      // Also rejected when another sample or Stop interrupted this one: not a failure.
      if (!isLatest()) return
      setPlaying(null)
      setFailed(voiceId)
    }
  }

  function toggle(voiceId: string) {
    if (playing !== voiceId) {
      void play(voiceId)
      return
    }
    player.current?.pause()
    player.current = null
    setPlaying(null)
  }

  return { playing, failed, toggle }
}
