import {
  compareObjects,
  fetchConsecutiveItems,
  findMinMax,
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
  AfterViewInit,
  HostListener,
  QueryList,
  AfterViewChecked,
  Renderer2,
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
import { Observable, ObservableInput, Subscription, throwError } from 'rxjs';
import { TimeService } from '../../time.service';
import * as copy from 'copy-to-clipboard';
import { MatSidenav } from '@angular/material/sidenav';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { ExportExcelService } from 'src/app/shared/export-excel.service';
var moment = require('moment-timezone');
declare const google: any;
const timerRegex = /^([0-1]?\d|2[0-3])(?::([0-5]?\d))?(?::([0-5]?\d))?$/g;
import { MarkerService } from 'src/app/shared/marker.service';
import * as L from 'leaflet';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { COMMA, ENTER, SPACE } from '@angular/cdk/keycodes';
import { MatChipInputEvent } from '@angular/material/chips';
import { ReportService } from 'src/app/pages/reports/services/report.service';

@Component({
  selector: 'app-historical-backtrack',
  templateUrl: './historical-backtrack.component.html',
  styleUrls: ['./historical-backtrack.component.scss'],
})
export class HistoricalBacktrackComponent implements OnInit, AfterViewInit, AfterViewChecked {
  @ViewChild('repTableRef') repTableRef: ElementRef<HTMLTableElement>;
  @ViewChildren('markerIcon') markerIcons: QueryList<any>;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild('closeBtn') closeBtn: any;
  @Input() deviceId: any;
  @Input() fromDate: any;
  @Input() toDate: any;
  @ViewChild('select', { static: true }) selected: any;
  @ViewChild('actionBtn', { static: true }) actionBtn: ElementRef;
  @ViewChild('dismiss', { static: true }) dismissBtn: ElementRef;
  @ViewChild('warehouseModal') warehouseModal: ElementRef;
  @ViewChild('closeInfoModal') closeInfoModal: ElementRef;
  readonly separatorKeysCodes = [ENTER, COMMA, SPACE] as const;
  leafletMap: any;
  allVeh: any;
  mobileDevice: boolean;
  selectedVehicle: any;
  allVehlicles: any = [];
  fromTime: any;
  fromDateFilter: any = '';
  selectedCustomDate: any;
  selectedMarkerOption: string = 'All markers';
  isMarkerSelected: boolean = false;
  currVehlicle: any;
  showSpinner: boolean = false;
  vehicleName: any;
  dynamicHeight: number;
  vehicleItems: any;
  showDirections: any = false;
  exporting: boolean;
  coordDet: any;
  filteredMarkers: any[];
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
  markersOption: any = ['All markers', 'Filtered markers', 'No markers'];
  compareFunc = compareObjects;
  _truncateString = truncateString;
  _currDate = getCurrentDate;
  pullDataAsync = getChunkOfArrayItems;
  getMinMax = findMinMax;
  sumTotal = sumTotal;
  _filteredData: Subscription;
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
  maxSpeed: any;
  screen: any = '';
  showLiveDataOriginal: any;
  menuType: any;
  allVehicles: any;
  isFollow: boolean;
  selectedRow: number = -1;
  snapValue: boolean = false;
  toggleMapFull: boolean = false;
  currentZoom: number;
  comfirm: any;
  dataValue: any;
  waiting: boolean = false;
  _invalidDate: boolean = false;
  _maxLimit: boolean = false;
  isChecked: boolean = false;
  isRootUser: boolean = false;
  tableClicked: boolean = false;
  _diffDays: number;
  mapType!: string;
  tableIndex: number = 0;
  devices: any[] = [];
  reportForm: FormGroup;
  emails: string[] = [];

  constructor(
    private timezonePipe: TimezonePipe,
    public matSnackBar: MatSnackBar,
    private mapsServices: MapsServices,
    public misc: MiscellaneousService,
    public router: Router,
    public bottomSheet: MatBottomSheet,
    private exportExcelService: ExportExcelService,
    private markerService: MarkerService,
    private fb: FormBuilder,
    private renderer: Renderer2,
    private reportService: ReportService,
  ) {
    this.getRouteChangeSelectedVehicle();
    this.mapsServices.showBackTrackBSubject.next(false);
    this.getDefaults();

    this.reportForm = this.fb.group({
      reportName: ['', Validators.required],
      recipientEmails: [[], Validators.required],
    });
  }

  ngOnInit(): void {
    this.responsiveDesign();
    this.isLoading = true;
    this.verhicleInitialization();
    this.onKeyUp();
    this.initializeDevices();
    this.defaultReportName();
  }
  private animationFrameRequestId: number;
  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.initMap();
  }
  ngAfterViewChecked() {}
  ngOnDestroy(): void {}
  private initMap(): void {
    this.markerService.setMapLayer();
    this.leafletMap = L.map('map', {
      attributionControl: false,
      layers: [this.setMapType()],
      center: [9.08, 8.67], // set the center of the map
      zoom: 14,
      // maxZoom: 30,
    });
    this.currentZoom = this.leafletMap.getZoom();
    this.markerService.setLayerGroup(this.leafletMap);
    this.leafletMap.setZoom();

    let baseMaps = {
      'Mapbox Layer': this.markerService.mapboxLayer,
      'Google Maps Layer': this.markerService.googleStreets,
      'Open Street Map Layer': this.markerService.osmLayer,
    };
    L.control
      .layers(baseMaps, null, {
        position: 'topleft',
        hideSingleBase: true,
      })
      .addTo(this.leafletMap);
    this.leafletMap.on('baselayerchange', (eventLayer) => {
      localStorage.setItem('last_map_type', eventLayer.name);
    });
  }

  setMapType() {
    this.mapType = localStorage.getItem('last_map_type');
    if (this.mapType) {
      if (this.mapType.includes('Mapbox')) {
        return this.markerService.mapboxLayer;
      } else if (this.mapType.includes('Google')) {
        return this.markerService.googleStreets;
      } else if (this.mapType.includes('Open')) {
        return this.markerService.osmLayer;
      } else {
        return this.markerService.googleStreets;
      }
    } else {
      return this.markerService.googleStreets;
    }
  }
  addSnap() {
    this.snapValue = !this.snapValue;
  }
  toggleMapFullScreen() {
    if (!this.toggleMapFull) {
      setTimeout(() => {
        this.leafletMap.invalidateSize();
      }, 300);
    }
    this.toggleMapFull = !this.toggleMapFull;
  }

  onKeyUp() {
    window.addEventListener('keydown', (event: KeyboardEvent) => {
      if (event.code === 'ArrowUp' && this.selectedRow > 0) {
        this.selectedRow--;
        this.markerService.viewMarker(this.selectedRow);
        if (this.filteredMarkers.length) {
          this.panToMarker(this.filteredMarkers[this.selectedRow]);
          this.animatePanToMarker(this.filteredMarkers[this.selectedRow]);
        }
      } else if (event.code === 'ArrowDown' && this.selectedRow < this.filteredMarkers.length - 1) {
        this.selectedRow++;
        this.markerService.viewMarker(this.selectedRow);
        if (this.filteredMarkers.length) {
          this.panToMarker(this.filteredMarkers[this.selectedRow]);
          this.animatePanToMarker(this.filteredMarkers[this.selectedRow]);
        }
      }
      setTimeout(() => {
        if (this.filteredMarkers.length) {
          const selectedId =
            this.selectedRow.toString() +
            this.selectedRow.toString() +
            this.filteredMarkers[this.selectedRow]?.deviceid;
          document.getElementById(selectedId).scrollIntoView({ behavior: 'auto', block: 'center' });
        }
      }, 5);
    });

    window.addEventListener('keyup', (event: KeyboardEvent) => {
      cancelAnimationFrame(this.animationFrameRequestId);
    });
  }
  private panToMarker(marker: any) {
    let lat = parseFloat(marker.latitude);
    let lng = parseFloat(marker.longitude);
    let latlng = L.latLng(lat, lng);
    this.markerService.map.panTo(latlng);
  }
  private animatePanToMarker(marker: any) {
    let lat = parseFloat(marker.latitude);
    let lng = parseFloat(marker.longitude);
    let latlng = L.latLng(lat, lng);

    let start = performance.now();
    let duration = 1000;
    let startLatLng = this.markerService.map.getCenter();
    let startZoom = this.markerService.map.getZoom();

    let animate = (timestamp: any) => {
      let progress = timestamp - start;
      let ratio = progress / duration;

      if (ratio < 1) {
        let destLatLng = L.latLng(latlng.lat, latlng.lng);
        let currentLatLng = L.latLng(
          startLatLng.lat + (destLatLng.lat - startLatLng.lat) * ratio,
          startLatLng.lng + (destLatLng.lng - startLatLng.lng) * ratio
        );
        let destZoom = 16;
        let currentZoom = startZoom + (destZoom - startZoom) * ratio;

        this.markerService.map.setView(currentLatLng, currentZoom, { animate: false });

        this.animationFrameRequestId = requestAnimationFrame(animate);
      } else {
        this.markerService.map.setView(latlng, 16, { animate: false });
      }
    };
  }

  defaultReportName() {
    this.reportForm.patchValue({
      reportName: 'Backtracking Report'
    });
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
  gotoReport(type) {
    this.router.navigate(['/report'], {
      state: { data: { type, vehicles: this.showLiveDataOriginal } },
      queryParams: { type },
    });
  }
  showMenuType(val) {
    this.menuType = val;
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
        this.filteredMarkers = [];
      }
    });
  }
  goto() {
    this.router.navigate(['/home']);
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

  showModal(type?: string) {
    if (type === 'close-info') {
      this.renderer.addClass(this.closeInfoModal.nativeElement, 'show');
      this.renderer.setStyle(this.closeInfoModal.nativeElement, 'display', 'block');
      this.renderer.setStyle(this.closeInfoModal.nativeElement, 'opacity', '1');
    } else {
      this.renderer.addClass(this.warehouseModal.nativeElement, 'show');
      this.renderer.setStyle(this.warehouseModal.nativeElement, 'display', 'block');
      this.renderer.setStyle(this.warehouseModal.nativeElement, 'opacity', '1');
      this.closeBtn._elementRef.nativeElement.click();
    }
  }

  hideModal(type?: string) {
    if (type === 'close-info') {
      this.renderer.removeClass(this.closeInfoModal.nativeElement, 'show');
      this.renderer.setStyle(this.closeInfoModal.nativeElement, 'display', 'none');
      this.renderer.setStyle(this.closeInfoModal.nativeElement, 'opacity', '0');
    } else {
      this.renderer.removeClass(this.warehouseModal.nativeElement, 'show');
      this.renderer.setStyle(this.warehouseModal.nativeElement, 'display', 'none');
      this.renderer.setStyle(this.warehouseModal.nativeElement, 'opacity', '0');
    }
  }

  getData(value, from, to) {
    // GET BACKTRACKING DATA ACCORDING TO VEHICLE AND TIME
    this.clearAllMarkers();
    this.toggleMapFull = false;
    this.distanceTavelled = 0;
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
    this.misc.reuseData_bt.page = 1;
    this.misc.reuseData_bt.limit = 20;
    this.mapsServices
      .backTracking(__obj)
      .pipe(
        catchError((res): ObservableInput<any> => {
          if (res.statusCode == 400) {
            this.matSnackBar.open(res.data, 'Dismiss', {
              duration: 1500,
            });
          }
          this.showSpinner = false;
          return throwError(res);
        })
      )
      .subscribe(async (temp) => {
        if (this.mobileDevice) {
          this.snapValue = true;
        }

        this.dataValue = temp.reportData;
        if (temp.reportData.length > 2500 && this.selectedMarkerOption == 'All markers') {
          this.actionBtn.nativeElement.click();
        } else {
          this.handlconfirm(true);
        }
      });
  }

  _requestWarehouseReport(value, from , to) {
    this.clearAllMarkers();
    this.distanceTavelled = 0;
    this.showSpinner = true;
    this.waiting = true;
    this.exporting = true;
    let vehicleArray = [];
    let endTime = new Date(moment(to).format('YYYY-MM-DD HH:mm:ss'));
    let startTime = new Date(moment(from).format('YYYY-MM-DD HH:mm:ss'));
    endTime.setSeconds(59);
    let __obj = {
      reportName: this.reportForm.controls['reportName'].value,
      reportType: 'back tracking',
      recipientEmails: this.emails,
      deviceIds: vehicleArray.concat(value),
      from: moment(from).format('YYYY-MM-DD'),
      to: moment(to).format('YYYY-MM-DD'),
      offset: '+0' + this.misc.timezone.offset + ':00',
      attributes: null
    };
    this.misc.reuseData_bt.from = from;
    this.misc.reuseData_bt.to = to;

    this.reportService.createReportRequest(__obj).subscribe(
      (resp: any) => {
        this.showSpinner = false;
        this.exporting = false;
        this.waiting = false;
        this.hideModal();
        this.matSnackBar.open(resp.message, 'OK', {
          duration: 3000,
          verticalPosition: 'top',
        });
        this.showModal('close-info');
      },
      (err) => {
        if (err.message == 'startDate or endDate exceeds Available max data date') {
          this.matSnackBar.open(
            "The end date should not exceed yesterday's date when performing a mass download of report",
            'Dismiss',
            {
              duration: 4000,
            }
          );
        } else {
          this.matSnackBar.open(err.message, 'Dismiss', {
            duration: 2500,
          });
        }
        this.showSpinner = false;
        this.exporting = false;
        this.waiting = false;
      },
      () => {
        this.reportForm.reset();
        this.emails = [];
      }
    );
  }

  getBacktrackBoldBI(value, from, to) {
    // GET BACKTRACKING DATA ACCORDING TO VEHICLE AND TIME
    this.clearAllMarkers();
    this.distanceTavelled = 0;
    this.showSpinner = true;
    this.waiting = true;
    this.exporting = true;
    let vehicleArray = [];
    let endTime = new Date(moment(to).format('YYYY-MM-DD HH:mm:ss'));
    let startTime = new Date(moment(from).format('YYYY-MM-DD HH:mm:ss'));
    endTime.setSeconds(59);
    let __obj = {
      vehicleIds: vehicleArray.concat(String(value)),
      startDate: moment(from).format('YYYY-MM-DD HH:mm:ss'),
      endDate: moment(to).format('YYYY-MM-DD HH:mm:ss'),
      offset: '+0' + this.misc.timezone.offset + ':00',
    };
    this.misc.reuseData_bt.from = from;
    this.misc.reuseData_bt.to = to;

    this.mapsServices.backTrackingBoldBI(__obj).subscribe(
      (resp: any) => {
        this.showSpinner = false;
        this.exporting = false;
        const { data } = resp;
        var temp = 'data:application/vnd.ms-excel;base64,' + encodeURIComponent(data.reportData);
        var download = document.createElement('a');
        download.href = temp;
        download.download = `${`Backtracking Report`} - ${new Date().toISOString()}.xlsx`;
        document.body.appendChild(download);
        download.click();
        document.body.removeChild(download);
        this.waiting = false;
        this.closeBtn._elementRef.nativeElement.click();
      },
      (err) => {
        if (err.message == 'startDate or endDate exceeds Available max data date') {
          this.matSnackBar.open(
            "The end date should not exceed yesterday's date when performing a mass download of report",
            'Dismiss',
            {
              duration: 4000,
            }
          );
        } else {
          this.matSnackBar.open(err.message, 'Dismiss', {
            duration: 2500,
          });
        }
        this.showSpinner = false;
        this.exporting = false;
        this.waiting = false;
      }
    );
  }

  trackByItemId(index: number, item: any): number {
    return item.id;
  }

  handlconfirm(value: boolean) {
    this.comfirm = value;
    this.waiting = true;

    if (this.comfirm == true) {
      this.waiting = false;
      this.showSpinner = false;
      this.totalWayPoints = this.dataValue.total;
      this.historyData = this.dataValue;
      this.markerService.setLayerGroup(this.leafletMap);

      if (this.dataValue.length) {
        const values = this.dataValue.map((obj) => obj.speed);
        const highestValue = Math.max(...values);
        this.maxSpeed = highestValue;

        if (this.dataValue.length < 550) {
          let lat = parseFloat(this.dataValue[0].latitude);
          let lng = parseFloat(this.dataValue[0].longitude);
          let latlng = L.latLng(lat, lng);
          this.leafletMap.setView(latlng, 9);
        } else {
          let lat = parseFloat(this.dataValue[(this.dataValue.length / 2).toFixed(0)].latitude);
          let lng = parseFloat(this.dataValue[(this.dataValue.length / 2).toFixed(0)].longitude);
          let latlng = L.latLng(lat, lng);
          this.leafletMap.setView(latlng, 7);
        }

        this.runGetData(this.dataValue);
      }
      this.getDirections(this.dataValue);
      if (this.dataValue && this.dataValue.length === 0) {
        this.showSpinner = false;
        this.matSnackBar.open('No Routes Available For The Selected Vehicle!', 'Dismiss', {
          duration: 2000,
        });
        this.historyData = [];
        this.distanceTavelled = 0;
        this.origin = '';
        this.destination = '';
        this.waypoints = [];
        this.misc.emitDirections({ type: 'directions', data: { origin: '', destination: '', waypoints: [] } });
        this.misc.emitEvent({ type: 'bt-device', event: { deviceId: this.currVehlicle } });
      }
    } else {
      this.showSpinner = false;
      this.waiting = false;
      this.clearAllMarkers();
    }
  }

  closeModal() {
    this.showSpinner = false;
    this.waiting = false;
  }

  dataParser(data) {
    let value = JSON.parse(data);
    return value;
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

  runGetData(data) {
    if (data.length) {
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
      // const [minVal, maxVal] = findMinMax(_bckPolyline);
      // this.distanceTavelled = this.calcDistance(_bckPolyline, maxVal, minVal);

      if (this.selectedMarkerOption == 'Filtered markers') {
        this.runFilteredMarkers(data);
        this.renderPolyline(this.filteredMarkers);
        new MatTableDataSource(this.filteredMarkers);
        this.renderArrayItemsInTable(this.filteredMarkers);
        this.markerService.createMarkers(this.leafletMap, this.filteredMarkers);
        this.isMarkerSelected = true;
      } else if (this.selectedMarkerOption == 'All markers') {
        this.filteredMarkers = _bckPolyline;
        this.renderPolyline(this.filteredMarkers);
        new MatTableDataSource(this.filteredMarkers);
        this.renderArrayItemsInTable(this.filteredMarkers);
        this.markerService.createMarkers(this.leafletMap, this.filteredMarkers);
        this.isMarkerSelected = true;
      } else {
        this.isMarkerSelected = false;
        this.filteredMarkers = _bckPolyline;
        this.renderPolyline(this.filteredMarkers);
      }
      this.closeBtn._elementRef.nativeElement.click();
    }
  }
  runFilteredMarkers(data) {
    let _bckPolyline = [];
    _bckPolyline = data;
    _bckPolyline.sort(function (a, b) {
      return a.fixtime.localeCompare(b.fixtime);
    });
    let lastData = _bckPolyline[_bckPolyline.length - 1];
    let filter = [];
    let jump;
    if (_bckPolyline.length <= 500) {
      jump = 1;
    } else if (_bckPolyline.length > 500 && _bckPolyline.length <= 1000) {
      jump = 2;
    } else if (_bckPolyline.length > 1000 && _bckPolyline.length <= 3000) {
      jump = 3;
    } else if (_bckPolyline.length > 3000) {
      jump = 5;
    }

    _bckPolyline.reduce((a, n, i) => {
      if (i % jump === 0) {
        filter.push(n);
      }
      return filter;
    }, []);
    if (_bckPolyline.length >= 500) {
      this.filteredMarkers = [...filter, lastData];
    } else {
      this.filteredMarkers = [...filter];
    }
  }
  renderPolyline(data) {
    if (data.length) {
      let poly: [number, number][] = [];
      data.map((item) => {
        poly.push([item.latitude, item.longitude]);
        L.polyline(poly as [number, number][], {
          color: '#1C498C',
          weight: 1,
          opacity: 1,
          lineCap: 'round',
        }).addTo(this.markerService.layerGroup);
      });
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
        this.waiting = false;
      }
    } catch (error) {}
  }
  copyCoord(val1, val2) {
    let values = val1 + ', ' + val2;
    copy(values);
    this.matSnackBar.open('Coordinates Copied to Clipboard', 'OK', {
      duration: 1000,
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
    this.snapValue = !this.snapValue;
    this.clearAllMarkers();
  }
  downloadBtData() {
    this.exportToExcel();
  }
  async exportToExcel() {
    const device = this.getDevice();
    const selectedData = {
      data: this.currVehlicle,
      from: this.from,
      to: this.to,
      maxSpeed: this.maxSpeed ? this.misc.speedConverter(this.maxSpeed) : 0,
      totalDistance: this.distanceTavelled,
      driverObj: this.driverObject,
      avgSpeed: this.avgSpeed,
      device: device,
    };

    const edata: any = [];
    const _rawData: any = [];
    const fileName: string = `Backtracking - ${this._currDate().date}- ${this._currDate().time}`;
    const udt: any = {
      data: [],
    };
    this.filteredMarkers.forEach((data, id) => {
      this.assignUdtData(udt, data, id);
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
            columWidth: 30,
          },
          {
            columnNumber: 5,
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

  assignUdtData(udt, data, id) {
    udt.data.push({
      'S/N': id + 1,
      'Device Date and Time': this.timezonePipe.transform(data.fixtime),
      Address: `${data.address} - ${data.latitude} - ${data.longitude} `,
      Alarm: `${
        JSON.parse(data.attributes)?.alarm === 'hardCornering'
          ? 'Hard Cornering'
          : JSON.parse(data.attributes)?.alarm === 'hardBraking'
          ? 'Hard Braking'
          : JSON.parse(data.attributes)?.alarm === 'hardAcceleration'
          ? 'Hard Acceleration'
          : '--'
      }`,
      'Speed (Kmph)': `${this.misc.speedConverter(data.speed)}`,
      Ignition: `${JSON.parse(data.attributes).ignition ? 'ON' : 'OFF'}`,
      Motion: `${JSON.parse(data.attributes).motion ? 'ON' : 'OFF'}`,
      Coordinates: data.latitude + ', ' + data.longitude,
    });
  }

  async getDirections(data) {
    // PATH CALCULATION AND MANIPULATION
    data = await this.eleminateNonCoord(data);
    if (data.length > 1) {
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
      this.triggerDateRangeBoundary();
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
      this.triggerDateRangeBoundary();
    } else if (type.includes('this')) {
      if (type.includes('week')) {
        let d = this.misc.getWeek('this', date);
        this.from = moment(d.from).format();
        this.to = moment(d.to).format();
        this.toDateFilter = moment(d.to).format('yyyy-MM-DD');
        this.fromDateFilter = moment(d.from).format('yyyy-MM-DD');
        this.toTime = moment(d.to).format('HH:mm');
        this.fromTime = moment(d.from).format('HH:mm');
        this.triggerDateRangeBoundary();
      } else {
        let d = this.misc.getMonth('this', date);
        this.from = moment(d.from).format();
        this.to = moment(d.to).format();
        this.toDateFilter = moment(d.to).format('yyyy-MM-DD');
        this.fromDateFilter = moment(d.from).format('yyyy-MM-DD');
        this.toTime = moment(d.to).format('HH:mm');
        this.fromTime = moment(d.from).format('HH:mm');
        this.triggerDateRangeBoundary();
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
        this.triggerDateRangeBoundary();
      } else {
        let d = this.misc.getMonth('last', date);
        this.from = moment(d.from).format();
        this.to = moment(d.to).format();
        this.toDateFilter = moment(d.to).format('yyyy-MM-DD');
        this.fromDateFilter = moment(d.from).format('yyyy-MM-DD');
        this.toTime = moment(d.to).format('HH:mm');
        this.fromTime = moment(d.from).format('HH:mm');
        this.triggerDateRangeBoundary();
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
  calcDistance(data, max, min) {
    // CALCULATE DISTANCE
    let distance = 0;
    if (data.length) {
      distance = max - min;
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
  showOptions(event: MatCheckboxChange) {
    this.isChecked = event.checked;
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
      this[type] = moment.tz(event + ' ' + this[type + 'Time'], this.misc.timezone.utc[0]).format();
      this.triggerDateRangeBoundary();
    }
  }
  triggerDateRangeBoundary() {
    var endDate: any = new Date(this.toDateFilter);
    var startDate: any = new Date(this.fromDateFilter);

    if (endDate.getTime() < startDate.getTime()) {
      this._invalidDate = true;
      this.misc.openSnackBar('Invalid date selection', 'OK', 3000);
    } else {
      this._invalidDate = false;
    }
    const diffTime = Math.abs(endDate - startDate);
    this._diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (this._diffDays >= 31) {
      this._maxLimit = true;
      // this.maxLimitSetter();
    } else {
      this._maxLimit = false;
    }
  }
  rowClick(data: any, index: number, event: any) {
    this.tableClicked = true;
    event.preventDefault();
    this.markerService.viewMarker(index);
    this.selectedRow = index;
    this.leafletMap.panTo([data.latitude, data.longitude], { duration: 0.5 });
    // if (this.selectedRow) {
    //   this.markerService.removeHighlight();
    // }
  }
  clearAllMarkers() {
    this.dataSource.data = [];
    this.vehicleData = [];
    this.historyData = [];
    this.filteredMarkers = [];
    this.leafletMap.removeLayer(this.markerService.layerGroup);
    this.markerService.clearAllMarkers();
  }
  formatDateTime(time, dateOnly) {
    return dateOnly ? moment(time).format('YYYY-MM-DD') : moment(time).format('YYYY-MM-DD HH:mm:ss');
  }
  setGeneralSettings(data) {
    this.misc.timezone = data[0].other.timeZone;
    this.settingsUnit.capacity = data[0].unit.capacity;
    this.settingsUnit.distance = data[0].unit.distance;
    this.settingsUnit.temperature = data[0].unit.temperature;
    this.misc.defaultSettings = this.settingsUnit;
  }
  concatColumnString(colString: string) {
    let strtext = colString;
    const myArray = strtext.split(' ');
    return myArray.join('');
  }

  initializeDevices() {
    this.mapsServices.getVehicles().subscribe((data: any) => {
      if (data.response.data) {
        this.devices = data.response.data;
      }
    });
  }

  getDevice() {
    if (this.selectedVehicle.vehicleNo) {
      return this.devices.find(
        (data) => data.device?.name?.toLowerCase() === this.selectedVehicle.vehicleNo.toLowerCase()
      );
    }
  }

  add(event: MatChipInputEvent): void {
    const value = (event.value || '').trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,24}$/;
    if (emailRegex.test(value)) {
      this.emails.push(value);
    } else {
      this.matSnackBar.open('Enter a vaild email address', 'Dismiss', {
        duration: 2000,
      });
      if (this.emails.length < 1) {
        this.reportForm.patchValue({
          recipientEmails: [],
        });
      }
    }
    event.input.value = '';
  }

  remove(email: string): void {
    const index = this.emails.indexOf(email);

    if (index >= 0) {
      this.emails.splice(index, 1);
    }
  }
}
