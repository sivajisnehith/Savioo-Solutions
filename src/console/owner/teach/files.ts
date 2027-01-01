// Preparing a photo or sound on the owner's device: small, and in a form the server reads.

/** The message is shown to the owner. */
export class FileProblem extends Error {}

export const VOICE_MAX_SECONDS = 60
const VOICE_RATE = 16_000
const WAV_HEADER_BYTES = 44
const PHOTO_MAX_SIDE = 1_800 // small print on a price list stays readable
const PHOTO_QUALITY = 0.85

export async function photoToBase64(file: Blob): Promise<string> {
  let picture: ImageBitmap
  try {
    picture = await createImageBitmap(file)
  } catch {
    throw new FileProblem('This photo could not be opened. Use a JPG or PNG photo.')
  }
  const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  const jpeg = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, 'image/jpeg', PHOTO_QUALITY),
  )
  if (!jpeg) throw new FileProblem('This photo could not be prepared. Try another one.')
  return toBase64(jpeg)
}

/** Any recording the browser can play, as 16 kHz one-channel WAV. */
export async function voiceToBase64(recording: Blob): Promise<string> {
  const context = new AudioContext()
  let sound: AudioBuffer
  try {
    sound = await context.decodeAudioData(await recording.arrayBuffer())
  } catch {
    throw new FileProblem('This voice note could not be opened. Record it here instead.')
  } finally {
    void context.close()
  }
  // A recording stopped at the limit runs a moment over; only a longer file is refused.
  if (sound.duration > VOICE_MAX_SECONDS + 2)
    throw new FileProblem(`A voice note can be at most ${VOICE_MAX_SECONDS} seconds long.`)
  const seconds = Math.min(sound.duration, VOICE_MAX_SECONDS)
  const offline = new OfflineAudioContext(1, Math.floor(seconds * VOICE_RATE), VOICE_RATE)
  const source = offline.createBufferSource()
  source.buffer = sound
  source.connect(offline.destination)
  source.start()
  const samples = (await offline.startRendering()).getChannelData(0)
  return toBase64(new Blob([wavBytes(samples)]))
}

export function wavBytes(samples: Float32Array): ArrayBuffer {
  const size = samples.length * 2
  const view = new DataView(new ArrayBuffer(WAV_HEADER_BYTES + size))
  const word = (at: number, text: string) =>
    [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  word(0, 'RIFF')
  view.setUint32(4, WAV_HEADER_BYTES - 8 + size, true)
  word(8, 'WAVEfmt ')
  view.setUint32(16, 16, true) // length of the format part
  view.setUint16(20, 1, true) // plain PCM
  view.setUint16(22, 1, true) // channels
  view.setUint32(24, VOICE_RATE, true)
  view.setUint32(28, VOICE_RATE * 2, true) // bytes a second
  view.setUint16(32, 2, true) // bytes a sample
  view.setUint16(34, 16, true) // bits a sample
  word(36, 'data')
  view.setUint32(40, size, true)
  samples.forEach((value, i) => {
    const level = Math.max(-1, Math.min(1, value))
    view.setInt16(WAV_HEADER_BYTES + i * 2, Math.round(level * 32_767), true)
  })
  return view.buffer
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((done, failed) => {
    const reader = new FileReader()
    reader.onload = () => done(String(reader.result).replace(/^[^,]*,/, ''))
    reader.onerror = () => failed(new FileProblem('This file could not be read. Choose it again.'))
    reader.readAsDataURL(blob)
  })
}
