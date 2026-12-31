import curriculum from './curriculum.js'
import { key, prompt, challenge, rubric } from './subject.js'
export const day = 86400000
export const empty = () => ({
  version: key,
  active: curriculum[0].id,
  at: {},
  custom: [],
  records: {},
  answers: {},
  queue: [],
})
export function topicsFor(state) {
  return [
    ...curriculum,
    ...state.custom.map((t) => ({
      id: t.id,
      title: t.title,
      custom: true,
      lessons: t.lessons.map((l) => ({
        title: l.title,
        intro: l.body || prompt,
        sections: l.body
          ? []
          : [
              {
                title: 'Build a mental model',
                body: 'Read a source you trust. Close it and explain the main idea in your own words in the notebook. Draw one concrete example.',
              },
              {
                title: 'Test your understanding',
                body: 'Compare your explanation with the source. Write down a correction and turn it into a question. Use Edit lesson to add your reading and answer key.',
              },
            ],
        questions: [
          { prompt: l.question || challenge, hint: prompt, explanation: l.answer || rubric },
        ],
      })),
    })),
  ]
}
export const allLessons = (topics) =>
  topics.flatMap((topic) =>
    topic.lessons.map((lesson, i) => ({ topic, lesson, i, id: topic.id + '-' + i })),
  )
export const allQuestions = (lessons) =>
  lessons.flatMap((item) =>
    item.lesson.questions.map((q, j) => ({ ...item, q, j, qid: item.id + '-' + j })),
  )
export const schedule = (mastered, now = Date.now()) => ({
  mastered,
  due: now + (mastered ? 7 : 1) * day,
})
export const scheduled = (items, state) =>
  items
    .filter((item) => state.answers[item.qid]?.due)
    .sort((a, b) => state.answers[a.qid].due - state.answers[b.qid].due)

function check(ok) {
  if (!ok) throw Error('Invalid backup. Choose a progress file exported from this lab.')
}
function string(s, max = 50000, required = false) {
  check(typeof s === 'string' && s.length <= max && (!required || s.trim()))
  return s
}
function list(arr) {
  check(Array.isArray(arr))
  return arr
}
function entries(obj) {
  check(obj && typeof obj === 'object' && !Array.isArray(obj))
  return Object.entries(obj)
}
export function validate(data) {
  check(data?.version === key)
  const state = empty()
  const ids = new Set()
  state.custom = list(data.custom).map((t) => {
    check(/^user-[a-f0-9-]{36}$/.test(t.id) && !ids.has(t.id))
    ids.add(t.id)
    const lessons = list(t.lessons).map((l) => ({
      title: string(l.title, 100, true),
      body: string(l.body),
      question: string(l.question),
      answer: string(l.answer),
    }))
    check(lessons.length > 0)
    return { id: t.id, title: string(t.title, 60, true), lessons }
  })
  const topics = topicsFor(state)
  const lessons = allLessons(topics)
  const questions = allQuestions(lessons)
  check(topics.some((t) => t.id === data.active))
  state.active = data.active
  for (const [id, i] of entries(data.at)) {
    check(Number.isInteger(i) && i >= 0 && topics.find((t) => t.id === id)?.lessons[i])
    state.at[id] = i
  }
  for (const [id, r] of entries(data.records)) {
    check(
      lessons.some((l) => l.id === id) &&
        typeof r.done === 'boolean' &&
        typeof r.bookmark === 'boolean',
    )
    state.records[id] = { done: r.done, bookmark: r.bookmark, note: string(r.note) }
  }
  for (const [id, a] of entries(data.answers)) {
    const item = questions.find((q) => q.qid === id)
    check(
      item &&
        (a.choice === null ||
          (Number.isInteger(a.choice) && item.q.options?.[a.choice] !== undefined)),
    )
    check(
      typeof a.revealed === 'boolean' &&
        typeof a.mastered === 'boolean' &&
        (a.due === null || (Number.isFinite(new Date(a.due).getTime()) && Number.isFinite(a.due))),
    )
    state.answers[id] = {
      previous: string(a.previous ?? ''),
      choice: a.choice,
      revealed: a.revealed,
      mastered: a.mastered,
      due: a.due,
      attempt: string(a.attempt),
    }
  }
  state.queue = list(data.queue).map((t) => {
    check(typeof t.done === 'boolean')
    return { text: string(t.text, 300, true), done: t.done }
  })
  return state
}
