import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoadingRippleComponent } from './loading-ripple.component';

@NgModule({
  declarations: [LoadingRippleComponent],
  imports: [CommonModule],
  exports: [LoadingRippleComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class LoadingRippleModule {}
