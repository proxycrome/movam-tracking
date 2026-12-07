import { Location } from '@angular/common';
import { Component, ElementRef, OnInit, Renderer2, ViewChild, ViewChildren } from '@angular/core';
import { MatExpansionPanel } from '@angular/material/expansion';
import { MatPaginator } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { ActivatedRoute, Router } from '@angular/router';
import { CupertinoPane } from 'cupertino-pane';
import * as moment from 'moment-timezone';
import { map } from 'rxjs/operators';
import { MapsServices } from '../../maps.services';
import { MiscellaneousService } from '../../miscellaneous.service';
import {
  getCurrentDate,
  getCurrentDateWithParam,
  setDateQuery,
  setMaxDate,
  truncateString,
} from '../../shared/_helperFuctions';
import { TimezonePipe } from '../../timezone.pipe';
import { MatSnackBar } from '@angular/material/snack-bar';
import * as copy from 'copy-to-clipboard';
import { TimeService } from 'src/app/time.service';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatSidenav } from '@angular/material/sidenav';
import { BottomSheetComponent } from 'src/app/components/bottom-sheet/bottom-sheet.component';
import { ExportExcelService } from 'src/app/shared/export-excel.service';
import { Observable, of } from 'rxjs';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { COMMA, ENTER, SPACE, X } from '@angular/cdk/keycodes';
import { MatChipInputEvent } from '@angular/material/chips';
import { ReportService } from 'src/app/pages/reports/services/report.service';
// var moment = require('moment-timezone');

const timerRegex = /^([0-1]?\d|2[0-3])(?::([0-5]?\d))?(?::([0-5]?\d))?$/g;

@Component({
  selector: 'app-report',
  templateUrl: './report.component.html',
  styleUrls: ['./report.component.scss'],
})
export class ReportComponent implements OnInit {
  @ViewChildren(MatPaginator) paginator: MatPaginator[];
  @ViewChildren(MatExpansionPanel) matPanel: MatExpansionPanel[];
  @ViewChild('allSelected') allSelected: any;
  @ViewChild('allSelected_') allSelected_: any;
  @ViewChild('matSelect') select: any;
  @ViewChild('matSelect_') select_: any;
  @ViewChildren('options') _options: any;
  @ViewChild('select', { static: true }) selected: any;
  @ViewChild('mbselect', { static: true }) mbselect: any;
  @ViewChild('warehouseModal') warehouseModal: ElementRef;
  @ViewChild('closeInfoModal') closeInfoModal: ElementRef;
  readonly separatorKeysCodes = [ENTER, COMMA, SPACE] as const;
  mobileDevice: boolean;
  allVeh: any;
  selectedVehicle: any;
  selectedCustomDate: any;
  showSpinner: boolean;
  from: any;
  to: any;
  fromTime: any;
  toTime: any;
  fromDateFilter: any = '';
  toDateFilter: any = '';
  max = new Date();
  panelOpenState = false;
  reports: any[] = [];
  // reports: any;
  vehicleItems: any[] = [];
  isLoading: boolean;
  exporting: boolean;
  isBusy: boolean = false;
  reportType: string;
  myPane: CupertinoPane;
  myPaneDesktop: CupertinoPane;
  map: any;
  reportIsActive: boolean;
  markers: any[];
  selectedMarker: { reportIndex: any; rowIndex: any; marker: google.maps.Marker };
  previousMarker: { reportIndex: any; rowIndex: any; marker: google.maps.Marker };
  infowindow: google.maps.InfoWindow;
  dynamicHeight: number;
  showSearch!: boolean;
  search_params: string;
  _maxLimit: boolean = false;
  _invalidLimit: boolean = false;
  _invalidDate: boolean = false;
  _diffDays: number;
  maxDate: any;
  isFocused: boolean = true;
  _setMaxDate = setMaxDate;
  _truncateString = truncateString;
  _currDate = getCurrentDate;
  public dataSource: MatTableDataSource<any> = new MatTableDataSource();
  public time: TimeService = new TimeService();
  public notifyCount: any;
  screen: any = '';
  showLiveDataOriginal: any;
  menuType: any;
  // drawer: MatSidenav;
  // notification: any;
  liveDevice: any;
  backTrackDevice: any;
  public showPoi: boolean;
  allPoiDefault: any[];
  public allPoi: any = [];
  showAllPOIs: boolean;
  ignoreCentreChange: boolean;
  allVehicles: any;
  vehicleInfo: any;
  showDirections: any = false;
  isZoomDisturbed: boolean = false;
  zoom = 3;
  closeLivedeviceIsTrue: boolean;
  showFollowButtons: boolean;
  isFollow: boolean;
  displayPOI: boolean;
  result: any = [];
  extractDate = getCurrentDateWithParam;
  devices: any[] = [];
  devicesArr: any[] = [];
  reportName: string = '';
  emails: string[] = [];
  reportForm: FormGroup;

  constructor(
    public misc: MiscellaneousService,
    private route: ActivatedRoute,
    private router: Router,
    public location: Location,
    private timezonePipe: TimezonePipe,
    private mapServices: MapsServices,
    private elementRef: ElementRef,
    public matSnackBar: MatSnackBar,
    public bottomSheet: MatBottomSheet,
    public exportExcelService: ExportExcelService,
    public renderer: Renderer2,
    private fb: FormBuilder,
    private reportService: ReportService
  ) {
    router.events.subscribe((val) => {
      if (location.path() !== '/report?type=s-report') {
        this.reports = [];
        this.clearAllMarkers();
      }
    });
    this.reportForm = this.fb.group({
      reportName: ['', Validators.required],
      recipientEmails: [[], Validators.required],
    });
  }
  customDateType: any = ['Today', 'Yesterday', 'This week', 'Last week', 'This month', 'Last month'];
  customDateTypeLimit: any = ['Yesterday', 'Last week', 'Last month'];
  displayedColumns: string[] = ['s/n', 'startTime', 'endTime', 'duration', 'address', 'startOdometer', 'coordinates'];
  _displayedColumns: string[] = [
    's/n',
    'reg no',
    'name',
    'phone no',
    'distance(km)',
    'odometer start(km)',
    'odometer end(km)',
    'average speed(kmph)',
    'max speed(kmph)',
  ];
  dailySumDisplayedColumns: string[] = [
    's/n',
    'reg no',
    'name',
    'day',
    'phone no',
    'distance(km)',
    'odometer start(km)',
    'odometer end(km)',
    'average speed(kmph)',
    'max speed(kmph)',
  ];

  ngOnInit(): void {
    this.displayPOI = this.router.url.includes('home');
    this.responsiveDesign();
    this.isLoading = true;
    this.initializeDevices();
    this.renderPane();
    this.route.queryParams.subscribe((query) => {
      this.reportType = query?.type ? query.type : 'p-report';
    });

    this.defaultReportName(this.reportType);

    this.route.paramMap.pipe(map(() => window.history.state)).subscribe((state) => {
      // this.reportType = state.data?.type ? state.data.type : 'p-report'

      if (state.data?.vehicles?.length) {
        this.allVeh = state.data.vehicles;
        this.allVeh.sort(function (a, b) {
          return a.name.localeCompare(b.name);
        });
        this.setDateTime();
        this.isLoading = false;
      } else {
        this.verhicleInitialization();
      }
    });
    this.selected._handleKeydown = (event: KeyboardEvent) => {
      if (event.key !== '33') {
        return;
      }
    };
    this.maxDate = this._setMaxDate();
  }

  get emailValues(): any {
    return this.reportForm.get('recipientEmails') as FormArray;
  }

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

  defaultReportName(reportType: string) {
    this.reportForm.patchValue({
      reportName:
        reportType === 'p-report'
          ? 'Parking Report'
          : this.reportType === 'idle-report'
          ? 'Idle report'
          : this.reportType === 'daily-report'
          ? 'Daily Summary'
          : 'General Summary',
    });
  }

  getAllVechNPoi() {
    let bounds = new google.maps.LatLngBounds();
    this.allPoiDefault = [...this.allPoi];
    this.allPoi.map((poi, i) => {
      if (Array.isArray(poi['co-ordinates'])) {
        poi['co-ordinates'].map(({ lat, lng }) => {
          bounds.extend({ lat, lng });
        });
      } else {
        const { lat, lng } = poi['co-ordinate'];
        bounds.extend({ lat, lng });
      }
    });
    this.allVehicles?.map((vehicle) => {
      const { latitude, longitude } = vehicle.device;
      if (latitude && longitude) {
        bounds.extend({ lat: latitude, lng: longitude });
      }
    });

    this.showAllPOIs = true;
    this.ignoreCentreChange = true;
    setTimeout(() => {
      this.map.fitBounds(bounds);
    }, 0);
  }

  getDirections(val) {
    this.showDirections = val;
  }
  showPOI(val) {
    this.showPoi = val;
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

  clearDevices() {
    this.liveDevice = null;
    this.backTrackDevice = null;
  }

  get stripedObjValue() {
    if (this.allVeh?.length !== 0) {
      return this.vehicleItems.slice(0, 4).map((x: any) => x.vehicleNo);
    }
  }
  get startDateVal() {
    return this.fromDateFilter;
  }
  get endDateVal() {
    return this.toDateFilter;
  }

  dropItem(index) {
    let x = index;
    this.allSelected.deselect();
    this.select.selected[x].deselect();
    this._options._results.splice(x, 1);
    if (this.vehicleItems.length < 11) {
      this._maxLimit = false;
      this._invalidLimit = false;
    }
  }
  toggleAllSelection() {
    if (this.allSelected.selected) {
      this.select.options._results.map((item) => {
        item.select();
      });
      if (this.vehicleItems.length >= 11 || this._diffDays >= 90) {
        this._maxLimit = true;
        this.maxLimitSetter();
        this.misc.openSnackBar('Max Selection Reached!', 'OK', 2000);
      }
    } else {
      this._maxLimit = false;
      this._invalidLimit = false;
      this.select.options._results.map((item) => {
        item.deselect();
      });
    }
  }
  toggleAllSelection_() {
    if (this.allSelected_.selected) {
      this.select_.options._results.map((item) => {
        item.select();
      });
      if (this.vehicleItems.length >= 11 || this._diffDays >= 90) {
        this._maxLimit = true;
        this.maxLimitSetter();
        this.misc.openSnackBar('Max Selection Reached!', 'OK', 2000);
      }
    } else {
      this._maxLimit = false;
      this._invalidLimit = false;
      this.select_.options._results.map((item) => {
        item.deselect();
      });
    }
  }
  toggleOne(allSlc: any, slc: any) {
    if (allSlc.selected) {
      allSlc.deselect();
      return false;
    }
    if ((slc == this.select && this.select.value.length) == this.allVeh.length) {
      allSlc.select();
    }
    if ((slc == this.select_ && this.select_.value.length) == this.allVeh.length) {
      allSlc.select();
    }
    if (this.vehicleItems.length >= 11 || this._diffDays >= 90) {
      this._maxLimit = true;
      this.maxLimitSetter();
      this.misc.openSnackBar('Max Selection Reached!', 'OK', 2000);
      // let today = moment().tz(this.misc.timezone.utc[0]).date();
      // this.toDateFilter = moment()
      //   .tz(this.misc.timezone.utc[0])
      //   .date(today - 1)
      //   .format('yyyy-MM-DD');
    } else {
      this._maxLimit = false;
      this._invalidLimit = false;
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

  renderPane() {
    if (this.mobileDevice) {
      this.myPane = new CupertinoPane(
        // ".mobile-view",
        '.desktop-pan',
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
            bottom: { enabled: true, height: 30, bounce: true },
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
      this.myPaneDesktop = new CupertinoPane('.desktop-pan', {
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
          bottom: { enabled: true, height: 30, bounce: true },
          middle: { enabled: true, height: 400, bounce: true },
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

  private reCalculateHeight() {
    let offsetTopDesktop = this.elementRef.nativeElement.ownerDocument
      .querySelector('.desktop-pane')
      .getBoundingClientRect().top;
    let offsetHeightDesktop = this.elementRef.nativeElement.ownerDocument.querySelector('.desktop-pane').offsetHeight;
    this.dynamicHeight = offsetHeightDesktop - offsetTopDesktop - 59;
  }

  setDateTime() {
    this.to = moment.tz(this.misc.timezone ? this.misc.timezone.utc[0] : new Date());
    this.toDateFilter = this.to;
    this.toTime = this.timezonePipe.transform(this.to, 'HH:mm');
    this.from = moment(new Date().setHours(0, 0, 0));
    this.fromDateFilter = moment(new Date().getTime());
    this.fromTime = this.timezonePipe.transform(this.from, 'HH:mm');

    this.fromDateFilter = this.from;
    this.fromTime = this.timezonePipe.transform(this.from, 'HH:mm');
    this.toTime = '23:59';
    let today = moment().tz(this.misc.timezone.utc[0]).date();
    this.toDateFilter = moment().tz(this.misc.timezone.utc[0]).date(today).format('yyyy-MM-DD');
  }

  maxLimitSetter() {
    this._invalidLimit = false;
    let today = moment().tz(this.misc.timezone.utc[0]).date();
    let dateFilter1 = moment().tz(this.misc.timezone.utc[0]).date(today).format('yyyy-MM-DD');
    let dateFilter2 = moment().tz(this.misc.timezone.utc[0]).date(today).format('yyyy-MM-DD');

    if (this.toDateFilter == dateFilter1 || this.toDateFilter == dateFilter2) {
      this._invalidLimit = true;
      if (this.fromDateFilter == dateFilter1 || this.fromDateFilter == dateFilter2) {
        this._invalidLimit = true;
      }
    }
  }
  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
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
    } else this.misc.openSnackBar('Please check ' + type + ' time', 'OK', 3000);
  }

  dateChange(event, type) {
    if (event) {
      this[type + 'DateFilter'] = event;
      this.selectedCustomDate = '';
      this[type] = moment.tz(event + ' ' + this[type + 'Time'], this.misc.timezone.utc[0]).format();
      this.triggerDateRangeBoundary();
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
  triggerDateRangeBoundary() {
    var endDate: any = new Date(this.endDateVal);
    var startDate: any = new Date(this.startDateVal);

    if (endDate.getTime() < startDate.getTime()) {
      this._invalidDate = true;
      this.misc.openSnackBar('Invalid date selection', 'OK', 3000);
    } else {
      this._invalidDate = false;
    }
    const diffTime = Math.abs(endDate - startDate);
    this._diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (this._diffDays >= 90 || this.vehicleItems.length >= 11) {
      this._maxLimit = true;
      this.maxLimitSetter();
    } else {
      this._maxLimit = false;
      this._invalidLimit = false;
    }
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
  compareObjects(o1: any, o2: any) {
    // COMPARE ARRAY OF OBJECTS IN DROPDOWN
    if (o1.device.deviceId && o2.deviceId) {
      if (o1.device.deviceId == o2.deviceId) return true;
      else return false;
    } else {
      if (JSON.stringify(o1) == JSON.stringify(o2)) return true;
      else return false;
    }
  }
  handleVehicleSelect(event: any) {
    let result = event.source._value.filter((t) => t !== 0);
    this.vehicleItems = result;
  }

  getReport(from, to) {
    this.showSpinner = true;
    this.clearAllMarkers();
    this.reports = [];
    const payload = {
      devices: this.selectedVehicle
        .filter((x: any) => x !== 0)
        .map((v) => {
          return {
            id: v.device.deviceId,
            name: v.vehicleNo,
          };
        }),
      from: moment(this.from).utc().toISOString(),
      to: moment(this.to).utc().toISOString(),
      offset: '+0' + this.misc.timezone.offset + ':00',
    };

    const path =
      this.reportType === 'p-report'
        ? 'parking-report'
        : this.reportType === 'idle-report'
        ? 'idle-report'
        : this.reportType === 'daily-report'
        ? 'daily-summary-report'
        : 'summary-report';

    this.mapServices.getReport(payload, path).subscribe(
      (resp: any) => {
        this.reports = resp.data.reportData;
        this.dataSource = new MatTableDataSource(this.reports);

        if (this.reportType === 'p-report' || this.reportType === 'idle-report') {
          let reports = resp.data.reportData;
          let array = [];
          for (let device of this.selectedVehicle) {
            if (device) {
              let data = reports.filter((item) => item.deviceid === device.device.deviceId);
              array.push({
                deviceId: device.device.deviceId,
                vehicleNo: device.name,
                reports: data,
                color: this.setBg(),
              });
              this.reports = array;
            }
          }
          this.dataSource = new MatTableDataSource(this.reports);
          this.reports.map((report, i) => {
            report.reportDSource = new MatTableDataSource(report.reports);
            report.reportDSource.paginator = this.paginator['_results'][i];
            return report;
          });
          this.setMarkers();
        }
        if (this.mobileDevice) {
          this.myPane.moveToBreak('middle');
          this.resetReportState();
        }
        if (this.reports.length == undefined) {
          this.matSnackBar.open('No data found', 'Dismiss', {
            duration: 2000,
          });
        }
        this.reCalculateHeight();
        this.showSpinner = false;
      },
      (err) => {
        this.showSpinner = false;
        this.matSnackBar.open(err.message, 'Dismiss', {
          duration: 2000,
        });
      }
    );
  }

  setBg() {
    const randomColor = Math.floor(Math.random() * 16777215).toString(16);
    return '#' + randomColor;
  }

  mapReady(map) {
    this.map = map;
  }

  setMarkers() {
    let bounds = new google.maps.LatLngBounds();
    if (this.markers?.length) {
      this.clearAllMarkers();

      this.previousMarker = this.selectedMarker = null;
    } else {
      this.markers = [];
    }
    if (this.reportType === 'p-report' || this.reportType === 'idle-report') {
      this.reports.map((report, i) => {
        report.reports.map((row, index) => {
          const Loclatlng = new google.maps.LatLng(Number(row.latitude), Number(row.longitude));
          let marker = new google.maps.Marker({
            position: Loclatlng,
            map: this.map,
            icon: this.markerIconGen(report.color, row.course),
          });

          google.maps.event.addListener(marker, 'click', () => {
            this.renderMarker(report, i, index, marker, row, true);
          });
          this.markers.push(marker);
          row.marker = marker;
          bounds.extend({ lat: Number(row.latitude), lng: Number(row.longitude) });
        });
      });
    } else {
      this.reports.map((report, i) => {
        report.reportDSource.data.map((row, index) => {
          const Loclatlng = new google.maps.LatLng(row.latitude, row.longitude);
          let marker = new google.maps.Marker({
            position: Loclatlng,
            map: this.map,
            icon: this.markerIconGen(report.color, row.course),
          });

          google.maps.event.addListener(marker, 'click', () => {
            this.renderMarker(report, i, index, marker, row, true);
          });
          this.markers.push(marker);
          row.marker = marker;
          bounds.extend({ lat: row.latitude, lng: row.longitude });
        });
      });
    }

    this.map.fitBounds(bounds);
  }

  private renderMarker(report: any, i: any, index: any, marker: google.maps.Marker, row: any, fromMarkerClick?) {
    this.map.setZoom(17);

    if (this.previousMarker) {
      this.previousMarker = this.selectedMarker;
      this.reports[this.previousMarker.reportIndex].reportDSource.data[this.previousMarker.rowIndex].clicked = false;
      this.previousMarker.marker['icon'].scale = 0.16;
      this.previousMarker.marker.setMap(null);
      this.previousMarker.marker.setMap(this.map);
    } else {
      this.previousMarker = { reportIndex: i, rowIndex: index, marker };
    }
    this.selectedMarker = { reportIndex: i, rowIndex: index, marker };
    report.reportDSource.data[index].clicked = true;
    // marker['icon'].scale = 0.2;
    marker.setMap(null);
    marker.setMap(this.map);
    let id = i.toString() + index.toString() + report.deviceId;

    this.matPanel['_results'][i].expanded = true;

    setTimeout(() => {
      this.reCalculateHeight();
    }, 300);

    setTimeout(() => {
      this.elementRef.nativeElement.ownerDocument
        .getElementById(id)
        .scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 500);

    this.mobileDevice ? this.myPane.moveToHeight(300) : this.myPaneDesktop.moveToHeight(260);
    this.map.panTo({ lat: Number(row.latitude), lng: Number(row.longitude) });

    if (this.infowindow && this.infowindow['anchor']) {
      this.infowindow.close();
    }
    this.infowindow = new google.maps.InfoWindow({
      content: `
            <div class="report-info-window">
              <div>
                <p>Start Date</p>
                <p>End Date</p>
                <p>Duration</p>
                <p>Address</p>
                <p>Odometer</p>
                <p>Coordinates</p>
              </div>
              <div>
                <p>${this.time.formatDate(row.start_date)}</p>
                <p>${this.time.formatDate(row.end_date)}</p>
                <p>${this.formatMillisecondsToMinutes(row.duration)}</p>
                <p>${row.address}</p>
                <p>${(row.odometer / 1000).toFixed(2) + 'Km'}</p>
                <p class="d-flex align-items-center">Lat: ${row.latitude}, Long: ${row.longitude}
                <img
                id="copyIcon"
                class="ms-3"
                style="cursor: pointer; width: 18px; padding-left: 5px; opacity: 0.7;"
                src= "assets/iconcopy.svg" />
                </p>
              </div>
            </div>
            `,
    });
    google.maps.event.addListener(this.infowindow, 'domready', () => {
      const el = document.getElementById('copyIcon');
      el.addEventListener('click', () => this.copyCoord(row.latitude, row.longitude));
    });
    this.infowindow.open(this.map, marker);
  }

  clearAllMarkers() {
    if (this.reportType == 'p-report') {
      this.reports?.map(({ reportDSource }) => {
        reportDSource.data.map((report) => {
          report.marker?.setMap(null);
        });
      });
    }
  }

  resetReportState(clearMarkers?) {
    this.reportIsActive = !this.reportIsActive;
    if (clearMarkers && this.reportType === 'p-report') this.clearAllMarkers();
  }

  rowClick(report, row, index, i) {
    let marker = row.marker;
    this.renderMarker(report, i, index, marker, row);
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

  confirmValidity() {
    if (this._maxLimit) {
      let today = moment().tz(this.misc.timezone.utc[0]).date();
      let dateFilter1 = moment().tz(this.misc.timezone.utc[0]).date(today).format('yyyy-MM-DD');
      let dateFilter2 = moment().tz(this.misc.timezone.utc[0]).date(today).format('yyyy-MM-DD');
      if (this.toDateFilter == dateFilter1 || this.toDateFilter == dateFilter2) {
        this._invalidLimit = true;
        if (this.fromDateFilter == dateFilter1 || this.fromDateFilter == dateFilter2) {
          this._invalidLimit = true;
        }
      }
    }
    return this._invalidLimit;
  }

  downloadReport() {
    this.exporting = true;
    this.confirmValidity();
    if (this.confirmValidity() == true) {
      this.exporting = false;
    } else {
      this.selectedVehicle
        .filter((x: any) => x !== 0)
        .map((v: any) => {
          v.device.deviceId;
        });
      const payload = {
        deviceIds: this.selectedVehicle
          .filter((x: any) => x.device !== undefined)
          .map((a: any) => {
            return a.device.deviceId;
          }),
        from: moment(this.from).utc().toISOString(),
        to: moment(this.to).add(59, 'seconds').utc().toISOString(),
        offset: '+0' + this.misc.timezone.offset + ':00',
      };

      const path = this.reportType === 'p-report' ? 'parking-report-download' : 'summary-report-download';
      this.mapServices.downloadReport(payload, path).subscribe(
        (resp: any) => {
          this.exporting = false;
          // window.open(window.URL.createObjectURL(resp), '_self');
          const fileURL = window.URL.createObjectURL(resp);
          const fileLink = document.createElement('a');
          const title = this.reportType === 'p-report' ? 'Parking-Report' : 'General-Summary-Report';
          fileLink.href = fileURL;
          fileLink.download = title;
          fileLink.click();
        },
        (err) => {
          this.exporting = false;
        }
      );
    }
  }

  _downloadGenSumReport() {
    this.exporting = true;
    this.confirmValidity();
    if (this.confirmValidity() == true) {
      this.exporting = false;
    } else {
      let deviceIds = this.selectedVehicle
        .filter((x: any) => x !== 0)
        .map((v: any) => {
          return v.device.deviceId.toString();
        });
      const payload = {
        vehicleIds: deviceIds,
        startDate: moment(this.from).format('YYYY-MM-DD HH:mm:ss'),
        endDate: moment(this.to).format('YYYY-MM-DD HH:mm:ss'),
        offset: '+0' + this.misc.timezone.offset + ':00',
      };

      const path =
        this.reportType === 'p-report'
          ? 'parkingReport'
          : this.reportType === 'idle-report'
          ? 'idle-report'
          : 'generalSummaryReport';

      this.mapServices.downloadGenSummaryReport(payload, path).subscribe(
        (resp: any) => {
          this.exporting = false;
          const { data } = resp;
          console.log(data);
          var temp = 'data:application/vnd.ms-excel;base64,' + encodeURIComponent(data.reportData);
          var download = document.createElement('a');
          download.href = temp;
          download.download = `${
            this.reportType === 'p-report' ? 'Parking-Report' : 'General-Summary-Report'
          } - ${new Date().toISOString()}.xlsx`;
          document.body.appendChild(download);
          download.click();
          document.body.removeChild(download);
        },
        (err) => {
          this.exporting = false;
          this.misc.openSnackBar(err.message, 'OK', 3000);
        }
      );
    }
  }

  _requestWarehouseReport() {
    this.exporting = true;
    this.confirmValidity();
    if (this.confirmValidity() == true || !this.reportForm.valid) {
      this.exporting = false;
    } else {
      let deviceIds = this.selectedVehicle
        .filter((x: any) => x !== 0)
        .map((v: any) => {
          return Number(v.device.deviceId);
        });

      const reportType =
        this.reportType === 'p-report' ? 'parking' : this.reportType === 'idle-report' ? 'idle' : 'general summary';

      const payload = {
        reportName: this.reportForm.controls['reportName'].value,
        reportType: reportType,
        deviceIds: deviceIds,
        recipientEmails: this.emails,
        from: moment(this.from).format('YYYY-MM-DD'),
        to: moment(this.to).format('YYYY-MM-DD'),
        offset: '+0' + this.misc.timezone.offset + ':00',
        attributes: null,
      };

      this.reportService.createReportRequest(payload).subscribe(
        (resp: any) => {
          this.exporting = false;
          this.hideModal();
          this.matSnackBar.open(resp.message, 'OK', {
            duration: 3000,
            verticalPosition: 'top',
          });
          this.showModal('close-info');
        },
        (error) => {
          this.exporting = false;
          this.misc.openSnackBar(error.message, 'OK', 3000);
        },
        () => {
          this.reportForm.reset();
          this.emails = [];
        }
      );
    }
  }

  getVehicleNo(deviceid) {
    this.vehicleInfo = this.selectedVehicle.find((i) => i?.device?.deviceId === deviceid);
    return this.vehicleInfo;
  }

  exportToExcel() {
    const edata: any = [];
    const _rawData: any = [];

    const fileName: string =
      `${this.reportType === 'idle-report' ? 'Idle Report' : 'Daily Summary Report'}` +
      ` - ${this._currDate().date} - ${this._currDate().time}`;
    const udt: any = {
      data: [],
    };

    if (this.reportType === 'idle-report') {
      this.reports.map((info) => {
        let response = info.reports;
        if (response.length) {
          response.map((data, i) => {
            this.devices.forEach((device) => {
              this.assignUdtData(device, info, data, udt, i, 'idle', null);
            });
          });
        } else {
          udt.data.push({
            'S/N': '',
            Vehicle: '',
            'Start Date/Time': '',
            'End Date/Time': '',
            Duration: '',
            Address: '',
            Odometer: '',
            Coordinates: '',
            Zone: '',
            'Sub-Zone': '',
          });
        }
      });
      edata.push(udt);
      edata[0].data.forEach((row: any) => {
        if (row) {
          _rawData.push(Object.values(row));
        }
      });

      //Create a new data array by looping through the response result
      let array = [];
      for (const [index, device] of this.reports.entries()) {
        let data = edata[0].data.map((item) => item);
        let record = data.filter((veh: any) => veh.Vehicle === device.vehicleNo);
        let driverRec = this.selectedVehicle.filter((veh: any) => veh.device.deviceId === device.deviceId);
        array.push({
          comp: record,
          driverDetails: device,
          driverRecord: driverRec[0],
        });
      }

      let reportData = {
        fileName: fileName,
        data: _rawData,
        headers: Object.keys(udt.data[0]),
        vehicles: array,
      };
      this.exportExcelService.exportReportsExcel(
        reportData,
        {
          adjustColums: [
            {
              columnNumber: 1,
              columWidth: 7,
            },
            {
              columnNumber: 2,
              columWidth: 30,
            },
            {
              columnNumber: 3,
              columWidth: 35,
            },
            {
              columnNumber: 4,
              columWidth: 35,
            },
            {
              columnNumber: 5,
              columWidth: 30,
            },
            {
              columnNumber: 6,
              columWidth: 60,
            },
            {
              columnNumber: 7,
              columWidth: 20,
            },
            {
              columnNumber: 8,
              columWidth: 50,
            },
            {
              columnNumber: 9,
              columWidth: 30,
            },
            {
              columnNumber: 10,
              columWidth: 40,
            },
          ],
        },
        6,
        null,
        {
          title: 'Duration',
          from: moment(this.from).format('YYYY-MM-DD HH:mm:ss'),
          to:
            moment(this.to).format('YYYY-MM-DD HH:mm:ss').slice(17, 19) == '00'
              ? moment(this.to).add(59, 'seconds').format('YYYY-MM-DD HH:mm:ss')
              : moment(this.to).format('YYYY-MM-DD HH:mm:ss'),
        }
      );
    } else {
      this.reports.map((info, i) => {
        this.devices.forEach((device) => {
          let vehicleNo = this.getVehicleNo(info.deviceid).vehicleNo;
          this.assignUdtData(device, info, null, udt, i, 'daily', vehicleNo);
        });
      });

      edata.push(udt);
      edata[0].data.forEach((row: any) => {
        _rawData.push(Object.values(row));
      });

      let reportData = {
        title: 'Daily Summary Report',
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
              columWidth: 25,
            },
            {
              columnNumber: 3,
              columWidth: 41,
            },
            {
              columnNumber: 4,
              columWidth: 25,
            },
            {
              columnNumber: 5,
              columWidth: 25,
            },
            {
              columnNumber: 6,
              columWidth: 50,
            },
            {
              columnNumber: 7,
              columWidth: 25,
            },
            {
              columnNumber: 8,
              columWidth: 27,
            },
            {
              columnNumber: 9,
              columWidth: 23,
            },
            {
              columnNumber: 10,
              columWidth: 20,
            },
            {
              columnNumber: 11,
              columWidth: 30,
            },
            {
              columnNumber: 12,
              columWidth: 40,
            },
          ],
        },
        null,
        null,
        {
          title: 'Duration',
          from: moment(this.from).format('YYYY-MM-DD HH:mm:ss'),
          to:
            moment(this.to).format('YYYY-MM-DD HH:mm:ss').slice(17, 19) == '00'
              ? moment(this.to).add(59, 'seconds').format('YYYY-MM-DD HH:mm:ss')
              : moment(this.to).format('YYYY-MM-DD HH:mm:ss'),
        }
      );
    }
  }

  assignUdtData(device, info, data, udt, i, reportType, vehicleNo) {
    if (reportType === 'idle') {
      if (device.vehicleNo == info.vehicleNo) {
        udt.data.push({
          'S/N': i + 1,
          Vehicle: info.vehicleNo,
          'Start Date/Time': this.time.formatDateNew(data.start_date),
          'End Date/Time': this.time.formatDateNew(data.end_date),
          Duration: data.duration_in_hms,
          Address: `${data.address} - ${Number(data.latitude)} - ${Number(data.longitude)} `,
          Odometer: (data.odometer / 1000).toFixed(2) + ' km',
          Coordinates: Number(data.latitude) + ', ' + Number(data.longitude),
          Zone: device.zone ? device.zone.labelType : '',
          'Sub-Zone':
            device.zone && device.zone?.labelSubTypes?.length > 0
              ? `${device.zone.labelSubTypes.map((item: any) => item.labelSubType).join(', ')}`
              : '',
        });
      }
    } else {
      if (device.vehicleNo == vehicleNo) {
        udt.data.push({
          'S/N': i + 1,
          'Vehicle Reg No': this.getVehicleNo(info.deviceid).vehicleNo,
          'Driver Name': this.getVehicleNo(info.deviceid).driver.name
            ? this.getVehicleNo(info.deviceid).driver.name
            : '---',
          Day: info.the_date ? getCurrentDateWithParam(info.the_date) : '---',
          'Driver Phone No': this.getVehicleNo(info.deviceid).driver.mobile
            ? this.getVehicleNo(info.deviceid).driver.mobile
            : '---',
          'Distance (km)': (info.distance / 1000).toFixed(2) + ' km',
          'Odometer Start (km)': Number(info.odometer_start / 1000).toFixed(2) + ' km',
          'Odometer End (km)': Number(info.odometer_end / 1000).toFixed(2) + ' km',
          'Average Speed (kmph)': this.misc.speedConverter(info.avg_speed)
            ? this.misc.speedConverter(info.avg_speed)
            : '---' + 'kmph',
          'Max Speed (kmph)': this.misc.speedConverter(info.max_speed)
            ? this.misc.speedConverter(info.max_speed)
            : '---' + 'kmph',
          Zone: device.zone ? device.zone.labelType : '',
          'Sub-Zone':
            device.zone && device.zone?.labelSubTypes?.length > 0
              ? `${device.zone.labelSubTypes.map((item: any) => item.labelSubType).join(', ')}`
              : '',
        });
      }
    }
  }

  formatDateTime(time, dateOnly) {
    return dateOnly ? moment(time).format('YYYY-MM-DD') : moment(time).format('YYYY-MM-DD HH:mm:ss');
  }

  formatMilliseconds(millisec) {
    var seconds = moment.duration(millisec).seconds();
    var minutes = moment.duration(millisec).minutes();
    var hours = Math.trunc(moment.duration(millisec).asHours());
    return hours + ' h ' + minutes + ' m ';
  }

  formatMillisecondsToMinutes(millisec: number) {
    if (millisec) {
      millisec = millisec * 60000;
      var seconds = Number((millisec / 1000).toFixed(0));
      var minutes = Math.floor(Number(seconds) / 60);
      var hours;
      if (minutes > 59) {
        hours = Math.floor(minutes / 60);
        hours = hours >= 10 ? hours : '0' + hours;
        minutes = minutes - hours * 60;
        minutes = Number(minutes >= 10 ? minutes : '0' + minutes);
      }

      seconds = Math.floor(Number(seconds) % 60);
      seconds = Number(seconds >= 10 ? seconds : '0' + seconds);
      if (hours !== undefined) {
        let time = hours + ':' + minutes + ':' + seconds + ' mins';
        return time;
      }
      let time = minutes + ':' + seconds + ' mins';
      return time;
    }
  }

  concatColumnString(colString: string) {
    let strtext = colString;
    const myArray = strtext.split(' ');
    return myArray.join('');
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

  initializeDevices() {
    this.mapServices.getVehicles().subscribe((data: any) => {
      if (data.response.data) {
        this.devices = data.response.data;
      }
    });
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
