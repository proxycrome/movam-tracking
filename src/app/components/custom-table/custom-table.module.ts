import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomTableComponent } from './custom-table.component';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { AngularMaterialModule } from 'src/app/shared/angular-material.module';
import { FilterPanelComponent } from './filter-panel/filter-panel.component';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  declarations: [CustomTableComponent, FilterPanelComponent],
  imports: [CommonModule, SharedModule, AngularMaterialModule, ReactiveFormsModule, FormsModule],
  exports: [CustomTableComponent, FilterPanelComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CustomTableModule {}
