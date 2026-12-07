import { NgModule, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AgmDirectionModule } from 'agm-direction';
import { AgmCoreModule } from '@agm/core';
import { FlexLayoutModule } from '@angular/flex-layout';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from 'src/app/shared/shared.module';
import { LoadingbarModule } from '../../components/loadingbar/loadingbar.module';
import { NotificationsModule } from '../../components/notifications/notifications.module';
import { ShipmentService } from 'src/app/shipment.service';
import { LoadingRippleModule } from 'src/app/components/loading-ripple/loading-ripple.module';
import { TripWaybillComponent } from './trip-waybill.component';
import { TripWaybillRoutingModule } from './trip-waybill-routing.module';

@NgModule({
  declarations: [TripWaybillComponent],
  imports: [
    CommonModule,
    TripWaybillRoutingModule,
    SharedModule,
    AgmDirectionModule,
    AgmCoreModule.forRoot({
      apiKey: 'AIzaSyBClqTiVBDejbzvcHLcUhheuMM5U50eXTE',
      libraries: ['places', 'drawing', 'geometry'],
    }),
    FlexLayoutModule,
    ScrollingModule,
    AngularMaterialModule,
    ReactiveFormsModule,
    FormsModule,
    LoadingbarModule,
    LoadingRippleModule,
    NotificationsModule,
  ],
  exports: [TripWaybillComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  providers: [ShipmentService, { provide: Window, useValue: window }],
})
export class TripWaybillModule {}
