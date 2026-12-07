import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LiveTrackingComponent } from './live-tracking.component';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { LoadingRippleModule } from 'src/app/components/loading-ripple/loading-ripple.module';
import { SharedModule } from 'src/app/shared/shared.module';
import { ChangeBackgroundDir } from 'src/files/c-background.directive';
import { HovFocusDirective } from 'src/files/hover.directive';

@NgModule({
  declarations: [LiveTrackingComponent, ChangeBackgroundDir, HovFocusDirective],
  imports: [
    CommonModule,
    AngularMaterialModule,
    ReactiveFormsModule,
    FlexLayoutModule,
    ScrollingModule,
    FormsModule,
    LoadingRippleModule,
  ],
  exports: [LiveTrackingComponent, ChangeBackgroundDir, HovFocusDirective],
})
export class LiveTrackingModule {}
