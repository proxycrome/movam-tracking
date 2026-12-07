import { Component, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { filterEvents, statusList } from 'src/app/shared/constants';

@Component({
  selector: 'app-filter-panel',
  templateUrl: './filter-panel.component.html',
  styleUrls: ['./filter-panel.component.scss'],
})
export class FilterPanelComponent implements OnInit {
  @ViewChild('allSelected') allSelected: any;
  @ViewChild('matSelect') select: any;
  @Output() filters = new EventEmitter<any>();
  @Output() reset = new EventEmitter<any>();
  filterevents: string[] = filterEvents;
  eventItems: any[] = [];
  filterForm: FormGroup = new FormGroup({});
  statusList: string[] = statusList;
  selectedStatus: string = '';
  selectedEvent: string = '';

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.filterForm = this.fb.group({
      fromDate: [''],
      toDate: [''],
      lastEvent: [''],
      status: this.fb.array(this.statusList.map((status) => new FormControl(false))),
    });

    this.filterForm.valueChanges.subscribe((values) => {
      this.updateSelectedStatus(values.status);
    });
  }

  get stripedObjValue() {
    if (this.filterevents?.length !== 0) {
      return this.eventItems.slice(0, 2).map((x: any) => x);
    }
  }

  updateSelectedStatus(values: boolean[]): void {
    this.selectedStatus = this.statusList.filter((_, index) => values[index]).join(',');
  }

  updateSelectedEvent() {
    return this.eventItems.join(',');
  }

  toggleAllSelection() {
    if (this.allSelected.selected) {
      this.select.options._results.map((item) => {
        item.select();
      });
    } else {
      this.select.options._results.map((item) => {
        item.deselect();
      });
    }
  }
  toggleOne(allSlc: any, slc: any) {
    if (allSlc.selected) {
      allSlc.deselect();
      return false;
    }
    if ((slc == this.select && this.select.value.length) == this.filterevents.length) {
      allSlc.select();
    }
  }

  handleEventsSelection(event: any) {
    let result = event.source._value.filter((t) => t !== 0);
    this.eventItems = result;
  }

  onSubmit(): void {
    const data = {
      fromDate: this.filterForm.value.fromDate ?? '',
      toDate: this.filterForm.value.toDate ?? '',
      status: this.selectedStatus,
      lastEvent: this.updateSelectedEvent(),
    };
    this.filters.emit(data);
  }

  onReset(): void {
    this.filterForm.reset();
    this.selectedStatus = "";
    this.eventItems = [];
    this.reset.emit();
  }

  removeUnderscore(text: string) {
    const words = text.replace('_', ' ');
    return words[0].toUpperCase() + words.substr(1).toLowerCase();
  }
}
