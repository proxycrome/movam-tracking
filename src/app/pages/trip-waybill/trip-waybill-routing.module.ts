import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TripWaybillComponent } from './trip-waybill.component';

const routes: Routes = [
  {
    path: '',
    component: TripWaybillComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TripWaybillRoutingModule {}
