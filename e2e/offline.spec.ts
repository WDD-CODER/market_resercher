import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { Page, expect, test } from '@playwright/test'
import { openApp } from './open-app'

// Runs against the production build, so it needs `pnpm run build` and no running app:
// it starts its own server, with visits in memory and the development passcode.
const BUILT = 'dist/market_resercher/browser'
const PORT = 4295

let server: Server

test.use({ baseURL: `http://localhost:${PORT}` })

test.beforeAll(async () => {
  const { createApp } = await import('../server/src/app.js')
  server = createApp({ appDir: `${process.cwd()}/${BUILT}` }).listen(PORT)
  await once(server, 'listening')
  expect((server.address() as AddressInfo).port).toBe(PORT)
})

test.afterAll(() => {
  server.closeAllConnections()
  server.close()
})

/** Waits until the tablet holds every file of the built app. */
async function appIsKept(page: Page): Promise<void> {
  const list = JSON.parse(await readFile(`${BUILT}/ngsw.json`, 'utf8'))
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

test('008 an open visit reopens without a connection', async ({ page, context }) => {
  test.setTimeout(120_000)
  await openApp(page)
  await page.getByRole('button', { name: 'ביקור חדש' }).click()
  await page.locator('[name="name"]').fill('בדיקה')
  await page.locator('[name="kind"]').fill('התקנת מזגנים')
  await page.getByRole('button', { name: 'מתחילים' }).click()
  await expect(page).toHaveURL(/\/visit\/[^/]+\/hunt$/)
  const question = page.getByRole('heading', { level: 1 })
  const asked = await question.innerText()
  await appIsKept(page)
  await expect(page.getByText('נשמר', { exact: true })).toBeVisible()

  await context.setOffline(true)
  server.closeAllConnections()
  server.close()
  await page.reload()

  await expect(question).toHaveText(asked)
  await expect(page).toHaveURL(/\/visit\/[^/]+\/hunt$/)
  await page.screenshot({ path: 'e2e/screens/008-offline.png', fullPage: true })
})
