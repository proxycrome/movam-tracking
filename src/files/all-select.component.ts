import { Component, Input, Output, OnInit, EventEmitter } from '@angular/core';
import { NgModel } from '@angular/forms';
import { MatCheckboxChange } from '@angular/material/checkbox';

@Component({
  selector: 'app-select-all',
  template: `
    <mat-checkbox
      class="mat-option"
      labelPosition="before"
      [disableRipple]="true"
      [indeterminate]="isIndeterminate()"
      [checked]="isChecked()"
      (click)="$event.stopPropagation()"
      (change)="toggleSelection($event)"
    >
      {{ text }}
    </mat-checkbox>
  `,
  styles: [''],
})
export class AllSelectComponent implements OnInit {
  @Input() filter: any = [];
  @Input() values = [];
  @Input() matList: any;
  @Input() text = 'Select All';

  @Output() allSelected: EventEmitter<any> = new EventEmitter();
  @Output() allDeselected: EventEmitter<any> = new EventEmitter();
  constructor() {}

  ngOnInit(): void {}

  isChecked(): boolean {
    return this.filter && this.values.length && this.filter.length === this.values.length;
  }

  isIndeterminate(): boolean {
    return this.filter.length > 0 && this.filter.length < this.values.length;
  }

  toggleSelection(change: MatCheckboxChange): void {
    console.log(this.values);
    if (change.checked) {
      this.matList.selectAll();
      this.allSelected.emit(this.values);
    } else {
      this.matList.deselectAll();
      this.allDeselected.emit([]);
    }
  }
}
