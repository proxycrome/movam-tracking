import { Component, Input, OnInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { Observable } from 'rxjs';
import { map, startWith } from 'rxjs/operators';
import { reportTableList } from 'src/app/shared/_helperFuctions';

@Component({
  selector: 'app-auto-complete',
  templateUrl: './auto-complete.component.html',
  styleUrls: ['./auto-complete.component.scss'],
})
export class AutoCompleteComponent implements OnInit {
  @Input() controlElement: FormControl;
  @Input() placeholder: string;
  @Input() dataSource = reportTableList;
  @Input() displayKey: string;
  filteredOptions: Observable<any[]>;
  constructor() {}

  ngOnInit(): void {}
  ngOnChanges() {
    if (this.controlElement) {
      this.filteredOptions = this.controlElement.valueChanges.pipe(
        startWith(''),
        map((value) => this._filter(value))
      );
    }
  }

  private _filter(value: string): any[] {
    const filterValue = value.toLowerCase();
    return this.dataSource.filter((option) => option[this.displayKey].toLowerCase().includes(filterValue));
  }
}
