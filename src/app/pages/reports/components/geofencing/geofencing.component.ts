import {
  AfterViewChecked,
  AfterViewInit,
  Component,
  ElementRef,
  OnInit,
  Renderer2,
  ViewChild,
  ViewChildren,
} from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatExpansionPanel } from '@angular/material/expansion';
import { MatPaginator } from '@angular/material/paginator';
import { MatSidenav } from '@angular/material/sidenav';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { ActivatedRoute, Router } from '@angular/router';
import * as copy from 'copy-to-clipboard';
import { CupertinoPane } from 'cupertino-pane';
import { resolve } from 'dns';
import * as moment from 'moment';
import { map } from 'rxjs/operators';
import { BottomSheetComponent } from 'src/app/components/bottom-sheet/bottom-sheet.component';
import { MapsServices } from 'src/app/maps.services';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { ExportExcelService } from 'src/app/shared/export-excel.service';
import { SharedService } from 'src/app/shared/shared.service';
import { getCurrentDate, setMaxDate, truncateString } from 'src/app/shared/_helperFuctions';
import { TimeService } from 'src/app/time.service';
import { TimezonePipe } from 'src/app/timezone.pipe';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { COMMA, ENTER, SPACE } from '@angular/cdk/keycodes';
import { MatChipInputEvent } from '@angular/material/chips';
import { ReportService } from 'src/app/pages/reports/services/report.service';
import { MatCheckboxChange } from '@angular/material/checkbox';

const timerRegex = /^([0-1]?\d|2[0-3])(?::([0-5]?\d))?(?::([0-5]?\d))?$/g;
@Component({
  selector: 'app-geofencing',
  templateUrl: './geofencing.component.html',
  styleUrls: ['./geofencing.component.scss'],
})
export class GeofencingComponent implements OnInit {
  @ViewChildren(MatPaginator) paginator: MatPaginator[];
  @ViewChildren(MatExpansionPanel) matPanel: MatExpansionPanel[];
  @ViewChild('allSelected') allSelected: any;
  @ViewChild('allSelected_') allSelected_: any;
  @ViewChild('matSelect') select: any;
  @ViewChild('matSelect_') select_: any;
  @ViewChildren('options') _options: any;
  @ViewChild('select', { static: true }) selected: any;
  @ViewChild('mbselect', { static: true }) mbselect: any;
  @ViewChild('actionBtn', { static: true }) actionBtn: ElementRef;
  @ViewChild('warehouseModal') warehouseModal: ElementRef;
  @ViewChild('closeInfoModal') closeInfoModal: ElementRef;
  @ViewChild('closeBtn') closeBtn: any;
  readonly separatorKeysCodes = [ENTER, COMMA, SPACE] as const;
  customDateType: any = ['Today', 'Yesterday', 'This week', 'Last week', 'This month', 'Last month'];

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
  reports: any;
  vehicleItems: any[] = [];
  isLoading: boolean;
  exporting: boolean;
  isChecked: boolean = false;
  reportType: string;
  map: any;
  reportIsActive: boolean;
  markers: any[];
  selectedMarker: { reportIndex: any; rowIndex: any; marker: google.maps.Marker };
  previousMarker: { reportIndex: any; rowIndex: any; marker: google.maps.Marker };
  infowindow: google.maps.InfoWindow;
  dynamicHeight: number;
  showSearch!: boolean;
  search_params: string;
  waiting: boolean = false;
  _invalidDate: boolean = false;
  _maxLimit: boolean = false;
  _diffDays: number;
  maxDate: any;
  isFocused: boolean = true;
  myPane: CupertinoPane;
  myPaneDesktop: CupertinoPane;
  result: any = [];
  remainder: any;

  public dataSource: MatTableDataSource<any> = new MatTableDataSource();
  public time: TimeService = new TimeService();
  _setMaxDate = setMaxDate;
  _truncateString = truncateString;
  _currDate = getCurrentDate;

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
  showDirections: any = false;
  isZoomDisturbed: boolean = false;
  zoom = 3;
  closeLivedeviceIsTrue: boolean;
  showFollowButtons: boolean;
  isFollow: boolean;
  displayPOI: boolean;
  devices: any[] = [];
  reportForm: FormGroup;
  emails: string[] = [];

  constructor(
    public misc: MiscellaneousService,
    public matSnackBar: MatSnackBar,
    private timezonePipe: TimezonePipe,
    private elementRef: ElementRef,
    private mapServices: MapsServices,
    public timeService: TimeService,
    private exportExcelService: ExportExcelService,
    public bottomSheet: MatBottomSheet,
    private router: Router,
    private renderer: Renderer2,
    private fb: FormBuilder,
    private reportService: ReportService
  ) {
    this.reportForm = this.fb.group({
      reportName: ['', Validators.required],
      recipientEmails: [[], Validators.required],
    });
  }

  displayedColumns: string[] = [
    's/n',
    'vehicle reg no',
    'geofence name',
    'geofence address',
    'geofence event type',
    'geofence event time',
    'coordinates',
  ];

  ngOnInit(): void {
    this.displayPOI = this.router.url.includes('home');
    this.vehicleInitialization();
    this.responsiveDesign();
    this.initializeDevices();
    this.isLoading = true;
    this.renderPane();
    this.selected._handleKeydown = (event: KeyboardEvent) => {
      if (event.key !== '33') {
        return;
      }
    };
    this.maxDate = this._setMaxDate();
    this.defaultReportName();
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
  notificationCount(data) {
    this.notifyCount = data;
  }

  clearDevices() {
    this.liveDevice = null;
    this.backTrackDevice = null;
  }

  mapReady(map) {
    this.map = map;
  }

  defaultReportName() {
    this.reportForm.patchValue({
      reportName: 'Geofence Report',
    });
  }

  showOptions(event: MatCheckboxChange) {
    this.isChecked = event.checked;
  }

  dropItem(index) {
    let x = index;
    this.allSelected.deselect();
    this.select.selected[x].deselect();
    this._options._results.splice(x, 1);
    if (this.vehicleItems.length < 300) {
      this._maxLimit = false;
    }
  }
  toggleAllSelection() {
    if (this.allSelected.selected) {
      this.select.options._results.map((item) => {
        item.select();
      });
      if (this.vehicleItems.length >= 300 && this._diffDays > 1) {
        this._maxLimit = true;
      }
    } else {
      this._maxLimit = false;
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
      if (this.vehicleItems.length >= 300 && this._diffDays > 1) {
        this._maxLimit = true;
      }
    } else {
      this._maxLimit = false;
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
    if (this.vehicleItems.length >= 300 && this._diffDays > 1) {
      this._maxLimit = true;
    } else {
      this._maxLimit = false;
    }
  }

  renderPane() {
    if (this.mobileDevice) {
      this.myPane = new CupertinoPane(
        // ".mobile-view",
        '.desktop-panel',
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
      this.myPaneDesktop = new CupertinoPane('.desktop-panel', {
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
          bottom: { enabled: true, height: 50, bounce: true },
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

  formatDateTime(time, dateOnly) {
    return dateOnly ? moment(time).format('YYYY-MM-DD') : moment(time).format('YYYY-MM-DD HH:mm:ss');
  }

  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }

  handleVehicleSelect(event: any) {
    let result = event.source._value.filter((t) => t !== 0);
    this.vehicleItems = result;
    this.triggerDateRangeBoundary();
  }

  get startDateVal() {
    return this.fromDateFilter;
  }
  get endDateVal() {
    return this.toDateFilter;
  }

  get stripedObjValue() {
    if (this.allVeh?.length !== 0) {
      return this.vehicleItems.slice(0, 4).map((x: any) => x.vehicleNo);
    }
  }

  closeModal() {
    this.showSpinner = false;
    this.waiting = false;
  }

  _requestWarehouseReport() {
    this.clearAllMarkers();
    this.showSpinner = true;
    this.waiting = true;
    this.exporting = true;
    let vehicleIds = this.selectedVehicle
      .filter((x: any) => x !== 0)
      .map((v) => {
        return v.device.deviceId;
      });

    let __obj = {
      reportName: this.reportForm.controls['reportName'].value,
      reportType: 'geofence',
      recipientEmails: this.emails,
      deviceIds: vehicleIds,
      from: moment(this.from).format('YYYY-MM-DD'),
      to: moment(this.to).format('YYYY-MM-DD'),
      offset: '+0' + this.misc.timezone.offset + ':00',
      attributes: null,
    };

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
        if (this.mobileDevice) {
          this.myPane.moveToBreak('middle');
          this.resetReportState();
        }
        this.reCalculateHeight();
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

  getGeoFenceReport() {
    this.showSpinner = true;
    var endDate: any = new Date(this.endDateVal);
    var startDate: any = new Date(this.startDateVal);
    const diffTime = Math.abs(endDate - startDate);
    this._diffDays = Math.ceil(diffTime / (1000 * 3600 * 24));

    if (this._diffDays > 1 && this.vehicleItems.length >= 300) {
      this.misc.openSnackBar(
        'Only 24hr time range is allowed for vehicles more than 300. Export from warehouse instead.',
        'Dismiss',
        3000
      );
      this.showSpinner = false;
      return;
    }

    const payload = {
      devices: this.selectedVehicle
        .filter((x: any) => x !== 0)
        .map((v) => {
          return {
            id: v.device.deviceId,
            name: v.vehicleNo,
          };
        }),
      from: this.from,
      to: this.to,
      offset: this.misc.timezone.offset,
    };

    const path = 'geofence-report';
    this.reports = [];
    this.mapServices.getReport(payload, path).subscribe(
      (resp: any) => {
        this.reports = resp.data;
        if (this.reports.length > 2500) {
          this.actionBtn.nativeElement.click();
          this._maxLimit = true;
        } else {
          this.dataSource = new MatTableDataSource(this.reports);
          this.remainder = null;
        }
        if (this.mobileDevice) {
          this.myPane.moveToBreak('middle');
          this.resetReportState();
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

  resetReportState(clearMarkers?) {
    this.reportIsActive = !this.reportIsActive;
    if (clearMarkers) this.clearAllMarkers();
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

  sourceReportInfo() {
    this.exporting = true;
    const payload = {
      devices: this.selectedVehicle
        .filter((x: any) => x !== 0)
        .map((v) => {
          return {
            id: v.device.deviceId,
            name: v.vehicleNo,
          };
        }),
      from: this.from,
      to: this.to,
      offset: this.misc.timezone.offset,
    };

    const path = 'geofence-report';
    this.mapServices.getReport(payload, path).subscribe(
      (resp: any) => {
        this.result = resp.data;
        if (this.result) {
          this.exportToExcel();
          this.exporting = false;
        }
      },
      (err) => {
        this.exporting = false;
      }
    );
  }

  async exportToExcel() {
    const edata: any = [];
    const _rawData: any = [];
    const fileName: string = `Geofence Report - ${this._currDate().date}- ${this._currDate().time}`;
    const udt: any = {
      data: [],
    };
    this.result.forEach((data, id) => {
      this.devices.forEach((device) => {
        this.assignUdtData(device, udt, data, id);
      });
    });

    edata.push(udt);
    edata[0].data.forEach((row: any) => {
      _rawData.push(Object.values(row));
    });

    let reportData = {
      title: 'GEOFENCING REPORT',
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
            columWidth: 17,
          },
          {
            columnNumber: 4,
            columWidth: 42,
          },
          {
            columnNumber: 5,
            columWidth: 22,
          },
          {
            columnNumber: 6,
            columWidth: 22,
          },
          {
            columnNumber: 7,
            columWidth: 50,
          },
          {
            columnNumber: 8,
            columWidth: 30,
          },
          {
            columnNumber: 9,
            columWidth: 40,
          },
        ],
      },
      4,
      null,
      {
        title: 'Duration',
        from: moment(this.from).format('YYYY-MM-DD HH:mm:ss'),
        to: moment(this.to).format('YYYY-MM-DD HH:mm:ss'),
      }
    );
  }

  assignUdtData(device, udt, data, id) {
    if (device.vehicleNo == data.vehicleNo) {
      udt.data.push({
        'S/N': id + 1,
        'Vehicle Reg No': data.vehicleNo,
        'Geofence Name': data.geoFenceName,
        'Geofence Address': `${data.address} - ${data.latitude} - ${data.longitude} `,
        'Geofence Event Type': data.type == 'geofenceEnter' ? 'Entry' : 'Exit',
        'Geofence Event Time': this.time.formatDate(data.time),
        Coordinates: data.latitude + ', ' + data.longitude,
        Zone: device.zone ? device.zone.labelType : '',
        'Sub-Zone':
          device.zone && device.zone?.labelSubTypes?.length > 0
            ? `${device.zone.labelSubTypes.map((item: any) => item.labelSubType).join(', ')}`
            : '',
      });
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
    this.from = moment(
      new Date(this.to).getTime() -
        (parseInt(this.toTime.split(':')[0]) + 24) * 60 * 60 * 1000 -
        parseInt(this.toTime.split(':')[1]) * 60 * 1000
    );
    this.fromDateFilter = this.from;
    this.fromTime = this.timezonePipe.transform(this.from, 'HH:mm');

    this.toTime = '23:59';
    let today = moment().tz(this.misc.timezone.utc[0]).date();
    this.toDateFilter = moment()
      .tz(this.misc.timezone.utc[0])
      .date(today - 1)
      .format('yyyy-MM-DD');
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

  triggerDateRangeBoundary() {
    var endDate: any = new Date(this.endDateVal);
    var startDate: any = new Date(this.startDateVal);

    if (startDate !== null) {
      if (endDate.getTime() < startDate.getTime()) {
        this._invalidDate = true;
        this.misc.openSnackBar('Invalid date selection', 'OK', 2000);
      } else {
        this._invalidDate = false;
      }
      const diffTime = Math.abs(endDate - startDate);
      this._diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (this._diffDays > 1 && this.vehicleItems.length >= 300) {
        this._maxLimit = true;
      } else {
        this._maxLimit = false;
      }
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
    this.triggerDateRangeBoundary();
  }

  async vehicleInitialization() {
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

  concatColumnString(colString: string) {
    let strtext = colString;
    const myArray = strtext.split(' ');
    return myArray.join('');
  }

  initializeDevices() {
    this.mapServices.getVehicles().subscribe((data: any) => {
      if (data.response.data) {
        this.devices = data.response.data;
      }
    });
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
