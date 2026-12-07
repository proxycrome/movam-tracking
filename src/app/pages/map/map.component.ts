import { filter, map } from 'rxjs/operators';
import { BehaviorSubject, Subscription } from 'rxjs';
import { ExportExcelService } from '../../shared/export-excel.service';
import { getCurrentDate } from '../../shared/_helperFuctions';
import { HttpClient } from '@angular/common/http';
import {
  AfterViewChecked,
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  NgZone,
  OnChanges,
  Renderer2,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { FormControl, NgModel } from '@angular/forms';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatDialog } from '@angular/material/dialog';
import { MatMenuTrigger } from '@angular/material/menu';
import { MatSidenav } from '@angular/material/sidenav';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { BottomSheetComponent } from '../../components/bottom-sheet/bottom-sheet.component';
import { MapsServices } from '../../maps.services';
import { MiscellaneousService } from '../../miscellaneous.service';
import { TimeService } from '../../time.service';
import { TimezonePipe } from 'src/app/timezone.pipe';
import { SocketIOService } from '../../socketio.service';
import { throttleTime, sampleTime } from 'rxjs/operators';
import { MarkerService } from 'src/app/shared/marker.service';
import * as L from 'leaflet';
import 'leaflet-draw';
import 'leaflet-editable';
// declare const google: any;
@Component({
  selector: 'app-map',
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.scss'],
})
export class MapComponent implements OnChanges, AfterViewInit, AfterViewChecked {
  @ViewChild('searchMenu') menu: any;
  @ViewChild('downloadMenu') downloadMenu: MatMenuTrigger;
  isUserValid: boolean;
  markerRef: any;
  currentZoom: number;
  isDownloadActive: boolean = false;
  isFileDownloading: boolean = false;
  allPoiDefault: any[];
  poiLat: any;
  poiLng: any;
  ignoreCentreChange: boolean;
  poiform: any;
  firstTimeCheck: any;
  showLiveDataOriginal: any;
  clickedStatus: number = 4;
  vehStatusIsOpen: boolean;
  closeLivedeviceIsTrue: boolean;
  changeMenuLtIsActive: boolean;
  isDownloadingSubscription: Subscription;
  shipMentVehicle: any;
  generalSettingData: any;
  isFollow: boolean;
  showFollowButtons: boolean;
  showPOIResetButton: boolean;
  width: number = 400;
  showRoute = false;
  showDirections: any = false;
  mobileDevice: boolean;
  tabDevice: boolean;
  visibleIcon = true;
  menuType: any;
  zoom = 3;
  allSelected: boolean;
  loaded1: boolean;
  isFocused: boolean = false;
  liveTrackDisplayOptions: any = [];
  downloadForm: any = {};
  actualRadius: number = 200;
  updatePolygon: boolean = false;
  polygonId: any;
  alterPoints: boolean = false;
  polygonType: any = '';
  icons: any;
  settingsUnit: any = {};
  circleLat: any;
  circleLng: any;
  poiRadius: number = 200;
  poiName: any = '';
  screen: any = '';
  selectedDeviceId: any;
  positionChangeLat: any;
  positionChangeLng: any;
  liveDevice: any; //DEVICE SELECTED
  backTrackDevice: any;
  _isDataFetching: boolean = false;
  dataSubscription: Subscription;
  notification: any;
  drawer: MatSidenav;
  polygon: L.Polygon;
  circle: L.Circle;
  geoFenceLayerGroup: any = L.FeatureGroup;
  drawCircleControl: L.Control;
  drawPolygonControl: L.Control;
  circleFeatureGroup: L.FeatureGroup;
  polyFeatureGroup: L.FeatureGroup;
  scrollViewValue: BehaviorSubject<any> = new BehaviorSubject<any>(null);
  geofenceBSubject: Subscription;
  resetStatusFilterBSub: Subscription;
  callPoiGetRequestBSub: Subscription;
  callNotificationBSub: Subscription;
  isNotificationFetching: boolean = false;
  permissions: any = {};
  canViewTrips: boolean = false;
  canViewRoute: boolean = false;
  canViewLocation: boolean = false;
  _currDate = getCurrentDate;
  public poiData: any = [];
  public allPoi: any = [];
  public showPoi: boolean;
  public showLiveData: any = [];
  public showLiveMarkerData: any = [];
  public hideR: boolean;
  public placeInput = new FormControl('');
  public positionChangeArea = '';
  public positionChangeAddr;
  public notifyCount: any;

  constructor(
    private mapsServices: MapsServices,
    public dialog: MatDialog,
    public bottomSheet: MatBottomSheet,
    public timeService: TimeService,
    public matSnackBar: MatSnackBar,
    public misc: MiscellaneousService,
    public socket: SocketIOService,
    public route: ActivatedRoute,
    public http: HttpClient,
    public timezone: TimezonePipe,
    public router: Router,
    private zone: NgZone,
    private exportExcelService: ExportExcelService,
    public markerService: MarkerService,
    private cdRef: ChangeDetectorRef,
    private renderer: Renderer2
  ) {
    this.shipMentVehicle = this.route.snapshot.queryParams.vehicle;
    this.getDefaults();
  }
  ngOnChanges(changes: SimpleChanges): void {}
  ngOnInit() {
    this.resetCluster();
    this.responsiveDesign();
    this.isUserValid = this.authenticateUser();
    this.getData();
    this.dataSubscription = this.misc.listen().subscribe((data) => {
      if (data.event === 'add-polygon') {
        this.addPolygonEvent(data.type);
      } else if (data.type === 'poi' && data.event !== 'routeChange') {
        this.showSelectedGeofence(data);
      } else if (data.event === 'update-polygon') {
        this.editPolygonEv(data.type);
      } else if (data.type === 'live-tracking') {
        this.selectedDeviceId = data.id;
        this.markerService.getSelectedDeviceId(this.selectedDeviceId);
      } else if (data.type === 'bt-download-postBody') {
        this.downloadForm = data.event;
      } else if (data.type === 'poi-datefilter') {
        this.filterPOI(data.event.date);
      } else if (data.type === 'lt-to-bt') {
        this.changeMenuType('bt', undefined, data.event);
      }
    });
    this.callPoiGetRequestBSub = this.mapsServices.callPoiGetRequestBSubject.subscribe((res) => {
      if (res.disableAlterPoints) {
        this.getAllVechNPoi();
        if (this.drawCircleControl) {
          this.drawCircleControl.remove();
        }
        if (this.drawPolygonControl) {
          this.drawPolygonControl.remove();
        }
      } else {
        this.alterPoints = false;
        this.poiGetRequest(res);
      }
    });
    this.resetStatusFilterBSub = this.mapsServices.resetStatusFilterBSubject.subscribe((bool) => {
      if (bool) this.clickedStatus = 4;
    });

    this.isDownloadingSubscription = this.exportExcelService.isDownloadingBSubject.subscribe((downloading) => {
      this.isFileDownloading = downloading;
    });
    this.geofenceBSubject = this.mapsServices.geofenceTypeBSubject.subscribe((item) => {
      if (item && item == 'Circle') {
        this.renderCircleDrawControl();
        this.drawPolygonControl ? this.drawPolygonControl.remove() : null;
        if (this.polyFeatureGroup && this.markerService.map.hasLayer(this.polyFeatureGroup) !== undefined) {
          this.markerService.map.removeLayer(this.polyFeatureGroup);
          this.polyFeatureGroup.clearLayers();
        }
      }
      if (item && item == 'Polygon') {
        this.renderPolyGonDrawControl();
        this.drawCircleControl ? this.drawCircleControl.remove() : null;
        if (this.circleFeatureGroup && this.markerService.map.hasLayer(this.circleFeatureGroup) !== undefined) {
          this.markerService.map.removeLayer(this.circleFeatureGroup);
          this.circleFeatureGroup.clearLayers();
        }
      }
    });
    this.callNotificationBSub = this.mapsServices.notificationCallSubject.subscribe((res) => {
      if (res) {
        this.isNotificationFetching = res.status;
      }
    });
    this.permissions = JSON.parse(localStorage.getItem('mov_userDetails'));
    this.canViewTrips = this.permissions.permissions.hasOwnProperty('track_trip_index');
    this.canViewRoute = this.permissions.permissions.hasOwnProperty('track_route_index');
    this.canViewLocation = this.permissions.permissions.hasOwnProperty('track_location_index');
  }
  ngAfterViewChecked() {
    this.cdRef.detectChanges();
  }
  ngOnDestroy() {
    this.isDownloadingSubscription.unsubscribe();
    this.dataSubscription.unsubscribe();
    this.geofenceBSubject.unsubscribe();
    this.resetStatusFilterBSub.unsubscribe();
    this.callPoiGetRequestBSub.unsubscribe();
    this.callNotificationBSub.unsubscribe();
  }
  ngAfterViewInit() {
    this.getDisplayOptions();
    this.initializeCordinates();
  }

  gotoRoute(route, drawer?: MatSidenav) {
    if (this.mobileDevice) {
      drawer ? drawer.close() : '';
    } else {
      drawer ? drawer.open() : '';
    }
    this.router.navigate([`/${route}`]);
  }
  gotoReport(type, drawer?: MatSidenav) {
    this.router.navigate(['/report'], {
      state: { data: { type, vehicles: this.showLiveDataOriginal } },
      queryParams: { type },
    });
  }
  authenticateUser() {
    // CHECK ACCESS TOKEN IN LOCAL STORAGE
    let eu_token = localStorage.getItem('eu_acc_token');
    let mov_token = localStorage.getItem('mov_usr_token');
    return eu_token && mov_token ? true : false;
  }
  getDefaults() {
    this.mapsServices.getUserSettings('general').subscribe((data) => {
      const nData = [data.data];
      this.markerService.getMapCoords(nData);
      this.markerService.initMap();
      this.setGeneralSettings(nData);
      this.generalSettingData = nData;
    });
  }

  setGeneralSettings(data) {
    this.zoom = data[0].map.zoom;
    this.misc.timezone = data[0].other.timeZone;
    this.settingsUnit.capacity = data[0].unit.capacity;
    this.settingsUnit.distance = data[0].unit.distance;
    this.settingsUnit.temperature = data[0].unit.temperature;
    this.settingsUnit.screen = data[0].other.screen;
    this.menuType = this.misc.authUser.role === 'transporter' ? 'lt' : this.settingsUnit.screen;
    this.markerService.getMenuType(this.menuType);
    this.misc.defaultSettings = this.settingsUnit;
    this.misc.defaultSettings.zoom = this.zoom;
    this.defaultValues();
    this.changeMenuType(this.menuType);
  }
  initializeCordinates() {
    this.renderer.listen('document', 'click', (event) => {
      if (event.target && event.target.classList.contains('_copyIcon')) {
        event.preventDefault();
        const cordinatesArray = event.target
          .closest('.popup-container')
          .querySelector('.cordinates')
          .textContent.split();
        let str = cordinatesArray[0];
        let numStr = str.replace(/[^0-9.,-]/g, '');
        let nums = numStr.split(',');
        let numbers = nums.map(parseFloat);
        let latitude = numbers[0];
        let longitude = numbers[1];
        this.markerService.copyCoord(latitude, longitude);
      }
    });
  }
  async getData(event?) {
    if (this.isUserValid) {
      this._isDataFetching = true;
      this.dataSubscription = this.misc
        .listen()
        .pipe(throttleTime(3000))
        .subscribe(async (data) => {
          this._isDataFetching = false;
          if (data.type === 'socket-liveTrack') {
            let holdVar: any = await this.markerService.createLiveData(data.event, data.originalAllDevices);
            await this.checkWebsocketStatusCount();
            this.showLiveData = [...holdVar];

            this.showLiveMarkerData = this.showLiveData;
            this.markerService.renderLiveTrackingMarkers(this.showLiveMarkerData);
            if (!this.firstTimeCheck) {
              this.showLiveDataOriginal = [...this.showLiveData];
              this.firstTimeCheck = true;
            }
            this.isDownloadActive = true;
            if (data.apiReq && this.isFollow && this.changeMenuLtIsActive) {
              if (this.mobileDevice) {
                this.closeliveDeviceModal();
              }
              this.changeMenuLtIsActive = false;
              this.restore();
            }
          }
        });
    }
  }
  async checkWebsocketStatusCount() {
    if (
      this.markerService.allStatus[0].sum == 0 &&
      this.markerService.allStatus[1].sum == 0 &&
      this.markerService.allStatus[2].sum == 0
    ) {
      setTimeout(() => {
        // this.reloadCurrentRoute();
      }, 10000);
    }
  }
  reloadCurrentRoute() {
    const currentUrl = this.router.url;
    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      this.router.navigate([currentUrl]);
    });
  }
  showVehicle(data) {
    this.showFollowButtons = true;
    this.isFollow = true;
    this.markerService.map.panTo([data.device.latitude, data.device.longitude]);
    this.markerService.map.setView([data.device.latitude, data.device.longitude], 20);
    setTimeout(() => {
      this.markerRef = this.markerService.markers[data.id];
      let isPopupOpen = this.markerRef.isPopupOpen();
      if (!isPopupOpen) {
        this.markerRef.openPopup();
      }
    }, 500);
  }
  sortGeofenceData(data) {
    if (data?.length <= 1) {
      let value;
      data?.map((res) => {
        value = this.allPoi.filter((i) => i?.poiId === res);
      });
      return value;
    } else {
      const findMatchingObjects = (array1, array2) => {
        return array2?.filter((item) => array1?.includes(item.poiId));
      };
      const matchedObjects = findMatchingObjects(data, this.allPoi);
      return matchedObjects;
    }
  }
  getGeofence(data) {
    let geofenceIDs = data.device.geofenceids;
    let geofenceArray: number[] = JSON.parse(geofenceIDs);
    return geofenceArray;
  }
  exportToExcel(): void {
    if (this.showLiveData.length == 0) {
      this.matSnackBar.open('No data found', 'Dismiss', {
        duration: 2500,
      });
    } else {
      const edata: any = [];
      const _rawData: any = [];
      const fileName: string = `Live Tracking Report - ${this._currDate().date}- ${this._currDate().time}`;
      const udt: any = {
        data: [],
      };
      this.showLiveData.sort(function (a, b) {
        return b.device.lastUpdate.localeCompare(a.device.lastUpdate);
      });
      this.showLiveData.forEach((data, id) => {
        let geoData = this.getGeofence(data);
        let sortedData = this.sortGeofenceData(geoData);
        const geofences = sortedData.map((x: any) => x.name).join(', ');
        this.assignUdtData(udt, data, geofences, id);
      });

      edata.push(udt);
      edata[0].data.forEach((row: any) => {
        _rawData.push(Object.values(row));
      });

      let reportData = {
        title: 'LIVE TRACKING REPORT',
        fileName: fileName,
        data: _rawData,
        headers: Object.keys(udt.data[0]),
      };
      this.exportExcelService.exportExcel(
        reportData,
        {
          adjustColums: [
            {
              columnNumber: 2,
              columWidth: 21,
            },
            {
              columnNumber: 3,
              columWidth: 18,
            },
            {
              columnNumber: 4,
              columWidth: 26,
            },
            {
              columnNumber: 5,
              columWidth: 62,
            },
            {
              columnNumber: 6,
              columWidth: 43,
            },
            {
              columnNumber: 7,
              columWidth: 40,
            },
            {
              columnNumber: 8,
              columWidth: 19,
            },
            {
              columnNumber: 9,
              columWidth: 27,
            },
            {
              columnNumber: 10,
              columWidth: 26,
            },
            {
              columnNumber: 11,
              columWidth: 30,
            },
            {
              columnNumber: 12,
              columWidth: 40,
            },
            {
              columnNumber: 13,
              columWidth: 40,
            },
          ],
        },
        5,
        {
          number: 3,
        }
      );
    }
  }

  assignUdtData(udt, data, geofences, id) {
    udt.data.push({
      'S/N': id + 1,
      'Vehicle Reg Number': data.vehicleNo,
      Status: data.vehicleStatus,
      'Last Update': this.timeService.formatDate(data.device.lastUpdate),
      Address: `${data.device.address} - ${data.device.latitude} - ${data.device.longitude} `,
      Coordinates: data.device.latitude + ', ' + data.device.longitude,
      'Driver’s Name': data.driver.name,
      'Driver’s Phone': data.driver.mobile,
      'Safety Violation Alarm':
        data.device.attributes?.alarm == 'hardCornering'
          ? 'Hard Cornering'
          : data.device.attributes?.alarm == 'hardBraking'
          ? 'Hard Braking'
          : data.device.attributes?.alarm == 'hardAcceleration'
          ? 'Hard Acceleration'
          : '--',
      'Power Cut': data.device.attributes?.alarm == 'powerCut' ? 'Yes' : 'No',
      'Geofence Name(s)': this.getGeofence(data) !== null ? geofences : ' ',
      Zone: data.zone ? data.zone.labelType : '',
      'Sub-Zone':
        data.zone && data.zone?.labelSubTypes?.length > 0
          ? `${data.zone.labelSubTypes.map((item: any) => item.labelSubType).join(', ')}`
          : '',
    });
  }

  triggerStatusFilter(status, i, drawer?: MatSidenav) {
    this.showFollowButtons = false;
    this.isFollow = false;
    drawer ? drawer.open() : '';
    this.clickedStatus = i;
    if (status === 'Conn. lost'.toLocaleLowerCase()) {
      status = 'connectionLost';
    }
    this.mapsServices.statusFilterBSubject.next(status);
    this.resetCluster();
  }
  resetCluster() {
    this.markerService.layerGroup.clearLayers();
    // this.geoFenceLayerGroup.clearLayers();
    this.markerService.markerClusterGroup.clearLayers();
    this.markerService.markers = {};
    if (this.markerService.geocodeMarker) {
      this.markerService.geocodeMarker.remove();
    }
  }
  resetGeofenceControl() {
    this.drawCircleControl ? this.drawCircleControl.remove() : null;
    if (this.circleFeatureGroup && this.markerService.map.hasLayer(this.circleFeatureGroup) !== undefined) {
      this.markerService.map.removeLayer(this.circleFeatureGroup);
      this.circleFeatureGroup.clearLayers();
    }
    this.drawPolygonControl ? this.drawPolygonControl.remove() : null;
    if (this.polyFeatureGroup && this.markerService.map.hasLayer(this.polyFeatureGroup) !== undefined) {
      this.markerService.map.removeLayer(this.polyFeatureGroup);
      this.polyFeatureGroup.clearLayers();
    }
  }
  vehStatusOpen(evt: boolean) {
    this.vehStatusIsOpen = evt;
  }
  getDisplayOptions() {
    this.mapsServices.getUserSettings('general').subscribe((data) => {
      this.liveTrackDisplayOptions = data.data.liveTrackDetails;
      let _settings = {
        timezone: data.data.other.timeZone,
        distance: data.data.unit.distance,
      };
      localStorage.setItem('gen-settings', JSON.stringify(_settings));
      this.liveTrackDisplayOptions = data.data.liveTrackDetails;
    });
  }
  changeMenuType(type, drawer?: MatSidenav, evt?) {
    // CHANGES THE MENU TYPE
    this.menuType = type;
    if (this.mobileDevice) {
      drawer ? drawer.close() : '';
      if (this.menuType == 'lt') {
        this.showDirections = false;
        this.backTrackDevice = null;
        this.hideR = true;
        this.screen = 'Live Tracking';
        this.showPoi = false;
        this.changeMenuLtIsActive = true;
      } else if (this.menuType == 'poi') {
        this.getAllVechNPoi();
        this.showDirections = false;
        this.screen = 'Geofence';
        this.showPoi = true;
        this.liveDevice = null;
        this.backTrackDevice = null;
        this.resetCluster();
      }
      this.openBottomSheet();
    } else {
      drawer ? drawer.open() : '';
      if (this.menuType == 'poi') {
        this.getAllVechNPoi();
        this.showDirections = false;
        this.showPoi = true;
      } else if (this.menuType == 'lt') {
        this.showDirections = false;
        this.backTrackDevice = null;
        this.hideR = true;
        this.screen = 'Live Tracking';
        this.showPoi = false;
        this.changeMenuLtIsActive = true;
      }
    }
    this.markerService.getMenuType(this.menuType);
  }

  // --------------------  Start of POI functionalities	-------------------------------
  getAllVechNPoi() {
    this.allPoi.map((poi, i) => {
      setTimeout(() => {
        if (typeof poi['co-ordinates'] !== 'undefined') {
          this.polygon = L.polygon(poi['co-ordinates'], {
            fillColor: '#2190d4',
            fillOpacity: 0.2,
            color: '#2190d4',
            opacity: 0.5,
            weight: 1,
          }).addTo(this.markerService.layerGroup);
          // const area = (L.GeometryUtil as any).geodesicArea(this.polygon.getLatLngs());
          this.polygon.bindPopup(`
          <strong>
          <p class="circle">Polygon</p>
          </strong>
          <p class="circle">Name: ${this.mapsServices.capitaliseFirstWord(poi.name)} </p>
          `);
          this.polygon.on('click', (e) => {
            this.markerService.geofencScrollViewValue.next([poi, i]);
            if (poi) {
              let tableRow = document.getElementById(poi.id);
              if (tableRow && tableRow !== null) {
                tableRow.classList.add('highlight');
              }
            }
          });
        }
        if (typeof poi['co-ordinate'] !== 'undefined') {
          if (poi.type == 'Circle') {
            this.circle = L.circle(poi['co-ordinate'], {
              fillColor: '#2190d4',
              fillOpacity: 0.2,
              color: '#2190d4',
              opacity: 0.5,
              weight: 1,
              radius: poi.radius,
            }).addTo(this.markerService.layerGroup);
            this.circle.bindPopup(` <strong>
            <p class="circle">Circle</p>
            </strong>
            <p class="circle">Name: ${this.mapsServices.capitaliseFirstWord(poi.name)} </p>
            <p class="circle">Area: ${poi.radius.toFixed(2)}meters</p>`);
            this.circle.on('click', (e) => {
              this.markerService.geofencScrollViewValue.next([poi, i]);
              if (poi) {
                let tableRow = document.getElementById(poi.id);
                if (tableRow && tableRow !== null) {
                  tableRow.classList.add('highlight');
                }
              }
            });
          }
        }
      }, 500);
    });
    this.ignoreCentreChange = true;
  }

  poiGetRequest(response?: any) {
    this.mapsServices.poiGet().subscribe((data: any) => {
      data.map((poi, i) => {
        poi.no = i + 1;
        poi.fill = '#262626';
        poi.strokeColor = '#262626';
      });

      this.allPoi = data;
      localStorage.setItem('veh_poi', JSON.stringify(this.allPoi));

      //use bSubject to update allPOI in bottom-sheet.component.ts after updating or creating poi
      this.mapsServices.allPoiMobileBSubject.next(this.allPoi);
      if (response) {
        if (response === 'latest') {
          this.getAllVechNPoi();
          this.poiData = [data[0]];
        } else {
          this.poiData = data.filter((poi) => {
            return poi.id === response;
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

  /*  ---------------------------------------- Draw POINT OF INTEREST -------------------------------------- */

  addCircle() {
    this.markerService.map.off('draw:created');
    this.markerService.map.on('draw:created', (event: any) => {
      const layer = event.layer;
      this.circleFeatureGroup.addLayer(event.layer);
      const center = layer.getLatLng();
      const radius = layer.getRadius();
      let lat = center.lat;
      let lng = center.lng;
      this.mapsServices.polyCenterBSubject.next({
        type: 'Circle',
        latitude: lat,
        longitude: lng,
        radius: radius,
      });
    });
    this.markerService.map.off('draw:edited');
    this.markerService.map.on('draw:edited', (event: any) => {
      const layers = event.layers;
      layers.eachLayer((layer: any) => {
        const center = layer.getLatLng();
        const radius = layer.getRadius();
        let lat = center.lat;
        let lng = center.lng;
        this.mapsServices.polyCenterBSubject.next({
          type: 'Circle',
          latitude: lat,
          longitude: lng,
          radius: radius,
        });
      });
    });
    this.markerService.map.off('draw:deleted');
    this.markerService.map.on('draw:deleted', (event) => {
      if (event) {
        this.mapsServices.resetFormBSubject.next(['deleted', 'circle']);
      }
    });
  }
  addPolygon() {
    this.markerService.map.off('draw:created');
    this.markerService.map.on('draw:created', (event: any) => {
      const layer = event.layer;
      const latLngs = layer.getLatLngs();
      this.polyFeatureGroup.addLayer(event.layer);
      let coords: any = [];
      for (let i = 0; i < latLngs.length; i++) {
        const segment = latLngs[i];
        for (let j = 0; j < segment.length; j++) {
          const latLng = segment[j];
          coords.push({
            lat: latLng.lat,
            lng: latLng.lng,
          });
          this.mapsServices.polyCenterBSubject.next({
            type: 'Polygon',
            coords: coords,
          });
        }
      }
    });
    this.markerService.map.off('draw:edited');
    this.markerService.map.on('draw:edited', (event: any) => {
      const layers = event.layers;
      const coords: any = [];
      layers.eachLayer((layer) => {
        // Do something with the edited layer, e.g. get its new coordinates
        var editCords = layer.getLatLngs();
        for (let i = 0; i < editCords.length; i++) {
          const segment = editCords[i];
          for (let j = 0; j < segment.length; j++) {
            const latLng = segment[j];
            coords.push({
              lat: latLng.lat,
              lng: latLng.lng,
            });
            this.mapsServices.polyCenterBSubject.next({
              type: 'Polygon',
              coords: coords,
            });
          }
        }
      });
    });
    this.markerService.map.off('draw:deleted');
    this.markerService.map.on('draw:deleted', (event) => {
      if (event) {
        this.mapsServices.resetFormBSubject.next(['deleted', 'polygon']);
      }
    });
  }
  addPolygonEvent(type) {
    if (type == 'Polygon') {
      this.addPolygon();
    }
    if (type == 'Circle') {
      this.addCircle();
    }
  }

  renderCircleDrawControl() {
    this.circleFeatureGroup = L.featureGroup();
    this.drawCircleControl = new (L.Control as any).Draw({
      position: 'topright',
      draw: {
        polygon: false,
        circle: true,
        circlemarker: false,
        marker: false,
        polyline: false,
        rectangle: false,
      },
      edit: {
        featureGroup: this.circleFeatureGroup,
      },
    });
    this.markerService.map.addControl(this.drawCircleControl);
    this.markerService.map.addLayer(this.circleFeatureGroup);
  }
  renderPolyGonDrawControl() {
    this.polyFeatureGroup = L.featureGroup();
    this.drawPolygonControl = new (L.Control as any).Draw({
      position: 'topright',
      draw: {
        polygon: true,
        circle: false,
        circlemarker: false,
        marker: false,
        polyline: false,
        rectangle: false,
      },
      edit: {
        featureGroup: this.polyFeatureGroup,
      },
    });
    this.markerService.map.addControl(this.drawPolygonControl);
    this.markerService.map.addLayer(this.polyFeatureGroup);
  }
  showSelectedGeofence(data) {
    const { event } = data;
    this.showPOIResetButton = true;
    // get a reference to the layerGroup that contains all the polygons and circles on the map
    const layerGroup = this.markerService.layerGroup;
    if (event.data.type === 'Polygon') {
      const coords = event.data['co-ordinates'][0];
      const layer = layerGroup
        .getLayers()
        .find((l) => l instanceof L.Polygon && l.getLatLngs()[0][0].distanceTo(coords) < 1);

      if (layer) {
        const center = layer.getBounds().getCenter();
        this.markerService.map.panTo(center);
        this.markerService.map.setView(center, 14);
        layer
          .bindPopup(
            ` <strong>
        <p class="circle">Polygon</p>
        </strong>
        <p class="circle">Name: ${this.mapsServices.capitaliseFirstWord(event.data.name)} </p>
       `
          )
          .openPopup();
      }
    } else if (event.data.type === 'Circle') {
      const coords = event.data['co-ordinate'];
      const layer = layerGroup.getLayers().find((l) => l instanceof L.Circle && l.getLatLng().distanceTo(coords) < 1);
      if (layer) {
        const center = layer.getLatLng();
        this.markerService.map.panTo(center);
        this.markerService.map.setView(center, 14);
        layer
          .bindPopup(
            ` <strong>
        <p class="circle">Circle</p>
        </strong>
        <p class="circle">Name: ${this.mapsServices.capitaliseFirstWord(event.data.name)} </p>
        <p class="circle">Area: ${event.data.radius.toFixed(2)}meters</p>`
          )
          .openPopup();
      }
    }
  }

  editPolygonEv(data) {
    if (data[0].type == 'Polygon') {
      // this.renderPolyGonDrawControl();
    }
    if (data[0].type == 'Circle') {
      const { lat, lng } = data[0]['co-ordinate'];
      const radius = data[0].radius;
      // this.renderCircleDrawControl();
    }
  }
  deletePOI(event) {
    this.mapsServices.poiDelete(event).subscribe(
      (data) => {
        this.poiData = [];
        this.poiGetRequest();
        this.misc.openSnackBar('POI removed successfully!', 'OK', 3000);
      },
      (err) => {
        this.misc.openSnackBar('Failed to remove POI!', 'OK', 3000);
      }
    );
  }

  // <<-- Misc Methods -->>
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

  restore() {
    if (this.isFollow) {
      this.isFollow = false;
    }
    const restoreCoord = {
      lat: this.generalSettingData[0].map.location.lat,
      lng: this.generalSettingData[0].map.location.lng,
    };
    this.markerService.map.panTo(restoreCoord);
    this.markerService.map.setZoom(this.generalSettingData[0].map.zoom);
    this.showFollowButtons = false;
    this.markerService.map.on('click', () => {
      this.markerService.map.closePopup();
    });
  }

  followToggle() {
    this.isFollow = !this.isFollow;
    if (!this.isFollow) {
      this.markerRef.closePopup();
    } else {
      this.markerRef.openPopup();
      this.markerService.map.setView(this.markerRef.getLatLng());
    }
  }

  restorePOIInitView() {
    this.showPOIResetButton = false;
    this.markerService.map.setZoom(13);
  }

  defaultValues() {
    this.loaded1 = true;
  }
  notificationCount(data) {
    this.notifyCount = data;
  }
  toggleIcon() {
    this.visibleIcon = !this.visibleIcon;
  }
  hideRoute() {
    this.showRoute = false;
    this.hideR = true;
    this.showPoi = false;
  }

  //----------------------------------Center of a Map-------------------------------------------
  getDirections(val) {
    this.showDirections = val;
  }
  showPOI(val) {
    this.showPoi = val;
  }
  showMenuType(val, drawer?: MatSidenav) {
    this.menuType = val;
    if (this.menuType) {
      this.resetCluster();
      if (this.menuType == 'poi') {
        this.mapsServices.openDrawControl.subscribe((item) => {
          if (item) {
            this.resetCluster();
          } else {
            this.getAllVechNPoi();
            this.markerService.map.setZoom(12);
            if (this.drawCircleControl) {
              this.drawCircleControl.remove();
            }
            if (this.drawPolygonControl) {
              this.drawPolygonControl.remove();
            }
          }
        });
      } else {
        this.resetGeofenceControl();
      }
      drawer.open();
    }
  }

  //---------------------------------End of center  a map----------------------------------------------

  // <<-- BOTTOM SHEET -->>
  _openBtmSheet(val) {
    if (val) {
      this.openBottomSheet;
    }
  }
  _setLiveDevice(val) {
    if (val) {
      this.liveDevice = val;
    }
  }
  _getPoiVeh(val) {
    if (val) {
      this.getAllVechNPoi();
    }
  }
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
      .afterDismissed();
    this.misc
      .listen()
      .pipe()
      .subscribe((item) => {
        if (item) {
          if (item.type == 'show-vehicle') {
            this.closeLivedeviceIsTrue = false;
            this.liveDevice = item.event;
          }
        }
      });
  }
  clearDevices() {
    this.liveDevice = null;
    this.backTrackDevice = null;
  }

  closeliveDeviceModal() {
    this.closeLivedeviceIsTrue = true;
    this.clearDevices();
  }
  // <<--CURRENT LOCATION BUTTON-->>
  currentLoc() {
    window.navigator.geolocation.getCurrentPosition((pos) => {
      const coord = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      this.markerService.map.setView(coord);
    });
  }
}
