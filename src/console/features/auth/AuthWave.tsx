const ROWS = Array.from({ length: 9 }, (_, row) => row)
const STEPS = Array.from({ length: 41 }, (_, step) => step * 16)

/** Nine dotted lines that swell in the middle, like a voice. */
const WAVE = ROWS.map((row) => {
  const points = STEPS.map((x) => {
    const swell = (20 + row * 7) * Math.sin((x / 640) * Math.PI)
    return `${x} ${(96 + row * 6 + Math.sin(x / 95 + row * 0.32) * swell).toFixed(1)}`
  })
  return `M${points.join('L')}`
}).join('')

/** The website's dotted sound wave, behind the card on every page before login. */
export function AuthWave() {
  return (
    <svg className="auth-wave" viewBox="0 0 640 240" aria-hidden="true">
      <path d={WAVE} />
    </svg>
  )
}
