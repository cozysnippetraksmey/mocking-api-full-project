import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: '/mock-api', pathMatch: 'full' },
  {
    path: 'mock-api',
    loadComponent: () => import('./features/mocking-api/components/mock-api-dashboard.component').then(m => m.MockApiDashboardComponent)
  }
];
