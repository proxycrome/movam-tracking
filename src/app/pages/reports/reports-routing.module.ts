import { ReportOverviewComponent } from './components/report-overview/report-overview.component';
import { GeofencingComponent } from './components/geofencing/geofencing.component';
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OverSpeedingComponent } from './components/over-speeding/over-speeding.component';
import { ReportComponent } from './report.component';
import { LayoutComponent } from './components/layout/layout.component';
import { TamperingComponent } from './components/tampering/tampering.component';
import { NightDrivingComponent } from './components/night-driving/night-driving.component';
import { SafetyReportComponent } from './components/safety-report/safety-report.component';

const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    children: [
      {
        path: '',
        component: LayoutComponent,
      },
      {
        path: 'report',
        component: ReportComponent,
      },
      {
        path: 'report-overview',
        component: ReportOverviewComponent,
      },
      {
        path: 'over-speeding',
        component: OverSpeedingComponent,
      },
      {
        path: 'geofencing',
        component: GeofencingComponent,
      },
      {
        path: 'tampering',
        component: TamperingComponent,
      },
      {
        path: 'night-driving',
        component: NightDrivingComponent,
      },
      {
        path: 'safety-report',
        component: SafetyReportComponent,
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ReportsRoutingModule {}
