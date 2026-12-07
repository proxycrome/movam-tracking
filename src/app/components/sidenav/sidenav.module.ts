import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidenavComponent } from './sidenav.component';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';
import { ReactiveFormsModule } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';

@NgModule({
  declarations: [SidenavComponent],
  imports: [CommonModule, AngularMaterialModule, ReactiveFormsModule, FlexLayoutModule],
  exports: [SidenavComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SidenavModule {}
