import { Alert } from '../../components/ui/index.ts'
import { headingOffset, NOT_FOUND, sectionsNotFound } from './import-utils.ts'

/** Moves the cursor to a heading in the brief and selects it, so it is in view. */
function goTo(textareaId: string, text: string, heading: string) {
  const area = document.getElementById(textareaId)
  const at = headingOffset(text, heading)
  if (!(area instanceof HTMLTextAreaElement) || at < 0) return
  area.focus()
  area.setSelectionRange(at, at + heading.length)
}

/** The headings the website did not cover, each a jump into the brief (plan F-2). A
 * textarea cannot colour its own words, so the list stands in for a highlight. */
export function NotFoundNotice({
  text,
  headings,
  textareaId,
}: {
  readonly text: string
  readonly headings: readonly string[]
  readonly textareaId: string
}) {
  const missing = sectionsNotFound(text, headings)
  if (missing.length === 0) return null
  const n = missing.length
  return (
    <Alert tone="warning" title={`${n} ${n === 1 ? 'section needs' : 'sections need'} your input`}>
      <p>
        The website said nothing about these. Replace “{NOT_FOUND}” with what the agent should say,
        or delete the line.
      </p>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
        {missing.map((heading) => (
          <li key={heading}>
            <button
              type="button"
              onClick={() => goTo(textareaId, text, heading)}
              className="rounded-sm font-medium text-link underline-offset-2 hover:underline"
            >
              {heading}
            </button>
          </li>
        ))}
      </ul>
    </Alert>
  )
}
