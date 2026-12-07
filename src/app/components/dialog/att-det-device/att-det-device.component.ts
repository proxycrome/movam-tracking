import { Component, OnInit, Inject, Output, EventEmitter } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { BehaviorSubject, Observable } from 'rxjs';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
@Component({
  selector: 'app-att-det-device',
  templateUrl: './att-det-device.component.html',
  styleUrls: ['./att-det-device.component.scss'],
})
export class AttDetDeviceComponent implements OnInit {
  // @Output() submitter = new EventEmitter<any>()

  // private isLoading: BehaviorSubject<boolean> = new BehaviorSubject<any>(true);
  // info : Observable<any> = this.isLoading.asObservable()

  isLoading: boolean;

  uniqueIdControl: FormControl = new FormControl('', [Validators.required]);
  phoneControl: FormControl = new FormControl('', [Validators.required]);
  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    public matDialogRef: MatDialogRef<AttDetDeviceComponent>,
    public misc: MiscellaneousService
  ) {
    console.log(data);
  }

  ngOnInit(): void {
    if (this.data?.vehicle?.device?.uniqueId) this.uniqueIdControl.setValue(this.data.vehicle.device.uniqueId);
    if (this.data?.vehicle?.device?.phone) this.phoneControl.setValue(this.data.vehicle.device.phone);
  }

  submit() {
    let obj: any = {
      name: this.data.vehicle.name,
      uniqueId: this.uniqueIdControl.value,
      phone: this.phoneControl.value,
      model: this.data.vehicle.name,
      contact: this.data.vehicle.owner_number,
      vehicleId: this.data.vehicle.id,
      attributes: { speedLimit: 80 },
      vehicleNo: this.data.vehicle.vehicleNo,
      deviceId: this.data.vehicle?.device?.deviceId,
    };
    let obj2: any = {
      name: this.data.vehicle.name,
      uniqueId: this.uniqueIdControl.value,
      phone: this.phoneControl.value,
      model: this.data.vehicle.name,
      vehicleId: this.data.vehicle.id,
      attributes: { speedLimit: 80 },
      vehicleNo: this.data.vehicle.vehicleNo,
    };

    this.sendLoader((this.isLoading = true));
    this.matDialogRef.close(this.data.vehicle.device ? obj : obj2);
  }

  sendLoader(isLoading: boolean) {
    this.misc.loader(isLoading);
  }
}
