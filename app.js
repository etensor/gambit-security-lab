import { experiment, observe } from './experiment.js'
import {
  BookOpen,
  NotebookPen,
  ListChecks,
  History,
  Bookmark,
  Settings,
  Search,
  Plus,
  Clock3,
  Target,
  CircleCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  FileDown,
  FileUp,
  Trash2,
  Pencil,
  Lightbulb,
  ListTodo,
  Layers3,
  PanelLeft,
  RotateCcw,
  BookMarked,
} from 'lucide'
import { subject, key, icons, placeholder } from './subject.js'
import { illustration } from './art.js'
import { escape as e, rich } from './text.js'
import {
  empty,
  topicsFor,
  allLessons,
  allQuestions,
  schedule,
  scheduled,
  validate,
} from './model.js'

const $ = (selector) => document.querySelector(selector)
function icon(nodes, size = 19) {
  const shapes = nodes
    .map(
      ([name, attrs]) =>
        `<${name} ${Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ')}/>`,
    )
    .join('')
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`
}
const button = (action, label, symbol, cls = '', attrs = '') =>
  `<button data-action="${action}" class="${cls}" ${attrs}>${symbol ? icon(symbol) : ''}${label}</button>`
const tool = (action, label, symbol, cls = '', attrs = '') =>
  button(action, '', symbol, 'tool ' + cls, `aria-label="${label}" title="${label}" ${attrs}`)
const modes = [
  ['Learn', BookOpen],
  ['Practice', ListChecks],
  ['Review', History],
  ['Notebook', NotebookPen],
]
const badge = (count) => (count ? `<span class="badge">${count}</span>` : '')
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's')
const date = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const dialog = $('dialog')
let timer
function toast(message) {
  clearTimeout(timer)
  $('#toast').textContent = message
  $('#toast').hidden = false
  timer = setTimeout(() => ($('#toast').hidden = true), 4000)
}
let blocked = false
let state = empty(),
  mode = 0,
  exercise = 0,
  topics,
  lessons,
  questions,
  item,
  record
try {
  const raw = localStorage.getItem(key)
  if (raw) state = validate(JSON.parse(raw))
} catch {
  blocked = true
  toast('Could not read saved progress. Saving is paused until a valid backup is imported.')
}
function save() {
  if (blocked) return
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    toast('Browser storage unavailable. Export before closing.')
  }
}
function update() {
  topics = topicsFor(state)
  lessons = allLessons(topics)
  questions = allQuestions(lessons)
  item = lessons.find((l) => l.topic.id === state.active && l.i === (state.at[state.active] ?? 0))
  record = state.records[item.id] ??= { done: false, bookmark: false, note: '' }
}
const fresh = () => ({
  previous: '',
  choice: null,
  revealed: false,
  mastered: false,
  due: null,
  attempt: '',
})
const reviews = () => scheduled(questions, state)
const done = (t) => t.lessons.filter((_, i) => state.records[t.id + '-' + i]?.done).length
function navigate(next = mode, lesson = item, j = 0) {
  state.active = lesson.topic.id
  state.at[state.active] = lesson.i
  mode = next
  exercise = j
  $('#search').value = ''
  document.body.classList.remove('browsing')
  dialog.close()
  render()
  window.scrollTo(0, 0)
  $('#page').focus({ preventScroll: true })
}
function renderTopics() {
  const query = $('#search').value.trim().toLowerCase()
  const html = topics
    .map((topic, index) => {
      const active = topic.id === item.topic.id
      const match = topic.title.toLowerCase().includes(query)
      const filtered = topic.lessons
        .map((l, i) =>
          (query ? !l.title.toLowerCase().includes(query) : !active)
            ? ''
            : button(
                'lesson:' + topic.id + '-' + i,
                e(l.title),
                state.records[topic.id + '-' + i]?.done ? CircleCheck : null,
                'subtopic',
                `aria-current="${active && i === item.i}"`,
              ),
        )
        .join('')
      if (!match && !filtered) return ''
      const percent = Math.round((100 * done(topic)) / topic.lessons.length)
      const mark =
        percent === 100
          ? icon(CircleCheck, 16)
          : `<span title="${percent}% completed" class="ring" style="--pct:${percent}%"></span>`
      return (
        button(
          'topic:' + topic.id,
          `<span>${e(topic.title)}</span>${mark}`,
          icons[index] ?? BookMarked,
          'topic',
          `aria-current="${active}"`,
        ) + filtered
      )
    })
    .join('')
  $('#topics').innerHTML = html || '<p>No matching topics.</p>'
  if (query)
    $('#topics').insertAdjacentHTML('beforeend', button('add', 'Create topic', Plus, 'soft'))
}
function recommendation() {
  const due = reviews().find((it) => state.answers[it.qid].due <= Date.now())
  if (due) return button('review:' + due.qid, 'Review due exercise', History, 'soft')
  const next = questions.find((it) => !state.answers[it.qid]?.mastered)
  if (!next || !Object.values(state.answers).some((a) => a.due)) return ''
  return button('resume:' + next.qid, 'Continue practice', ListChecks, 'soft')
}
function renderProgress() {
  const read = lessons.filter((l) => state.records[l.id]?.done).length
  const mastered = questions.filter((q) => state.answers[q.qid]?.mastered).length
  const percent = Math.round((100 * read) / lessons.length)
  $('#progress').innerHTML = `<div class="row"><h3>Your progress</h3><b>${percent}%</b></div>
  <progress aria-label="Lessons completed" max="${lessons.length}" value="${read}"></progress>
  <div>${read} of ${lessons.length} lessons completed</div><div>${mastered} of ${questions.length} exercises mastered</div>${recommendation()}`
}
const artwork = illustration()
function hero() {
  const { topic } = item
  const count = topic.lessons.reduce((n, l) => n + l.questions.length, 0)
  const length = topic.lessons.reduce((n, l) => n + (l.minutes ?? 0), 0)
  $('#hero').innerHTML = `<div class="grid"></div>${artwork}<div class="copy">
  <div class="overline"><i></i>${topic.custom ? 'Personal topic' : subject}</div>
  <h1 class="${topic.title.length > 15 ? 'long' : ''}">${e(topic.title)}</h1>
  <div class="metadata"><span>${icon(BookOpen, 17)}${plural(topic.lessons.length, 'lesson')}</span>
  <span>${icon(Target, 17)}${plural(count, 'exercise')}</span>
  ${length ? `<span>${icon(Clock3, 17)}${length} min</span>` : ''}</div></div>`
}
function lessonBar() {
  const { topic, i } = item
  return `<div class="row lessonbar">
  <button data-action="lessons" class="selector">${icon(Layers3)} Lesson ${i + 1} of ${topic.lessons.length} ${icon(ChevronDown, 16)}</button>
  <div class="group">${tool('prev', 'Previous lesson', ChevronLeft, 'border', i === 0 ? 'disabled' : '')}
  ${tool('next', 'Next lesson', ChevronRight, 'border', i + 1 === topic.lessons.length ? 'disabled' : '')}</div>
  </div>`
}
function learn() {
  const { lesson: l, topic } = item
  return (
    lessonBar() +
    `<div class="content"><div class="row title">
    <h2>${e(l.title)}</h2>
    ${tool('bookmark', record.bookmark ? 'Remove bookmark' : 'Bookmark lesson', Bookmark, '', `aria-pressed="${record.bookmark}"`)}</div>
    <div class="intro prose">${rich(l.intro)}</div>
    ${experiment(item.id) ? button('experiment', 'Try the interactive example', Target, 'soft') : ''}
    ${topic.custom ? `<div class="group">${button('edit', 'Edit lesson', Pencil, 'border')}${button('new', 'Add lesson', Plus, 'border')}${tool('delete', 'Delete topic', Trash2)}</div>` : ''}
    ${l.sections.map((s) => `<h3>${e(s.title)}</h3><div class="prose">${rich(s.body)}</div>`).join('')}
    ${experiment(item.id)}
    ${
      l.example
        ? `<section class="example"><h3>${icon(Lightbulb, 21)}Worked example</h3>
      <div class="prose">${rich(l.example.prompt)}</div><details><summary>Show solution</summary><div class="prose">${rich(l.example.solution)}</div></details></section>`
        : ''
    }
    ${l.source ? `<p class="source">Further reading · <a href="${e(l.source.url)}" target="_blank" rel="noopener noreferrer">${e(l.source.title)}</a></p>` : ''}
    <div class="actions">${button('done', record.done ? 'Completed' : 'Mark complete', Check, record.done ? 'soft' : 'border', `aria-pressed="${record.done}"`)}
    ${button('mode:1', 'Practice lesson', ListChecks, 'primary')}</div>
  </div>`
  )
}
function practice() {
  const { q, qid } = questions.find((q) => q.id === item.id && q.j === exercise)
  const a = (state.answers[qid] ??= fresh())
  const mc = !!q.options
  const checked = mc && a.choice === q.correct
  const response = mc
    ? q.options
        .map((label, index) =>
          button(
            'choice:' + index,
            `<b>${String.fromCharCode(65 + index)}</b><span>${rich(label)}</span>`,
            null,
            'option ' +
              (a.revealed
                ? index === q.correct
                  ? 'correct'
                  : index === a.choice
                    ? 'wrong'
                    : ''
                : ''),
            `aria-pressed="${index === a.choice}" ${a.revealed ? 'disabled' : ''}`,
          ),
        )
        .join('')
    : `<label for="attempt">Your solution</label>${editor('attempt', a.attempt, a.revealed)}`
  return (
    lessonBar() +
    `<div class="content">
    <h2>${e(item.lesson.title)}</h2>
    <div class="group tabs">${item.lesson.questions.map((_, j) => button('exercise:' + j, 'Exercise ' + (j + 1), null, j === exercise ? 'soft' : 'border')).join('')}</div>
    <div class="prose prompt">${rich(q.prompt)}</div>${response}
    ${a.previous ? '<details><summary>Previous attempt</summary><div class="prose">' + rich(a.previous) + '</div></details>' : ''}
    ${
      a.revealed
        ? `<section class="example"><h3>${mc ? (checked ? 'Correct' : 'Review the reasoning') : 'Compare your solution'}</h3><div class="prose">${rich(q.explanation)}</div>
    ${a.due ? `<p>${a.mastered ? 'Mastered' : 'Needs practice'} · Review ${date(a.due)}</p>` : ''}</section>
    <div class="group">${button('retry', 'Try again', RotateCcw, 'border')}
    ${mc ? '' : button('rate:0', 'Needs practice', null, 'border') + button('rate:1', 'Mark mastered', Check, 'soft')}</div>
    <div class="actions">${button('mode:0', 'Read lesson', BookOpen, 'border')}${button('advance', exercise + 1 < item.lesson.questions.length ? 'Next exercise' : 'Next lesson', null, 'primary')}</div>`
        : `<details><summary>Show hint</summary><div class="prose">${rich(q.hint)}</div></details>
    ${button('check', mc ? 'Check answer' : 'Compare solution', Check, 'primary', mc && a.choice === null ? 'disabled' : '')}`
    }
    </div>`
  )
}
function review() {
  const list = reviews()
  const due = list.filter((it) => state.answers[it.qid].due <= Date.now())
  const rows = (items) =>
    items
      .map((it) =>
        button(
          'review:' + it.qid,
          `<span>${e(it.lesson.title)}<small>${e(it.topic.title)} · Exercise ${it.j + 1} · ${date(state.answers[it.qid].due)}</small></span>`,
          RotateCcw,
          'list-row',
        ),
      )
      .join('')
  return `<div class="content"><h2>Review schedule</h2><p>Revisit difficult exercises tomorrow and mastered ones in a week. Choose any exercise to practice it early.</p>
    <h3>Due today ${badge(due.length)}</h3>${rows(due) || '<p>No exercises due.</p>'}
    ${list.length > due.length ? '<h3>Upcoming</h3>' + rows(list.slice(due.length)) : ''}
    ${!list.length ? button('mode:1', 'Start practicing', ListChecks, 'primary') : ''}</div>`
}
function editor(id, value, readonly = false) {
  return `<textarea id="${id}" maxlength="50000" placeholder="Write here…" ${readonly ? 'readonly' : ''}>${e(value)}</textarea>
  <small>Use $x^2$ for inline math or $$x^2$$ for display math.</small>
  <div class="preview prose">${rich(value)}</div>`
}
function savedList() {
  const saved = lessons.filter((l) => state.records[l.id]?.bookmark || state.records[l.id]?.note)
  return (
    saved
      .map((it) =>
        button(
          'note:' + it.id,
          `<span>${e(it.lesson.title)}<small>${e(it.topic.title)}</small></span>`,
          state.records[it.id].bookmark ? Bookmark : NotebookPen,
          'list-row',
        ),
      )
      .join('') || '<p>Bookmark a lesson or write a note to save it here.</p>'
  )
}
function notebook() {
  return (
    lessonBar() +
    `<div class="content"><h2>${e(item.lesson.title)}</h2>
    <label for="note">Lesson notes</label>${editor('note', record.note)}
    <h3>Saved lessons and notes</h3><div id="saved">
    ${savedList()}</div>
    ${button('mode:0', 'Read lesson', BookOpen, 'border')}</div>`
  )
}
function render() {
  update()
  const due = reviews().filter((q) => state.answers[q.qid].due <= Date.now()).length
  $('#modes').innerHTML = modes
    .map(([name, symbol], i) =>
      button(
        'mode:' + i,
        name + (i === 2 ? badge(due) : ''),
        symbol,
        '',
        `aria-current="${mode === i}"`,
      ),
    )
    .join('')
  $('.tools').innerHTML =
    button('queue', 'Queue' + badge(state.queue.filter((t) => !t.done).length), ListTodo, 'queue') +
    tool('settings', 'Progress settings', Settings)
  renderTopics()
  renderProgress()
  hero()
  $('#page').innerHTML = [learn, practice, review, notebook][mode]()
  observe()
  if (blocked)
    $('#progress').insertAdjacentHTML(
      'beforeend',
      '<p>Saving paused. Import a valid backup in settings to resume.</p>',
    )
  save()
}

function modal(title, body) {
  dialog.innerHTML = `<div class="row"><h2 id="dialog-title">${title}</h2>${tool('close', 'Close', X)}</div>${body}`
  if (!dialog.open) dialog.showModal()
  dialog.querySelector('[autofocus]')?.focus()
}
function lessonList() {
  modal(
    e(item.topic.title),
    item.topic.lessons
      .map((l, i) =>
        button(
          'lesson:' + item.topic.id + '-' + i,
          `<span>${e(l.title)}</span>`,
          state.records[item.topic.id + '-' + i]?.done ? CircleCheck : BookOpen,
          'list-row',
          `aria-current="${i === item.i}"`,
        ),
      )
      .join(''),
  )
}
function queue() {
  modal(
    'Learning queue',
    `<p>Save a topic, question or resource for later.</p><form id="add-queue" class="group">
    <input autofocus required maxlength="300" aria-label="Topic, question or resource" placeholder="What’s next?">
    <button class="primary">Add</button></form>
    ${state.queue
      .map(
        (t, i) => `<div class="row task">
    ${tool('toggle:' + i, t.done ? 'Reopen' : 'Mark done', t.done ? CircleCheck : Check, 'border')}
    <span class="${t.done ? 'strike' : ''}">${e(t.text)}</span>
    ${tool('fromqueue:' + i, 'Create topic', Plus)}${tool('remove:' + i, 'Remove', Trash2)}</div>`,
      )
      .join('')}`,
  )
  $('#add-queue').onsubmit = (event) => {
    event.preventDefault()
    const text = event.target.querySelector('input').value.trim()
    if (text) {
      state.queue.push({ text, done: false })
      save()
      queue()
    }
  }
}
function edit(action, initial = '') {
  const creating = action === 'add'
  const topic = state.custom.find((t) => t.id === state.active)
  const current = action === 'edit' ? topic.lessons[item.i] : null
  const field = (name, label, value, hint, limit) =>
    `<label>${label}${
      limit
        ? `<input name="${name}" required maxlength="${limit}" placeholder="${hint}" value="${e(value ?? '')}" autofocus>`
        : `<textarea name="${name}" maxlength="50000" placeholder="${hint}">${e(value ?? '')}</textarea>`
    }</label>`
  modal(
    creating ? 'Create topic' : current ? 'Edit lesson' : 'Add lesson',
    `<form id="author">
      ${creating ? field('topic', 'Topic name', initial.slice(0, 60), placeholder, 60) : ''}
      ${creating ? '<label>First lesson title<input name="title" maxlength="100" placeholder="Introduction"></label>' : field('title', 'Lesson title', current?.title, 'Lesson title', 100)}
      <p>Start with a guided outline or add your own material. You can edit this lesson later.</p>
      ${field('body', 'Reading', current?.body, 'Paste study material or a worked example…')}
      ${field('question', 'Practice question', current?.question, 'What should you recall?')}
      ${field('answer', 'Solution', current?.answer, 'Include the reasoning behind your answer.')}
      <small>Use $…$ or $$…$$ for LaTeX.</small>
      <button class="primary">${creating ? 'Create topic' : 'Save lesson'}</button>
    </form>`,
  )
  $('#author').onsubmit = (event) => {
    event.preventDefault()
    const fields = Object.fromEntries(
      [...new FormData(event.target)].map(([k, v]) => [k, v.trim()]),
    )
    const { topic: name, title, body, question, answer } = fields
    if ((creating && !name) || (!creating && !title)) return
    const lesson = { title: title || 'Introduction', body, question, answer }
    if (creating) {
      const id = 'user-' + crypto.randomUUID()
      state.custom.push({ id, title: name, lessons: [lesson] })
      state.active = id
    } else if (current) {
      if (current.question !== question || current.answer !== answer) {
        if (
          state.answers[item.id + '-0'] &&
          !confirm('Clear the previous attempt and review date for this updated question?')
        )
          return
        delete state.answers[item.id + '-0']
      }
      topic.lessons[item.i] = lesson
    } else {
      state.at[topic.id] = topic.lessons.length
      topic.lessons.push(lesson)
    }
    update()
    navigate(0)
  }
}
function settings() {
  modal(
    'Progress settings',
    `<p>Lessons, attempts, notes and your queue save in this browser on this address. Export a backup before switching browsers or ports.</p>
    <div class="group">${button('export', 'Export progress', FileDown, 'primary')}
    <label class="border upload">${icon(FileUp)} Import progress<input id="import" type="file" accept=".json,application/json"></label></div>
    <p id="error" role="alert"></p>`,
  )
  $('#import').onchange = async (event) => {
    const input = event.target,
      file = input.files[0]
    if (!file) return
    try {
      const restored = validate(JSON.parse(await file.text()))
      if (!confirm('Replace all progress, notes and personal topics in this lab with the backup?'))
        return
      blocked = false
      state = restored
      update()
      navigate(0)
      toast('Backup restored.')
    } catch {
      $('#error').textContent = 'Could not restore this file. Choose a valid backup from this lab.'
    } finally {
      input.value = ''
    }
  }
}
function download() {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }),
  )
  link.download = key + '-progress.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
function retry(q) {
  const a = state.answers[q.qid]
  if (a?.revealed)
    Object.assign(a, {
      previous: a.attempt || q.q.options?.[a.choice] || a.previous,
      choice: null,
      revealed: false,
      attempt: '',
    })
  navigate(1, q, q.j)
}
document.addEventListener('click', (event) => {
  const control = event.target.closest('[data-action]')
  if (!control) return
  const [action, value] = control.dataset.action.split(':')
  const index = Number(value)
  const here = lessons.indexOf(item)
  const task = questions.find((it) => it.id === item.id && it.j === exercise)
  const answer = state.answers[task.qid]
  switch (action) {
    case 'experiment':
      $('.experiment input')?.focus({ preventScroll: true })
      $('.experiment')?.scrollIntoView({ block: 'center' })
      return
    case 'mode':
      return navigate(index)
    case 'topic':
      return navigate(
        mode === 2 ? 0 : mode,
        lessons.find((l) => l.topic.id === value && l.i === (state.at[value] ?? 0)),
      )
    case 'lessons':
      return lessonList()
    case 'note':
    case 'lesson':
      return navigate(
        action === 'note' ? 3 : mode === 2 ? 0 : mode,
        lessons.find((l) => l.id === value),
      )
    case 'prev':
      return navigate(mode, lessons[here - 1])
    case 'next':
      return navigate(mode, lessons[here + 1])
    case 'exercise':
      return navigate(1, item, index)
    case 'advance':
      return exercise + 1 < item.lesson.questions.length
        ? navigate(1, item, exercise + 1)
        : navigate(0, lessons[(here + 1) % lessons.length])
    case 'retry':
      return retry(task)
    case 'resume':
    case 'review':
      return retry(questions.find((q) => q.qid === value))
    case 'choice':
      answer.choice = index
      document
        .querySelectorAll('.option')
        .forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)))
      $('[data-action="check"]').disabled = false
      return save()
    case 'check':
      answer.revealed = true
      if (task.q.options) Object.assign(answer, schedule(answer.choice === task.q.correct))
      break
    case 'rate':
      Object.assign(answer, schedule(!!index))
      break
    case 'bookmark':
      record.bookmark = !record.bookmark
      toast(record.bookmark ? 'Saved in Notebook' : 'Bookmark removed')
      break
    case 'done':
      record.done = !record.done
      break
    case 'settings':
      return settings()
    case 'export':
      return download()
    case 'close':
      dialog.close()
      break
    case 'queue':
      return queue()
    case 'toggle':
      state.queue[index].done = !state.queue[index].done
      save()
      return queue()
    case 'remove':
      state.queue.splice(index, 1)
      save()
      return queue()
    case 'fromqueue':
      return edit('add', state.queue[index].text)
    case 'add':
      return edit('add', $('#search').value.trim())
    case 'edit':
    case 'new':
      return edit(action)
    case 'delete': {
      if (!confirm('Delete this personal topic and all its lessons, notes and attempts?')) return
      const id = state.active
      state.custom = state.custom.filter((t) => t.id !== id)
      delete state.at[id]
      for (const store of [state.records, state.answers]) {
        for (const k in store) if (k.startsWith(id + '-')) delete store[k]
      }
      return navigate(0, lessons[0])
    }
  }
  render()
  if (action === 'check') $('.example')?.scrollIntoView({ block: 'nearest' })
})
dialog.addEventListener('close', () => {
  if (!dialog.open) render()
})
document.addEventListener('input', (event) => {
  const { id, value } = event.target
  if (event.target.closest('.experiment')) return observe()
  if (id === 'search') return renderTopics()
  if (id === 'attempt' || id === 'note') {
    if (id === 'note') {
      const refresh = Boolean(record.note) !== Boolean(value)
      record.note = value
      if (refresh) $('#saved').innerHTML = savedList()
    } else state.answers[item.id + '-' + exercise].attempt = value
    $('.preview').innerHTML = rich(value)
    save()
  }
})
$('#create').innerHTML = icon(Plus, 20)
$('#create').dataset.action = 'add'
$('.search').insertAdjacentHTML('afterbegin', icon(Search, 18))
$('#browse').innerHTML = icon(PanelLeft) + ' Browse topics'
$('#browse').onclick = () => {
  if (document.body.classList.toggle('browsing')) $('#search').focus()
}
document.addEventListener('keydown', (event) => {
  if (dialog.open) return
  if (event.key === 'Escape') document.body.classList.remove('browsing')
  if (
    event.key === '/' &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !event.target.matches('input,textarea')
  ) {
    event.preventDefault()
    document.body.classList.add('browsing')
    $('#search').focus()
  }
  if (event.key === 'Enter' && event.target === $('#search')) {
    const query = event.target.value.trim().toLowerCase()
    const exact = [...document.querySelectorAll('#topics button')].find(
      (b) => b.textContent.trim().toLowerCase() === query,
    )
    const target = exact ?? $('#topics .subtopic') ?? $('#topics button')
    target?.click()
  }
})
render()
