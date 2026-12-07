import { HeaderComponent } from './header.component';
import { NgModule, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';
import { ReactiveFormsModule } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';
import { NotificationsModule } from '../notifications/notifications.module';
import { LiveTrackingModule } from 'src/app/pages/map/components/live-tracking/live-tracking.module';
import { PointOfInterestModule } from 'src/app/pages/map/components/point-of-interest/point-of-interest.module';
import { SideNavComponent } from './side-nav/side-nav.component';

@NgModule({
  declarations: [HeaderComponent, SideNavComponent],
  imports: [
    CommonModule,
    AngularMaterialModule,
    ReactiveFormsModule,
    FlexLayoutModule,
    NotificationsModule,
    LiveTrackingModule,
    PointOfInterestModule,
  ],
  exports: [HeaderComponent, SideNavComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class HeaderModule {}
