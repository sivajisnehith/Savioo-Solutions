// Teaching with a photo and with a voice note.
import { Mic, Square } from 'lucide-react'
import { Button, Field } from '../../components/ui'
import { photoToBase64, VOICE_MAX_SECONDS, voiceToBase64 } from './files'
import { Problem, Sending } from './LessonStatus'
import { useRecorder } from './useRecorder'
import { useSendLesson } from './useSendLesson'

const FILE_CLASSES =
  'w-full rounded-md border border-border bg-surface p-2 text-base file:mr-3 file:rounded-md file:border-0 file:bg-subtle file:px-3 file:py-1.5 file:font-medium file:text-text'

export function PhotoLesson() {
  const { send, sending, problem } = useSendLesson()
  return (
    <div className="flex flex-col gap-4">
      <Field
        label="Photo"
        hint="A price list, menu, poster or notice. The photo is read once and not saved."
      >
        {(control) => (
          <input
            {...control}
            type="file"
            accept="image/*"
            disabled={sending}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = '' // the same photo can be chosen again
              if (file)
                void send(async () => ({ source: 'photo', image: await photoToBase64(file) }))
            }}
            className={FILE_CLASSES}
          />
        )}
      </Field>
      {sending && <Sending />}
      <Problem text={problem} />
    </div>
  )
}

export function VoiceLesson() {
  const { send, sending, problem, setProblem } = useSendLesson()
  const sendVoice = (sound: Blob) =>
    void send(async () => ({ source: 'voice', audio: await voiceToBase64(sound) }))
  const { seconds, start, stop } = useRecorder({ onRecorded: sendVoice, onProblem: setProblem })
  return (
    <div className="flex flex-col gap-4">
      {seconds === null ? (
        <Button
          variant="primary"
          disabled={sending}
          icon={<Mic aria-hidden="true" className="size-4" />}
          onClick={() => {
            setProblem(null)
            void start()
          }}
          className="self-start"
        >
          Record
        </Button>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            icon={<Square aria-hidden="true" className="size-4" />}
            onClick={stop}
          >
            Stop and send
          </Button>
          <span role="timer" className="text-text-muted tabular-nums">
            Recording: {seconds} of {VOICE_MAX_SECONDS} seconds
          </span>
        </div>
      )}
      <Field
        label="Or choose a voice note"
        hint={`Speak in any language, up to ${VOICE_MAX_SECONDS} seconds. The sound is not saved.`}
      >
        {(control) => (
          <input
            {...control}
            type="file"
            accept="audio/*"
            disabled={sending || seconds !== null}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) sendVoice(file)
            }}
            className={FILE_CLASSES}
          />
        )}
      </Field>
      {sending && <Sending />}
      <Problem text={problem} />
    </div>
  )
}
