import { Component, ElementRef, OnDestroy, OnInit, ViewChild, ViewChildren } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { ActivatedRoute, Router } from '@angular/router';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { Location } from '@angular/common';
import { RoutesService } from 'src/app/routes-service';
import { Subject, Subscription } from 'rxjs';
import { ROUTE_CREATED_SUCCESS, ROUTE_STATUS_UPDATED } from 'src/app/shared/constants';
import { ILocationList } from 'src/app/shared/model';

@Component({
  selector: 'app-create-route',
  templateUrl: './create-route.component.html',
  styleUrls: ['./create-route.component.scss'],
})
export class CreateRouteComponent implements OnInit {
  @ViewChild('allSelected') allSelected: any;
  @ViewChild('zoneAllSelected') zoneAllSelected: any;
  @ViewChild('text') text: ElementRef;
  @ViewChild('matSelect') select: any;
  @ViewChildren('options') _options: any;
  permissions: any = {};
  mobileDevice: boolean;
  placevalue = '';
  isBusy: boolean = false;
  openpreview: boolean = false;
  geoCenterBSub: Subscription;
  setLocationSub: Subscription;
  keyIdentifier: string;
  latlngPoints: any = null;
  valobj: any = null;
  itemDetails: any;
  isFetching: boolean;
  routeList: any[] = [];
  _id: string;
  filteredStopPoints: any[] = [];
  locationData: ILocationList[] = [];
  canCreateLocation: boolean = false;
  setLocationSubject: Subject<any> = new Subject();
  public notifyCount: any;
  public dataSource: MatTableDataSource<any> = new MatTableDataSource();
  public routesForm: FormGroup = new FormGroup({});
  constructor(
    public misc: MiscellaneousService,
    public router: Router,
    private fb: FormBuilder,
    public matSnackBar: MatSnackBar,
    private _location: Location,
    private route: ActivatedRoute,
    private routesService: RoutesService
  ) {
    this.routesForm = this.fb.group({
      name: [null, Validators.required],
      sourcePoint: [null, Validators.required],
      destinationPoint: [null, Validators.required],
      speedLimit: [null],
      stopPoint: this.fb.array([]),
    });
    this.geoCenterBSub = this.routesService.geoCenterBSubject.subscribe({
      next: (res: any) => {
        if (res && !this.isEmpty(res)) {
          this.keyIdentifier = res.keyId;
        }
      },
    });
    this.setLocationSub = this.setLocationSubject.subscribe((item) => {
      if (item.list && item.details) {
        this.setLocationSelection(item.details?.destinationPoint?._id, 'destinationAddressId', item.list);
        this.setLocationSelection(item.details?.sourcePoint?._id, 'sourceAddressId', item.list);
      }
    });
  }

  ngOnInit(): void {
    this.permissions = JSON.parse(localStorage.getItem('mov_userDetails'));
    const query = {
      all: true,
    };
    const mergedParams = { ...query };
    this.getLocations(mergedParams);
    this.getRoute();
    this.canCreateLocation = this.permissions.permissions.hasOwnProperty('track_location_create');
  }

  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }
  gotoReport() {
    this.router.navigate(['/report/report-overview']);
  }

  getNewLocationValue(val: any) {
    const query = {
      all: true,
    };
    const mergedParams = { ...query };
    this.getLocations(mergedParams);
    if (Array.isArray(val)) {
      this.openpreview = val[0];
      this.keyIdentifier = val[1]?.keyId;
    } else {
      this.openpreview = val;
    }
  }
  updateLatLngPoints(key: string, points: any) {
    switch (key) {
      case 'sourceAddressId':
        this.latlngPoints = {
          ...this.latlngPoints,
          sourceAddr: points,
        };

        break;
      case 'destinationAddressId':
        this.latlngPoints = {
          ...this.latlngPoints,
          destAddr: points,
        };
        break;
      default:
        break;
    }
  }
  gotoRoute() {
    this._location.back();
  }
  get stoppointValues(): FormArray {
    return <FormArray>this.routesForm.get('stopPoint');
  }
  get destinationnameControl() {
    return this.routesForm.get('destinationPoint') as FormControl;
  }

  get sourceaddressControl() {
    return this.routesForm.get('sourcePoint') as FormControl;
  }
  newStopPoints() {
    return new FormControl(['', Validators.required]);
  }
  isEmpty(obj) {
    return Object.keys(obj).length === 0;
  }
  ngOnDestroy() {
    if (this.geoCenterBSub) {
      this.geoCenterBSub.unsubscribe();
      this.routesService.geoCenterBSubject.next(null);
    }
    if (this.setLocationSub) {
      this.setLocationSub.unsubscribe();
    }
  }

  addStopPoints() {
    this.stoppointValues.push(this.newStopPoints());
  }
  removeStopPoints(index: number) {
    this.stoppointValues.removeAt(index);
  }

  handleAdressSearch = (address: string) => {
    this.placevalue = address;
  };

  getLocations(query?: { all: boolean }) {
    this.routesService.fetchLocations(query).subscribe({
      next: (res) => {
        this.locationData = res.data;
        this.valobj = {
          ...this.valobj,
          list: this.locationData,
        };
        this.setLocationSubject.next(this.valobj);
      },
    });
  }

  onSubmit() {
    this.isBusy = true;
    let stoppoints = this.stoppointValues.value.filter((x: any) => x !== '').map((a: any) => a);
    this.routesForm.patchValue({
      stopPoint: stoppoints,
    });
    if (this.routesForm.invalid) {
      this.isBusy = false;
      return;
    }

    this._id ? this.updateRoute() : this.createNewRoute();
  }

  changeLocationSelection(ev: any, key: string) {
    this.keyIdentifier = key;
    const record = this.locationData.filter((item) => item._id == ev.value);
    if (record) {
      this.updateLatLngPoints(this.keyIdentifier, record[0]?.coordinates?.others);
    }
  }
  fetchRoute(id: string) {
    this.isFetching = true;
    this.routesService.fetchSingleRoute(id).subscribe({
      next: (res) => {
        this.isFetching = false;
        this.itemDetails = res.data;
        if (typeof this.itemDetails !== 'undefined') {
          this.filteredStopPoints = this.itemDetails['stopPoint'].map((x: any) => x._id);
          this.valobj = {
            ...this.valobj,
            details: this.itemDetails,
          };
          this.setLocationSubject.next(this.valobj);
          this.setFormControlElement();
        }
      },
    });
  }

  getRoute() {
    this.route.queryParams.subscribe((params) => {
      if (!params.id || params.id === '') {
        return;
      }

      this._id = params.id;
      this.fetchRoute(this._id);
    });
  }

  setLocationSelection(event: any, key: string, data: ILocationList[]) {
    this.keyIdentifier = key;

    const record = data.filter((item: ILocationList) => item._id == event);

    if (record) {
      this.updateLatLngPoints(this.keyIdentifier, record[0]?.coordinates?.others);
    }
  }

  setFormControlElement() {
    if (this.itemDetails) {
      this.routesForm = this.fb.group({
        name: [this.itemDetails?.name, Validators.required],
        sourcePoint: [this.itemDetails?.sourcePoint?._id, Validators.required],
        destinationPoint: [this.itemDetails?.destinationPoint?._id, Validators.required],
        speedLimit: [this.itemDetails?.speedLimit],
        stopPoint: this.fb.array(this.filteredStopPoints.length ? this.filteredStopPoints : []),
      });
    }
  }
  private createNewRoute() {
    this.routesService.createRoutes(this.routesForm.getRawValue()).subscribe({
      next: (res) => {
        this.matSnackBar.open(ROUTE_CREATED_SUCCESS, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
        this.router.navigateByUrl('/routes/overview');
      },
      error: (error) => {
        this.isBusy = false;
        if (error.error) {
          this.matSnackBar.open(error.error, 'OK', {
            duration: 1500,
            verticalPosition: 'top',
          });
        }
        if (error.message) {
          if (error.message.length) {
            for (let i = 0; i < error.message.length; i++) {
              this.matSnackBar.open(error.message[i], 'OK', {
                duration: 1500,
                verticalPosition: 'top',
              });
            }
          }
        }
        this.isBusy = false;
      },
      complete: () => {
        this.isBusy = false;
        this.routesForm.reset();
      },
    });
  }
  private updateRoute() {
    this.routesService.editRoute(this.routesForm.getRawValue(), this._id).subscribe({
      next: (res) => {
        this.matSnackBar.open(ROUTE_STATUS_UPDATED, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
        this.router.navigateByUrl('/routes/overview');
      },
      error: (error) => {
        this.isBusy = false;
        this.matSnackBar.open(error.error, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
      },
      complete: () => {
        this.isBusy = false;
        this.routesForm.reset();
      },
    });
  }
}
