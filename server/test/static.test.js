import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from '../src/app.js'

const PAGE = '<!doctype html><app-root></app-root>'

async function start(t) {
  const appDir = await mkdtemp(join(tmpdir(), 'built-app-'))
  await writeFile(join(appDir, 'index.html'), PAGE)
  await writeFile(join(appDir, 'ngsw.json'), '{}')
  await writeFile(join(appDir, 'main.js'), 'export {}')
  const server = createApp({ appDir }).listen(0)
  t.after(async () => {
    server.close()
    await rm(appDir, { recursive: true, force: true })
  })
  await new Promise(resolve => server.once('listening', resolve))
  const base = `http://localhost:${server.address().port}`
  return path => fetch(`${base}${path}`)
}

test('an app address returns the page', async t => {
  const get = await start(t)
  for (const path of ['/', '/visit/abc/dig', '/index.html']) {
    const res = await get(path)
    assert.equal(res.status, 200, path)
    assert.equal(await res.text(), PAGE, path)
    assert.equal(res.headers.get('cache-control'), 'no-cache', path)
  }
})

test('the service worker list is never cached, other files are served', async t => {
  const get = await start(t)
  assert.equal((await get('/ngsw.json')).headers.get('cache-control'), 'no-cache')
  const file = await get('/main.js')
  assert.equal(await file.text(), 'export {}')
  assert.notEqual(file.headers.get('cache-control'), 'no-cache')
})

test('an unknown API address returns JSON 404', async t => {
  const get = await start(t)
  for (const path of ['/api/v1/nothing', '/api', '/API/other']) {
    const res = await get(path)
    assert.equal(res.status, 404, path)
    assert.deepEqual(await res.json(), { error: 'not_found' }, path)
  }
})
