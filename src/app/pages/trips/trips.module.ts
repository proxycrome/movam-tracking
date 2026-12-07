import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { TripsRoutingModule } from './trips-routing.module';
import { TripsComponent } from './trips.component';
import { OverviewComponent } from './components/overview/overview.component';
import { CustomTableModule } from 'src/app/components/custom-table/custom-table.module';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';
import { HeaderModule } from 'src/app/components/header/header.module';
import { CreateTripComponent } from './components/create-trip/create-trip.component';
import { AutoCompleteModule } from 'src/app/components/auto-complete/auto-complete.module';
import { EditTripComponent } from './components/edit-trip/edit-trip.component';
import { TripDetailsComponent } from './components/trip-details/trip-details.component';
import { CustomSelectModule } from 'src/app/components/custom-select/custom-select.module';
import { LoadingRippleModule } from 'src/app/components/loading-ripple/loading-ripple.module';
import { EventsTableComponent } from './components/events-table/events-table.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { AgmCoreModule } from '@agm/core';
import { LoadingbarModule } from 'src/app/components/loadingbar/loadingbar.module';
import { EmptyStateModule } from 'src/app/components/empty-state/empty-state.module';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { PropagationStopModule } from 'ngx-propagation-stop';
import { DetailsPanelComponent } from './components/details-panel/details-panel.component';
import { TripPreviewComponent } from './components/trip-preview/trip-preview.component';

@NgModule({
  declarations: [
    TripsComponent,
    OverviewComponent,
    CreateTripComponent,
    EditTripComponent,
    TripDetailsComponent,
    DetailsPanelComponent,
    EventsTableComponent,
    TripPreviewComponent,
  ],
  imports: [
    CommonModule,
    TripsRoutingModule,
    AgmCoreModule.forRoot({
      apiKey: 'AIzaSyBClqTiVBDejbzvcHLcUhheuMM5U50eXTE',
      libraries: ['places', 'drawing', 'geometry'],
    }),
    AngularMaterialModule,
    ReactiveFormsModule,
    FlexLayoutModule,
    FormsModule,
    SharedModule,
    ScrollingModule,
    PropagationStopModule,
    HeaderModule,
    AutoCompleteModule,
    CustomTableModule,
    CustomSelectModule,
    LoadingRippleModule,
    LoadingbarModule,
    EmptyStateModule,
  ],
  exports: [TripsComponent, EventsTableComponent, TripDetailsComponent, DetailsPanelComponent, TripPreviewComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class TripsModule {}
