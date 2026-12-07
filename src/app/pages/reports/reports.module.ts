import { ReportComponent } from './report.component';
import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ReportsRoutingModule } from './reports-routing.module';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { LoadingRippleModule } from 'src/app/components/loading-ripple/loading-ripple.module';
import { OverSpeedingComponent } from './components/over-speeding/over-speeding.component';
import { GeofencingComponent } from './components/geofencing/geofencing.component';
import { FlexLayoutModule } from '@angular/flex-layout';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { AgmDirectionModule } from 'agm-direction';
import { AgmCoreModule } from '@agm/core';
import { PropagationStopModule } from 'ngx-propagation-stop';
import { LayoutComponent } from './components/layout/layout.component';
import { LoadingbarModule } from 'src/app/components/loadingbar/loadingbar.module';
import { HeaderModule } from 'src/app/components/header/header.module';
import { NotificationsModule } from 'src/app/components/notifications/notifications.module';
import { TamperingComponent } from './components/tampering/tampering.component';
import { NightDrivingComponent } from './components/night-driving/night-driving.component';
import { ReportOverviewComponent } from './components/report-overview/report-overview.component';
import { SchedulesComponent } from './components/schedules/schedules.component';
import { ViewSchedulesComponent } from './components/view-schedules/view-schedules.component';
import { CreateScheduleComponent } from './components/create-schedule/create-schedule.component';
import { TaggleDirective } from 'src/app/shared/taggle.directive';
import { CustomComponent } from './components/custom/custom.component';
import { DownloadScheduleComponent } from './components/download-schedule/download-schedule.component';
import { ViewWarehouseReportsComponent } from './components/view-warehouse-reports/view-warehouse-reports.component';
import { SafetyReportComponent } from './components/safety-report/safety-report.component';
// import { ToastrModule, ToastrService } from 'ngx-toastr';
@NgModule({
  declarations: [
    ReportComponent,
    OverSpeedingComponent,
    GeofencingComponent,
    LayoutComponent,
    TamperingComponent,
    NightDrivingComponent,
    ReportOverviewComponent,
    SchedulesComponent,
    CreateScheduleComponent,
    ViewSchedulesComponent,
    TaggleDirective,
    CustomComponent,
    DownloadScheduleComponent,
    ViewWarehouseReportsComponent,
    SafetyReportComponent
  ],
  imports: [
    CommonModule,
    ReportsRoutingModule,
    AgmDirectionModule,
    AgmCoreModule.forRoot({
      apiKey: 'AIzaSyBClqTiVBDejbzvcHLcUhheuMM5U50eXTE',
      libraries: ['places', 'drawing', 'geometry'],
    }),
    AngularMaterialModule,
    ReactiveFormsModule,
    FlexLayoutModule,
    ScrollingModule,
    PropagationStopModule,
    FormsModule,
    LoadingRippleModule,
    LoadingbarModule,
    HeaderModule,
    NotificationsModule,
  ],

  exports: [ReportComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  // providers: [{ provide: ToastrService }],
})
export class ReportsModule {}
