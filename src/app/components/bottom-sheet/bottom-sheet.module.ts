import { PointOfInterestModule } from './../../pages/map/components/point-of-interest/point-of-interest.module';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FlexLayoutModule } from '@angular/flex-layout';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';
import { BottomSheetComponent } from './bottom-sheet.component';
import { LiveTrackingModule } from 'src/app/pages/map/components/live-tracking/live-tracking.module';

@NgModule({
  declarations: [BottomSheetComponent],
  imports: [CommonModule, FlexLayoutModule, AngularMaterialModule, LiveTrackingModule, PointOfInterestModule],
  exports: [BottomSheetComponent],
})
export class BottomSheetModule {}
