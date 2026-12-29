import { MongoClient } from 'mongodb'
import { readConfig } from '../config.js'
import { createMemorySessionStore, createMongoSessionStore } from '../services/session-store.js'
import { createMemorySettingsStore, createMongoSettingsStore } from '../services/settings-store.js'
import { createMemoryVisitStore, createMongoVisitStore } from '../services/visit-store.js'
import { createApp } from './app.js'

const config = readConfig(process.env)

if (!config.isProduction) {
  const defaults = [
    !process.env.PASSCODE_HASH && 'the passcode is 246810',
    !process.env.SESSION_SECRET && 'the session secret is new on each start'
  ].filter(Boolean)
  if (defaults.length) console.log(`Development settings: ${defaults.join(', ')}`)
}

let visits = createMemoryVisitStore()
let sessions = createMemorySessionStore()
let settings = createMemorySettingsStore()
if (config.mongoUri) {
  const client = await new MongoClient(config.mongoUri).connect()
  visits = createMongoVisitStore(client.db())
  sessions = createMongoSessionStore(client.db())
  settings = createMongoSettingsStore(client.db())
} else {
  console.log('No MONGODB_URI: visits are not kept after the server stops')
}

const log = entry => console.log(JSON.stringify(entry))

createApp({ config, visits, sessions, settings, log }).listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port}`)
})
