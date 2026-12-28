import { inject } from '@angular/core'
import { CanActivateFn, Router } from '@angular/router'
import { AuthService } from '../services/auth.service'
import { readCopy } from '../services/visit-copies'

/** Without a connection a visit (the route's `id`) opens only when the tablet holds its copy. */
export const authGuard: CanActivateFn = async (route) => {
  const auth = inject(AuthService)
  const router = inject(Router)
  if (auth.token()) return true

  const state = await auth.restore()
  if (state === 'signed-in') return true
  if (state === 'signed-out') return router.parseUrl('/login')

  const id = route.paramMap.get('id')
  return !id || readCopy(id) ? true : router.parseUrl('/')
}
