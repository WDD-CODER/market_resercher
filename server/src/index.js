import { MongoClient } from 'mongodb'
import { readConfig } from '../config.js'
import { createMemorySessionStore, createMongoSessionStore } from '../services/session-store.js'
import { createApp } from './app.js'

const config = readConfig(process.env)

if (!config.isProduction) {
  const defaults = [
    !process.env.PASSCODE_HASH && 'the passcode is 246810',
    !process.env.SESSION_SECRET && 'the session secret is new on each start'
  ].filter(Boolean)
  if (defaults.length) console.log(`Development settings: ${defaults.join(', ')}`)
}

let sessions = createMemorySessionStore()
if (config.mongoUri) {
  const client = await new MongoClient(config.mongoUri).connect()
  sessions = createMongoSessionStore(client.db())
}

const log = entry => console.log(JSON.stringify(entry))

createApp({ config, sessions, log }).listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port}`)
})
