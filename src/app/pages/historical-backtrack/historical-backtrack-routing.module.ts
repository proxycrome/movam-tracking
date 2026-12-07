import { HistoricalBacktrackComponent } from './historical-backtrack.component';
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HistoricalBacktrackReplayComponent } from '../historical-backtrack-replay/historical-backtrack-replay.component';

const routes: Routes = [
  {
    path: '',
    component: HistoricalBacktrackComponent,
  },
  {
    path: 'replay',
    component: HistoricalBacktrackReplayComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class HistoricalBacktrackRoutingModule {}
