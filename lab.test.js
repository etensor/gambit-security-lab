import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import curriculum from './curriculum.js'
import { key } from './subject.js'
import { empty, validate, schedule, day, allLessons, allQuestions } from './model.js'
import { rich } from './text.js'

const lessons = allLessons(curriculum)
const questions = allQuestions(lessons)

test('each study path contains complete lessons, examples and both exercise types', () => {
  assert.equal(lessons.length, 24)
  assert.equal(new Set(questions.map((it) => it.qid)).size, 48)
  for (const { lesson } of lessons) {
    assert.ok(lesson.sections.length >= 2)
    assert.ok(lesson.example.prompt && lesson.example.solution)
    assert.equal(lesson.questions.length, 2)
    const [choice, written] = lesson.questions
    assert.equal(new Set(choice.options).size, 4)
    assert.ok(choice.options[choice.correct])
    assert.ok(!written.options)
    for (const q of lesson.questions) assert.ok(q.prompt && q.hint && q.explanation)
    if (lesson.source) assert.equal(new URL(lesson.source.url).protocol, 'https:')
  }
})
test('every embedded expression typesets with the bundled renderer', () => {
  function visit(value) {
    if (typeof value === 'string') rich(value, true)
    else if (value && typeof value === 'object') Object.values(value).forEach(visit)
  }
  visit(curriculum)
  assert.match(rich('$$x^2$$'), /katex-display/)
  assert.match(rich('$\\badcommand$'), /invalid/)
  assert.doesNotMatch(rich('<script>alert(1)</script>'), /<script>/)
})
test('reviews use one and seven day intervals', () => {
  assert.equal(schedule(true, 0).due, 7 * day)
  assert.equal(schedule(false, 0).due, day)
})
test('backups reject the wrong lab, unknown records and invalid positions', () => {
  assert.throws(() => validate({ ...empty(), version: 'other' }))
  assert.throws(() =>
    validate({ ...empty(), records: { bogus: { done: false, note: '', bookmark: false } } }),
  )
  assert.throws(() => validate({ ...empty(), at: { [empty().active]: -1 } }))
  assert.throws(() => validate({ ...empty(), queue: [{ text: 5, done: false }] }))
})
test('study, evaluate, review, take notes and add a personal lesson', async (t) => {
  const { window } = new JSDOM(readFileSync('index.html', 'utf8'), { url: 'http://localhost' })
  t.after(() => window.close())
  const { document, localStorage, FormData } = window
  Object.assign(globalThis, { window, document, localStorage, FormData })
  window.scrollTo = () => {}
  window.HTMLElement.prototype.scrollIntoView = () => {}
  const dialog = document.querySelector('dialog')
  dialog.showModal = () => (dialog.open = true)
  dialog.close = () => (dialog.open = false)
  const errors = []
  window.addEventListener('error', (event) => errors.push(event.message))
  const find = (selector) => document.querySelector(selector)
  const click = (action) => find('[data-action="' + action + '"]').click()
  const type = (selector, value) => {
    const input = find(selector)
    input.value = value
    input.dispatchEvent(new window.Event('input', { bubbles: true }))
  }
  const read = () => validate(JSON.parse(localStorage.getItem(key)))
  await import('./app.js')
  assert.equal(find('h1').textContent, curriculum[0].title)
  assert.match(find('#observation').textContent, /Deny/)
  find('#member').click()
  assert.match(find('#observation').textContent, /Allow/)
  find('#private').click()
  assert.match(find('#observation').textContent, /Allow/)
  find('#gateway').click()
  assert.match(find('#observation').textContent, /Deny/)
  click('experiment')
  assert.equal(document.activeElement, find('.experiment input'))
  type('#search', lessons[1].lesson.title)
  find('#search').dispatchEvent(
    new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
  )
  assert.equal(find('.title h2').textContent, lessons[1].lesson.title)
  click('lesson:' + lessons[0].id)
  click('done')
  assert.equal(read().records[lessons[0].id].done, true)
  click('mode:1')
  click('choice:' + questions[0].q.correct)
  click('check')
  assert.equal(read().answers[questions[0].qid].mastered, true)
  click('exercise:1')
  type('#attempt', 'My proof')
  click('check')
  click('rate:0')
  click('mode:2')
  click('review:' + questions[1].qid)
  assert.equal(read().answers[questions[1].qid].previous, 'My proof')
  click('mode:3')
  type('#note', '$$E=mc^2$$')
  assert.ok(find('.preview .katex-display'))
  click('next')
  click('prev')
  assert.equal(find('#note').value, '$$E=mc^2$$')
  type('#search', 'A personal subject')
  click('add')
  type('[name=body]', 'Read this <img> $x^2$')
  find('#author').requestSubmit()
  assert.equal(find('h1').textContent, 'A personal subject')
  assert.equal(find('.intro img'), null)
  assert.ok(find('.intro .katex'))
  click('queue')
  type('#add-queue input', 'Study idea')
  find('#add-queue').requestSubmit()
  click('toggle:0')
  assert.equal(read().queue[0].done, true)
  assert.equal(read().custom.length, 1)
  assert.deepEqual(errors, [])
})
