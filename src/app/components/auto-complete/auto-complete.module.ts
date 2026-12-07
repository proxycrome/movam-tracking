import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AutoCompleteComponent } from './auto-complete.component';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

@NgModule({
  declarations: [AutoCompleteComponent],
  imports: [CommonModule, MatAutocompleteModule, FormsModule, ReactiveFormsModule],
  exports: [AutoCompleteComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class AutoCompleteModule {}
