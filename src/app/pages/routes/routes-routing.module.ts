import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OverviewComponent } from './components/overview/overview.component';
import { RoutesComponent } from './routes.component';
import { CreateRouteComponent } from './components/create-route/create-route.component';
import { RouteDetailsComponent } from './components/route-details/route-details.component';

const routes: Routes = [
  {
    path: '',
    component: RoutesComponent,
    children: [
      {
        path: 'overview',
        component: OverviewComponent,
      },
      {
        path: 'create',
        component: CreateRouteComponent,
      },
      {
        path: 'details',
        component: RouteDetailsComponent,
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class RoutesRoutingModule {}
