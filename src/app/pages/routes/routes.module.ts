import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { RoutesRoutingModule } from './routes-routing.module';
import { RoutesComponent } from './routes.component';
import { OverviewComponent } from './components/overview/overview.component';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { FlexLayoutModule } from '@angular/flex-layout';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { PropagationStopModule } from 'ngx-propagation-stop';
import { LoadingRippleModule } from 'src/app/components/loading-ripple/loading-ripple.module';
import { LoadingbarModule } from 'src/app/components/loadingbar/loadingbar.module';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';
import { HeaderModule } from 'src/app/components/header/header.module';
import { CustomTableModule } from 'src/app/components/custom-table/custom-table.module';
import { CreateRouteComponent } from './components/create-route/create-route.component';
import { AutoCompleteModule } from 'src/app/components/auto-complete/auto-complete.module';
import { RouteDetailsComponent } from './components/route-details/route-details.component';
import { DetailsPanelComponent } from './components/details-panel/details-panel.component';
import { PlacesModule } from 'src/app/components/places/places.module';
import { LocationPreviewComponent } from './components/location-preview/location-preview.component';
import { RoutesService } from 'src/app/routes-service';
import { LocationPanelComponent } from './components/location-panel/location-panel.component';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { AgmCoreModule } from '@agm/core';
import { CustomSelectModule } from 'src/app/components/custom-select/custom-select.module';
import { EmptyStateModule } from 'src/app/components/empty-state/empty-state.module';

@NgModule({
  declarations: [
    RoutesComponent,
    OverviewComponent,
    CreateRouteComponent,
    RouteDetailsComponent,
    DetailsPanelComponent,
    LocationPreviewComponent,
    LocationPanelComponent,
  ],
  imports: [
    CommonModule,
    RoutesRoutingModule,
    AgmCoreModule.forRoot({
      apiKey: 'AIzaSyBClqTiVBDejbzvcHLcUhheuMM5U50eXTE',
      libraries: ['places', 'drawing', 'geometry'],
    }),
    AngularMaterialModule,
    ReactiveFormsModule,
    FlexLayoutModule,
    ScrollingModule,
    PropagationStopModule,
    DragDropModule,
    FormsModule,
    LoadingRippleModule,
    HeaderModule,
    LoadingbarModule,
    CustomTableModule,
    AutoCompleteModule,
    PlacesModule,
    CustomSelectModule,
    EmptyStateModule,
  ],
  exports: [RoutesComponent, LocationPanelComponent, LocationPreviewComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  providers: [RoutesService, { provide: Window, useValue: window }],
})
export class RoutesModule {}
