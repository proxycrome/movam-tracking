import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { AgmCoreModule, GoogleMapsAPIWrapper } from '@agm/core';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { FlexLayoutModule } from '@angular/flex-layout';
import { FormsModule } from '@angular/forms';
import { AllSelectComponent } from 'src/files/all-select.component';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { ReactiveFormsModule } from '@angular/forms';
import { CheckAllSelectComponent } from 'src/files/check-select.component';
import { MapsServices } from './maps.services';
import { SettingsComponent } from './settings/settings.component';
import { AgmDirectionModule } from 'agm-direction';
import { MatPaginatorModule } from '@angular/material/paginator';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { PropagationStopModule } from 'ngx-propagation-stop';
import { TimeService } from './time.service';
import { DownloadDialogComponent } from './components/dialog/download-dialog/download-dialog.component';
import { LoadComponent } from './components/load/load.component';
// import { StaticTripDetailsComponent } from './components/static-trip-details/static-trip-details.component';
import { AuthInterceptor } from './auth.interceptor';
import { ShipmentTrackingEcommerceComponent } from './components/shipment-tracking-ecommerce/shipment-tracking-ecommerce.component';
import { AuthenticationComponent } from './authentication/authentication.component';
import { ShipmentService } from './shipment.service';
import { NgSelectModule } from '@ng-select/ng-select';
import { PingToTestComponent } from './components/ping-to-test/ping-to-test.component';
import { AngularMaterialModule } from './shared/angular-material.module';
import { LoadingbarModule } from './components/loadingbar/loadingbar.module';
import { DialogComponent } from './components/dialog/dialog.component';
import { PoiDialogComponent } from './components/dialog/poi-dialog/poi-dialog.component';
import { AttDetDeviceComponent } from './components/dialog/att-det-device/att-det-device.component';
import { VirtualTableComponent } from './components/virtual-table/virtual-table.component';
import { PoiCircleComponent } from './components/dialog/poi-circle/poi-circle.component';
@NgModule({
  declarations: [
    AppComponent,
    AllSelectComponent,
    CheckAllSelectComponent,
    SettingsComponent,
    DownloadDialogComponent,
    LoadComponent,
    // StaticTripDetailsComponent,
    ShipmentTrackingEcommerceComponent,
    AuthenticationComponent,
    PingToTestComponent,
    DialogComponent,
    PoiDialogComponent,
    AttDetDeviceComponent,
    VirtualTableComponent,
    PoiCircleComponent,
  ],
  imports: [
    BrowserModule,
    MatPaginatorModule,
    AppRoutingModule,
    AgmDirectionModule,
    AgmCoreModule.forRoot({
      apiKey: 'AIzaSyBClqTiVBDejbzvcHLcUhheuMM5U50eXTE',
      libraries: ['places', 'drawing', 'geometry'],
    }),
    BrowserAnimationsModule,
    AngularMaterialModule,
    FlexLayoutModule,
    FormsModule,
    HttpClientModule,
    ReactiveFormsModule,
    ScrollingModule,
    PropagationStopModule,
    NgSelectModule,
    LoadingbarModule,
  ],
  exports: [PoiCircleComponent, AttDetDeviceComponent, DialogComponent, PoiDialogComponent],
  providers: [
    MapsServices,
    TimeService,
    ShipmentService,
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: Window, useValue: window },
  ],
  bootstrap: [AppComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class AppModule {}
