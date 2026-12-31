# Gambit Security Lab

Practice defensive cybersecurity through design decisions, worked scenarios and primary references. In the first lesson, change the evidence available to a document service to see when it grants read access.

The eight topics include 24 guided lessons and 48 exercises. Each lesson pairs an automatically checked question with a written exercise and a worked solution for self-assessment.

## Run locally

Use Node.js 24.15+ on the 24.x line or Node.js 26 with npm.

```sh
npm ci
npm run dev
```

Open [localhost:5174](http://localhost:5174). Keep the same browser profile and port to return to your progress. Vite serves the app locally. Fonts and KaTeX are installed with npm.

## Study workflow

1. Press `/` to search topics and lesson titles. Choose a topic, then open the lesson menu to jump ahead.
2. Read the explanation, try the worked example before opening the solution and mark the lesson complete. Use **Notebook** for notes and bookmarks.
3. In **Practice**, pick an answer or write a solution. Compare written work against the reasoning and mark it yourself. **Review** schedules difficult problems after one day and mastered ones after seven days.
4. Use **Queue** to keep questions or reading for later. Use **+** in Topics to create a topic, then add your own reading, practice prompts and solutions. With only a title, you get a study outline to fill in. The app does not generate factual lessons for arbitrary subjects.

Use `$x^2$` for inline math and `$$\int_0^1 x^2\,dx = \frac13$$` for a displayed equation. KaTeX renders supported LaTeX directly in the browser.

## Backups and development

The settings gear exports a JSON backup with your custom topics, notes, attempts and queue. Import validates a backup for this lab and asks before replacing progress. Keep personal backups outside Git. There is no account or cloud sync.

```sh
npm test
npm run build
```

The tests exercise the curriculum, equation renderer, scheduling, backup validation and a study session in jsdom. The static build goes to `dist/`. Stop the dev server before using `npm run preview` on the same port.

The lessons live in `curriculum.js`. Keep topic IDs and lesson and question order stable when editing to preserve saved progress. `model.js` defines storage and review logic, and `experiment.js` contains the first interactive example.
