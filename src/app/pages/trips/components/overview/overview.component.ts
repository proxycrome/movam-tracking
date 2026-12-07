import { Component, ElementRef, OnInit, Renderer2, ViewChild } from '@angular/core';
import { Location } from '@angular/common';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { ActionConfig } from 'src/app/components/custom-table/custom-table.component';
import { TripsService } from 'src/app/trips.service';
import { ITripsDetails } from 'src/app/shared/model';
import { CANCEL_TRIP_SUCCESS, INITIATE_TRIP_SUCCESS, START_TRIP_SUCCESS } from 'src/app/shared/constants';
import { formatDate } from 'src/app/shared/_helperFuctions';
import { tripColOption } from 'src/app/shared/utils';
import { MatMenuTrigger } from '@angular/material/menu';

@Component({
  selector: 'app-overview',
  templateUrl: './overview.component.html',
  styleUrls: ['./overview.component.scss'],
})
export class OverviewComponent implements OnInit {
  @ViewChild('startTrip') startTripModal: ElementRef;
  @ViewChild('cancelTrip') cancelTripModal: ElementRef;
  @ViewChild('initiateTrip') initiateTripModal: ElementRef;
  @ViewChild('previewTripModal') previewTripModal: ElementRef;
  @ViewChild('initiateAlert') initiateAlert: ElementRef;
  closeFilter: MatMenuTrigger
  previewTrip: boolean = false;
  permissions: any = {};
  mobileDevice: boolean;
  menuType: any;
  public notifyCount: any;
  tripList: any[] = [];
  filteredTripList: ITripsDetails[];
  singleTrip: ITripsDetails;
  isFetching: boolean = false;
  isBusy: boolean = false;
  isLoading: boolean = false;
  _id: string;
  actionConfigs: ActionConfig[] = [];
  colOption = tripColOption;
  canEditTrip: boolean = false;
  canInitiate: boolean = false;
  canStarTripManually: boolean = false;
  canCancelTrip: boolean = false;
  canCreateTrips: boolean = false;
  canViewTripDetails: boolean = false;
  canPrintTripRoute: boolean = false;
  displayedColumns: string[] = [
    'Driver Info',
    'Vehicle',
    'Trip ID',
    'Route',
    'Source Point',
    'Destination Point',
    'Status',
    'Created At',
    'Last Event',
  ];

  constructor(
    public misc: MiscellaneousService,
    private _location: Location,
    private router: Router,
    public matSnackBar: MatSnackBar,
    private tripsService: TripsService,
    private renderer: Renderer2
  ) {}

  ngOnInit(): void {
    this.permissions = JSON.parse(localStorage.getItem('mov_userDetails'));
    this.responsiveDesign();
    this.initialize();
    this.getTrips();
    this.canEditTrip = this.permissions.permissions.hasOwnProperty('trip_edit' || 'track_trip_edit');
    this.canCreateTrips = this.permissions.permissions.hasOwnProperty('trip_create' || 'track_trip_create');
    this.canViewTripDetails = this.permissions.permissions.hasOwnProperty('trip_index' || 'track_trip_show');
    this.canInitiate = this.permissions.permissions.hasOwnProperty('track_trip_initiate');
    this.canStarTripManually = this.permissions.permissions.hasOwnProperty('track_trip_start_manually');
    this.canCancelTrip = this.permissions.permissions.hasOwnProperty('track_trip_cancel');
    this.canPrintTripRoute = this.permissions.permissions.hasOwnProperty('track_trip_print_route');
  }

  ngAfterViewInit(): void {}

  columnMap: { [key: string]: string } = {
    'Driver Info': 'driver',
    Vehicle: 'vehicle.number',
    'Trip ID': 'trip',
    Route: 'route.name',
    'Source Point': 'route.sourcePoint.name',
    'Destination Point': 'route.destinationPoint.name',
    Status: 'status',
    'Last Event': 'lastEvent',
    'Created At': 'createdAt',
    Actions: 'actions',
  };

  getTrips(filter?: boolean, query?: tripQueryParams) {
    this.checkFilter(filter, true);
    this.tripsService.fetchTrips(query).subscribe({
      next: (res) => {
        this.tripList = res.data;
        this.filteredTripList = [...this.tripList];
        this.tripList.forEach((item) => {
          item.actionConfigs = this.setActionConfigs(item);
          item.trip = {
            tripId: item.name,
            tripType: item.type,
          };
        });
        this.checkFilter(filter, false);
      },
      error: (error) => {
        if (error.error) {
          this.matSnackBar.open(error.error, 'OK', {
            duration: 2500,
            verticalPosition: 'top',
          });
        } else {
          this.matSnackBar.open(error.message, 'OK', {
            duration: 2500,
            verticalPosition: 'top',
          });
        }
      },
    });
  }

  checkFilter(filter: boolean, status: boolean) {
    if (filter) {
      this.isLoading = status;
    } else {
      this.isFetching = status;
    }
  }

  onApplySearch(event: string) {
    this.getTrips(true, { search: event, all: true });
  }

  setActionConfigs(text: ITripsDetails): ActionConfig[] {
    const actionConfigs: ActionConfig[] = [];

    if (!text) return actionConfigs;

    const statusActionMap: {
      [key: string]: Array<{ condition: boolean; label: string; handler: (id: string) => void }>;
    } = {
      in_progress: [
        { condition: this.canViewTripDetails, label: 'View Details', handler: (id) => this.viewDetails(id) },
        { condition: this.canPrintTripRoute, label: 'Print route', handler: (id) => this.tripPreview(id) },
        { condition: this.canCancelTrip, label: 'Cancel', handler: (id) => this.cancelTrip(id) },
      ],
      pending: [
        { condition: this.canViewTripDetails, label: 'View Details', handler: (id) => this.viewDetails(id) },
        { condition: this.canPrintTripRoute, label: 'Print route', handler: (id) => this.tripPreview(id) },
        { condition: this.canCancelTrip, label: 'Cancel', handler: (id) => this.cancelTrip(id) },
        {
          condition: this.canStarTripManually,
          label: 'Start trip Manually',
          handler: (id) => this.startTripManually(id),
        },
      ],
      draft: [
        { condition: this.canEditTrip, label: 'Edit', handler: (id) => this.editTrip(id) },
        { condition: this.canInitiate, label: 'Initiate trip', handler: (id) => this.initiateTrip(id) },
      ],
      ended: [{ condition: this.canViewTripDetails, label: 'View Details', handler: (id) => this.viewDetails(id) }],
      cancelled: [{ condition: this.canViewTripDetails, label: 'View Details', handler: (id) => this.viewDetails(id) }],
    };

    const actions = statusActionMap[text.status] || [];

    actions.forEach((action) => {
      if (action.condition) {
        actionConfigs.push({ label: action.label, handler: (element) => action.handler(element._id) });
      }
    });

    return actionConfigs;
  }

  startTripManually(id: string) {
    this._id = id;
    this.showModal('start-trip');
  }

  tripPreview(id: string) {
    this.singleTrip = this.filteredTripList.find((trip) => trip._id === id);

    this.showModal('trip-preview');
  }

  cancelTrip(id: string) {
    this._id = id;
    this.showModal('cancel-trip');
  }

  viewDetails(queryparam: string) {
    this.router.navigateByUrl(`/trips/details?id=${queryparam}`);
  }

  editTrip(queryparam: string) {
    this.hideModal('initiate-trip');
    this.router.navigateByUrl(`/trips/edit?id=${queryparam}`);
  }

  initiateTrip(id: string) {
    this._id = id;
    this.showModal('initiate-alert');
  }

  onInitiateTrip(id: string) {  
    this.isBusy = true;  
    this.tripsService.tripAction('initiateTrip', id).subscribe({
      next: (res) => {
        this.isBusy = false;
        this.hideModal('initiate-alert');
        this.matSnackBar.open(INITIATE_TRIP_SUCCESS, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.getTrips();
      },
      error: (error) => {
        this.isBusy = false;
        this.hideModal('initiate-alert');
        if (error.statusCode === 400 && error.message?.toLowerCase()?.includes('device is offline')) {
          this.showModal('initiate-trip');
        } else {
          this.matSnackBar.open(error.message, 'OK', {
            duration: 1500,
            verticalPosition: 'top',
          });
        }
      },
      complete: () => {
        this.isBusy = false;
        this.hideModal('initiate-alert');
        this.getTrips();
      },
    });
  }

  onCancelTrip(id: string) {
    this.isBusy = true;
    this.tripsService.tripAction('cancel', id).subscribe({
      next: (res) => {
        this.isBusy = false;
        this.matSnackBar.open(CANCEL_TRIP_SUCCESS, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.hideModal('cancel-trip');
        this.getTrips();
      },
      error: (error) => {
        this.isBusy = false;
        this.matSnackBar.open(error.error, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.hideModal('cancel-trip');
      },
      complete: () => {
        this.isBusy = false;
        this.hideModal('cancel-trip');
        this.getTrips();
      },
    });
  }

  onStartTrip(id: string) {
    this.isBusy = true;
    this.tripsService.tripAction('startTripManually', id).subscribe({
      next: (res) => {
        this.isBusy = false;
        this.matSnackBar.open(START_TRIP_SUCCESS, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.hideModal('start-trip');
        this.getTrips();
      },
      error: (error) => {
        this.isBusy = false;
        this.matSnackBar.open(error.error, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.hideModal('start-trip');
      },
      complete: () => {
        this.isBusy = false;
        this.hideModal('start-trip');
        this.getTrips();
      },
    });
  }

  async onApplyFilter(ev: any) {
    await this.getTrips(true, { ...ev, all: true });
    this.closeFilter.closeMenu();
  }

  onReset(): void {
    this.getTrips();
  }

  initialize() {}
  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }

  showModal(type: string) {
    if (type === 'start-trip') {
      this.renderer.addClass(this.startTripModal.nativeElement, 'show');
      this.renderer.setStyle(this.startTripModal.nativeElement, 'display', 'block');
      this.renderer.setStyle(this.startTripModal.nativeElement, 'opacity', '1');
    } else if (type === 'cancel-trip') {
      this.renderer.addClass(this.cancelTripModal.nativeElement, 'show');
      this.renderer.setStyle(this.cancelTripModal.nativeElement, 'display', 'block');
      this.renderer.setStyle(this.cancelTripModal.nativeElement, 'opacity', '1');
    } else if (type === 'initiate-trip') {
      this.renderer.addClass(this.initiateTripModal.nativeElement, 'show');
      this.renderer.setStyle(this.initiateTripModal.nativeElement, 'display', 'block');
      this.renderer.setStyle(this.initiateTripModal.nativeElement, 'opacity', '1');
    } else if (type === 'trip-preview') {
      this.previewTrip = true;
    } else if (type === 'initiate-alert') {
      this.renderer.addClass(this.initiateAlert.nativeElement, 'show');
      this.renderer.setStyle(this.initiateAlert.nativeElement, 'display', 'block');
      this.renderer.setStyle(this.initiateAlert.nativeElement, 'opacity', '1');
    }
  }

  hideModal(type: string) {
    if (type === 'start-trip') {
      this.renderer.removeClass(this.startTripModal.nativeElement, 'show');
      this.renderer.setStyle(this.startTripModal.nativeElement, 'display', 'none');
      this.renderer.setStyle(this.startTripModal.nativeElement, 'opacity', '0');
    } else if (type === 'cancel-trip') {
      this.renderer.removeClass(this.cancelTripModal.nativeElement, 'show');
      this.renderer.setStyle(this.cancelTripModal.nativeElement, 'display', 'none');
      this.renderer.setStyle(this.cancelTripModal.nativeElement, 'opacity', '0');
    } else if (type === 'initiate-trip') {
      this.renderer.removeClass(this.initiateTripModal.nativeElement, 'show');
      this.renderer.setStyle(this.initiateTripModal.nativeElement, 'display', 'none');
      this.renderer.setStyle(this.initiateTripModal.nativeElement, 'opacity', '0');
    } else if (type === 'trip-preview') {
      this.previewTrip = false;
    } else if (type === 'initiate-alert') {
      this.renderer.removeClass(this.initiateAlert.nativeElement, 'show');
      this.renderer.setStyle(this.initiateAlert.nativeElement, 'display', 'none');
      this.renderer.setStyle(this.initiateAlert.nativeElement, 'opacity', '0');
    }
  }

  constructExportObj(item: any, id: number) {
    return {
      'S/N': id + 1,
      'Driver Name': item?.driver?.name,
      'Trip ID': item?.name,
      Vehicle: item?.vehicle?.number,
      'Trip Type': item?.type,
      Route: item?.route?.name ? item?.route?.name : '--',
      'Source Point': item?.route.sourcePoint.name ? item?.route.sourcePoint.name : '--',
      'Destination Point': item?.route.destinationPoint?.name ? item?.route.destinationPoint?.name : '--',
      Status: item.status ? item.status : '--',
      'Last Event': item.lastEvent ? item.lastEvent : '--',
      'Date Created': item?.createdAt ? formatDate(item?.createdAt) : '--',
    };
  }
}

export interface tripQueryParams {
  page?: number;
  limit?: number;
  all?: boolean;
  fromDate?: string;
  toDate?: string;
  lastEvent?: string;
  status?: string;
  search?: string;
}
