import { HeaderModule } from './../../components/header/header.module';
import { LoadingRippleModule } from './../../components/loading-ripple/loading-ripple.module';

import { NgModule, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { MapRoutingModule } from './map-routing.module';
import { MapComponent } from './map.component';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { LiveTrackingComponent } from './components/live-tracking/live-tracking.component';
import { AgmDirectionModule } from 'agm-direction';
import { AgmCoreModule } from '@agm/core';
import { FlexLayoutModule } from '@angular/flex-layout';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { PropagationStopModule } from 'ngx-propagation-stop';
import { SharedModule } from 'src/app/shared/shared.module';
import { NotificationsModule } from 'src/app/components/notifications/notifications.module';
import { MapsServices } from 'src/app/maps.services';
import { ShipmentService } from 'src/app/shipment.service';
import { LiveTrackingModule } from './components/live-tracking/live-tracking.module';
import { PointOfInterestModule } from './components/point-of-interest/point-of-interest.module';

@NgModule({
  declarations: [MapComponent],
  imports: [
    CommonModule,
    MapRoutingModule,
    AgmDirectionModule,
    AgmCoreModule.forRoot({
      apiKey: 'AIzaSyBClqTiVBDejbzvcHLcUhheuMM5U50eXTE',
      libraries: ['places', 'drawing', 'geometry'],
    }),
    AngularMaterialModule,
    ReactiveFormsModule,
    FlexLayoutModule,
    ScrollingModule,
    FormsModule,
    DragDropModule,
    PropagationStopModule,
    LoadingRippleModule,
    HeaderModule,
    SharedModule,
    NotificationsModule,
    LiveTrackingModule,
    PointOfInterestModule,
  ],
  exports: [MapComponent, LiveTrackingComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  providers: [MapsServices, ShipmentService, { provide: Window, useValue: window }],
})
export class MapModule {}
