import { HuntPrompt } from '@models/visit.model'
// The server falls back to the same questions, so the one list is kept beside it.
import general from '../../../../server/utils/hunt-prompts.json'

/** The general questions, in the order and wording of `e-questions.html`. `title` is the short problem name on cards. */
export const HUNT_PROMPTS = general as HuntPrompt[]
