import { Routes } from '@angular/router';
import { Home } from './home';
export const routes: Routes = [
  { path: '', component: Home },
  { path: 'progress', loadComponent: () => import('./progress').then((m) => m.ProgressPage) },
  { path: 'play/:region/:mode', loadComponent: () => import('./quiz').then((m) => m.Quiz) },
  { path: '**', redirectTo: '' },
];
