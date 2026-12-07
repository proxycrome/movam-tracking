import { DownloadScheduleComponent } from './pages/reports/components/download-schedule/download-schedule.component';
import { CreateScheduleComponent } from './pages/reports/components/create-schedule/create-schedule.component';
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoadComponent } from './components/load/load.component';
import { SettingsComponent } from './settings/settings.component';
import { SchedulesComponent } from './pages/reports/components/schedules/schedules.component';
import { ViewSchedulesComponent } from './pages/reports/components/view-schedules/view-schedules.component';
import { CustomComponent } from './pages/reports/components/custom/custom.component';
import { ViewWarehouseReportsComponent } from 'src/app/pages/reports/components/view-warehouse-reports/view-warehouse-reports.component';

const routes: Routes = [
  { path: '', redirectTo: 'movam', pathMatch: 'full' },
  { path: 'movam', component: LoadComponent, pathMatch: 'full' },
  {
    path: 'home',
    loadChildren: () => import('./pages/map/map.module').then((m) => m.MapModule),
  },
  {
    path: 'back-tracking',
    loadChildren: () =>
      import('./pages/historical-backtrack/historical-backtrack.module').then((m) => m.HistoricalBacktrackModule),
  },
  {
    path: 'report',
    loadChildren: () => import('./pages/reports/reports.module').then((m) => m.ReportsModule),
  },
  {
    path: 'trips',
    loadChildren: () => import('./pages/trips/trips.module').then((m) => m.TripsModule),
  },
  {
    path: 'routes',
    loadChildren: () => import('./pages/routes/routes.module').then((m) => m.RoutesModule),
  },
  {
    path: 'locations',
    loadChildren: () => import('./pages/locations/locations.module').then((m) => m.LocationsModule),
  },
  {
    path: 'trip-details',
    loadChildren: () => import('./pages/trip-details/trip-details.module').then((m) => m.TripDetailsModule),
  },
  {
    path: 'trip-waybill',
    loadChildren: () => import('./pages/trip-waybill/trip-waybill.module').then((m) => m.TripWaybillModule),
  },
  {
    path: 'schedules',
    component: SchedulesComponent,
    children: [
      {
        path: 'create-schedule',
        component: CreateScheduleComponent,
      },
      {
        path: 'custom',
        component: CustomComponent,
      },
      {
        path: 'download',
        component: DownloadScheduleComponent,
      },
      {
        path: 'view-schedules',
        component: ViewSchedulesComponent,
      },
      {
        path: 'view-warehouse-reports',
        component: ViewWarehouseReportsComponent,
      }
    ],
  },
  // { path: 'auth', component: AuthenticationComponent },
  { path: 'settings', component: SettingsComponent },
  // { path: 'trip-details-lf', component: StaticTripDetailsComponent },
  // { path: 'fda19775bd190972a165', component: PingToTestComponent },
  { path: '**', redirectTo: 'movam' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
