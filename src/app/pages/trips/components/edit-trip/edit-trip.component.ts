import { Location } from '@angular/common';
import { Component, ElementRef, OnInit, Renderer2, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { RoutesService } from 'src/app/routes-service';
import { DRAFT_CREATED_SUCCESS, TRIP_UPDATED_SUCCESS } from 'src/app/shared/constants';
import { ITrips, TripsService } from 'src/app/trips.service';

@Component({
  selector: 'app-edit-trip',
  templateUrl: './edit-trip.component.html',
  styleUrls: ['./edit-trip.component.scss'],
})
export class EditTripComponent implements OnInit {
  @ViewChild('closebtn1') closebtn1: any;
  mobileDevice: boolean;
  menuType: any;
  hasSelectedRoute: boolean = false;
  latlngPoints: any = null;
  public notifyCount: any;
  isBusy: boolean = false;
  isFetching: boolean = false;
  allVeh: any;
  allDrivers: any;
  routeId: string;
  routeDetails: any;
  routeList: any[] = [];
  tripsList: any[] = [];
  _id: string;
  tripDetails: any;
  payload: ITrips;
  public tripsForm: FormGroup = new FormGroup({});
  latLngs: any[] = [
    { lat: '78.18549033', lng: '56.45544511' },
    { lat: '78.18549033', lng: '56.45544511' },
    { lat: '78.18549033', lng: '56.45544511' },
  ];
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
    private route: ActivatedRoute,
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
    // this.onChooseRoute();
    this.vehicleInitialization();
    this.getRoutes({all: true});
    this.getAllTrips({ all: true });
  }

  getRoutes(query?: { page?: number; size?: number, all?: boolean }) {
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

  getAllTrips(query?: { page?: number; size?: number; all?: boolean }) {
    this.isFetching = true;
    this.tripsService.fetchTrips(query).subscribe({
      next: (res) => {
        this.tripsList = res.data;
        this.isFetching = false;
        this.getTrip();
      },
    });
  }

  getTrip() {
    this.route.queryParams.subscribe((params) => {
      if (!params.id || params.id === '') {
        this.router.navigate(['/trips/overview']);
        return;
      }
      this._id = params.id;
      this.getItemDetails(this._id);
    });
  }

  getItemDetails(id: string) {
    this.tripDetails = this.tripsList.find((item) => item._id === id);
    if (typeof this.tripDetails !== 'undefined') {
      this.onChooseRoute(this.tripDetails.route);
      this.tripsForm.patchValue({
        tripId: this.tripDetails.name,
        tripType: this.tripDetails.type,
        estimated_journey_time: this.tripDetails.estimatedJourneyTime,
        stop_point_duration: this.tripDetails.stopPointDuration,
        vehicle: this.tripDetails.vehicle.id,
        driver: this.tripDetails.driver.id,
      });
    }
  }

  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }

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

  onUpdateTrip(): void {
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
    this.tripsService.updateTrip(this.payload, this._id).subscribe({
      next: (res) => {
        this.matSnackBar.open(TRIP_UPDATED_SUCCESS, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
        this.router.navigateByUrl('/trips/overview');
      },
      error: (error) => {
        this.isBusy = false;
        this.matSnackBar.open(error.error, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
      },
      complete: () => {
        this.isBusy = false;
      }
    });
  }

  onChooseRoute(dets?: any) {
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

}
