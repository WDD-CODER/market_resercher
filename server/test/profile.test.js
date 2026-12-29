import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateVisit } from '../utils/validate-visit.js'

const visit = change => ({
  id: '3f1b6d0e-6a43-4d5c-9a53-0c6a5b1a7d11',
  revision: 0,
  createdAt: '',
  updatedAt: '',
  lang: 'he',
  cursor: { stage: 'know', prompt: 0, problem: 0, step: 0, question: 'summary' },
  business: {
    name: '', contact: '', phone: '', kind: '', people: null, tools: [],
    averageSale: null, hourlyCost: null, aiConsent: false
  },
  prompts: [],
  hunt: [],
  problems: [],
  finding: null,
  ...change
})

const fact = { id: 'offer', answer: 'מזגנים', unknown: false, summary: '', confirmed: false }
const gap = {
  question: 'מה רוב העבודה?',
  choices: [{ id: 'a1', label: 'תיקונים', drawing: 'repair', isProblem: false }],
  choice: '',
  factId: 'offer'
}

test('a visit without a profile is still valid', () => {
  assert.deepEqual(validateVisit(visit()), [])
  assert.deepEqual(validateVisit(visit({ profile: null })), [])
})

test('a profile is checked field by field', () => {
  assert.deepEqual(validateVisit(visit({ profile: { facts: [fact], gaps: [gap] } })), [])
  const broken = { facts: [{ ...fact, id: 'other', extra: 1 }], gaps: [gap, gap, gap] }
  assert.deepEqual(validateVisit(visit({ profile: broken })), [
    'profile.facts[0].id',
    'profile.facts[0].extra',
    'profile.gaps'
  ])
})

test('a card holds a whole answer and its extra answers', () => {
  const card = length => ({ facts: [{ ...fact, summary: 'א'.repeat(length) }], gaps: [] })
  assert.deepEqual(validateVisit(visit({ profile: card(2500) })), [])
  assert.deepEqual(validateVisit(visit({ profile: card(2501) })), ['profile.facts[0].summary'])
})
