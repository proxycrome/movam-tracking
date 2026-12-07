import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormControl } from '@angular/forms';
import { ILocationList } from 'src/app/shared/model';

@Component({
  selector: 'app-custom-select',
  templateUrl: './custom-select.component.html',
  styleUrls: ['./custom-select.component.scss'],
})
export class CustomSelectComponent implements OnInit {
  @Input() label: string;
  @Input() name: string;
  @Input() placeholder: string;
  @Input() formcontrol: FormControl;
  @Input() locationData: ILocationList[];
  @Input() isCreateRoute: boolean;
  @Input() selectDriver: boolean;
  @Input() selectVehicle: boolean;
  @Output() selectionChange = new EventEmitter<any>();
  @Output() createNewLocation = new EventEmitter<void>();

  constructor() {}

  ngOnInit(): void {}

  ngAfterViewInit(): void {}

  onSelectionChange(event: any): void {
    this.selectionChange.emit(event);
  }

  onCreateNewLocation(): void {
    this.createNewLocation.emit();
  }
}
