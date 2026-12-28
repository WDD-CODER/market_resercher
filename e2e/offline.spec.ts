import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import type { Server } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Page, expect, test } from '@playwright/test'
import { openApp } from './open-app'

// Runs against the production build, so it needs `pnpm run build` and no running app: it starts its
// own server on a copy of the build, with visits in memory and the development passcode.
const BUILT = 'dist/market_resercher/browser'
const PORT = 4295

let server: Server
let dir: string

test.use({ baseURL: `http://localhost:${PORT}` })
// The second test stops the server, so the two run in this order in one worker.
test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'built-app-'))
  await cp(BUILT, dir, { recursive: true })
  const { createApp } = await import('../server/src/app.js')
  server = createApp({ appDir: dir }).listen(PORT)
  await once(server, 'listening')
})

test.afterAll(async () => {
  stopServer()
  await rm(dir, { recursive: true, force: true })
})

function stopServer(): void {
  server.closeAllConnections()
  server.close()
}

/** Waits until the tablet holds every file of the built app. */
async function appIsKept(page: Page): Promise<void> {
  const list = JSON.parse(await readFile(`${dir}/ngsw.json`, 'utf8'))
  const files: string[] = list.assetGroups.flatMap((group: { urls: string[] }) => group.urls)
  const missing = () =>
    page.evaluate(async (wanted) => {
      const kept: string[] = []
      for (const name of await caches.keys()) {
        const cache = await caches.open(name)
        for (const request of await cache.keys()) kept.push(new URL(request.url).pathname)
      }
      return wanted.filter((file) => !kept.includes(file))
    }, files)
  await expect.poll(missing, { timeout: 60_000 }).toEqual([])
}

/** Ships another version: a changed page, and the file list that names it. */
async function shipNewVersion(): Promise<void> {
  const page = (await readFile(`${dir}/index.html`, 'utf8')).replace(
    '<head>',
    '<head><meta name="shipped" content="again">',
  )
  const list = JSON.parse(await readFile(`${dir}/ngsw.json`, 'utf8'))
  list.hashTable['/index.html'] = createHash('sha1').update(page).digest('hex')
  await writeFile(`${dir}/index.html`, page)
  await writeFile(`${dir}/ngsw.json`, JSON.stringify(list))
}

/** Has the worker fetch the newest version now, and waits until the tablet holds its page. */
async function newVersionArrives(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    registration.active?.postMessage({ action: 'CHECK_FOR_UPDATES', nonce: 1 })
  })
  const holds = () =>
    page.evaluate(async () => {
      for (const name of await caches.keys()) {
        const cache = await caches.open(name)
        for (const request of await cache.keys()) {
          if (!request.url.endsWith('/index.html')) continue
          if ((await (await cache.match(request))!.text()).includes('name="shipped"')) return true
        }
      }
      return false
    })
  await expect.poll(holds, { timeout: 60_000 }).toBe(true)
}

async function startVisit(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await expect(page).toHaveURL(/\/visit\/[^/]+\/business$/)
}

test('008 a new version waits for the visits list', async ({ page }) => {
  test.setTimeout(120_000)
  await openApp(page)
  await appIsKept(page)
  // From here on the worker controls the page, as on every opening after the first.
  await page.reload()
  await startVisit(page)
  await page.evaluate(() => Object.assign(window, { sameDocument: true }))

  await shipNewVersion()
  await newVersionArrives(page)
  await expect(page.locator('[name="name"]')).toBeVisible()
  expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true)

  await page.goBack()

  await expect(page.locator('meta[name="shipped"]')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'הביקורים שלי' })).toBeVisible()
})

test('008 an open visit reopens without a connection', async ({ page, context }) => {
  test.setTimeout(120_000)
  await openApp(page)
  await startVisit(page)
  await page.locator('[name="name"]').fill('בדיקה')
  await page.locator('[name="kind"]').fill('התקנת מזגנים')
  await page.getByRole('button', { name: 'מתחילים' }).click()
  await expect(page).toHaveURL(/\/visit\/[^/]+\/hunt$/)
  const question = page.getByRole('heading', { level: 1 })
  const asked = await question.innerText()
  await appIsKept(page)
  await expect(page.getByText('נשמר', { exact: true })).toBeVisible()

  await context.setOffline(true)
  stopServer()
  await page.reload()

  await expect(question).toHaveText(asked)
  await expect(page).toHaveURL(/\/visit\/[^/]+\/hunt$/)
  await page.screenshot({ path: 'e2e/screens/008-offline.png', fullPage: true })
})
