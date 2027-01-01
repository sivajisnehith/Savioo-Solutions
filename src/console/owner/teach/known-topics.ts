// What the agent knows, grouped the way a person reads it: one topic, then its facts.
import type { Known } from '../../api/types'
import { sectionName } from './teach-text'

export type Topic = {
  readonly key: string
  readonly title: string
  readonly lines: readonly string[]
  readonly canRemove: boolean
}

const TITLE_MAX = 80

/** "PROGRAM 1: EARLY LEARN": a title staff wrote inside the text, not a fact. */
function isTitle(line: string): boolean {
  return (
    line.length <= TITLE_MAX &&
    /\p{Lu}{2}/u.test(line) &&
    !/\p{Ll}/u.test(line) &&
    !/^[-•*]/.test(line)
  )
}

/** Left out of the page: answers to questions, and notes on how the agent should talk. */
const HIDDEN_TITLE = /QUESTION|\bFAQS?\b|^HOW TO USE/i
const QUESTION_OR_ANSWER = /^[-•*]?\s*[QA]\s*:/i

export function knownTopics(sections: Known['sections']): Topic[] {
  return sections.flatMap((section, at) => {
    const topics: { title: string; hidden: boolean; lines: string[] }[] = [
      { title: sectionName(section.heading), hidden: false, lines: [] },
    ]
    for (const line of section.lines) {
      if (isTitle(line)) topics.push({ title: line, hidden: HIDDEN_TITLE.test(line), lines: [] })
      else if (!QUESTION_OR_ANSWER.test(line)) topics.at(-1)?.lines.push(line)
    }
    return topics
      .filter((topic) => !topic.hidden && topic.lines.length > 0)
      .map(({ title, lines }, i) => ({
        key: `${at}-${i}-${title}`,
        title,
        lines,
        canRemove: section.can_remove,
      }))
  })
}
