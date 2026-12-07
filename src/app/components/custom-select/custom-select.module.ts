import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomSelectComponent } from './custom-select.component';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';

@NgModule({
  declarations: [CustomSelectComponent],
  imports: [CommonModule, AngularMaterialModule, ReactiveFormsModule, FormsModule],
  exports: [CustomSelectComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CustomSelectModule {}
