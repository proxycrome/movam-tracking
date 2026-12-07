import { AgmPolygon, GoogleMapsAPIWrapper } from '@agm/core';
import { AfterViewInit, Component, HostListener, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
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
import { environment } from 'src/environments/environment';
import { BottomSheetComponent } from '../../components/bottom-sheet/bottom-sheet.component';
import { DownloadDialogComponent } from '../../components/dialog/download-dialog/download-dialog.component';
import { PoiCircleComponent } from '../../components/dialog/poi-circle/poi-circle.component';
import { PoiDialogComponent } from '../../components/dialog/poi-dialog/poi-dialog.component';
import { MapsServices } from '../../maps.services';
import { marker } from '../../marker';
import { MiscellaneousService } from '../../miscellaneous.service';
import { TimeService } from '../../time.service';
import { WebsocketService } from 'src/app/shared/websocket.service';
import { TimezonePipe } from 'src/app/timezone.pipe';
import { TripWaybillService } from './trip-waybill.service';
import { LastLocationGet, WaybillDetails, WebResponse, WebsocketResponse } from './models/model';
import * as copy from 'copy-to-clipboard';
const moment = require('moment');
declare const google: any;

@Component({
  selector: 'app-trip-waybill',
  templateUrl: './trip-waybill.component.html',
  styleUrls: ['./trip-waybill.component.scss'],
})
export class TripWaybillComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('searchMenu') menu: any;
  @ViewChild('circle', { static: false }) circle: any;
  @ViewChild('downloadMenu') downloadMenu: MatMenuTrigger;
  @ViewChild(AgmPolygon) myPolygon: AgmPolygon;
  myPane: CupertinoPane;
  tripPointsObsSub: Subscription;
  getTripETAInterval: any;
  requestExtDataSupscription: Subscription;
  totalDistance: string | number;
  timeTaken: any;
  totEta: any;
  mapLat: any;
  mapLng: any;
  end = false;
  isWebsocketFiring: boolean;
  mapTypeId: any = 'roadmap';
  showDirections: any = false;
  mobileDevice: boolean;
  tabDevice: boolean;
  visibleIcon = true;
  deviceId: any;
  markers: marker[];
  zoom = 12;
  lat: any;
  lng: any;
  loaded1: boolean;
  screen: any = '';
  circleLat: any;
  circleLng: any;
  poiRadius: number = 200;
  poiName: any = '';
  isZoomDisturbed: boolean = false;
  arr = [];
  map: any;
  url: string = 'assets/m3.png';
  ltGrpoups: any = [];
  width: number = 400;
  showRoute = false;
  polygonId: any;
  actualRadius: number = 200;
  paths: Array<google.maps.LatLng> = [];
  updatePolygon: boolean = false;
  alterPoints: boolean = false;
  polygonType: any = '';
  positionChangeLat: any;
  positionChangeLng: any;
  bckPolyline: any[] = [];
  waypoints: any[] = [];
  isFollow: boolean;
  isMarkerVisible: boolean;
  _isDataFetching: boolean = true;
  infowindow: google.maps.InfoWindow;
  eta: string;
  public positionChangeArea = '';
  public positionChangeAddr;
  public poiData: any = [];
  public allPoi: any = [];
  public showPoi: boolean;
  public origin: any = { lat: 0, lng: 0 };
  public destination: any = { lat: 0, lng: 0 };
  public placeInput = new FormControl('');
  public showBack: any;
  public showLiveData: any = [];
  public liveData: any;
  public previousLocation: any;
  public currentLocation: any;
  public currentRotation: any;
  public currentMarker: any;
  public tripDetails;
  public tripPoints: any[] = [];
  public tripPointsObs = new BehaviorSubject([]);
  public polylinePoints = [];
  public liveTrackPolylinePoints = [];
  private etaSub: Subscription;
  private polylinePointsSub: Subscription;
  private realtimeVehiclesSub: Subscription;
  public hideR: boolean;
  public wayPointOptions: any = Array.prototype.fill(
    {
      icon: 'assets/wp.png',
    },
    0,
    24
  );
  public shipMentVehicle: any;
  public fromDate: any;
  public toDate: any;
  waybillDetails: WaybillDetails;
  waybillId: string;
  filteredVehicle: WebsocketResponse;
  imageUrl: 'https://movam.ng/webapp/images/demo.jpg';
  lastLocation: WebResponse;

  constructor(
    private timezonePipe: TimezonePipe,
    private mapsServices: MapsServices,
    public dialog: MatDialog,
    public bottomSheet: MatBottomSheet,
    public timeService: TimeService,
    public matSnackBar: MatSnackBar,
    public misc: MiscellaneousService,
    public route: ActivatedRoute,
    private tripWaybillService: TripWaybillService,
    public socket: SocketIOService,
    private zone: NgZone,
    private webss: WebsocketService
  ) {
    this.waybillId = this.route.snapshot.queryParams.waybillId;
    // this.deviceId = this.route.snapshot.queryParams.vehicle;
    // this.deviceId = 1323;
  }
  ngOnInit() {
    this.responsiveDesign();
    setTimeout(() => {
      this.webss.getRoutes();
      this.webss.connectWs();
      this.checkWebsocket();
    }, 3000);
    this.poiGetRequest();
  }

  ngOnDestroy(): void {
    if (this.webss.socket$) {
      this.webss.close();
    }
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

    this.requestExtDataSupscription.unsubscribe();
  }

  ngAfterViewInit() {
    this.mapsServices.track_waybill(this.waybillId).subscribe(
      async (response: WaybillDetails) => {
        this.waybillDetails = response;
        this.getLatestVehicleLocation(this.waybillDetails.trip.vehicle.registration_number);
        this.deviceId = this.waybillDetails.trip.vehicle.id;
        this._isDataFetching = false;
        this.getTripPoints(response);
      },
      (error) => {
        console.log(error);
      }
    );
    this._getRealtimeVehicles();
  }

  getLatestVehicleLocation(vehicleNo: string) {
    let obj = {
      vehicleNums: [vehicleNo],
    };
    this.mapsServices.getLocation(obj).subscribe(
      async (response: LastLocationGet) => {
        this.lastLocation = response.data[0];
        this.setSourcePoints();
        this.setMarkers();
      },
      (error) => {
        console.log(error);
      }
    );
  }

  getTripPoints(data: WaybillDetails) {
    let obj = {
      type: 'source',
      latitude: 0,
      longitude: 0,
      name: data.company.address,
      address: data.company.address,
      updatedAt: data.updated_at,
      icon: 'fas fa-map-marker-alt big-font-size icon-fa',
      status: data.status,
    };
    let obj2 = {
      type: 'destination',
      latitude: 0,
      longitude: 0,
      name: data.customer.destination,
      address: data.customer.destination,
      updatedAt: data.updated_at,
      icon: 'fas fa-square-full',
      status: data.status,
    };
    this.tripPoints.push(obj, obj2);
  }

  mapReady(map) {
    this.map = map;
    if (this.map) {
      this.setInitialPoints();
      this.setMarkers();
    }
  }
  setInitialPoints() {
    const coord = {
      lat: 6.605874,
      lng: 3.349149,
    };
    this.mapLat = coord.lat;
    this.mapLng = coord.lng;
    this.map.setCenter(coord);
    this.map.setZoom(12);
    this.map.panTo(coord);
  }

  setMarkers(liveData?: any) {
    if (this.lastLocation) {
      const { latitude, longitude, course } = liveData ? liveData : this.lastLocation;
      this.currentMarker = new google.maps.Marker({
        url: '../assets/vech1.svg',
        scaledSize: new google.maps.Size(25, 25),
        offset: '10%',
        scale: 0.16,
        anchor: new google.maps.Point(25, 10),
        course: course,
      });
    }
  }

  setSourcePoints() {
    const coord = {
      lat: this.lastLocation.latitude,
      lng: this.lastLocation.longitude,
    };
    this.mapLat = coord.lat;
    this.mapLng = coord.lng;
    this.map.setCenter(coord);
    this.map.setZoom(15);
    this.map.panTo(coord);
  }

  markerIconGen(color, rotation) {
    return {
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
      strokeColor: '#000000a3',
      strokeWeight: 1.3,
      fillOpacity: 1,
      // fillColor: '#43a047',
      fillColor: color,
      offset: '10%',
      rotation,
      anchor: new google.maps.Point(10, 25), // orig 10,50 back of car, 10,0 front of car, 10,25 center of car
    };
  }
  checkWebsocket() {
    this.webss.socketReadyState.subscribe((res) => {
      if (res == 1) {
        this.matSnackBar.open('Websocket established', 'OK', {
          duration: 2000,
        });
      }
    });
    this.webss.socketInitiated.subscribe((res) => {
      this.isWebsocketFiring = res;
      if (this.isWebsocketFiring) {
        this.matSnackBar.open('Websocket failed to connect', 'OK', {
          duration: 2000,
        });
      }
    });
  }
  public dailNo(phoneNumber: string) {
    window.location.href = `tel:${phoneNumber}`;
  }

  public gotoMovam() {
    window.location.href = `${environment.MOVAM_URL}`;
  }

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
  path: any[] = [
    { lat: 23.2316505, lng: 77.4338901 },
    { lat: 23.2316505, lng: 77.9126 },
    { lat: 23.5299, lng: 77.9126 },
  ];

  setCenterToCord(lat, lng) {
    let coord = { lat: lat, lng: lng };
    this.mapLat = coord.lat;
    this.mapLng = coord.lng;
    this.map.setCenter(coord);
    this.map.setZoom(20);
    this.map.panTo(coord);
  }

  copyCoord(val1, val2) {
    let values = val1 + ', ' + val2;
    copy(values);
    this.matSnackBar.open('Coordinates Copied to Clipboard', 'OK', {
      duration: 1500,
    });
  }

  _getRealtimeVehicles() {
    this.realtimeVehiclesSub = this.webss.traccarsocket.pipe().subscribe((res: any) => {
      if (res !== undefined) {
        this.updateVehicle(res);
      }
    });
  }

  async updateVehicle(data) {
    if (data.devices) {
      //   if (this.deviceId == data.devices[0].id) {
      //     this.zone.run(() => {
      //       this.tripDetails.transporter.device.lastUpdate = this.timeService.returnFromNow(data.devices[0].lastUpdate);
      //     });
      //   }
    }
    if (data.positions) {
      data.positions.map((res) => {
        if (this.deviceId == res.deviceId) {
          this.filteredVehicle = res;
          this.setSourcePoints();
          this.setMarkers();
        }
      });
      if (data.positions[0].deviceId == this.deviceId) {
        console.log(' data.positions ', data.positions[0]);
        const coord = { lat: data.positions[0].latitude, lng: data.positions[0].longitude };
        this.map.panTo(coord);

        this.zone.run(() => {
          this.bckPolyline.push(data.positions[0]);
          this.waypoints.push(data.positions[0]);
          this.filteredVehicle.latitude = data.positions[0].latitude;
          this.filteredVehicle.longitude = data.positions[0].longitude;
          this.filteredVehicle.speed = data.positions[0].speed;
          this.filteredVehicle.address = data.positions[0].address;
          this.filteredVehicle.course = data.positions[0].course;
          this.filteredVehicle.attributes.ignition = data.positions[0].attributes.ignition;
          this.currentMarker.course = data.positions[0].course;
          this.filteredBtMarkers(this.bckPolyline);
          // this.setMarkers(this.tripDetails.vehicleDetails.data[0].device);
        });
      } else {
      }
    }
    // }
  }

  private checkPointStatus(pointStatus: any[]) {
    this.tripPoints?.map((point) => {
      if (point.status == 'completed') {
        pointStatus.push(true);
      } else {
        pointStatus.push(false);
      }
    });
  }
  filteredBtMarkers(data) {
    let _bckPolyline = [];
    _bckPolyline = data;
    // let bounds = new google.maps.LatLngBounds();
    let filter = [];
    let jump;
    if (_bckPolyline.length <= 40) {
      jump = 1;
    } else if (_bckPolyline.length > 40 && _bckPolyline.length <= 200) {
      jump = 2;
    } else if (_bckPolyline.length > 200 && _bckPolyline.length <= 500) {
      jump = 5;
    } else if (_bckPolyline.length > 500 && _bckPolyline.length <= 1000) {
      jump = 10;
    } else if (_bckPolyline.length > 1000 && _bckPolyline.length <= 2000) {
      jump = 20;
    } else if (_bckPolyline.length > 2000 && _bckPolyline.length <= 3000) {
      jump = 10;
    } else if (_bckPolyline.length > 3000) {
      jump = 100;
    }

    _bckPolyline.reduce((a, n, i) => {
      if (i % jump === 0) {
        filter.push(n);
      }
      return filter;
    }, []);
    this.bckPolyline = [...filter];
    // this.setBtMarkers();
  }

  getUpdatedPointData() {
    // this.realtimeVehiclesSub = this.socket.getUpdatedPointData().subscribe((response: any) => {
    //   if (response && response.points) {
    //     this.tripPointsObs.next(this.tripDetailsService.transformPoints(response.points));
    //   }
    // });
  }

  secondsToDhms(seconds) {
    seconds = Number(seconds);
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

  zoomChanged(event) {
    this.isZoomDisturbed = true;
  }

  // --------------------  Start of POI functionalities	-------------------------------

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

  defaultValues() {
    this.loaded1 = true;
  }

  public notifyCount: any;
  notificationCount(data) {
    this.notifyCount = data;
  }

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
  mapType(type) {
    this.mapTypeId = type;
  }
  dragEnd(event) {
    this.end = true;
  }
  zoomChange(ev) {
    //console.log(ev)
  }
  directionResponseEv(ev) {
    if (ev === 'ZERO_RESULTS') {
      this.misc.openSnackBar('Direction Error: ' + ev, '', 5000);
    }
  }
}
