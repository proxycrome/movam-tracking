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
import { TripDetailsService } from './trip-details.service';
import { WebsocketService } from 'src/app/shared/websocket.service';
import { TimezonePipe } from 'src/app/timezone.pipe';
const moment = require('moment');
declare const google: any;

@Component({
  selector: 'app-trip-details',
  templateUrl: './trip-details.component.html',
  styleUrls: ['./trip-details.component.scss'],
})
export class TripDetailsComponent implements OnInit, AfterViewInit, OnDestroy {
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
  public tripPoints;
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
  constructor(
    private timezonePipe: TimezonePipe,
    private mapsServices: MapsServices,
    public dialog: MatDialog,
    public bottomSheet: MatBottomSheet,
    public timeService: TimeService,
    public matSnackBar: MatSnackBar,
    public misc: MiscellaneousService,
    public route: ActivatedRoute,
    private tripDetailsService: TripDetailsService,
    public socket: SocketIOService,
    private zone: NgZone,
    private webss: WebsocketService
  ) {
    this.shipMentVehicle = this.route.snapshot.queryParams.vehicle;
  }
  ngOnInit() {
    this.responsiveDesign();
    setTimeout(() => {
      this.webss.getRoutes();
      this.webss.connectWs();
      this.checkWebsocket();
    }, 3000);

    this.poiGetRequest();
    // this.webss.checkConnection();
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
    this.requestExtDataSupscription = this.tripDetailsService.requestExtDataBSubject.subscribe((data) => {
      if (Object.entries(data).length) {
        this.tripDetails = this.tripDetailsService.transformInputLocation(data.data.tripDetails[0]);
        if (data.data.tripDetails.length) {
          this._isDataFetching = false;
        }
        this.tripPoints = this.tripDetailsService.transformInputLocation(data.data.tripDetails[0]).points;

        if (this.tripPoints.length) {
          this.getTripETASub();
        }
        this._getRealtimeVehicles();
        this.getUpdatedPointData();
      }
    });
    // this.checkWebsocket();
  }
  mapReady(map) {
    this.map = map;
    if (this.map) {
      this.initializeData();
      this.setSourcePoints();
      this.setMarkers();
    }
  }
  initializeData() {
    const originData = this.tripDetails.vehicleDetails.data[0].device;
    const polylinePoint = { latitude: originData.latitude, longitude: originData.longitude };
    this.liveTrackPolylinePoints.push(polylinePoint);
  }
  setMarkers(liveData?: any) {
    const { latitude, longitude, course } = liveData ? liveData : this.tripDetails.vehicleDetails.data[0].device;
    this.currentMarker = new google.maps.Marker({
      url: '../assets/vech1.svg',
      scaledSize: new google.maps.Size(25, 25),
      offset: '10%',
      scale: 0.16,
      anchor: new google.maps.Point(25, 10),
      course: course,
    });
  }
  // setMarkers(liveData?: any) {
  //   const { latitude, longitude, course } = liveData ? liveData : this.tripDetails.vehicleDetails.data[0].device;
  //   let latLng = new google.maps.LatLng(latitude, longitude);
  //   this.currentMarker = new google.maps.Marker({
  //     position: latLng,
  //     map: this.map,
  //     icon: this.markerIconGen('#1C498C', course),
  //   });
  //   if (this.infowindow && this.infowindow['anchor']) {
  //     this.infowindow.close();
  //   }

  //   this.infowindow = new google.maps.InfoWindow({
  //     content: `
  //           <div class="report-info-window">
  //             <div>
  //               <p><b>${this.tripDetails.transporter.name}</b></p>
  //               <p><b>Vehicle No</b>: ${this.tripDetails.vehicle.name}</p>
  //               <p *ngIf="${this.getNextPicupOrDropoff()}">
  //                 <strong>Next Pickup/Dropoff: </strong> <span>${this.getNextPicupOrDropoff().name}</span>
  //               </p>
  //               <p><b>Coordinates</b>: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}</p>
  //             </div>
  //           </div>
  //           `,
  //   });
  //   google.maps.event.addListener(marker, 'click', () => {
  //     this.infowindow.open(this.map, marker);
  //   });

  //   this.currentMarker = { ...marker };
  // }
  setBtMarkers() {
    if (this.bckPolyline.length) {
      this.bckPolyline.map((item, i) => {
        const { latitude, longitude, course } = item;

        let latLng = new google.maps.LatLng(latitude, longitude);
        let marker = new google.maps.Marker({
          position: latLng,
          map: this.map,
          icon: this.markerIconGen('#1C498C', course),
          optimized: true,
        });
        google.maps.event.addListener(marker, 'click', () => {
          this.infowindow.open(this.map, marker);
        });
      });
    }
  }

  setSourcePoints() {
    const coord = {
      lat:
        this.tripPoints[0].latitude == 0
          ? this.tripDetails.vehicleDetails.data[0].device.latitude
          : this.tripPoints[0].latitude,
      lng:
        this.tripPoints[0].longitude == 0
          ? this.tripDetails.vehicleDetails.data[0].device.longitude
          : this.tripPoints[0].longitude,
    };
    this.mapLat = coord.lat;
    this.mapLng = coord.lng;
    this.map.setCenter(coord);
    this.map.setZoom(10);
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

  getTripETASub() {
    if (this.tripPoints[this.tripPoints.length - 1].status === 'completed') {
      if (this.getTripETAInterval) clearInterval(this.getTripETAInterval);
    } else {
      const device = this.tripDetails.transporter.device;
      if (
        this.tripPoints[0].latitude == 0 ||
        this.tripPoints[0].longitude == 0 ||
        this.tripPoints[1].latitude == 0 ||
        this.tripPoints[1].longitude == 0
      ) {
        this.eta = 'N/A';
      } else {
        this.etaSub = this.tripDetailsService
          .getTripETA({
            points: this.tripPoints,
            currentLocation:
              this.currentLocation && this.currentLocation.lng()
                ? { lng: this.currentLocation.lng(), lat: this.currentLocation.lat() }
                : { lng: device.longitude, lat: device.latitude },
          })
          .subscribe((data) => {
            const etas = data.data;
            this.eta = `${Math.ceil(etas[1] / 60)} min(s)`;
          });
      }
    }
  }

  pointsCompleted() {
    let pointStatus = [];
    this.checkPointStatus(pointStatus);
    if (!pointStatus.includes(false)) {
      return true;
    } else {
      return false;
    }
  }

  shipmentCompleted() {
    let pointStatus = [];
    this.checkPointStatus(pointStatus);

    // if(this.tripDetails?.shipment.shipmentStatus === 'completed' && !pointStatus.includes(false)) {
    if (this.tripDetails?.shipment.shipmentStatus === 'completed') {
      return true;
    } else {
      return false;
    }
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

  followToggle() {
    this.isFollow = !this.isFollow;
    const originData = this.tripDetails.vehicleDetails.data[0].device;
    this.setFollow(originData);
  }
  setFollow(ev) {
    if (this.isFollow) {
      const coord = { lat: ev.latitude, lng: ev.longitude };
      this.zoom = 30;
      this.map.panTo(coord);
    }
  }
  _getRealtimeVehicles() {
    this.realtimeVehiclesSub = this.webss.traccarsocket.pipe().subscribe((res: any) => {
      if (res !== undefined) {
        this.updateVehicle(res);
      }
    });
  }

  async updateVehicle(data) {
    if (!this.shipmentCompleted()) {
      this.deviceId = this.tripDetails.vehicleDetails.data[0].device.deviceId;
      if (data.devices) {
        if (this.deviceId == data.devices[0].id) {
          this.zone.run(() => {
            this.tripDetails.transporter.device.lastUpdate = this.timeService.returnFromNow(data.devices[0].lastUpdate);
          });
        }
      }
      if (data.positions) {
        // data.positions.map((res) => {
        //   if (this.deviceId == res.deviceId) {
        //     this.tripDetails.vehicleDetails.data[0].device.latitude = res.latitude;
        //     this.tripDetails.vehicleDetails.data[0].device.longitude = res.longitude;
        //   }
        // });
        // if (!res) {
        //   this.matSnackBar.open('This vehicle cannot be tracked at the moment.', 'Dismiss', {
        //     duration: 3000,
        //   });
        // }

        if (data.positions[0].deviceId == this.deviceId) {
          const coord = { lat: data.positions[0].latitude, lng: data.positions[0].longitude };
          this.map.panTo(coord);

          this.zone.run(() => {
            this.bckPolyline.push(data.positions[0]);
            this.waypoints.push(data.positions[0]);
            this.tripDetails.vehicleDetails.data[0].device.latitude = data.positions[0].latitude;
            this.tripDetails.vehicleDetails.data[0].device.longitude = data.positions[0].longitude;
            this.tripDetails.vehicleDetails.data[0].device.speed = data.positions[0].speed;
            this.tripDetails.vehicleDetails.data[0].device.address = data.positions[0].address;
            this.tripDetails.vehicleDetails.data[0].device.course = data.positions[0].course;
            this.tripDetails.vehicleDetails.data[0].device.attributes.ignition = data.positions[0].attributes.ignition;
            this.currentMarker.course = data.positions[0].course;
            this.filteredBtMarkers(this.bckPolyline);
            // this.setMarkers(this.tripDetails.vehicleDetails.data[0].device);
          });
        } else {
        }
      }
    }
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

  computeHeading(start, end) {
    // //console.log(start.lat(), start.lng(), end.lat(), end.lng())
    return new Promise((resolve) => {
      let head = google.maps.geometry.spherical.computeHeading(start, end);
      //console.log(head)
      resolve(head);
    });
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

  /*  ---------------------------------------- ALTER POINT OF INTEREST -------------------------------------- */

  addCircle(latLng?) {
    this.zoom = 14;
    this.poiRadius = 200;
    this.circleLat = latLng ? latLng.lat : this.lat;
    this.circleLng = latLng ? latLng.lng : this.lng;
    this.map.setCenter({ lat: latLng ? latLng.lat : this.lat, lng: latLng ? latLng.lng : this.lng });
    this.map.setZoom(15);
  }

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
