import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OverviewComponent } from './components/overview/overview.component';
import { TripsComponent } from './trips.component';
import { CreateTripComponent } from 'src/app/pages/trips/components/create-trip/create-trip.component';
import { EditTripComponent } from 'src/app/pages/trips/components/edit-trip/edit-trip.component';
import { TripDetailsComponent } from 'src/app/pages/trips/components/trip-details/trip-details.component';

const routes: Routes = [
  {
    path: '',
    component: TripsComponent,
    children: [
      {
        path: 'overview',
        component: OverviewComponent,
      },
      {
        path: 'create',
        component: CreateTripComponent,
      },
      {
        path: 'edit',
        component: EditTripComponent,
      },
      {
        path: 'details',
        component: TripDetailsComponent,
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TripsRoutingModule {}
