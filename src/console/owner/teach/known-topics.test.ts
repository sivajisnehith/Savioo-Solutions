import { describe, expect, it } from 'vitest'
import { knownTopics } from './known-topics'

const section = (heading: string, lines: string[], can_remove = true) => ({
  heading,
  lines,
  can_remove,
})

describe('knownTopics', () => {
  it('turns titles written inside the text into topics', () => {
    const topics = knownTopics([
      section('', [
        'ABOUT US',
        'We teach Maths.',
        'FEES',
        'Class 10 is Rs 2,500.',
        'EMI is offered.',
      ]),
    ])
    expect(topics.map((t) => [t.title, t.lines])).toEqual([
      ['ABOUT US', ['We teach Maths.']],
      ['FEES', ['Class 10 is Rs 2,500.', 'EMI is offered.']],
    ])
  })

  it('leaves out questions and answers, and notes on how to talk', () => {
    const topics = knownTopics([
      section('', [
        'HOW TO USE THIS',
        'Never read lists aloud.',
        'COMMON QUESTIONS',
        'Is it online? Yes.',
      ]),
      section('FREQUENTLY ASKED QUESTIONS', ['Q: Any hostel?', 'A: No.', '- Parking is free.']),
    ])
    expect(topics.flatMap((t) => t.lines)).toEqual(['- Parking is free.'])
  })

  it('keeps short facts with capitals, and Telugu, as facts', () => {
    const lines = ['JEE and NEET are taught.', '- CBSE, ICSE', 'ఆదివారం సెలవు.']
    expect(knownTopics([section('ABOUT THE BUSINESS', lines)])).toMatchObject([
      { title: 'About your business', lines },
    ])
  })
})
