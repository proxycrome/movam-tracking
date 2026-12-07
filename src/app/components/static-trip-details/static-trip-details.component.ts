import { AgmPolygon, GoogleMapsAPIWrapper } from '@agm/core';
import { AfterViewInit, Component, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormControl, NgModel } from '@angular/forms';

import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatDialog } from '@angular/material/dialog';
import { MatMenuTrigger } from '@angular/material/menu';
import { MatSidenav } from '@angular/material/sidenav';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';
import { CupertinoPane } from 'cupertino-pane';
import { BehaviorSubject, Subscription } from 'rxjs';
import { SocketIOService } from 'src/app/socketio.service';
import { BottomSheetComponent } from '../bottom-sheet/bottom-sheet.component';
import { DownloadDialogComponent } from '../dialog/download-dialog/download-dialog.component';
import { PoiCircleComponent } from '../dialog/poi-circle/poi-circle.component';
import { PoiDialogComponent } from '../dialog/poi-dialog/poi-dialog.component';
import { MapsServices } from '../../maps.services';
import { marker } from '../../marker';
import { MiscellaneousService } from '../../miscellaneous.service';
import { TimeService } from '../../time.service';
import { TripDetailsService } from '../../pages/trip-details/trip-details.service';
import { HistoricalBacktrackComponent } from '../../pages/historical-backtrack/historical-backtrack.component';
declare const google: any;
const moment = require('moment');

@Component({
  selector: 'app-static-trip-details',
  templateUrl: './static-trip-details.component.html',
  styleUrls: ['./static-trip-details.component.scss'],
})
export class StaticTripDetailsComponent implements OnInit {
  myPane: CupertinoPane;
  tripPointsObsSub: Subscription;
  getTripETAInterval: any;
  @HostListener('window:resize', ['$event'])
  onResize(event) {
    this.openPane();
  }

  @HostListener('click', ['$event'])
  onClick(event) {
    if (event.target.className === 'draggable' || event.target.className === 'move') {
      if (this.myPane.currentBreak() === 'top') {
        this.myPane.moveToBreak('bottom');
      } else {
        this.myPane.moveToBreak('top');
      }
    }
  }

  constructor(
    private mapsServices: MapsServices,
    public dialog: MatDialog,
    public bottomSheet: MatBottomSheet,
    public timeService: TimeService,
    public matSnackBar: MatSnackBar,
    public misc: MiscellaneousService,
    public route: ActivatedRoute,
    private tripDetailsService: TripDetailsService,
    public socket: SocketIOService
  ) {
    this.shipMentVehicle = this.route.snapshot.queryParams.vehicle;
    this.getDefaults();
    this.misc.listen().subscribe((data) => {
      if (data.type === 'directions') this.displayBData(data.data);
      else if (data.event === 'add-polygon') {
        this.addPolygonEvent(data.type);
      } else if (data.type === 'poi' && data.event !== 'routeChange') {
        this.showPolygon(data.event);
      } else if (data.type === 'update-polygon') {
        this.editPolygonEv(data.event);
      } else if (data.type === 'live-tracking') {
        this.selectedDeviceId = data.event.device.deviceId;
        // this.getData('rom-constructor');
      } else if (data.type === 'download-bt') {
        this.openDownloadOptions();
      } else if (data.type === 'bt-download-postBody') {
        this.downloadForm = data.event;
      } else if (data.type === 'group_selection') {
        this.filterVehiclesGrp(data.event);
      } else if (data.type === 'poi-datefilter') {
        this.filterPOI(data.event.date);
      } else if (data.type === 'socket-liveTrack') {
        console.log('socket-liveTrack', data);
      }
    });
  }
  ngOnDestroy(): void {
    if (this.etaSub) {
      this.etaSub.unsubscribe();
    }

    if (this.polylinePointsSub) {
      this.polylinePointsSub.unsubscribe();
    }

    if (this.realtimeVehiclesSub) {
      this.realtimeVehiclesSub.unsubscribe();
    }

    if (this.tripPointsObsSub) {
      this.tripPointsObsSub.unsubscribe();
    }
  }

  formatDate(dayOnly?) {
    if (dayOnly) {
      return moment().format('dddd');
    } else {
      return moment().format('D MMM, YYYY');
    }
  }

  @ViewChild('searchMenu') menu: any;
  @ViewChild('circle', { static: false }) circle: any;
  @ViewChild('downloadMenu') downloadMenu: MatMenuTrigger;
  @ViewChild(AgmPolygon) myPolygon: AgmPolygon;

  public eta = '';
  public tripDetails = this.tripDetailsService.transformInputLocation({
    createdAt: '2021-09-07T09:53:18.000Z',
    updatedAt: '2021-09-07T10:41:22.983Z',
    id: '613741d218205510153cf785',
    userId: '2',
    shipment: {
      shipmentId: '1',
      shipmentStatus: 'In Progress',
    },
    transporter: {
      name: 'TNBL',
      driver: {
        driverId: 1,
        name: 'Hameed Ojo',
        mobile: '08141669333',
        image: 'https://movamdevelopment.xyz/webapp/images/demo.jpg',
      },
    },
    vehicle: {
      vehicleNo: 'FST 199 AA',
      status: '1',
      name: 'FST 199 AA',
      id: 4,
    },
    points: [
      {
        order: 1,
        type: 'source',
        latitude: '6.483282',
        longitude: '3.3573714',
        name: 'Surulere Warehouse',
        address: '38 Eric Moore Rd, Abulenla 101241, Lagos, Nigeria',
        status: 'completed',
        updatedAt: '2021-09-07T10:41:22.983+00:00',
      },
      {
        order: 2,
        type: 'destination',
        latitude: '12.0207988',
        longitude: '8.5683789',
        name: 'Kano Warehouse',
        address: '30 Independence Rd, Kano, Nigeria',
        status: 'in_progress',
        updatedAt: null,
      },
    ],
    vehicleDetails: {
      data: [
        {
          vehicleNo: 'FST 199 AA',
          status: '',
          name: 'FST 199 AA',
          id: '4',
          driver: {
            driverId: '1',
            name: 'Hameed Ojo',
            mobile: '',
            image: 'https://movamdevelopment.xyz/webapp/images/demo.jpg',
          },
          device: {
            deviceId: 2,
            name: 'sample-truck-2',
            status: 'deviceOnline',
            lastUpdate: '2021-09-07T11:13:33.032Z',
            disabled: false,
            positionId: 0,
            attributes: {
              rssi: 75,
              charge: true,
              batteryLevel: 100,
              ignition: true,
              status: 4294942719,
              io1: '621',
              io2: '20',
              io3: '00786',
              io4: '30577',
              distance: 9173632.28,
              totalDistance: 9173632.28,
              ip: '105.112.123.158',
              motion: true,
              hours: 691046789,
            },
            distance: 9173632.28,
            totalDistance: 9173632.28,
            network: null,
            address: 'Obot Akara, Abia, Nigeria',
            latitude: 5.250841666666667,
            longitude: 7.564525,
            speed: 30.44,
            motion: true,
            driverDetails: {
              name: 'test driver 1',
              attributes: {
                age: 30,
                country: 'IND',
              },
              updatedAt: '2021-04-07T10:47:14.569Z',
            },
            id: '605198d54370cabaadf78cd4',
            type: null,
            protocol: 'h02',
            serverTime: '2021-09-07T11:13:32.121+00:00',
            deviceTime: '2021-09-07T11:13:29.000+00:00',
            fixTime: '2021-09-07T11:13:29.000+00:00',
            outdated: false,
            valid: true,
            altitude: 0,
            course: 62,
            accuracy: 0,
            vehicleId: '4',
            vehicleNo: 'FST 199 AA',
          },
        },
      ],
    },
  });
  public tripPoints = this.tripDetailsService.transformInputLocation({
    createdAt: '2021-09-07T09:53:18.000Z',
    updatedAt: '2021-09-07T10:41:22.983Z',
    id: '613741d218205510153cf785',
    userId: '2',
    shipment: {
      shipmentId: '1',
      shipmentStatus: 'In Progress',
    },
    transporter: {
      name: 'Lucky Fibres Ltd',
      driver: {
        driverId: 1,
        name: 'Hameed Ojo',
        mobile: '08141669333',
        image: 'https://movamdevelopment.xyz/webapp/images/demo.jpg',
      },
    },
    vehicle: {
      vehicleNo: 'FST 199 AA',
      status: '1',
      name: 'FST 199 AA',
      id: 4,
    },
    points: [
      {
        order: 1,
        type: 'source',
        latitude: '6.483282',
        longitude: '3.3573714',
        name: 'Surulere Warehouse',
        address: '38 Eric Moore Rd, Abulenla 101241, Lagos, Nigeria',
        status: 'completed',
        updatedAt: '2021-09-07T10:41:22.983+00:00',
      },
      {
        order: 2,
        type: 'destination',
        latitude: '12.0207988',
        longitude: '8.5683789',
        name: 'Kano Warehouse',
        address: '30 Independence Rd, Kano, Nigeria',
        status: 'in_progress',
        updatedAt: null,
      },
    ],
    vehicleDetails: {
      data: [
        {
          vehicleNo: 'FST 199 AA',
          status: '',
          name: 'FST 199 AA',
          id: '4',
          driver: {
            driverId: '1',
            name: 'Hameed Ojo',
            mobile: '',
            image: 'https://movamdevelopment.xyz/webapp/images/demo.jpg',
          },
          device: {
            deviceId: 2,
            name: 'sample-truck-2',
            status: 'deviceOnline',
            lastUpdate: '2021-09-07T11:13:33.032Z',
            disabled: false,
            positionId: 0,
            attributes: {
              rssi: 75,
              charge: true,
              batteryLevel: 100,
              ignition: true,
              status: 4294942719,
              io1: '621',
              io2: '20',
              io3: '00786',
              io4: '30577',
              distance: 9173632.28,
              totalDistance: 9173632.28,
              ip: '105.112.123.158',
              motion: true,
              hours: 691046789,
            },
            distance: 9173632.28,
            totalDistance: 9173632.28,
            network: null,
            address: 'Obot Akara, Abia, Nigeria',
            latitude: 5.250841666666667,
            longitude: 7.564525,
            speed: 30.44,
            motion: true,
            driverDetails: {
              name: 'test driver 1',
              attributes: {
                age: 30,
                country: 'IND',
              },
              updatedAt: '2021-04-07T10:47:14.569Z',
            },
            id: '605198d54370cabaadf78cd4',
            type: null,
            protocol: 'h02',
            serverTime: '2021-09-07T11:13:32.121+00:00',
            deviceTime: '2021-09-07T11:13:29.000+00:00',
            fixTime: '2021-09-07T11:13:29.000+00:00',
            outdated: false,
            valid: true,
            altitude: 0,
            course: 62,
            accuracy: 0,
            vehicleId: '4',
            vehicleNo: 'FST 199 AA',
          },
        },
      ],
    },
  }).points;

  public tripPointsObs = new BehaviorSubject([]);
  public polylinePoints = [];
  public liveTrackPolylinePoints = [];
  private etaSub: Subscription;
  private polylinePointsSub: Subscription;
  private realtimeVehiclesSub: Subscription;

  public dailNo(phoneNumber: string) {
    window.location.href = `tel:${phoneNumber}`;
  }

  public hideR: boolean;

  public wayPointOptions: any = Array.prototype.fill(
    {
      icon: 'assets/wp.png',
    },
    0,
    24
  );

  public shipMentVehicle: any;

  map: GoogleMapsAPIWrapper;
  url: string = 'assets/m3.png';
  ltGrpoups: any = [];
  width: number = 400;
  showRoute = false;

  public fromDate: any;
  public toDate: any;

  public renderOptions = {
    suppressMarkers: true,
    suppressPolylines: false,
    suppressInfoWindow: true,
    polylineOptions: {
      strokeColor: '#1976d2',
      strokeWeight: 4,
      strokeOpacity: 0.5,
    },
  };

  public markerOptions: any = {
    origin: {
      infoWindow: 'This is origin.',
      icon: 'assets/origin.png',
      draggable: true,
    },
    waypoint: Array.prototype.fill(
      {
        icon: 'assets/wp.png',
      },
      0,
      24
    ),
    destination: {
      icon: 'assets/destination.png',
    },
  };

  showDirections: any = false;

  allFilters: any = [
    { value: 'Moving', text: 'Moving', image: 'assets/m4.png' },
    { value: 'Offline', text: 'Offline', image: 'assets/m3.png' },
    { value: 'Idle', text: 'Idle', image: 'assets/m2.png' },
    { value: 'Parked', text: 'Parked', image: 'assets/m1.png' },
  ];

  public placeInput = new FormControl('');

  mobileDevice: boolean;
  tabDevice: boolean;

  visibleIcon = true;

  menuType: any;

  zoom = 12;
  lat: any;
  lng: any;
  /*lat = 11.8596;
	lng = 5.9864;*/
  allSelected: boolean;
  model: NgModel;
  values = [];
  loaded1: boolean;
  isChecked = false;

  // <<--LIVE TRACKING CHECKBOX-->>
  arr = [];

  public origin: any = { lat: 0, lng: 0 };
  public destination: any = { lat: 0, lng: 0 };
  public waypoints = [];

  screen: any = '';

  path: any[] = [
    { lat: 23.2316505, lng: 77.4338901 },
    { lat: 23.2316505, lng: 77.9126 },
    { lat: 23.5299, lng: 77.9126 },
  ];

  allPolyGons: any = [
    {
      type: 'polygon',
      name: 'P1',
      numberOfPoints: 3,
      points: [
        { lat: 23.25404807744537, lng: 77.26188540029295 },
        { lat: 23.25404807744537, lng: 77.74059530029295 },
        { lat: 23.55224720508605, lng: 77.74059530029295 },
      ],
    },
    {
      type: 'polygon',
      name: 'P2',
      numberOfPoints: 3,
      points: [
        { lat: 23.464590009680435, lng: 76.66862368154295 },
        { lat: 23.464590009680435, lng: 77.14733358154295 },
        { lat: 23.762313407667197, lng: 77.14733358154295 },
      ],
    },
  ];
  /////////////////////   FOR DEFAULT MARKERS  ////////////////////////////
  markers: marker[];

  // /////////////////////// FOR BACKTRACKING ROUTES ////////////////////////////////

  ////////////////////////////////////////////////////////////////////////////////////////
  mapTypeId: any = 'roadmap';

  // <<--MAP FILTER-->>
  selectedFilter: any = [];

  end = false;
  allSelectedFilter: any = [];

  public showLiveData: any = [];
  prevLoc: any = [];
  currLoc: any = [];
  currRot: any = [];
  isFocused: boolean = false;

  public liveData: any;
  public previousLocation: any;
  public currentLocation: any;
  public currentRotation: any;
  public currentMarker: any;

  async getData(event?) {
    this.misc.listen().subscribe(async (data) => {
      if (data.type === 'socket-liveTrack') {
        if (this.groupSelected) {
          let ev = await this.mapsServices.filterGroupDevices(
            this.groupSelected.data.deviceIds,
            this.groupSelected.before
          );
          let holdVar: any = await this.createLiveData(ev);
          this.showLiveData = [...holdVar];
        } else {
          let holdVar: any = await this.createLiveData(data.event);
          this.showLiveData = [...holdVar];
          if (!this.isFocused) this.getVehilcles();
        }
      }
    });
  }

  async showDeviceDetailsOnInitialLoad() {
    if (this.tripDetails?.transporter?.device) {
      const device = this.tripDetails.transporter.device;
      this.updateVehicle(device);
      this.showVehicle(device);
    }
  }

  public getNextPicupOrDropoff() {
    if (this.tripPoints) {
      let position = 0;
      for (let i = 0; i < this.tripPoints.length; i++) {
        const point = this.tripPoints[i];
        if (point.status === 'completed') {
          position++;
        }
      }
      return this.tripPoints[position];
    }
  }

  public formatShipmentStatus(status: string) {
    switch (status) {
      case 'in_progress':
        return 'In Progress';
      case 'completed':
        return 'Completed';
      case 'pending':
        return 'Pending';
      default:
        return '';
    }
  }

  getRealtimeVehicleData() {
    // this.realtimeVehiclesSub = this.socket.getDeviceEvent().subscribe((response: any) => {
    //   if (response.data && response.data.length) {
    //     this.updateVehicle(response.data[0]);
    //   }
    // });
  }

  getUpdatedPointData() {
    // this.realtimeVehiclesSub = this.socket.getUpdatedPointData().subscribe((response: any) => {
    //   console.log('updated pointData :>> ', response);
    //   if (response && response.points) {
    //     this.tripPointsObs.next(this.tripDetailsService.transformPoints(response.points));
    //   }
    // });
  }

  secondsToDhms(seconds) {
    seconds = Number(seconds);
    console.log(seconds);
    var d = Math.floor(seconds / (3600 * 24));
    var h = Math.floor((seconds % (3600 * 24)) / 3600);
    var m = Math.floor((seconds % 3600) / 60);
    var s;
    if (seconds > 0) {
      s = Math.floor(seconds % 60);
    } else {
      s = 0;
    }

    var dDisplay = d > 0 ? d + (d == 1 ? ' day, ' : ' days, ') : '';
    var hDisplay = h > 0 ? h + (h == 1 ? ' hr, ' : ' hrs, ') : '';
    var mDisplay = m > 0 ? m + (m == 1 ? ' min, ' : ' mins, ') : '';
    var sDisplay = s > 0 ? s + (s == 1 ? ' sec' : ' secs') : '0 sec';
    return dDisplay + hDisplay + mDisplay + sDisplay;
  }

  async updateVehicle(data) {
    const deviceId = this.tripDetails.transporter.device.deviceId;
    const markerIcon = this.tripDetailsService.getVehicleIcon(data);

    if (data.deviceId === deviceId) {
      if (this.currentLocation) {
        this.previousLocation = this.currentLocation;
      } else {
        this.previousLocation = new google.maps.LatLng(data.latitude, data.longitude);
      }
      this.currentLocation = new google.maps.LatLng(data.latitude, data.longitude);
      const rotation = google.maps.geometry.spherical.computeHeading(this.previousLocation, this.currentLocation);
      this.currentRotation = rotation;
      this.currentMarker = { ...markerIcon, rotation };
      const polylinePoint = { latitude: data.latitude, longitude: data.longitude };
      this.liveTrackPolylinePoints.push(polylinePoint);
      const coord = { lat: data.latitude, lng: data.longitude };
      // if (!this.isZoomDisturbed) {
      // 	await this.map.setCenter(coord);
      // 	await this.map.setZoom(14);
      // 	this.isZoomDisturbed = false;
      // }
    }
  }

  eleminateNonDevice(array) {
    let ret: any = [];
    return new Promise((resolve) => {
      for (let index = 0; index < array.length; index++) {
        const element = array[index];
        if (element.device) {
          ret.push(element);
        }
        if (index === array.length - 1) resolve(ret);
      }
    });
  }

  isZoomDisturbed: boolean = false;
  zoomChanged(event) {
    this.isZoomDisturbed = true;
  }

  allStatusCount: any = {
    idle: 0,
    online: 0,
    parked: 0,
    connLost: 0,
  };

  calculateCount(device) {
    this.allStatus[0].sum = 0;
    this.allStatus[1].sum = 0;
    this.allStatus[2].sum = 0;
    this.allStatus[3].sum = 0;
    for (let index = 0; index < device.length; index++) {
      const element = device[index];
      if (
        (element.device.status == 'ignitionOn' && element.device.speed >= 1) ||
        element.device.status == 'online' ||
        element.device.status == 'deviceOnline' ||
        element.device.status === 'deviceOverspeed' ||
        element.device.status == 'deviceMoving' ||
        (device.speed > 1 && device.status === 'alarm')
      )
        this.allStatus[0].sum = this.allStatus[0].sum + 1;
      else if (
        element.device.status == 'offline' ||
        element.device.status == 'ignitionOff' ||
        element.device.status === 'deviceStopped'
      )
        this.allStatus[1].sum = this.allStatus[1].sum + 1;
      else if (element.device.status == 'ignitionOn' && element.device.speed < 1)
        this.allStatus[2].sum = this.allStatus[2].sum + 1;
      else this.allStatus[3].sum = this.allStatus[3].sum + 1;
    }
  }

  groupSelected: any = null;
  async filterVehiclesGrp(data) {
    if (data.type === 'all') {
      this.getVehilcles();
      this.getData();
      this.groupSelected = null;
    } else {
      this.showLiveData = await this.mapsServices.filterGroupDevices(data.data.deviceIds, data.before);
      this.calculateCount(this.showLiveData);
      this.groupSelected = data;
    }
  }

  recentStatus: any = [];
  async createLiveData(__data) {
    // if(this.misc.authUser.role === 'shipper') {
    // 	__data = __data
    // }
    // else {
    // 	__data = await this.mapsServices.getVehicleArray()
    // }
    let event: any = await this.eleminateNonDevice(__data);
    this.calculateCount(event);
    //console.log('Create Live Data Function!', event)
    let returner: any = [];
    return new Promise(async (resolve) => {
      for (let i = 0; i < event.length; i++) {
        let ev = event[i];
        if (ev.device) {
          //console.log(this.recentStatus[i], ev.device.status)
          let marker: any = await this.returnIcon(ev.device);
          ev.device.marker = { ...marker };
          if (this.recentStatus[i] !== ev.device.status) {
            //console.log(marker);
            this.recentStatus[i] = ev.device.status;
          }
          ev.device.marker ? (ev.device.marker.rotation = this.currRot[i]) : '';
          // //console.log(ev.device.marker.rotation)
          if (!this.currLoc[i]) {
            this.prevLoc[i] = new google.maps.LatLng(ev.device.latitude, ev.device.longitude);
          } else {
            this.prevLoc[i] = new google.maps.LatLng(this.currLoc[i].lat(), this.currLoc[i].lng());
          }
          this.currLoc[i] = new google.maps.LatLng(ev.device.latitude, ev.device.longitude);
          ev.device.latitude = +ev.device.latitude;
          ev.device.longitude = +ev.device.longitude;
          if (ev.device.deviceId === this.selectedDeviceId && this.menuType === 'lt') {
            ev.device.marker.rotation =
              (await this.computeHeading(this.prevLoc[i], this.currLoc[i])) || this.currRot[i];
            this.currRot[i] = ev.device.marker.rotation;
            this.liveDevice = ev;
            const coord = { lat: ev.device.latitude, lng: ev.device.longitude };
            if (!this.isZoomDisturbed) {
              this.map.panTo(coord);
              this.isZoomDisturbed = false;
            }
            //console.log('rotation', ev.device.marker)
            returner.push(ev);
          } else {
            ev.device.marker.rotation =
              (await this.computeHeading(this.prevLoc[i], this.currLoc[i])) || this.currRot[i];
            this.currRot[i] = ev.device.marker.rotation;
            returner.push(ev);
          }
        }
        if (i === event.length - 1) {
          resolve(returner);
        }
      }
    });
  }

  returnIcon(device) {
    return new Promise((resolve) => {
      let i: any = {};
      if (
        device.status === 'ignitionOff' ||
        device.status === 'offline' ||
        device.status === 'stopped' ||
        device.status === 'deviceStopped'
      )
        i = { ...this.truckOffline };
      else if (device.status === 'ignitionOn' && device.speed < 1) i = { ...this.truckIdle };
      else if (
        device.status === 'deviceMoving' ||
        device.status === 'deviceOverspeed' ||
        (device.speed > 1 && device.status === 'alarm') ||
        (device.status === 'ignitionOn' && device.speed >= 1) ||
        device.status === 'online' ||
        device.status === 'geofenceEntered'
      )
        i = { ...this.truckOnline };
      else i = { ...this.truckConnLost };
      if (i) resolve(i);
    });
  }

  computeHeading(start, end) {
    // //console.log(start.lat(), start.lng(), end.lat(), end.lng())
    return new Promise((resolve) => {
      let head = google.maps.geometry.spherical.computeHeading(start, end);
      //console.log(head)
      resolve(head);
    });
  }

  ngOnInit() {
    this.responsiveDesign();
    let isValidUser = this.authenticateUser();
    if (isValidUser) {
      // this.getVehilcles();
      this.getData();
    } else {
      // INVALID USER
    }
    // // this.vehicleLoad();
    // this.FromDate()
    // this.maxDate()
    this.poiGetRequest();
    // //console.log(this.misc.authUser)

    this.getRealtimeVehicleData();
    this.getUpdatedPointData();
  }

  authenticateUser() {
    // CHECK ACCESS TOKEN IN LOCAL STORAGE
    let eu_token = localStorage.getItem('eu_acc_token');
    let mov_token = localStorage.getItem('mov_usr_token');
    return eu_token && mov_token ? true : false;
  }

  async getVehilcles() {
    // GET ALL THE VEHICLES FROM LOCAL STORAGE - STORED USING requestExternalData - VEHICLES ARE ACCORDICNG TO KTHE USER.
    let allVeh: any = localStorage.getItem('mov_vehicleDetails')
      ? JSON.parse(localStorage.getItem('mov_vehicleDetails'))
      : [];
    //console.log('focused', this.showLiveData, this.shipMentVehicle)
    if (this.shipMentVehicle) {
      //console.log('focused', allVeh[0].vehicleDetails.data)
      this.showLiveData = await this.createLiveData(allVeh[0].vehicleDetails.data);
      console.log('focused', this.showLiveData);
      let device: any = await this.getDeviceId(allVeh);
      this.selectedDeviceId = device.deviceId;
      //console.log('focused', this.showLiveData, device)
      this.showVehicle(device);
      this.isFocused = true;
    } else {
      let isShipment = localStorage.getItem('mov_track_shipment');
      if (isShipment) {
        this.showLiveData = this.showLiveData;
      } else this.showLiveData = await this.createLiveData(allVeh);
    }

    // this.mapsServices.getMovamVehicles().subscribe(async (data) => {
    // })
  }

  getDeviceId(all) {
    //console.log('focused', all)
    return new Promise((resolve) => {
      for (let index = 0; index < all.length; index++) {
        const element = all[index];
        if (
          element &&
          element.vehicleDetails &&
          element.vehicleDetails.data[0] &&
          element.vehicleDetails.data[0].device &&
          element.vehicleDetails.data[0].device.vehicleId
        ) {
          if (this.shipMentVehicle === element.vehicleDetails.data[0].device.vehicleId) {
            //console.log('focused', all)
            if (this.misc.authUser && this.misc.authUser.role === 'shipper') {
              //console.log('focused', all)
              resolve(element.vehicleDetails.data[0]);
            } else {
              //console.log('focused', element.vehicleDetails.data[0].device)
              resolve(element.vehicleDetails.data[0].device);
            }
          }
        }
      }
    });
  }

  sendFromDate: any;
  sendToDate: any;
  FromDate() {
    let newdate = new Date();
    let fixDate =
      newdate.getFullYear() +
      '/' +
      (newdate.getMonth() + 1 > 10 ? newdate.getMonth() + 1 : '0' + (newdate.getMonth() + 1)) +
      '/' +
      (newdate.getDate() > 10 ? newdate.getDate() : '0' + newdate.getDate());
    let diffTo =
      newdate.getFullYear() +
      '-' +
      (newdate.getMonth() + 1 > 10 ? newdate.getMonth() + 1 : '0' + (newdate.getMonth() + 1)) +
      '-' +
      (newdate.getDate() > 10 ? newdate.getDate() : '0' + newdate.getDate());
    let yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    let fixDate1 =
      yesterdayDate.getFullYear() +
      '/' +
      (yesterdayDate.getMonth() + 1 > 10 ? yesterdayDate.getMonth() + 1 : '0' + (yesterdayDate.getMonth() + 1)) +
      '/' +
      (yesterdayDate.getDate() > 10 ? yesterdayDate.getDate() : '0' + yesterdayDate.getDate());
    let diffFrom =
      yesterdayDate.getFullYear() +
      '-' +
      (yesterdayDate.getMonth() + 1 > 10 ? yesterdayDate.getMonth() + 1 : '0' + (yesterdayDate.getMonth() + 1)) +
      '-' +
      (yesterdayDate.getDate() > 10 ? yesterdayDate.getDate() : '0' + yesterdayDate.getDate());
    this.fromDate = new Date(fixDate1);
    this.sendFromDate = diffFrom;
    this.sendToDate = diffTo;
    this.toDate = new Date(fixDate);
  }
  maxdateFrom: any;
  maxdateTo: any;
  maxDate() {
    var todaysDate = new Date(); // Gets today's date
    var year = todaysDate.getFullYear(); // YYYY
    var month = ('0' + (todaysDate.getMonth() + 1)).slice(-2); // MM
    var day = ('0' + todaysDate.getDate()).slice(-2); // DD
    var maxDate = year + '-' + month + '-' + day; // Results in "YYYY-MM-DD" for today's date
    this.maxdateTo = maxDate;
    todaysDate = new Date(); // Gets today's date
    todaysDate.setDate(todaysDate.getDate() - 1);
    year = todaysDate.getFullYear(); // YYYY
    month = ('0' + (todaysDate.getMonth() + 1)).slice(-2); // MM
    day = ('0' + todaysDate.getDate()).slice(-2); // DD
    maxDate = year + '-' + month + '-' + day; // Results in "YYYY-MM-DD" for today's date
    this.maxdateFrom = maxDate;
  }

  ngAfterViewInit() {
    this.getDisplayOptions();

    this.openPane();
  }

  private openPane() {
    setTimeout(() => {
      if (window.innerWidth < 601) {
        this.myPane = new CupertinoPane('.hide-on-desktop', {
          parentElement: '.parent-container',
          breaks: {
            top: { enabled: true, height: window.screen.height - 135 * 1.5 },
            middle: { enabled: true, height: 120 },
            bottom: { enabled: true, height: 120 },
          },
          //   fitHeight: true,
          //   freeMode: true,
          bottomClose: false,
          clickBottomOpen: true,
        });
        this.myPane.present({ animate: true });
      }
    }, 300);
  }

  vehicleLoad() {
    this.mapsServices.getLiveTacking().subscribe((data: any) => {
      this.showLiveData = data.response.data;
      //console.log('data', data)
      // this.allStatus = data.response.devicesCount
      this.createStatusCount(data.response.devicesCount);
    });
  }

  liveTrackDisplayOptions: any = [];
  getDisplayOptions() {
    this.mapsServices.getUserSettings('general').subscribe((data) => {
      if (data && data[0]) this.liveTrackDisplayOptions = data[0].liveTrackDetails;
      else {
        this.mapsServices.getSettings('general').subscribe((data) => {
          if (data && data[0]) {
            this.liveTrackDisplayOptions = data[0].liveTrackDetails;
          }
        });
      }
    });
  }

  returnDetails(type, data) {
    if (type === 'Vehicle Number') {
      return data.vehicleNo || data.name;
    } else if (type === 'Driver') {
      return data.driver ? data.driver.name : '';
    } else if (type === 'Last Updated') {
      // return this.misc.getDateOnly(data.lastUpdate) + ' ' + this.misc.getTimeOnly(data.lastUpdate)
      return data.lastUpdate;
    } else if (type === 'Battery Level') {
      return data.device ? data.device.attributes.batteryLevel : 0;
    } else if (type === 'Ignition') {
      return data.device
        ? data.device.attributes.ignition
          ? 'ON'
          : data.device.attributes.ignition === false
          ? 'OFF'
          : 'NOT AVAILABLE'
        : '---';
    } else if (type === 'Power Status') {
      return data.device && data.device.attributes && data.device.attributes.charge ? 'Connected' : 'Disconnected';
    }
  }

  iconFunction(data) {
    if (data === 'offline.png') {
      return 'assets/truckblue24.png';
    } else if (data === 'online.png') {
      return 'assets/truckgreen24.png';
    } else if (data === 'connLost.png') {
      return 'assets/truckred24.png';
    }
  }

  allStatus: any = [
    { status: 'Running', sum: 0, icon: 'assets/m4.png' },
    { status: 'Parked', sum: 0, icon: 'assets/m1.png' },
    { status: 'Idle', sum: 0, icon: 'assets/m2.png' },
    { status: 'Conn. lost', sum: 0, icon: 'assets/m3.png' },
  ];

  createStatusCount(data) {
    // for (let i = 0; i < data.length; i++) {
    // 	const count = data[i];
    // 	if (count._id === 'online') this.allStatus[0].sum = count.sum;
    // 	else if (count._id === 'offline') this.allStatus[3].sum = count.sum;
    // 	else if (count._id === 'idle') this.allStatus[2].sum = count.sum;
    // 	else this.allStatus[1].sum = count.sum;
    // }
  }

  downloadForm: any = {};

  getDownloadForm(event) {
    // this.downloadForm = event;
    //console.log(event)
  }

  downloadBackTrackingData(format) {
    //console.log(format)
    if (this.downloadForm.deviceId !== undefined) {
      this.downloadForm.format = format;
      //console.log(this.downloadForm)
      this.mapsServices._backTrackingDownload(this.downloadForm);
    } else {
      this.matSnackBar.open('Please select a device', 'OK', { duration: 2000 });
    }
  }

  dateFormat(dat) {
    let d = new Date(dat);
    var month: any = d.getMonth() + 1;
    if (month < 10) {
      month = '0' + month;
    }
    var date: any = d.getDate();
    if (date < 10) {
      date = '0' + date;
    }
    return d.getFullYear() + '-' + month + '-' + date;
  }

  // --------------------  Start of POI functionalities	-------------------------------
  public poiData: any = [];
  public allPoi: any = [];
  public showPoi: boolean;
  poiGetRequest(id?: any) {
    this.mapsServices.poiGet().subscribe((data: any) => {
      //			//console.log(data);
      this.allPoi = data;
      //console.log(id, data, this.polygonType)
      if (id) {
        if (id === 'latest') {
          this.poiData = [data[0]];
        } else {
          this.poiData = data.filter((poi) => {
            return poi.id === id;
          });
        }
      }
    });
  }

  filterPOI(data) {
    this.mapsServices.poiGet(data).subscribe((date: any) => {
      this.allPoi = date;
    });
  }

  async getPOI() {
    return new Promise((resolve, reject) => {
      this.mapsServices.poiGet().subscribe(
        (data: any) => {
          resolve(data);
        },
        (err) => {
          reject('HUGE_PROBLEM');
        }
      );
    });
  }

  /*  ---------------------------------------- ALTER POINT OF INTEREST -------------------------------------- */

  circleLat: any;
  circleLng: any;
  poiRadius: number = 200;
  poiName: any = '';
  addCircle(latLng?) {
    this.zoom = 14;
    this.poiRadius = 200;
    this.circleLat = latLng ? latLng.lat : this.lat;
    this.circleLng = latLng ? latLng.lng : this.lng;
    this.map.setCenter({ lat: latLng ? latLng.lat : this.lat, lng: latLng ? latLng.lng : this.lng });
    this.map.setZoom(15);
  }

  paths: Array<google.maps.LatLng> = [];
  addPolygon(latLng?) {
    let lat = latLng ? latLng.lat : this.positionChangeLat;
    let lng = latLng ? latLng.lng : this.positionChangeLng;
    let coords = [];
    for (var i = 0; i < 5; i++) {
      var x: number = lat + this.poiRadius * 0.000025 * Math.sin(i * 108);
      var y: number = lng + this.poiRadius * 0.000025 * Math.cos(i * 108);
      coords[i] = { lat: x, lng: y };
    }
    this.paths = [
      new google.maps.LatLng(coords[0].lat, coords[0].lng),
      new google.maps.LatLng(coords[1].lat, coords[1].lng),
      new google.maps.LatLng(coords[2].lat, coords[2].lng),
      new google.maps.LatLng(coords[3].lat, coords[3].lng),
      new google.maps.LatLng(coords[4].lat, coords[4].lng),
    ];
    //console.log(this.paths)
    this.positionChangeArea = google.maps.geometry.spherical.computeArea(this.paths);
    this.map.setCenter(new google.maps.LatLng(coords[0].lat, coords[0].lng));
    this.map.setZoom(15);
  }

  polyDrag(event) {
    //console.log(event)
    this.positionChangeLat = this.lat = event.latLng.lat();
    this.positionChangeLng = this.lng = event.latLng.lng();
  }

  actualRadius: number = 200;
  updatingPolygon(event, evType, pType) {
    if (pType == 'circle') {
      // CIRCLE UPDATE EVENT HERE
      if (evType === 'centerChange') {
        this.circleLat = this.lat = event.lat;
        this.circleLng = this.lng = event.lng;
      } else if (evType === 'radiusChange') {
        this.actualRadius = event;
        let radKm: number = this.misc.__meter__km(event);
        //console.log(radKm, event)
        if (radKm > 10) {
          this.poiRadius = 10000.0;
          this.matSnackBar.open("Radius can't be greater than 10km", 'OK', {
            duration: 2000,
          });
        } else if (radKm < 0.2) {
          this.poiRadius = 200.0;
          this.matSnackBar.open("Radius can't be smaller than 0.2km", 'OK', {
            duration: 2000,
          });
        } else {
          this.poiRadius = event;
          //console.log('hrer', radKm, event)
        }
      }
    } else {
      // POLYGONS HERE
    }
  }

  calcArea(data: any) {
    let coords = data['co-ordinates'];
    let paths: any = coords.map((coord) => {
      return new google.maps.LatLng(coord.lat, coord.lng);
    });
    var area = google.maps.geometry.spherical.computeArea(paths);
    data.area = area;
  }

  public positionChangeArea = '';
  public positionChangeAddr;
  checkRadius(type): boolean {
    if (type === 'circle') {
      if (this.actualRadius < 200 || this.actualRadius > 10000) {
        return false;
      } else return true;
    } else return true;
  }

  async updatePolygonArea(ev) {
    // WHEN POLYGON IS UPDATED - PATHS OR ADDRESS
    let coords: any = await this.getPolyPaths(this.myPolygon);
    let paths: any = coords.map((coord) => {
      return new google.maps.LatLng(coord.lat, coord.lng);
    });
    this.paths = paths;
    const area = google.maps.geometry.spherical.computeArea(paths);
    this.positionChangeArea = area;
    const latlng = {
      lat: parseFloat(this.positionChangeLat),
      lng: parseFloat(this.positionChangeLng),
    };
    this.misc.__geocoder(latlng).subscribe((addr) => {
      if (addr.display_name) this.positionChangeAddr = addr.display_name;
      else this.positionChangeAddr = '';
    });
    // const geocoder =
    // geocoder.geocode({ location: latlng }).then(addr => {
    // 	// //console.log('addr', addr)
    // })
  }

  async savePolygon(type) {
    // FUNCTION SAVES THE CURRENT EDITABLE CICLE TO DATABASE
    let radiusValid: boolean = await this.checkRadius(type);
    if (radiusValid) {
      this.dialog
        .open(PoiCircleComponent, {
          width: '350px',
          disableClose: true,
          autoFocus: false,
          restoreFocus: false,
          data: { type: this.polygonId ? 'edit' : 'add', name: this.poiName },
        })
        .afterClosed()
        .subscribe(async (result) => {
          if (result) {
            if (result !== 'undo') {
              let obj: any = {};
              if (type === 'circle') {
                obj = {
                  type: 'Circle',
                  'co-ordinate': {
                    lat: this.circleLat,
                    lng: this.circleLng,
                  },
                  radius: this.poiRadius,
                  name: result,
                };
              } else {
                //DEFINE OBJECT FOR POLYGON HERE
                obj = {
                  type: 'Polygon',
                  'co-ordinates': await this.getPolyPaths(this.myPolygon),
                  name: result,
                };
              }
              if (this.polygonId) {
                // UPDATE HERE
                const currPoly = this.polygonId;
                this.mapsServices.poiUpdate(obj, this.polygonId).subscribe(
                  (data: any) => {
                    this.alterPoints = false;
                    this.polygonId = '';
                    this.poiGetRequest(currPoly);
                    this.misc.openSnackBar('POI updated successfully!', 'OK', 3000);
                  },
                  (err) => {
                    this.misc.openSnackBar('Failed to update POI!', 'OK', 3000);
                  }
                );
              } else {
                // ADD HERE
                this.mapsServices.pointOfInterestPost(obj).subscribe(
                  (data: any) => {
                    this.alterPoints = false;
                    this.poiGetRequest('latest');
                    this.misc.openSnackBar('POI added successfully!', 'OK', 3000);
                  },
                  (err) => {
                    this.misc.openSnackBar('Failed to add POI!', 'OK', 3000);
                  }
                );
              }
            } else {
              //DELETE THAT CIRCLE HERE
              this.alterPoints = false;
              if (!this.polygonId) {
                this.circleLat = this.lat;
                this.circleLng = this.lng;
                this.poiRadius = 1000;
              }
            }
          }
        });
    } else {
      this.misc.openSnackBar('Radius must be valid >= 0.2km & <= 10km!', 'OK', 5000);
    }
  }

  getPolyPaths(allPaths) {
    // EXTRACT ALL THE COORDINATES FROM PARAM
    let returner: any = [];
    return new Promise((resolve) => {
      allPaths.getPath().then((data: any) => {
        data.forEach((e, i) => {
          returner.push({ lat: e.lat(), lng: e.lng() });
          if (returner.length === data.length) resolve(returner);
        });
      });
    });
  }

  updatePolygon: boolean = false;
  polygonId: any;
  editPolygonEv(polyData) {
    this.alterPoints = true;
    this.polygonId = polyData.id;
    this.poiName = polyData.name;
    if (polyData.type && polyData.type.toLowerCase() === 'circle') {
      this.polygonType = 'circle';
      this.circleLat = polyData['co-ordinate'].lat;
      this.circleLng = polyData['co-ordinate'].lng;
      this.poiRadius = polyData.radius;
    } else {
      this.polygonType = 'polygon';
      this.paths = polyData['co-ordinates'].map((coord) => {
        return new google.maps.LatLng(coord.lat, coord.lng);
      });
      this.polygonId = polyData.id;
    }
  }

  async showPolygon(data) {
    this.poiData = [];
    this.allPoi = await this.getPOI(); //TO RESTORE EVERYTIME
    //console.log(this.poiData, data)
    this.allPoi[data.index].fill = '#262626';
    this.allPoi[data.index].strokeColor = '#262626';
    this.poiData = [this.allPoi[data.index]];
    this.map.setZoom(13);
    if (data.data.type.toLowerCase() === 'circle') {
      this.map.setCenter(data.data['co-ordinate']);
    } else {
      let coord = { lat: this.polyCenter(data.data, 'lat'), lng: this.polyCenter(data.data, 'lng') };
      this.map.setCenter(coord);
    }
  }

  polyCenter(data: any, type) {
    let coord: any = data['co-ordinates'];
    let lat = [];
    let lng = [];
    for (let i = 0; i < coord.length; i++) {
      lat.push(coord[i].lat);
      lng.push(coord[i].lng);
      if (i === coord.length - 1) {
        let latc = Math.min(...lat) + (Math.max(...lat) - Math.min(...lat)) / 2;
        let lngc = Math.min(...lng) + (Math.max(...lng) - Math.min(...lng)) / 2;
        return type === 'lat' ? latc : lngc;
      }
    }
  }

  alterPoints: boolean = false;
  polygonType: any = '';
  addPolygonEvent(type) {
    this.lat = this.positionChangeLat;
    this.lng = this.positionChangeLng;

    this.polygonType = type.toLowerCase();
    this.alterPoints = true;
    this.poiName = '';
    this.polygonId = '';
    if (type.toLowerCase() === 'circle') {
      this.addCircle();
    } else {
      this.addPolygon();
    }
  }

  deletePOI(event) {
    this.mapsServices.poiDelete(event).subscribe((data) => {
      this.poiData = [];
      this.poiGetRequest();
    });
  }

  mapDoubleClick(event) {
    //console.log(event)
    if (this.menuType === 'poi') {
      this.dialog
        .open(PoiDialogComponent, {
          disableClose: false,
          autoFocus: false,
          data: { title: 'Add POI' },
        })
        .afterClosed()
        .subscribe((data) => {
          if (data) {
            this.polygonType = data.toLowerCase();
            this.alterPoints = true;
            if (data === 'circle') {
              this.addCircle(event.coords);
            } else {
              this.addPolygon(event.coords);
            }
          }
        });
    }
  }

  //	-------------------------- End Of POI functionalities ---------------------------

  // <<-- WINDOW WIDTH CHANGE -->>
  responsiveDesign() {
    if (window.innerWidth < 600) {
      this.mobileDevice = true;
      this.misc.isMobile = true;
      this.tabDevice = false;
    } else if (window.innerWidth < 960) {
      this.misc.isMobile = false;
      this.tabDevice = true;
      this.mobileDevice = false;
    } else {
      this.misc.isMobile = false;
      this.tabDevice = false;
      this.mobileDevice = false;
    }
  }

  mapLat: any;
  mapLng: any;

  icons: any;
  settingsUnit: any = {};
  getDefaults() {
    this.mapsServices.getUserSettings('general').subscribe((data) => {
      if (data.length) {
        this.setGeneralSettings(data);
      } else {
        this.mapsServices.getSettings('general').subscribe((data) => {
          if (data.length) {
            this.setGeneralSettings(data);
          }
        });
      }
    });
    this.icons = this.mapsServices.iconUrl;

    // POLYLINES
    this.polylinePointsSub = this.tripDetailsService
      .getPolylinePoints({ points: this.tripPoints, deviceId: this.tripDetails.transporter.device.deviceId })
      .subscribe((responseArr) => {
        const polylinePoints = [];
        for (const arr of responseArr) {
          const pts = arr.data.map((point) => {
            return { latitude: point.latitude, longitude: point.longitude };
          });
          polylinePoints.push(...pts);
        }
        this.polylinePoints = polylinePoints;
      });
  }

  private getTripETASub() {
    this.eta = `20 min(s)`;
  }

  setGeneralSettings(data) {
    this.lat = data[0].map.location.lat;
    this.lng = data[0].map.location.lng;
    this.mapLat = this.lat;
    this.mapLng = this.lng;
    this.zoom = data[0].map.zoom;
    this.misc.timezone = data[0].other.timeZone;
    this.settingsUnit.capacity = data[0].unit.capacity;
    this.settingsUnit.distance = data[0].unit.distance;
    this.settingsUnit.temperature = data[0].unit.temperature;
    this.settingsUnit.screen = data[0].other.screen;
    this.menuType = this.misc.authUser.role === 'shipper' ? 'lt' : this.settingsUnit.screen;
    this.misc.defaultSettings = this.settingsUnit;
    this.misc.defaultSettings.zoom = this.zoom;
    this.defaultValues();
    this.changeMenuType(this.menuType);

    this.showDeviceDetailsOnInitialLoad();
  }

  defaultValues() {
    this.loaded1 = true;
  }

  public notifyCount: any;
  notificationCount(data) {
    this.notifyCount = data;
  }

  toggleIcon() {
    this.visibleIcon = !this.visibleIcon;
    //		//console.log(this.visibleIcon);
  }

  showMapRoute() {
    this.showRoute = true;
    this.hideR = false;
    //		//console.log('service enabled');
    this.showPoi = false;
    // this.mapsServices.getBacktrackRoute();
  }
  hideRoute() {
    this.showRoute = false;
    this.hideR = true;
    this.showPoi = false;
  }

  clearInput(trigger?) {
    this.placeInput.reset();
    if (trigger) trigger.closeMenu();
  }

  // <<-- SEARCH PLACE -->>
  // @ts-ignore
  searchPlace() {
    const searchBox = new google.maps.places.Autocomplete(document.getElementById('search_input') as HTMLInputElement);
    let placeValues: any;
    searchBox.addListener('place_changed', () => {
      placeValues = searchBox.getPlace();
      const placeName = placeValues.name;
      const location = placeValues.geometry.location;
      //console.log(placeValues, placeName, location);
      this.map.setCenter(location);
      this.map.setZoom(15);
      this.lat = location.lat();
      this.lng = location.lng();
    });
  }

  // <<--CURRENT LOCATION BUTTON-->>
  currentLoc() {
    //console.log(navigator);
    if (navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        //				//console.log(pos);
        const coord = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        this.map.setCenter(coord);
        this.zoom = 12;
      });
    }
  }

  getValue(event) {
    // //console.log(event);
    if (event) {
      this.arr.push(event);
    } else {
      this.arr.splice(event, 1);
    }
    // //console.log(this.arr)
    if (this.arr.length) {
      this.isChecked = true;
    } else {
      this.isChecked = false;
    }
  }
  public showBack: any;
  // <<--CHANGE SCREEN-->>
  changeMenuType(type, drawer?: MatSidenav) {
    // CHANGES THE MENU TYPE
    this.menuType = type;
    //  //console.log(this.menuType);
    this.arr = [];
    this.isChecked = false;
    if (this.mobileDevice) {
      drawer ? drawer.close() : '';
      if (this.menuType == 'lt') {
        this.showDirections = false;
        this.backTrackDevice = null;
        this.hideR = true;
        this.showBack = false;
        this.screen = 'Live Tracking';
        this.showPoi = false;
        this.mapLat = this.lat;
        this.mapLng = this.lng;
      } else if (this.menuType == 'bt') {
        this.hideR = false;
        this.showBack = true;
        this.showPoi = false;
        this.screen = 'Backtracking';
        this.liveDevice = null;
        this.mapLat = this.lat;
        this.mapLng = this.lng;
      } else if (this.menuType == 'poi') {
        //console.log('poi')
        this.showDirections = false;
        this.showBack = false;
        this.screen = 'Point of Interest';
        this.showPoi = true;
        this.liveDevice = null;
        this.backTrackDevice = null;
        this.mapLat = this.lat;
        this.mapLng = this.lng;
      }
      // this.openBottomSheet();
    } else {
      drawer ? drawer.open() : '';
      if (this.menuType == 'poi') {
        //console.log('check')
        this.showDirections = false;
        this.showPoi = true;
        this.mapLat = this.lat;
        this.mapLng = this.lng;
      } else if (this.menuType == 'lt') {
        this.showDirections = false;
        this.backTrackDevice = null;
        this.hideR = true;
        this.showBack = false;
        this.screen = 'Live Tracking';
        this.showPoi = false;
        this.mapLat = this.lat;
        this.mapLng = this.lng;
      } else if (this.menuType === 'bt') {
        this.hideR = false;
        this.showBack = true;
        this.showPoi = false;
        this.screen = 'Backtracking';
        this.liveDevice = null;
        this.mapLat = this.lat;
        this.mapLng = this.lng;
      }
    }
    this.misc.emitEvent({ event: 'routeChange', type: this.menuType });
  }

  //----------------------------------Center of a Map-------------------------------------------

  positionChangeLat: any;
  positionChangeLng: any;

  CentreChange(event) {
    //	//console.log(event);
    if (!this.alterPoints) {
      this.positionChangeLat = event.lat;
      this.positionChangeLng = event.lng;
    }
  }

  //---------------------------------End of center  a map----------------------------------------------

  // <<--FILTER SELECTION-->>
  selectAll() {
    this.allSelected = !this.allSelected;
    // //console.log(this.allSelected);
  }
  mapType(type) {
    this.mapTypeId = type;
  }
  filterValueChange(event) {
    this.selectedFilter = event.source._value;
    ////console.log(this.selectedFilter);
  }

  listSelection(event) {
    this.selectedFilter = [...event];
  }
  dragEnd(event) {
    this.end = true;
  }

  onPolygonChanged(event, polygon) {
    const polygonCoord = event.newArr[0];
  }

  mapReady(map) {
    this.map = map;
    //	this.initDrawingManager(map);
  }

  // <<-- BOTTOM SHEET -->>
  liveDevice: any; //DEVICE SELECTED
  backTrackDevice: any;
  openBottomSheet() {
    this.clearDevices(); // CLEAR THE CURRENT DEVICE
    this.bottomSheet
      .open(BottomSheetComponent, {
        restoreFocus: false,
        hasBackdrop: false,
        data: {
          menutype: this.menuType,
        },
      })
      .afterDismissed()
      .subscribe((data) => {
        if (data) {
          if (data.event == 'showVehicle') {
            this.isZoomDisturbed = false;
            this.map.setCenter(data.data);
            this.zoom = 18;
            this.liveDevice = data;
          } else if (data.event === 'showHistory') {
            this.backTrackDevice = data.data;
          }
        }
      });
  }

  zoomChange(ev) {
    //console.log(ev)
  }

  clearDevices() {
    this.liveDevice = null;
    this.backTrackDevice = null;
  }

  focusDevice() {
    // FUNCTION FOCUSES ON DEVICE
    this.misc.listen().subscribe((data) => {
      if (data.type === 'live-tracking') {
        this.map.setCenter(data.event.data);
      }
    });
  }

  filters(event) {
    this.showLiveData[event.index].filters = event.filters[event.index];
    this.allSelectedFilter = event.filters;
    let arr = [],
      arr1 = [];
    for (let i = 0; i < this.allSelectedFilter.length; i++) {
      let indiv = this.allSelectedFilter[i];
      if (indiv) {
        for (let j = 0; j < indiv.length; j++) {
          if (indiv[j] === 'Vehicle Number') {
            const data = { vehicleNo: this.showLiveData[i]?.vehicleNo ? this.showLiveData[i].vehicleNo : 'UP15 2345' };
            arr1.push(data);
          } else if (indiv[j] === 'Driver') {
            const data = { Driver: this.showLiveData[i]?.Driver ? this.showLiveData[i].Driver : 'Charlie' };
            arr1.push(data);
          } else if (indiv[j] === 'Last Updated') {
            const data = {
              LastUpdated: this.showLiveData[i]?.lastUpdate
                ? this.timeService.lastUpdate(this.showLiveData[i].lastUpdate)
                : '40mins ago',
            };
            arr1.push(data);
          } else if (indiv[j] === 'Battery Level') {
            const data = { BatteryLevel: this.showLiveData[i]?.battery ? this.showLiveData[i].battery : '70%' };
            arr1.push(data);
          } else if (indiv[j] === 'Signal Strength') {
            const data = { SignalStrength: this.showLiveData[i]?.signal ? this.showLiveData[i].signal : 'Strong' };
            arr1.push(data);
          } else if (indiv[j] === 'Ignition') {
            const data = {
              Ignition: this.showLiveData[i]?.attributes.ignition ? this.showLiveData[i].attributes.ignition : 'On',
            };
            arr1.push(data);
          } else if (indiv[j] === 'Power Status') {
            const data = { PowerStatus: this.showLiveData[i]?.power ? this.showLiveData[i].power : 'Active' };
            arr1.push(data);
          }
        }
      }
      arr.push(arr1);
      arr1 = [];
    }
    this.allSelectedFilter = arr;
    //		//console.log(this.allSelectedFilter)
  }

  floorSpeed(data) {
    let res = Math.floor(data) + ' Kph';
    return res;
  }
  backtrackingVehicle: any = 'initial';
  @ViewChild(HistoricalBacktrackComponent) childComp: HistoricalBacktrackComponent;

  onMouseOver(infoWindow, map) {
    infoWindow.open();
  }

  onClickedCircle(event: MouseEvent) {
    //		//console.log('clicked');
  }

  selectedDeviceId: any;
  showVehicle(event) {
    // FOCUS ON VEHICLE
    // console.log('focused', this.showLiveData)
    let coord = { lat: event.latitude || event.device.latitude, lng: event.longitude || event.device.longitude };
    this.mapLat = coord.lat;
    this.mapLng = coord.lng;
    this.selectedDeviceId = event.deviceId || event.device.deviceId;
    // this.map.setCenter(coord)
    this.isZoomDisturbed = false;
    this.zoom = 15;
  }

  setMarkers(markers) {
    //SET MARKERS FOR THE MAP ACCORDING TO THE DEVICE LOCATION
    this.markers = markers;
  }

  displayBData(event: any) {
    //		//console.log(event);
    // this.initWaypoints(event.waypoints)
    this.origin = event.origin;
    this.destination = event.destination;
    this.waypoints = event.waypoints;
    this.showDirections = true;
  }

  initWaypoints(data) {
    this.markerOptions = {
      origin: {
        infoWindow: 'This is origin.',
        icon: 'assets/origin.png',
        draggable: true,
      },
      waypoints: data.map((way: any) => {
        return {
          infoWindow: `
					<div>
					<strong>Details</strong><br>
					${JSON.stringify({ lat: 5.071585, lng: 8.507946666666667 })}
					</div>
					Location Logged at: ${new Date()}
					`,
          icon: 'assets/wp.png',
        };
      }),
      destination: {
        icon: 'assets/destination.png',
      },
    };
    //console.log(this.markerOptions)
  }

  directionStatus(event) {
    //console.log(event)
    if (event === 'ZERO_RESULTS') {
      this.showDirections = false;
      let coord = { lat: this.origin.lat, lng: this.origin.lng };
      this.map.setCenter(coord);
      this.matSnackBar.open('Not able to find any route', 'OK', {
        duration: 5000,
        horizontalPosition: 'start',
        verticalPosition: 'bottom',
      });
    } else if (event && event.toLowerCase() === 'ok') {
      this.showDirections = true;
    }
  }

  onResponse(event: any) {
    //console.log(event)
    //		//console.log(event.request.origin.location.lat());
    //		//console.log(event.request.origin.location.lng());
    //		//console.log(event.request.destination.location.lat());
    //		//console.log(event.request.destination.location.lng());
    // You can do anything.
  }

  onChange(event: any) {
    this.printCoord(event.request.waypoints);
  }

  printCoord(array) {
    for (let index = 0; index < array.length; index++) {
      const coord = array[index];
      //			//console.log(coord.location.location.lat(), coord.location.location.lng(),)
    }
  }

  getStatus(status: any) {
    //console.log(status);
  }

  directionResponseEv(ev) {
    if (ev === 'ZERO_RESULTS') {
      this.misc.openSnackBar('Direction Error: ' + ev, '', 5000);
    }
  }

  openDownloadOptions() {
    if (this.downloadForm.deviceId !== undefined) {
      if (this.mobileDevice) {
        this.dialog
          .open(DownloadDialogComponent, {
            width: '500px',
            autoFocus: false,
            disableClose: false,
            restoreFocus: false,
            data: { ...this.downloadForm, ...{ title: 'Choose Format' } },
          })
          .afterClosed()
          .subscribe((data) => {
            this.downloadForm.format = data;
            //console.log(this.downloadForm)
            if (this.downloadForm.format) this.mapsServices._backTrackingDownload(this.downloadForm);
          });
      } else {
        //console.log(this.downloadMenu)
        this.downloadMenu.toggleMenu();
      }
    } else {
      this.misc.openSnackBar('Select a device', 'OK', 2000);
    }
  }

  truckOnline: any = {
    path: `M 15 10 
		C 30 5, 50 5, 65 10 
		V 35 

		M 15 10 
		V 35 
		H 65 

		M 25 35 
		V 42.5 

		M 55 35 
		V 42.5 

		M 10 45 
		V 150 
		C 20 155, 60 155, 70 150
		H 70 
		V 45 
		C 60 40, 30 40, 10 45

		M 10 140
		Q 7 132.5 10 125

		M 70 125
		Q 73 132.5 70 140


		M 70 100
		Q 73 107.5 70 115

		M 10 100
		Q 7 107.5 10 115

		M 70 75
		Q 73 82.5 70 90

		M 10 75
		Q 7 82.5 10 90

		M 10 50
		Q 7 62.5 10 65

		M 70 50
		Q 73 62.5 70 65

		M 65 15
		Q 68 22.5 65 30

		M 15 15
		Q 12 22.5 15 30`,
    scale: 0.16,
    strokeColor: '#43a047',
    strokeWeight: 1.3,
    fillOpacity: 0.8,
    fillColor: '#43a047',
    offset: '10%',
    rotation: 0,
    anchor: new google.maps.Point(10, 25), // orig 10,50 back of car, 10,0 front of car, 10,25 center of car
  };
  truckOffline: any = {
    path: `M 15 10 
		C 30 5, 50 5, 65 10 
		V 35 

		M 15 10 
		V 35 
		H 65 

		M 25 35 
		V 42.5 

		M 55 35 
		V 42.5 

		M 10 45 
		V 150 
		C 20 155, 60 155, 70 150
		H 70 
		V 45 
		C 60 40, 30 40, 10 45

		M 10 140
		Q 7 132.5 10 125

		M 70 125
		Q 73 132.5 70 140


		M 70 100
		Q 73 107.5 70 115

		M 10 100
		Q 7 107.5 10 115

		M 70 75
		Q 73 82.5 70 90

		M 10 75
		Q 7 82.5 10 90

		M 10 50
		Q 7 62.5 10 65

		M 70 50
		Q 73 62.5 70 65

		M 65 15
		Q 68 22.5 65 30

		M 15 15
		Q 12 22.5 15 30`,
    scale: 0.16,
    strokeColor: '#1565c0',
    strokeWeight: 1.3,
    fillOpacity: 0.8,
    fillColor: '#1565c0',
    offset: '10%',
    rotation: 0,
    anchor: new google.maps.Point(10, 25), // orig 10,50 back of car, 10,0 front of car, 10,25 center of car
  };
  truckConnLost: any = {
    path: `M 15 10 
		C 30 5, 50 5, 65 10 
		V 35 

		M 15 10 
		V 35 
		H 65 

		M 25 35 
		V 42.5 

		M 55 35 
		V 42.5 

		M 10 45 
		V 150 
		C 20 155, 60 155, 70 150
		H 70 
		V 45 
		C 60 40, 30 40, 10 45

		M 10 140
		Q 7 132.5 10 125

		M 70 125
		Q 73 132.5 70 140


		M 70 100
		Q 73 107.5 70 115

		M 10 100
		Q 7 107.5 10 115

		M 70 75
		Q 73 82.5 70 90

		M 10 75
		Q 7 82.5 10 90

		M 10 50
		Q 7 62.5 10 65

		M 70 50
		Q 73 62.5 70 65

		M 65 15
		Q 68 22.5 65 30

		M 15 15
		Q 12 22.5 15 30`,
    scale: 0.16,
    strokeColor: '#d32f2f',
    strokeWeight: 1.3,
    fillOpacity: 0.8,
    fillColor: '#d32f2f',
    offset: '10%',
    rotation: 0,
    anchor: new google.maps.Point(10, 25), // orig 10,50 back of car, 10,0 front of car, 10,25 center of car
  };
  truckIdle: any = {
    path: `M 15 10 
		C 30 5, 50 5, 65 10 
		V 35 

		M 15 10 
		V 35 
		H 65 

		M 25 35 
		V 42.5 

		M 55 35 
		V 42.5 

		M 10 45 
		V 150 
		C 20 155, 60 155, 70 150
		H 70 
		V 45 
		C 60 40, 30 40, 10 45

		M 10 140
		Q 7 132.5 10 125

		M 70 125
		Q 73 132.5 70 140


		M 70 100
		Q 73 107.5 70 115

		M 10 100
		Q 7 107.5 10 115

		M 70 75
		Q 73 82.5 70 90

		M 10 75
		Q 7 82.5 10 90

		M 10 50
		Q 7 62.5 10 65

		M 70 50
		Q 73 62.5 70 65

		M 65 15
		Q 68 22.5 65 30

		M 15 15
		Q 12 22.5 15 30`,
    scale: 0.16,
    strokeColor: '#fbc02d',
    strokeWeight: 1.3,
    fillOpacity: 0.8,
    fillColor: '#fbc02d',
    offset: '10%',
    rotation: 0,
    anchor: new google.maps.Point(10, 25), // orig 10,50 back of car, 10,0 front of car, 10,25 center of car
  };
}
