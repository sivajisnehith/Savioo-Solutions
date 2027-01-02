import { Play, Square } from 'lucide-react'
import type { OwnerVoice } from '../../api/types'
import { Button, StatusBadge } from '../../components/ui'
import { cx } from '../../lib/cx'
import type { VoiceSample } from './useVoiceSample'

const GENDER = { female: 'Female voice', male: 'Male voice' } as const

type VoiceCardProps = {
  readonly voice: OwnerVoice
  readonly inUse: boolean
  readonly sample: VoiceSample
  readonly onUse: () => void
}

export function VoiceCard({ voice, inUse, sample, onUse }: VoiceCardProps) {
  const playing = sample.playing === voice.id
  const Icon = playing ? Square : Play
  return (
    <li
      className={cx(
        'flex flex-col gap-4 rounded-lg border bg-surface p-4',
        inUse ? 'border-accent' : 'border-border',
      )}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={playing ? `Stop ${voice.name}` : `Play ${voice.name}`}
          onClick={() => sample.toggle(voice.id)}
          className={cx(
            'grid size-12 shrink-0 cursor-pointer place-items-center rounded-full transition-colors duration-100',
            playing
              ? 'bg-accent text-on-accent hover:bg-accent-hover'
              : 'bg-selected text-link hover:bg-subtle',
          )}
        >
          <Icon aria-hidden="true" className="size-5 fill-current" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="text-md font-semibold break-words">{voice.name}</h2>
          <p className="text-sm text-text-muted">{GENDER[voice.gender]}</p>
        </div>
      </div>
      {sample.failed === voice.id && (
        <p role="alert" className="text-sm text-danger-fg">
          The sample could not be played. Try again.
        </p>
      )}
      <div className="mt-auto flex min-h-11 items-center">
        {inUse ? (
          <StatusBadge tone="success">Used on your calls</StatusBadge>
        ) : (
          <Button
            size="lg"
            className="w-full"
            aria-label={`Use ${voice.name}'s voice`}
            onClick={onUse}
          >
            Use this voice
          </Button>
        )}
      </div>
    </li>
  )
}
