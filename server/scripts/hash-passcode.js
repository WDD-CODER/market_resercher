import { createInterface } from 'node:readline/promises'
import { hashPasscode } from '../utils/passcode.js'

const prompt = createInterface({ input: process.stdin, output: process.stderr })
const passcode = (await prompt.question('Passcode: ')).trim()
prompt.close()

if (!passcode) {
  console.error('A passcode cannot be empty.')
  process.exit(1)
}

console.log(`PASSCODE_HASH=${hashPasscode(passcode)}`)
