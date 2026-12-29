import { Routes } from '@angular/router'
import { authGuard } from './core/guards/auth.guard'

const visitShell = () => import('./pages/visit/visit.component').then((m) => m.VisitComponent)

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    pathMatch: 'full',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/visits/visits.component').then((m) => m.VisitsComponent),
  },
  {
    path: 'visit/:id/tasks',
    canActivate: [authGuard],
    data: { stage: 'tasks' },
    loadComponent: visitShell,
  },
  {
    path: 'visit/:id/report',
    canActivate: [authGuard],
    data: { stage: 'report' },
    loadComponent: visitShell,
  },
  { path: 'visit/:id/:stage', canActivate: [authGuard], loadComponent: visitShell },
  {
    path: 'settings',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/settings/settings.component').then((m) => m.SettingsComponent),
  },
  {
    path: 'bank',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/bank/bank.component').then((m) => m.BankComponent),
  },
  { path: '**', redirectTo: '' },
]
