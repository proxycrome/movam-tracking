import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FlexLayoutModule } from '@angular/flex-layout';

import { LocationsRoutingModule } from './locations-routing.module';
import { LocationsComponent } from './locations.component';
import { OverviewComponent } from './components/overview/overview.component';
import { CustomTableModule } from 'src/app/components/custom-table/custom-table.module';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';
import { HeaderModule } from 'src/app/components/header/header.module';
import { LocationsMapComponent } from './components/locations-map/locations-map.component';
import { SidenavModule } from 'src/app/components/sidenav/sidenav.module';
import { EmptyStateModule } from 'src/app/components/empty-state/empty-state.module';
import { AgmCoreModule } from '@agm/core';
import { LoadingRippleModule } from 'src/app/components/loading-ripple/loading-ripple.module';

@NgModule({
  declarations: [LocationsComponent, OverviewComponent, LocationsMapComponent],
  imports: [
    CommonModule,
    AngularMaterialModule,
    AgmCoreModule.forRoot({
      apiKey: 'AIzaSyBClqTiVBDejbzvcHLcUhheuMM5U50eXTE',
      libraries: ['places', 'drawing', 'geometry'],
    }),
    FlexLayoutModule,
    LocationsRoutingModule,
    CustomTableModule,
    LoadingRippleModule,
    HeaderModule,
    SidenavModule,
    EmptyStateModule,
  ],
  exports: [LocationsComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class LocationsModule {}
