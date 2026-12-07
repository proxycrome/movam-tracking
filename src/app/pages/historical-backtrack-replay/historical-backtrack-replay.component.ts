import {
  compareObjects,
  compareObjects_,
  getChunkOfArrayItems,
  getCurrentDate,
  sumTotal,
  truncateString,
} from '../../shared/_helperFuctions';
import { style } from '@angular/animations';
import { Location } from '@angular/common';
import {
  Component,
  Input,
  OnInit,
  Output,
  EventEmitter,
  ElementRef,
  ViewChildren,
  ViewChild,
  NgZone,
} from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MapsServices } from '../../maps.services';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { TimezonePipe } from 'src/app/timezone.pipe';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, map, filter } from 'rxjs/operators';
import { CupertinoPane } from 'cupertino-pane';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BehaviorSubject, ObservableInput, Subscription, throwError } from 'rxjs';
import { TimeService } from '../../time.service';
import * as copy from 'copy-to-clipboard';
import { MatSidenav } from '@angular/material/sidenav';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { BottomSheetComponent } from 'src/app/components/bottom-sheet/bottom-sheet.component';
import { SharedService } from 'src/app/shared/shared.service';
import { MatSlider, MatSliderChange } from '@angular/material/slider';
import { ExportExcelService } from 'src/app/shared/export-excel.service';
import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
var moment = require('moment-timezone');
// declare const google: any;
const timerRegex = /^([0-1]?\d|2[0-3])(?::([0-5]?\d))?(?::([0-5]?\d))?$/g;

@Component({
  selector: 'app-historical-backtrack',
  templateUrl: './historical-backtrack-replay.component.html',
  styleUrls: ['./historical-backtrack-replay.component.scss'],
})
export class HistoricalBacktrackReplayComponent implements OnInit {
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(CdkVirtualScrollViewport) viewport: CdkVirtualScrollViewport;
  @Input() deviceId: any;
  @Input() fromDate: any;
  @Input() toDate: any;
  @Output() downloadFormat: any = new EventEmitter<any>();
  @Output() backDatas = new EventEmitter<any>();
  @ViewChild('select', { static: true }) selected: any;
  map: any;
  allVeh: any;
  mobileDevice: boolean;
  selectedVehicle: any;
  allVehlicles: any = [];
  fromTime: any;
  fromDateFilter: any = '';
  selectedCustomDate: any;
  currVehlicle: any;
  showSpinner: boolean = false;
  vehicleName: any;
  myPane: CupertinoPane;
  myPaneDesktop: CupertinoPane;
  dynamicHeight: number;
  vehicleItems: any;
  showDirections: any = false;
  exporting: boolean;
  mapLat: any;
  mapLng: any;
  lat: any;
  lng: any;
  coordDet: any;
  markers: any[] = [];
  infowindow: google.maps.InfoWindow;
  bckPolyline = [];
  filteredMarkers: any[];
  zoom = 12;
  icons: any;
  settingsUnit: any = {};
  isFocused: boolean = true;
  downloadForm: any = {};
  from: any;
  to: any;
  toTime: any;
  max = new Date();
  driverObject: any;
  toDateFilter: any = '';
  totalWayPoints: any = 0;
  avgSpeed: any = 0;
  distanceTavelled: any = 0;
  isLoading: boolean;
  trackingIsActive: boolean;
  customDateType: any = ['Today', 'Yesterday', 'This week', 'Last week', 'This month', 'Last month'];
  displayedColumns: string[] = ['#', 'device date', 'device time', 'address', 'speed', 'coordinates'];
  displayedColumns2: string[] = [
    '#',
    'device date',
    'device time',
    'server date',
    'server time',
    'address',
    'speed',
    'coordinates',
  ];
  player_progress: any;
  openPlayer: boolean = false;
  pointBasedData: any;
  interval: any;
  countIndex = 0;
  isPaused: boolean = false;
  markerIconUrl: any;
  animation: google.maps.Animation;
  duration: string;
  marker: any;
  _filteredData: Subscription;
  screen: any = '';
  showLiveDataOriginal: any;
  menuType: any;
  liveDevice: any;
  backTrackDevice: any;
  allVehicles: any;
  isZoomDisturbed: boolean = false;
  isRootUser: boolean = false;
  closeLivedeviceIsTrue: boolean;
  showFollowButtons: boolean;
  isFollow: boolean;
  speedValue: number = 500;
  speedValueText: string;
  compareFunc = compareObjects;
  compareFunc_ = compareObjects_;
  _truncateString = truncateString;
  _currDate = getCurrentDate;
  sumTotal = sumTotal;
  pullDataAsync = getChunkOfArrayItems;

  selectedMarker: { reportIndex: any; rowIndex: any; marker: google.maps.Marker };
  previousMarker: { reportIndex: any; rowIndex: any; marker: google.maps.Marker };
  private speedValueBs = new BehaviorSubject<number>(500);
  public allPoi: any = [];
  public dataSource: MatTableDataSource<any> = new MatTableDataSource();
  public historyData: any;
  public distance: any;
  public vehicleData;
  public datasource = [];
  public pageStart = 0;
  public pages = 0;
  public limit = 100;
  public origin: any = { lat: 0, lng: 0 };
  public destination: any = { lat: 0, lng: 0 };
  public waypoints = [];
  public notifyCount: any;
  public maxSpeed: any;
  tableDelay: number = 1500;

  constructor(
    private timezonePipe: TimezonePipe,
    private route: ActivatedRoute,
    public matSnackBar: MatSnackBar,
    private mapsServices: MapsServices,
    private mapServices: MapsServices,
    public misc: MiscellaneousService,
    private elementRef: ElementRef,
    public router: Router,
    private _location: Location,
    private timeService: TimeService,
    public bottomSheet: MatBottomSheet,
    private exportExcelService: ExportExcelService
  ) {
    this.mapLat = this.lat;
    this.mapLng = this.lng;
    this.mapsServices.showBackTrackBSubject.next(false);
    this.getDefaults();
    this.misc.listen().subscribe((data) => {
      if (data.type === 'directions') {
        this.displayBData(data.data);
      } else if (data.type === 'bt-download-postBody') {
        this.downloadForm = data.event;
      }
    });

    this.speedValueBs.subscribe((item) => {
      this.speedValue = item;
      this.play();
    });
    this.clearAllMarkers();
  }
  ngOnInit(): void {
    this.responsiveDesign();
    this.isLoading = true;
    this.renderPane();
    this.verhicleInitialization();
    this.getRouteChangeSelectedVehicle();
  }
  ngOnDestroy(): void {
    // this._filteredData.unsubscribe();
    clearInterval(this.interval);
  }
  play() {
    this.isPaused = true;
    clearInterval(this.interval);
    this.interval = setInterval(() => {
      this.countIndex = this.countIndex + 1;
      if (this.countIndex == this.filteredMarkers.length - 1) {
        this.isPaused = false;
        clearInterval(this.interval);
      }
      this.player_progress = this.countIndex;
      this.pointBasedData = this.filteredMarkers[this.countIndex];
      this.markerIconUrl = this.markerIconGen(this.pointBasedData?.course);
      this.routetoTable(this.pointBasedData);
      // this.map.panTo({ lat: this.pointBasedData.latitude, lng: this.pointBasedData.longitude });
      const min = Math.trunc(this.countIndex / 60);
      const sec = Math.trunc(this.countIndex % 60);
      const hr = Math.trunc(min / 60);
      this.duration = `${hr} : ${min} : ${sec}`;
    }, this.speedValue);
    this.closeInfoWindow();
  }
  prev() {
    this.closeInfoWindow();
    this.isPaused = false;
    clearInterval(this.interval);
    if (this.countIndex == 0) {
      return;
    }
    this.countIndex = this.countIndex - 1;
    this.player_progress = this.countIndex;
    this.pointBasedData = this.filteredMarkers[this.countIndex];
    this.markerIconUrl = this.markerIconGen(this.pointBasedData?.course);
    this.routetoTable(this.pointBasedData, true);
  }
  next() {
    this.closeInfoWindow();
    this.isPaused = false;
    clearInterval(this.interval);
    if (this.countIndex == this.filteredMarkers.length - 1) {
      return;
    }
    this.countIndex = this.countIndex + 1;
    this.player_progress = this.countIndex;
    this.pointBasedData = this.filteredMarkers[this.countIndex];
    this.markerIconUrl = this.markerIconGen(this.pointBasedData?.course);
    this.routetoTable(this.pointBasedData, true);
  }
  pause() {
    this.isPaused = false;
    clearInterval(this.interval);
  }
  reset() {
    this.isPaused = false;
    this.countIndex = 0;
    this.player_progress = 0;
    this.pointBasedData = null;

    if (this.filteredMarkers.length) {
      this.routetoTable(this.filteredMarkers[0]);
    }
    this.duration = `${0} : ${0} : ${0}`;
    this.speedValueText = '1x';
    this.speedValue = 1000;
    if (this.filteredMarkers.length > 100) {
      this.speedValue = 300;
      this.speedValueText = '3x';
    }
    clearInterval(this.interval);
    this.closeInfoWindow();
  }
  formatLabel(): string {
    return this.duration;
  }
  closeInfoWindow() {
    if (this.infowindow && this.infowindow['anchor']) {
      this.infowindow.close();
    }
  }
  speedChange(value: number) {
    if (this.countIndex == this.filteredMarkers.length - 1) {
      return;
    }
    this.isPaused = false;
    clearInterval(this.interval);

    this.speedValueBs.next(value);
    switch (value) {
      case (value = 1000):
        return (this.speedValueText = '1x');
      case (value = 500):
        return (this.speedValueText = '2x');
      case (value = 300):
        return (this.speedValueText = '3x');
      case (value = 100):
        return (this.speedValueText = '4x');
      default:
        return (this.speedValueText = '1x');
    }
  }
  onInputChange(event: MatSliderChange) {
    this.closeInfoWindow();
    this.pause();
    this.countIndex = event.value;
    const min = Math.trunc(this.countIndex / 60);
    const sec = Math.trunc(this.countIndex % 60);
    const hr = Math.trunc(min / 60);
    this.duration = `${hr} : ${min} : ${sec}`;
    this.pointBasedData = this.filteredMarkers[event.value];
    this.viewport?.scrollToIndex(event.value, 'auto');
    this.markerIconUrl = this.markerIconGen(this.pointBasedData?.course);
    setTimeout(() => {
      this.routetoTable(this.pointBasedData);
    }, this.tableDelay);
  }
  viewDetails() {
    // this.map.setZoom(17);
    const { latitude, longitude, fixtime, speed, address } = this.pointBasedData;
    this.map.panTo({ lat: latitude, lng: longitude });

    let latLng = new google.maps.LatLng(latitude, longitude);
    let marker = new google.maps.Marker({
      position: latLng,
      map: this.map,
      visible: false,
    });

    if (this.infowindow && this.infowindow['anchor']) {
      this.infowindow.close();
    }
    this.infowindow = new google.maps.InfoWindow({
      content: `
          <div class="agm-info-window-content">
            <p style="color: #262626; font-size: 16px; text-decoration: underline;">
              <b>Details</b>
            </p><b>Time</b>
            <p>${this.timeService.formatDate(fixtime)}</p>
            <b>Speed</b>
            <p>${this.misc.speedConverter(speed)} 
            ${this.misc.defaultSettings.distance === 'miles' ? 'mph' : 'kmph'}</p>
            <b>Address</b>
            <p>${address}</p>
            <b>Coordinates</b>
            <p class="d-flex align-items-center">Lat: ${latitude.toFixed(2)}, Long: ${longitude.toFixed(2)}
            <img
            id="copyIcon"
            class="ms-3"
            style="cursor: pointer; width: 18px; padding-left: 5px; opacity: 0.7;"
            src= "assets/iconcopy.svg" />
            </p>
          </div>
            `,
    });
    google.maps.event.addListener(this.infowindow, 'domready', () => {
      const el = document.getElementById('copyIcon');
      el.addEventListener('click', () => this.copyCoord(latitude, longitude));
    });
    this.closeInfoWindow();
    this.infowindow.open(this.map, marker);
  }
  followToggle() {
    this.isFollow = !this.isFollow;
  }
  _openBtmSheet(val) {
    if (val) {
      this.openBottomSheet;
    }
  }
  getDirection(val) {
    this.showDirections = val;
  }
  gotoRoute(route, drawer?: MatSidenav) {
    if (this.mobileDevice) {
      drawer ? drawer.close() : '';
    } else {
      drawer ? drawer.open() : '';
    }
    this.router.navigate([`/${route}`]);
  }
  gotoReport() {
    this.router.navigate(['/report/report-overview']);
  }
  showMenuType(val) {
    this.menuType = val;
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
      .afterDismissed()
      .subscribe((data) => {
        if (data) {
          if (data.event == 'showVehicle') {
            this.isZoomDisturbed = false;
            this.map.setCenter(data.data);
            this.zoom = 18;
            this.closeLivedeviceIsTrue = false;
            this.liveDevice = data;
            this.showFollowButtons = true;
            this.isFollow = true;
          }
        }
      });
  }
  clearDevices() {
    this.liveDevice = null;
    this.backTrackDevice = null;
  }
  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
  }
  mapReady(map) {
    this.map = map;
  }
  renderPane() {
    if (this.mobileDevice) {
      this.myPane = new CupertinoPane(
        // ".mobile-view",
        '.desk-panel',
        {
          fitScreenHeight: true,
          lowerThanBottom: false,
          initialBreak: 'middle',
          buttonDestroy: false,
          cssClass: 'custom-cupertino-class',
          dragBy: ['.pane .custom-draggable-div'],
          freeMode: true,
          showDraggable: false,
          breaks: {
            bottom: { enabled: true, height: 0, bounce: true },
            middle: { enabled: true, height: 420, bounce: true },
          },
          events: {
            onDrag: (e) => {
              this.reCalculateHeight();
            },
          },
        }
      );
      this.myPane.present({ animate: true });
      this.myPane.preventDismiss(true);
    } else {
      this.myPaneDesktop = new CupertinoPane('.desk-panel', {
        fitScreenHeight: true,
        lowerThanBottom: false,
        initialBreak: 'middle',
        buttonDestroy: false,
        cssClass: 'custom-cupertino-class-d',
        freeMode: true,
        showDraggable: false,
        clickBottomOpen: false,
        preventClicks: false,
        breaks: {
          bottom: { enabled: true, height: 0, bounce: true },
          middle: { enabled: true, height: 320, bounce: true },
        },
        events: {
          onDrag: (e) => {
            this.reCalculateHeight();
          },
        },
      });
      this.myPaneDesktop.present({ animate: true });
    }
  }
  getDefaults() {
    this.mapsServices.getUserSettings('general').subscribe((data) => {
      const nData = [data.data];
      this.setGeneralSettings(nData);
      this.getUserType(nData);
    });
    this.icons = this.mapsServices.iconUrl;
    this.mapsServices.showBackTrackBSubject.subscribe((value) => {
      if (!value) {
        this.bckPolyline = [];
        this.filteredMarkers = [];
      }
    });
  }

  getUserType(data) {
    let userId = data[0].userId;
    let movamId = String(data[0].movamId);
    if (userId === movamId) {
      this.isRootUser = true;
    } else {
      this.isRootUser = false;
    }
  }

  goto() {
    this.router.navigate(['/home']);
  }
  dataParser(data) {
    let value = JSON.parse(data);
    return value;
  }
  getData(value, from, to) {
    // GET BACKTRACKING DATA ACCORDING TO VEHICLE AND TIME
    this.clearAllMarkers();
    this.reset();
    this.showSpinner = true;
    let endTime = new Date(moment(to).format('YYYY-MM-DDTHH:mm:ss'));
    let startTime = new Date(moment(from).format('YYYY-MM-DDTHH:mm:ss'));
    endTime.setSeconds(59);
    let __obj = {
      deviceId: value,
      page: 1,
      limit: 20,
      fromDate: startTime.toISOString(),
      toDate: endTime.toISOString(),
      offset: '+0' + this.misc.timezone.offset + ':00',
    };
    this.misc.reuseData_bt.from = from;
    this.misc.reuseData_bt.to = to;
    this.misc.reuseData_bt.page = this.pages;
    this.misc.reuseData_bt.limit = this.limit;
    this.mapsServices
      .backTracking(__obj)
      .pipe(
        catchError((res): ObservableInput<any> => {
          if (res.statusCode == 400) {
            this.matSnackBar.open(res.data, 'Dismiss', {
              duration: 3000,
            });
          }
          this.showSpinner = false;
          return throwError(res);
        })
      )
      .subscribe(async (temp) => {
        this.showSpinner = false;
        this.totalWayPoints = temp.total;
        this.historyData = temp.reportData;
        const values = this.historyData.map((obj) => obj.speed);
        const highestValue = Math.max(...values);
        this.maxSpeed = highestValue;
        this.runGetData(temp.reportData);
        if (this.filteredMarkers.length > 100) {
          this.speedValue = 300;
          this.speedValueText = '3x';
        }
        if (temp.reportData > 10000) {
          this.tableDelay = 2500;
        }

        // this.dataSource = new MatTableDataSource(this.filteredMarkers);
        this.getDirections(temp.reportData);
        this.createPostBody();
        if (this.mobileDevice) {
          this.trackingIsActive = !this.trackingIsActive;
        }
        this.reCalculateHeight();
        if (temp.reportData && temp.reportData.length === 0 && temp.result === 0) {
          this.showSpinner = false;
          this.misc.openSnackBar('NO ROUTES AVAILABLE!', 'CLOSE', 10000, 'error-toast');
          this.historyData = [];
          this.distanceTavelled = 0;
          this.origin = '';
          this.destination = '';
          this.waypoints = [];
          this.misc.emitDirections({ type: 'directions', data: { origin: '', destination: '', waypoints: [] } });
          this.misc.emitEvent({ type: 'bt-device', event: { deviceId: this.currVehlicle } });
        }
        // this.map.setZoom(9);
      });
  }

  onScroll() {
    console.log('scrolled down!!');
  }

  calcDist(data) {
    const __bckPolyline = data;
    let total_distance = [];
    __bckPolyline?.filter((value, i) => {
      if (value.acc_total_distance) {
        total_distance.push(value.acc_total_distance);
      }
    });
    if (total_distance.length == 1) {
      this.distanceTavelled = this.sumTotal(total_distance);
    } else if (total_distance.length > 1) {
      let non_negative_distance = [];
      let negative_distance = [];
      total_distance.map((res) => {
        if (res > 0) {
          non_negative_distance.push(res);
          this.distanceTavelled = this.sumTotal(non_negative_distance);
        } else {
          negative_distance.push(res);
        }
      });
      if (non_negative_distance.length == total_distance.length) {
        this.distanceTavelled = this.sumTotal(non_negative_distance);
      } else if (negative_distance.length == total_distance.length) {
        this.distanceTavelled = this.sumTotal(negative_distance);
      }
    }
  }

  async renderArrayItemsInTable(data) {
    try {
      let startIndex = 0;
      while (startIndex < data.length) {
        const chunkOfArrayItems = await this.pullDataAsync(startIndex, data);
        // update the data source with the new chunk of array items
        this.dataSource.data = [...this.dataSource.data, ...chunkOfArrayItems];
        startIndex += 50;
        // this.waiting = false;
      }
    } catch (error) {}
  }

  runGetData(data) {
    if (data.length) {
      this.renderArrayItemsInTable(data);
      const __bckPolyline = data;
      let _bckPolyline = [];
      _bckPolyline = data;
      _bckPolyline.sort(function (a, b) {
        return a.fixtime.localeCompare(b.fixtime);
      });
      this.calcDist(data);

      let lastData = _bckPolyline[_bckPolyline.length - 1];
      let firstData = _bckPolyline[0];
      this.avgSpeed = this.calAvgSpeed(lastData, firstData, this.misc.distanceConverter(this.distanceTavelled));
      this.bckPolyline = _bckPolyline;
      this.filteredMarkers = data;
      this.markerIconUrl = this.markerIconGen();

      this.duration = `${0} : ${0} : ${0}`;
      this.mobileDevice ? this.myPane.moveToHeight(400) : this.myPaneDesktop.moveToHeight(400);
    }
  }
  markerIconGen(rotation?: any) {
    return {
      path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
      scale: 3,
      strokeColor: '#000000a3',
      strokeWeight: 1.3,
      fillOpacity: 1,
      fillColor: 'blue',
      offset: '10%',
      rotation,
    };
  }
  rowClick(row) {
    this.pause();
    this.pointBasedData = row;
    this.markerIconUrl = this.markerIconGen(this.pointBasedData?.course);
    let index;
    this.filteredMarkers.some((ids, i) => {
      if (ids.id == row.id) {
        index = i;
        this.filteredMarkers[index].clicked = true;
        this.countIndex = index;
        this.player_progress = index;
      } else {
        this.filteredMarkers[i].clicked = false;
        return false;
      }
    });
    this.viewDetails();
  }
  routetoTable(data, isPaused?: boolean) {
    let id: string;
    let index = 0;
    if (isPaused) {
      this.pause();
    }

    this.filteredMarkers.some((ids, i) => {
      if (ids.id == data.id) {
        index = i;
      } else {
        this.filteredMarkers[i].clicked = false;
        return false;
      }
    });

    if (this.filteredMarkers.length) {
      this.filteredMarkers[index].clicked = true;
    }

    setTimeout(() => {
      this.reCalculateHeight();
    }, 500);
    id = index.toString() + index.toString() + (data?.deviceid ? data?.deviceid : '');
    if (id == '00') {
      return;
    } else {
      setTimeout(() => {
        this.elementRef.nativeElement.ownerDocument
          .getElementById(id)
          .scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 500);
    }

    // this.mobileDevice ? this.myPane.moveToHeight(500) : this.myPaneDesktop.moveToHeight(460);
  }
  downloadBtData() {
    this.exportToExcel();
  }
  async exportToExcel() {
    const selectedData = {
      data: this.currVehlicle,
      from: this.from,
      to: this.to,
      maxSpeed: this.maxSpeed ? this.misc.speedConverter(this.maxSpeed) : 0,
      totalDistance: this.distanceTavelled,
      driverObj: this.driverObject,
      avgSpeed: this.avgSpeed,
    };
    const edata: any = [];
    const _rawData: any = [];
    const fileName: string = `Backtracking - ${this._currDate().date}- ${this._currDate().time}`;
    const udt: any = {
      data: [],
    };
    this.filteredMarkers.forEach((data, id) => {
      udt.data.push({
        'S/N': id + 1,
        'Device Date and Time': this.timezonePipe.transform(data.fixtime),
        Address: `${data.address} - ${data.latitude} - ${data.longitude} `,
        'Speed (Kmph)': `${this.misc.speedConverter(data.speed)}`,
        Ignition: `${JSON.parse(data.attributes).ignition ? 'ON' : 'OFF'}`,
        Motion: `${JSON.parse(data.attributes).motion ? 'ON' : 'OFF'}`,
        Coordinates: data.latitude + ', ' + data.longitude,
      });
    });

    edata.push(udt);
    edata[0].data.forEach((row: any) => {
      _rawData.push(Object.values(row));
    });

    let reportData = {
      title: 'Backtracking',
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
            columWidth: 40,
          },
          {
            columnNumber: 3,
            columWidth: 58,
          },
          {
            columnNumber: 4,
            columWidth: 40,
          },
          {
            columnNumber: 7,
            columWidth: 40,
          },
        ],
      },
      3,
      null,
      null,
      null,
      true,
      selectedData
    );
  }
  copyCoord(val1, val2) {
    let values = val1 + ', ' + val2;
    copy(values);
    this.matSnackBar.open('Coordinates Copied to Clipboard', 'OK', {
      duration: 1500,
    });
  }
  disableClickHandler(val) {
    if (val) {
      this.isFocused = false;
    } else {
      this.isFocused = true;
    }
  }
  resetReportState() {
    this.trackingIsActive = !this.trackingIsActive;
    this.clearAllMarkers();
  }
  async getDirections(data) {
    // PATH CALCULATION AND MANIPULATION
    data = await this.eleminateNonCoord(data);
    if (data.length > 2) {
      let startPoint: any = { lat: data[data.length - 1].latitude, lng: data[data.length - 1].longitude };
      let endPoint: any = { lat: data[0].latitude, lng: data[0].longitude };
      let waypoints: any = await this.getWayPoints(data);
      this.origin = startPoint;
      this.destination = endPoint;
      this.waypoints = waypoints;
      this.coordDet = data;
      this.misc.emitDirections({
        type: 'directions',
        data: { origin: startPoint, destination: endPoint, waypoints: waypoints },
      });
      this.misc.emitEvent({ type: 'bt-device', event: { deviceId: this.currVehlicle } });
    } else {
      this.misc.openSnackBar('NO ROUTES AVAILABLE!', 'CLOSE', 10000, 'error-toast');
      this.showSpinner = false;
      this.historyData = [];
      this.distanceTavelled = 0;
      this.origin = '';
      this.destination = '';
      this.waypoints = [];
      if (this.coordDet) {
        this.mapsServices.btDataBSubject.next(this.coordDet);
      }
      this.showDirections = true;
      this.misc.emitDirections({ type: 'directions', data: { origin: '', destination: '', waypoints: [] } });
      this.misc.emitEvent({ type: 'bt-device', event: { deviceId: this.currVehlicle } });
    }
  }
  setReuseData() {
    // REUSE THE DATA - USEFULL FOR MOBILE DEVICE - MATBOTTOMSHEET LOSES DATA ON CLOSE
    if (this.misc.reuseData_bt.vehicle) {
      if (this.misc.reuseData_bt.selectedVeh?.device) {
        this.getVehlicles();
        return;
      }
      this.allVehlicles = this.misc.reuseData_bt.allVehicles;
      this.vehicleName = this.misc.reuseData_bt.vehicleNo;
    } else {
      this.getVehlicles();
    }
  }
  async verhicleInitialization() {
    let devices = localStorage.getItem('mov_vehicleDetails');
    let _settings: any = JSON.parse(localStorage.getItem('gen-settings'));

    this.allVeh = await this.deviceWithVehicle(JSON.parse(devices));
    this.allVeh.sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
    this.misc.timezone = _settings.timezone;
    this.misc.defaultSettings = {};
    this.misc.defaultSettings.distance = _settings.distance;
    this.setDateTime();
  }
  getRouteChangeSelectedVehicle() {
    this.selectedVehicle = history.state.data;
    let _deviceData = history.state.data;
    if (_deviceData) {
      this.deviceId = _deviceData?.device?.deviceId ? _deviceData?.device?.deviceId : null;
      this.currVehlicle = _deviceData ? _deviceData?.device : this.misc.reuseData_bt.vehicle;
      this.currVehlicle.attributes.totalDistance = this.currVehlicle.attributes.totalDistance
        ? this.calculateDistance(this.currVehlicle.attributes.totalDistance)
        : 0;
      this.currVehlicle.speed = this.currVehlicle.speed ? this.speedUnit(this.currVehlicle.speed) : 0;
      this.vehicleName = _deviceData ? _deviceData?.vehicleNo : this.misc.reuseData_bt.vehicleNo;
      this.driverObject = _deviceData ? _deviceData?.driver : this.misc.reuseData_bt.driver;
      _deviceData ? (this.misc.reuseData_bt.vehicleNo = _deviceData?.vehicleNo) : '';
      _deviceData ? (this.misc.reuseData_bt.driver = _deviceData?.driver) : '';
      this.misc.reuseData_bt.vehicle = _deviceData ? _deviceData?.device : this.misc.reuseData_bt.vehicle;
    }
  }
  async getVehlicles() {
    // GET VEHICLES
    let isShipment: any = localStorage.getItem('mov_track_shipment');
    if (isShipment) {
      if (this.misc.reuseData_bt.allVehicles?.length) {
        this.allVehlicles = this.misc.reuseData_bt.allVehicles;
        if (this.misc.reuseData_bt.selectedVeh?.device) {
          let index = this.allVehlicles.findIndex(
            (b: any) => this.misc.reuseData_bt.selectedVeh.device.deviceId == b.device.deviceId
          );
          this.selectedVehicle = this.allVehlicles[index];
          // this.changeVehilce(this.selectedVehicle);
        }
        return;
      }
      this.mapsServices.getVehicles(true).subscribe(async (data) => {
        if (data && data.response.data && data.response.data.data) {
          let allVeh: any = await this.deviceWithVehicle(data.response.data.data);
          this.allVehlicles = allVeh;
          this.misc.reuseData_bt.allVehicles = this.allVehlicles;
        } else {
          this.allVehlicles = [];
          this.misc.reuseData_bt.allVehicles = this.allVehlicles;
        }
      });
    } else {
      let allVeh: any = await this.deviceWithVehicle(JSON.parse(localStorage.getItem('mov_vehicleDetails')));
      this.allVehlicles = allVeh;
      this.misc.reuseData_bt.allVehicles = this.allVehlicles;
    }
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
  handleVehicleSelect(event: any) {
    this.pages = 0;
    this.limit = 100;
    this.deviceId = event ? event.value.device.deviceId : this.misc.reuseData_bt.vehicle.deviceId;
    this.currVehlicle = event ? event.value.device : this.misc.reuseData_bt.vehicle;
    this.currVehlicle.attributes.totalDistance = this.currVehlicle.attributes.totalDistance
      ? this.calculateDistance(this.currVehlicle.attributes.totalDistance)
      : 0;
    this.currVehlicle.speed = this.currVehlicle.speed ? this.speedUnit(this.currVehlicle.speed) : 0;
    this.vehicleName = event ? event.value.vehicleNo : this.misc.reuseData_bt.vehicleNo;
    this.driverObject = event ? event.value.driver : this.misc.reuseData_bt.driver;
    event ? (this.misc.reuseData_bt.vehicleNo = event.value.vehicleNo) : '';
    event ? (this.misc.reuseData_bt.driver = event.value.driver) : '';
    // this.getData(this.deviceId, this.from, this.to);
    this.misc.reuseData_bt.vehicle = event ? event.value.device : this.misc.reuseData_bt.vehicle;
  }
  displayBData(event: any) {
    this.origin = event.origin;
    this.destination = event.destination;
    this.waypoints = event.waypoints;
    if (event.coordDet) {
      this.mapsServices.btDataBSubject.next(event.coordDet);
    }
    this.showDirections = true;
  }
  changeCustomDate(event) {
    // CUSTOM DATE CHANGE EVENT
    let type = event.value.toLowerCase();
    let date: any = new Date();
    date = new Date().setHours(0);
    date = new Date().setMinutes(0);
    if (type === 'today') {
      this.from = moment()
        .tz(this.misc.timezone.utc[0])
        .set({ hour: 0, minutes: 0, seconds: 0, millisecond: 10 })
        .format();
      this.to = moment().tz(this.misc.timezone.utc[0]).format();
      this.toDateFilter = moment().format('yyyy-MM-DD');
      this.fromDateFilter = moment().format('yyyy-MM-DD');
      this.fromTime = '00:00';
      this.toTime = '23:59';
    } else if (type === 'yesterday') {
      let today = moment().tz(this.misc.timezone.utc[0]).date();
      this.from = moment()
        .tz(this.misc.timezone.utc[0])
        .date(today - 1)
        .set({ hour: 0, minutes: 0, seconds: 0, millisecond: 10 })
        .format();
      this.to = moment()
        .tz(this.misc.timezone.utc[0])
        .date(today - 1)
        .set({ hour: 23, minutes: 59, seconds: 59, millisecond: 0 })
        .format();
      this.toDateFilter = moment()
        .tz(this.misc.timezone.utc[0])
        .date(today - 1)
        .format('yyyy-MM-DD');
      this.fromDateFilter = moment()
        .tz(this.misc.timezone.utc[0])
        .date(today - 1)
        .format('yyyy-MM-DD');
      this.fromTime = '00:00';
      this.toTime = '23:59';
    } else if (type.includes('this')) {
      if (type.includes('week')) {
        let d = this.misc.getWeek('this', date);
        this.from = moment(d.from).format();
        this.to = moment(d.to).format();
        this.toDateFilter = moment(d.to).format('yyyy-MM-DD');
        this.fromDateFilter = moment(d.from).format('yyyy-MM-DD');
        this.toTime = moment(d.to).format('HH:mm');
        this.fromTime = moment(d.from).format('HH:mm');
      } else {
        let d = this.misc.getMonth('this', date);
        this.from = moment(d.from).format();
        this.to = moment(d.to).format();
        this.toDateFilter = moment(d.to).format('yyyy-MM-DD');
        this.fromDateFilter = moment(d.from).format('yyyy-MM-DD');
        this.toTime = moment(d.to).format('HH:mm');
        this.fromTime = moment(d.from).format('HH:mm');
      }
    } else if (type.includes('last')) {
      if (type.includes('week')) {
        let d = this.misc.getWeek('last', date);
        this.from = moment(d.from).format();
        this.to = moment(d.to).format();
        this.toDateFilter = moment(d.to).format('yyyy-MM-DD');
        this.fromDateFilter = moment(d.from).format('yyyy-MM-DD');
        this.toTime = moment(d.to).format('HH:mm');
        this.fromTime = moment(d.from).format('HH:mm');
      } else {
        let d = this.misc.getMonth('last', date);
        this.from = moment(d.from).format();
        this.to = moment(d.to).format();
        this.toDateFilter = moment(d.to).format('yyyy-MM-DD');
        this.fromDateFilter = moment(d.from).format('yyyy-MM-DD');
        this.toTime = moment(d.to).format('HH:mm');
        this.fromTime = moment(d.from).format('HH:mm');
      }
    }
  }
  notificationCount(data) {
    this.notifyCount = data;
  }
  eleminateNonCoord(data) {
    let returner: any = [];
    return new Promise((resolve) => {
      for (let i = 0; i < data.length; i++) {
        if (data[i].longitude && data[i].latitude) {
          returner.push(data[i]);
        } else {
          return;
        }
        if (i === data.length - 1) {
          resolve(returner);
        }
      }
    });
  }
  createPostBody() {
    // CREATE A POST BODY FOR DOWNLOADING  BT RECORD FILES
    let postBody: any = {
      deviceId: this.deviceId,
      fromDate: this.from,
      limit: this.historyData.length,
      toDate: this.to,
    };
    this.misc.emitEvent({ event: postBody, type: 'bt-download-postBody' });
  }
  calcDistance(data, destination, origin) {
    // CALCULATE DISTANCE
    let distance = 0;
    if (data.length) {
      distance = destination - origin;
      return distance;
    } else {
      return 0;
    }
  }
  calAvgSpeed(lstData: any, fstData: any, totalDist) {
    let firstData: any;
    let lastData: any;
    if (fstData.attributes.hours) {
      firstData = fstData.attributes.hours;
    } else {
      firstData = new Date(this.timezonePipe.transform(fstData.fixtime)).getTime();
    }
    if (lstData.attributes.hours) {
      lastData = lstData.attributes.hours;
    } else {
      lastData = new Date(this.timezonePipe.transform(lstData.fixtime)).getTime();
    }
    const diffTime = lastData - firstData;
    let diffInHours = diffTime / (1000 * 60 * 60);
    let res: any = totalDist / diffInHours;
    return res;
  }
  getWayPoints(data) {
    let returner: any = [];
    return new Promise((resolve) => {
      this.misc.directionDetails = [];
      let jumpIndex = data.length >= 25 ? Math.floor(data.length / 25) : 0;
      for (let i = 0; i < data.length; i++) {
        if (data[i] && data[i].latitude && data[i].longitude) {
          let details = {
            speed: data[i].speed,
            time: data[i].updatedAt,
            lat: data[i].latitude,
            lng: data[i].longitude,
          };
          this.misc.directionDetails.push(details);
          let waypoint = { location: { lat: data[i].latitude, lng: data[i].longitude } };
          returner.push(waypoint);
          i = i + jumpIndex;
        }
        if ((jumpIndex > 0 && i + jumpIndex >= data.length) || (jumpIndex === 0 && i === data.length - 1)) {
          resolve(returner);
          break;
        }
      }
    });
  }
  showHistory() {
    // CLOSES THE BOTTOMSHEET AND FOCUSES ON THE BACK TRACKING DEVICE -- ONLY FOR MOBILE DEVICE
    if (this.misc.isMobile) {
      if (this.selectedVehicle) {
        this.misc.selectedBackTracking = {
          to: this.to,
          toTime: this.toTime,
          fromTime: this.fromTime,
          from: this.from,
          distance: this.distanceTavelled,
          speed: this.avgSpeed,
        };
        this.misc.emitEvent({ event: this.selectedVehicle, type: 'back-tracking' });
      } else {
        this.misc.openSnackBar('Please select a vehicle', 'OK', 3000);
      }
    }
  }
  setDateTime() {
    this.to = moment.tz(this.misc.timezone ? this.misc.timezone.utc[0] : new Date());
    this.toDateFilter = this.to;
    this.toTime = this.timezonePipe.transform(this.to, 'HH:mm');
    this.from = moment(
      new Date(this.to).getTime() -
        (parseInt(this.toTime.split(':')[0]) + 24) * 60 * 60 * 1000 -
        parseInt(this.toTime.split(':')[1]) * 60 * 1000
    );
    this.fromDateFilter = this.from;
    this.fromTime = this.timezonePipe.transform(this.from, 'HH:mm');
  }
  directionResponseEv(ev) {
    if (ev === 'ZERO_RESULTS') {
      this.misc.openSnackBar('Direction Error: ' + ev, '', 1000);
    }
  }
  reCalculateHeight() {
    let offsetTopDesktop = this.elementRef.nativeElement.ownerDocument
      .querySelector('.desktop-pane')
      .getBoundingClientRect().top;

    let offsetHeightDesktop = this.elementRef.nativeElement.ownerDocument.querySelector('.desktop-pane').offsetHeight;
    this.dynamicHeight = offsetHeightDesktop - offsetTopDesktop + 69;
  }
  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }
  calculateDistance(distance) {
    if (this.settingsUnit?.distance === 'km') {
      return Math.floor(distance / 1000) + ' KM';
    } else if (this.settingsUnit?.distance === 'miles') {
      return Math.floor(distance * (0.621371 / 1000)) + ' Miles';
    }
  }
  speedUnit(speed) {
    return (speed * 1.852).toFixed(3);
  }
  timeChange(event, type) {
    let time = event.target.value;
    let isValid = time.match(timerRegex);
    let hm = time.split(':');
    this.selectedCustomDate = '';
    if (isValid) {
      this[type] = moment
        .tz(this[type], this.misc.timezone.utc[0])
        .set({ hour: hm[0], minutes: hm[1], seconds: 0, millisecond: 0 })
        .format();
    } else {
      this.misc.openSnackBar('Please check ' + type + ' time', 'OK', 3000);
    }
  }
  dateChange(event, type) {
    if (event) {
      this[type + 'DateFilter'] = event;
      this.selectedCustomDate = '';
      // this[type + 'Time'] = this[type + 'Time'] ? this[type + 'Time'] : type === 'from' ? '00:00' : '23:59'
      this[type] = moment.tz(event + ' ' + this[type + 'Time'], this.misc.timezone.utc[0]).format();
    }
  }

  clearAllMarkers() {
    this.vehicleData = [];
    this.historyData = [];
    this.filteredMarkers = [];
    this.bckPolyline = [];

    if (this.markers.length) {
      for (let i = 0; i < this.markers.length; i++) {
        this.markers[i].setMap(null);
      }
    }
  }
  formatDateTime(time, dateOnly) {
    return dateOnly ? moment(time).format('YYYY-MM-DD') : moment(time).format('YYYY-MM-DD HH:mm:ss');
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
    this.misc.defaultSettings = this.settingsUnit;
    this.misc.defaultSettings.zoom = this.zoom;
  }
  concatColumnString(colString: string) {
    let strtext = colString;
    const myArray = strtext.split(' ');
    return myArray.join('');
  }
}
