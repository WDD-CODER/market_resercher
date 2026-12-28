import { AiError, MODELS } from './claude.js'

/* Which key and model are active, and whether today has a call left. */

export function createAiGate({ config, settings, askClaude, now }) {
  const keyNames = Object.keys(config.claudeKeys).sort()
  const today = () => new Date(now()).toISOString().slice(0, 10)

  /** Before anything was chosen, the first key and the first model are used. */
  async function choice() {
    const stored = await settings.choice()
    const activeKey = stored ? stored.activeKey : keyNames[0]
    return {
      activeKey: keyNames.includes(activeKey) ? activeKey : null,
      model: MODELS.includes(stored?.model) ? stored.model : MODELS[0]
    }
  }

  return {
    keyNames,
    choice,
    usedToday: () => settings.usedOn(today()),
    /** One counted call with the active key; throws an `AiError` when there is none to make. */
    async ask(request) {
      const { activeKey, model } = await choice()
      if (!activeKey) throw new AiError('off')
      if (!(await settings.take(today(), config.aiDailyLimit))) throw new AiError('limit')
      return askClaude({ ...request, apiKey: config.claudeKeys[activeKey], model })
    }
  }
}
