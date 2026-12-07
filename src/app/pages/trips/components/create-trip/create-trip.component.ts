import { Location } from '@angular/common';
import { Component, ElementRef, OnInit, Renderer2, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { RoutesService } from 'src/app/routes-service';
import { DRAFT_CREATED_SUCCESS, TRIP_CREATED_SUCCESS } from 'src/app/shared/constants';
import { ITrips, TripsService } from 'src/app/trips.service';

@Component({
  selector: 'app-create-trip',
  templateUrl: './create-trip.component.html',
  styleUrls: ['./create-trip.component.scss'],
})
export class CreateTripComponent implements OnInit {
  @ViewChild('closebtn1') closebtn1: any;
  @ViewChild('saveDraft') saveDraft: ElementRef;
  mobileDevice: boolean;
  draftErrorMessage: string;
  menuType: any;
  hasSelectedRoute: boolean = false;
  latlngPoints: any = null;
  isFetching: boolean = false;
  routeList: any[] = [];
  routeDetails: any;
  allVeh: any;
  allDrivers: any;
  routeId: string;
  payload: ITrips;
  public notifyCount: any;
  isBusy: boolean = false;
  isDraftBusy: boolean = false;
  public tripsForm: FormGroup = new FormGroup({});
  tripTypeData = [
    { name: 'One Way', value: 'one-way' },
    { name: 'Two Way', value: 'two-way' },
  ];

  constructor(
    public misc: MiscellaneousService,
    private fb: FormBuilder,
    private _location: Location,
    private routesService: RoutesService,
    private tripsService: TripsService,
    public router: Router,
    private matSnackBar: MatSnackBar,
    private renderer: Renderer2
  ) {
    this.tripsForm = new FormGroup({
      tripId: new FormControl(null),
      estimated_journey_time: new FormControl(null),
      stop_point_duration: new FormControl(null),
      tripType: new FormControl(null, Validators.required),
      vehicle: new FormControl(null, Validators.required),
      driver: new FormControl(null, Validators.required),
      routeId: new FormControl(null, Validators.required),
      routeName: new FormControl({ value: null, disabled: true }),
      sourceName: new FormControl({ value: null, disabled: true }),
      sourceAddress: new FormControl({ value: null, disabled: true }),
      destName: new FormControl({ value: null, disabled: true }),
      destAddress: new FormControl({ value: null, disabled: true }),
      speedLimit: new FormControl({ value: null, disabled: true }),
    });
  }

  ngOnInit(): void {
    this.getRoutes({ all: true });
    this.vehicleInitialization();
  }

  getRoutes(query?: { page?: number; size?: number; all?: boolean }) {
    this.isFetching = true;
    this.routesService.fetchRoutes(query).subscribe({
      next: (res) => {
        this.isFetching = false;
        const routes = res.data;
        this.routeList = routes.filter((item) => item.status === 'active');
      },
      complete: () => {
        this.isFetching = false;
      },
    });
  }

  get vehicleControl() {
    return this.tripsForm.get('vehicle') as FormControl;
  }

  get driverControl() {
    return this.tripsForm.get('driver') as FormControl;
  }

  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }

  changeTripSelection(ev: any, key?: string) {}

  gotoRoute() {
    this._location.back();
  }

  async vehicleInitialization() {
    let devices = localStorage.getItem('mov_vehicleDetails');
    let vehiclesWithDriver = [];
    this.allVeh = await this.deviceWithVehicle(JSON.parse(devices));
    this.allVeh.sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });

    this.allVeh.forEach((item) => {
      if (item?.driver?.driverId) {
        vehiclesWithDriver.push(item.driver);
      }
    });
    this.allDrivers = vehiclesWithDriver;
  }

  deviceWithVehicle(array) {
    // VEHICLES ALREADY ATTACHED WITH DEVICE
    return new Promise((resolve) => {
      let returner: any = [];
      for (let index = 0; index < array.length; index++) {
        let vehicle: any = array[index];
        if (vehicle.disabled) {
        } else if (vehicle.device) {
          returner.push(vehicle);
        }

        if (index === array.length - 1) resolve(returner);
      }
    });
  }

  onSaveTrip(): void {
    this.isBusy = true;
    if (!this.tripsForm.valid) {
      this.isBusy = false;
      return;
    }
    let driverDetails = this.allDrivers.find((item) => item.driverId === this.tripsForm.value.driver);
    let vehicleDetails = this.allVeh.find((item) => item.id === this.tripsForm.value.vehicle);
    this.payload = {
      name: this.tripsForm.value.tripId,
      type: this.tripsForm.value.tripType,
      vehicle: {
        id: this.tripsForm.value.vehicle,
        number: vehicleDetails.vehicleNo,
        deviceId: vehicleDetails.device.deviceId,
      },
      driver: {
        id: this.tripsForm.value.driver,
        name: driverDetails.name,
        phoneNumber: driverDetails.mobile,
      },
      estimatedJourneyTime: this.tripsForm.value.estimated_journey_time,
      stopPointDuration: this.tripsForm.value.stop_point_duration,
      routeId: this.tripsForm.value.routeId,
    };

    this.tripsService.createTrip(this.payload).subscribe({
      next: (res) => {
        this.matSnackBar.open(TRIP_CREATED_SUCCESS, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
        this.router.navigateByUrl('/trips/overview');
      },
      error: (error) => {
        this.isBusy = false;
        if (error.statusCode === 417) {
          if(error.error?.toLowerCase()?.includes('offline')) {
            this.draftErrorMessage = error.error
          }else if (error.error?.toLowerCase()?.includes('another trip')) {
            this.draftErrorMessage = error.error
          }
          this.showModal();
        } else {
          if (error.message) {
            this.matSnackBar.open(error.message, 'OK', {
              duration: 1500,
              verticalPosition: 'top',
            });
          } else {
            this.matSnackBar.open(error.error, 'OK', {
              duration: 1500,
              verticalPosition: 'top',
            });
          }
        }
        
      },
      complete: () => {
        this.isBusy = false;
        this.tripsForm.reset();
      },
    });
  }

  saveAsDraft(): void {
    this.isDraftBusy = true;
    const draftPayload = { ...this.payload, isDraft: true };

    this.tripsService.createTrip(draftPayload).subscribe({
      next: (res) => {
        this.matSnackBar.open(DRAFT_CREATED_SUCCESS, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isDraftBusy = false;
        this.hideModal();
        this.router.navigateByUrl('/trips/overview');
      },
      error: (error) => {
        this.isDraftBusy = false;
        this.matSnackBar.open(error.error, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
      },
      complete: () => {
        this.isDraftBusy = false;
        this.hideModal();
      },
    });
  }

  onChooseRoute(dets: any) {
    this.closebtn1._elementRef.nativeElement.click();
    this.hasSelectedRoute = true;
    this.routeDetails = dets;
    this.tripsForm.patchValue({
      routeId: dets._id,
      routeName: dets.name,
      sourceName: dets.sourcePoint.name,
      sourceAddress: dets.sourcePoint.address,
      destName: dets.destinationPoint.name,
      destAddress: dets.destinationPoint.address,
      speedLimit: dets.speedLimit,
    });

    this.latlngPoints = {
      sourceAddr: dets.sourcePoint.coordinates.others,
      destAddr: dets.sourcePoint.coordinates.others,
    };
  }

  removeRoute() {
    this.hasSelectedRoute = false;
    this.routeDetails = null;
    this.tripsForm.patchValue({
      routeId: null,
      routeName: null,
      sourceName: null,
      sourceAddress: null,
      destName: null,
      destAddress: null,
      speedLimit: null,
    });
    this.latlngPoints = null;
  }

  showModal() {
    this.renderer.addClass(this.saveDraft.nativeElement, 'show');
    this.renderer.setStyle(this.saveDraft.nativeElement, 'display', 'block');
    this.renderer.setStyle(this.saveDraft.nativeElement, 'opacity', '1');
  }

  hideModal() {
    this.renderer.removeClass(this.saveDraft.nativeElement, 'show');
    this.renderer.setStyle(this.saveDraft.nativeElement, 'display', 'none');
    this.renderer.setStyle(this.saveDraft.nativeElement, 'opacity', '0');
  }
}
