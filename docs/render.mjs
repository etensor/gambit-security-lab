// Render the offline build in a clean profile so private work never enters the README.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const profile = mkdtempSync(resolve('dist/docs-'))
try {
  execFileSync(process.env.CHROMIUM || 'chromium', [
    '--headless', '--disable-background-networking', '--no-first-run',
    '--hide-scrollbars', '--window-size=1320,960', '--virtual-time-budget=3000',
    '--user-data-dir=' + profile, '--screenshot=' + resolve('docs/preview.png'),
    pathToFileURL(resolve('dist/offline/index.html')).href,
  ])
} finally {
  rmSync(profile, { recursive: true, force: true })
}
