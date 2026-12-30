import Anthropic from '@anthropic-ai/sdk'
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'

/* The AI for measuring: the app's own calls with the price counted, and one plain call for the player and the graders. */

const PRICE = { 'claude-haiku-5-5': [0.1, 0.5], 'claude-sonnet-5-6': [2, 10], 'claude-opus-5-6': [4, 20] }
const RUNS = new URL('./runs/', import.meta.url)
const LEDGER = new URL('spent.csv', RUNS)
const CAP = Number(process.env.EVAL_CAP ?? 25)
mkdirSync(RUNS, { recursive: true })

export const spentSoFar = () =>
  existsSync(LEDGER)
    ? readFileSync(LEDGER, 'utf8')
        .trim()
        .split('\n')
        .reduce((sum, line) => sum + Number(line.split(',')[1]), 0)
    : 0
let total = spentSoFar()
let now = 0
export const spentNow = () => now

function pay(model, usage, what) {
  const [read, write] = PRICE[model]
  const input = usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) / 10
  const searches = usage.server_tool_use?.web_search_requests ?? 0
  const cost = (input * read + usage.output_tokens * write) / 1e6 + searches * 0.01
  total += cost
  now += cost
  appendFileSync(LEDGER, `${what},${cost.toFixed(5)}\n`)
}

const check = () => {
  if (total > CAP) throw new Error(`the limit of $${CAP} for all measuring is reached`)
}

/** A client for the app's own `createAskClaude` and `createSearchClaude` that also counts what was paid. */
export const countingClient = what => apiKey => {
  const { messages } = new Anthropic({ apiKey, maxRetries: 3 })
  const counted = (params, message) => {
    pay(params.model, message.usage, what)
    return message
  }
  return {
    messages: {
      create: async (params, options) => {
        check()
        return counted(params, await messages.create(params, options))
      },
      stream: (params, options) => ({
        finalMessage: async () => {
          check()
          return counted(params, await messages.stream(params, options).finalMessage())
        }
      })
    }
  }
}

export async function ask({ model, system, input, schema, effort = 'low', what }) {
  const { messages } = countingClient(what)(process.env.CLAUDE_KEY_MAIN)
  for (let attempt = 1; ; attempt++) {
    const message = await messages
      .stream({
        model,
        max_tokens: 16000,
        system,
        messages: [{ role: 'user', content: input }],
        output_config: { effort, format: { type: 'json_schema', schema } }
      })
      .finalMessage()
    try {
      return JSON.parse(message.content.find(block => block.type === 'text').text)
    } catch (error) {
      if (attempt === 2) throw error
    }
  }
}
