import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { LoadingRippleModule } from 'src/app/components/loading-ripple/loading-ripple.module';
import { PointOfInterestComponent } from './point-of-interest.component';

@NgModule({
  declarations: [PointOfInterestComponent],
  imports: [
    CommonModule,
    AngularMaterialModule,
    ReactiveFormsModule,
    FlexLayoutModule,
    ScrollingModule,
    FormsModule,
    LoadingRippleModule,
  ],
  exports: [PointOfInterestComponent],
})
export class PointOfInterestModule {}
