import { HistoricalBacktrackComponent } from './historical-backtrack.component';
import { NgModule, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HistoricalBacktrackRoutingModule } from './historical-backtrack-routing.module';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { AgmDirectionModule } from 'agm-direction';
import { AgmCoreModule } from '@agm/core';
import { SharedModule } from 'src/app/shared/shared.module';
import { LoadingbarModule } from 'src/app/components/loadingbar/loadingbar.module';
import { TimeService } from 'src/app/time.service';
import { HeaderModule } from 'src/app/components/header/header.module';
import { NotificationsModule } from 'src/app/components/notifications/notifications.module';
import { HistoricalBacktrackReplayComponent } from '../historical-backtrack-replay/historical-backtrack-replay.component';

@NgModule({
  declarations: [HistoricalBacktrackComponent, HistoricalBacktrackReplayComponent],
  imports: [
    CommonModule,
    HistoricalBacktrackRoutingModule,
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
    SharedModule,
    LoadingbarModule,
    HeaderModule,
    NotificationsModule,
  ],
  exports: [HistoricalBacktrackComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  providers: [TimeService],
})
export class HistoricalBacktrackModule {}
