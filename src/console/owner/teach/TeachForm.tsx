import { useState } from 'react'
import { Camera, Link2, Mic, Pencil, type LucideIcon } from 'lucide-react'
import { cx } from '../../lib/cx'
import { Panel } from '../Panel'
import { PhotoLesson, VoiceLesson } from './FileLessons'
import { TextLesson, WebpageLesson } from './LessonForms'

const WAYS = [
  { id: 'text', label: 'Type', icon: Pencil, Form: TextLesson },
  { id: 'photo', label: 'Photo', icon: Camera, Form: PhotoLesson },
  { id: 'voice', label: 'Voice note', icon: Mic, Form: VoiceLesson },
  { id: 'webpage', label: 'Web page', icon: Link2, Form: WebpageLesson },
] as const satisfies readonly { id: string; label: string; icon: LucideIcon; Form: unknown }[]

export function TeachForm() {
  const [way, setWay] = useState<(typeof WAYS)[number]>(WAYS[0])
  return (
    <Panel title="Teach something new" note="You check the facts before your agent uses them.">
      <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <legend className="sr-only">How do you want to teach?</legend>
        {WAYS.map((option) => (
          <label
            key={option.id}
            className={cx(
              'flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 font-medium transition-colors duration-100',
              'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
              option.id === way.id
                ? 'border-accent bg-selected text-text'
                : 'border-border text-text-muted hover:bg-subtle',
            )}
          >
            <input
              type="radio"
              name="way"
              checked={option.id === way.id}
              onChange={() => setWay(option)}
              className="sr-only"
            />
            <option.icon aria-hidden="true" className="size-4 shrink-0" />
            {option.label}
          </label>
        ))}
      </fieldset>
      <way.Form key={way.id} />
    </Panel>
  )
}
