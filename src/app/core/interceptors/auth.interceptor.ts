import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http'
import { inject } from '@angular/core'
import { Router } from '@angular/router'
import { catchError, from, switchMap, throwError } from 'rxjs'
import { environment } from '../../../environments/environment'
import { AUTH_URL, AuthService } from '../services/auth.service'

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const isApi = request.url.startsWith(`${environment.apiUrl}/api/`)
  if (!isApi || request.url.startsWith(AUTH_URL)) return next(request)

  const auth = inject(AuthService)
  const router = inject(Router)
  const withToken = (req: HttpRequest<unknown>) => {
    const token = auth.token()
    return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req
  }

  return next(withToken(request)).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401) return throwError(() => error)
      return from(auth.restore()).pipe(
        switchMap((state) => {
          if (state === 'signed-in') return next(withToken(request))
          // Without a connection nobody was signed out: the caller sees a network error and tries again.
          if (state === 'offline')
            return throwError(() => new HttpErrorResponse({ status: 0, url: request.url }))
          void router.navigateByUrl('/login')
          return throwError(() => error)
        }),
      )
    }),
  )
}
