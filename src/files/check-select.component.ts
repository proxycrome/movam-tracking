import { Component, Input, Output, OnInit, EventEmitter } from '@angular/core';
import { NgModel } from '@angular/forms';
import { MatCheckboxChange } from '@angular/material/checkbox';

@Component({
  selector: 'all-select',
  template: `
    <mat-checkbox
      class="all-select"
      style="height: 40px;"
      class="f-15"
      labelPosition="after"
      [disableRipple]="true"
      [checked]="isChecked()"
      (click)="$event.stopPropagation()"
      (change)="toggleSelection($event)"
    >
      {{ text }}
    </mat-checkbox>
  `,
  styles: [''],
})
export class CheckAllSelectComponent implements OnInit {
  @Input() filter: any = [];
  @Input() values = [];
  @Input() matList: any;
  @Input() text = 'Select All';

  @Output() allSelected: EventEmitter<any> = new EventEmitter();
  @Output() allDeselected: EventEmitter<any> = new EventEmitter();
  constructor() {}

  ngOnInit() {}

  isChecked(): boolean {
    return this.filter && this.values.length && this.filter.length === this.values.length;
  }

  toggleSelection(change: MatCheckboxChange): void {
    if (change.checked) {
      this.matList.selectAll();
      this.allSelected.emit(this.values);
    } else {
      this.matList.deselectAll();
      this.allDeselected.emit([]);
    }
  }
}
