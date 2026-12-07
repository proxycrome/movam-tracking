import { AfterViewInit, Component, ElementRef, OnInit, Renderer2, ViewChild, ViewChildren } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatExpansionPanel } from '@angular/material/expansion';
import { MatPaginator } from '@angular/material/paginator';
import { MatSidenav } from '@angular/material/sidenav';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import * as copy from 'copy-to-clipboard';
import { CupertinoPane } from 'cupertino-pane';
import * as moment from 'moment';
import { Subscription } from 'rxjs';
import { BottomSheetComponent } from 'src/app/components/bottom-sheet/bottom-sheet.component';
import { MapsServices } from 'src/app/maps.services';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { ExportExcelService } from 'src/app/shared/export-excel.service';
import { getCurrentDate, setMaxDate, truncateString } from 'src/app/shared/_helperFuctions';
import { TimeService } from 'src/app/time.service';
import { TimezonePipe } from 'src/app/timezone.pipe';
import { COMMA, ENTER, SPACE } from '@angular/cdk/keycodes';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ReportService } from 'src/app/pages/reports/services/report.service';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { MatChipInputEvent } from '@angular/material/chips';
const timerRegex = /^([0-1]?\d|2[0-3])(?::([0-5]?\d))?(?::([0-5]?\d))?$/g;
declare var markerClusterer: any;

@Component({
  selector: 'app-tampering',
  templateUrl: './tampering.component.html',
  styleUrls: ['./tampering.component.scss'],
})
export class TamperingComponent implements OnInit, AfterViewInit {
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

  public historyData: any;
  public vehicleData;
  bckPolyline = [];
  filteredMarkers: any[];
  _filteredData: Subscription;
  currVehlicle: any;
  public pages = 0;
  public limit = 100;

  mobileDevice: boolean;
  allVeh: any;
  selectedVehicle: any;
  selectedCustomDate: any;
  showSpinner: boolean = false;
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
  markers: any[] = [];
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
  _setMaxDate = setMaxDate;
  _truncateString = truncateString;
  _currDate = getCurrentDate;
  public dataSource: MatTableDataSource<any> = new MatTableDataSource();
  public time: TimeService = new TimeService();

  public notifyCount: any;
  screen: any = '';
  showLiveDataOriginal: any;
  menuType: any;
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
  devices: any[] = [];
  reportForm: FormGroup;
  emails: string[] = [];

  constructor(
    public misc: MiscellaneousService,
    public matSnackBar: MatSnackBar,
    private timezonePipe: TimezonePipe,
    private elementRef: ElementRef,
    public timeService: TimeService,
    public bottomSheet: MatBottomSheet,
    private router: Router,
    private mapServices: MapsServices,
    private exportExcelService: ExportExcelService,
    private renderer: Renderer2,
    private fb: FormBuilder,
    private reportService: ReportService
  ) {
    this.reportForm = this.fb.group({
      reportName: ['', Validators.required],
      recipientEmails: [[], Validators.required],
    });
  }

  displayedColumns: string[] = ['s/n', 'time of tampering', 'vehicle reg no', 'speed (kmph)', 'address', 'coordinates'];

  ngOnInit(): void {
    this.responsiveDesign();
    this.isLoading = true;

    this.vehicleInitialization();
    this.selected._handleKeydown = (event: KeyboardEvent) => {
      if (event.key !== '33') {
        return;
      }
    };
    this.maxDate = this._setMaxDate();
    this.clearAllMarkers();
    this.defaultReportName();
  }

  ngAfterViewInit() {
    this.renderPane();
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

  defaultReportName() {
    this.reportForm.patchValue({
      reportName: 'Tampering Report',
    });
  }

  showOptions(event: MatCheckboxChange) {
    this.isChecked = event.checked;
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
      reportType: 'tampering',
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

  getTamperingReport() {
    this.clearAllMarkers();

    this.showSpinner = true;
    var endDate: any = new Date(this.endDateVal);
    var startDate: any = new Date(this.startDateVal);
    const diffTime = Math.abs(endDate - startDate);
    this._diffDays = diffTime / (1000 * 3600);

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

    const path = 'powercut-report';
    this.reports = [];
    this.mapServices.getReport(payload, path).subscribe(
      (resp: any) => {
        this.reports = resp.data;
        this.filteredMarkers = resp.data;
        this.map.setZoom(10);

        this.mapServices.btDataBSubject.next(resp);
        this.showSpinner = false;

        this.previousMarker = this.selectedMarker = null;

        if (this.reports.length > 2500) {
          this.actionBtn.nativeElement.click();
          this._maxLimit = true;
        } else {
          this.dataSource = new MatTableDataSource(this.reports);
          this.remainder = null;
        }
        this.setMarkers();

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

    const path = 'powercut-report';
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
    const fileName: string = `Tampering Report - ${this._currDate().date}- ${this._currDate().time}`;
    const udt: any = {
      data: [],
    };
    this.result.forEach((data, id) => {
      this.devices.forEach((device) => {
        this.assignUdtData(device, udt, data, id)
      })
    });

    edata.push(udt);
    edata[0].data.forEach((row: any) => {
      _rawData.push(Object.values(row));
    });

    let reportData = {
      title: 'TAMPERING REPORT',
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
            columWidth: 23,
          },
          {
            columnNumber: 4,
            columWidth: 22,
          },
          {
            columnNumber: 5,
            columWidth: 44,
          },
          {
            columnNumber: 6,
            columWidth: 51,
          },
          {
            columnNumber: 7,
            columWidth: 30,
          },
          {
            columnNumber: 8,
            columWidth: 40,
          },
        ],
      },
      5,
      null,
      {
        title: 'Duration',
        from: this.timeService.formatDate(this.from),
        to: this.timeService.formatDate(this.to),
      }
    );
  }

  assignUdtData(device, udt, data, id) {
    if(device.vehicleNo == data.vehicleNo) {
      udt.data.push({
        'S/N': id + 1,
        'Time of Tampering': this.time.formatDate(data.time),
        'Vehicle Reg No': data.vehicleRegNo,
        'Speed (Kmph)': `${this.misc.speedConverter(data.speed.toFixed(1), this.misc.defaultSettings?.distance)}`,
        Address: `${data.address} - ${data.latitude} - ${data.longitude} `,
        Coordinates: data.latitude + ', ' + data.longitude,
        Zone: device.zone ? device.zone.labelType : '',
        'Sub-Zone':
          device.zone && device.zone?.labelSubTypes?.length > 0
            ? `${device.zone.labelSubTypes.map((item: any) => item.labelSubType).join(', ')}`
            : '',
      });
    }
  }

  mapReady(map) {
    this.map = map;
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
    if (this.markers.length) {
      this.reports.map((res) => {
        res.marker.setMap(null);
      });
      // for (let i = 0; i < this.markers.length; i++) {
      //   this.markers[i].setMap(map);
      // }
      // this.markers = [];
    }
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
      if (this.vehicleItems.length >= 300) {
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
      if (this.vehicleItems.length >= 300) {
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
    if (this.vehicleItems.length >= 300) {
      this._maxLimit = true;
    } else {
      this._maxLimit = false;
    }
  }

  renderPane() {
    if (this.mobileDevice) {
      this.myPane = new CupertinoPane(
        // ".mobile-view",
        '.desktop-pnne',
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
      this.myPaneDesktop = new CupertinoPane('.desktop-pnne', {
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
      this.myPaneDesktop.preventDismiss(true);
    }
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

  concatColumnString(colString: string) {
    let strtext = colString;
    const myArray = strtext.split(' ');
    return myArray.join('');
  }

  formatDateTime(time, dateOnly) {
    return dateOnly ? moment(time).format('YYYY-MM-DD') : moment(time).format('YYYY-MM-DD HH:mm:ss');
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

    if (endDate.getTime() < startDate.getTime()) {
      this._invalidDate = true;
      this.misc.openSnackBar('Invalid date selection', 'OK', 2000);
    } else {
      this._invalidDate = false;
    }
    const diffTime = Math.abs(endDate - startDate);
    this._diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (this.vehicleItems.length >= 300) {
      this._maxLimit = true;
    } else {
      this._maxLimit = false;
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

  renderMarker(report: any, row: any, rowIndex: any, marker: google.maps.Marker, i: number) {
    this.map.setZoom(19);

    if (this.previousMarker) {
      this.previousMarker = this.selectedMarker;
      report[this.previousMarker.reportIndex].clicked = false;
      this.previousMarker.marker.setMap(null);
      this.previousMarker.marker.setMap(this.map);
    } else {
      this.previousMarker = { reportIndex: i, rowIndex: rowIndex, marker };
    }
    this.selectedMarker = { reportIndex: i, rowIndex: rowIndex, marker };
    report[rowIndex].clicked = true;

    marker.setMap(null);
    marker.setMap(this.map);
    let id = i.toString() + rowIndex.toString() + report.deviceId;

    setTimeout(() => {
      this.reCalculateHeight();
    }, 300);

    setTimeout(() => {
      this.elementRef.nativeElement.ownerDocument
        .getElementById(id)
        .scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 500);

    this.mobileDevice ? this.myPane.moveToHeight(300) : this.myPaneDesktop.moveToHeight(460);
    this.map.panTo({ lat: row.latitude, lng: row.longitude });

    if (this.infowindow && this.infowindow['anchor']) {
      this.infowindow.close();
    }

    this.infowindow = new google.maps.InfoWindow({
      content: `
          <div class="agm-info-window-content">
            <p style="color: #262626; font-size: 16px; text-decoration: underline;">
              <b>Tampering Details</b>
              </p>

            <b>Time</b>
            <p>${this.timeService.formatDate(row.time)}</p>

            <b>Speed</b>
            <p>${this.misc.speedConverter(row.speed)} 
            ${this.misc.defaultSettings.distance === 'miles' ? 'mph' : 'kmph'}</p>

            <b>Address</b>
            <p>${row.address}</p>

            <b>Coordinates</b>
            <p class="d-flex align-items-center">Lat: ${row.latitude.toFixed(2)}, Long: ${row.longitude.toFixed(2)}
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
      el.addEventListener('click', () => this.copyCoord(row.latitude, row.longitude));
    });
    this.infowindow.open(this.map, marker);
  }

  isInfoWindowOpen(infoWindow) {
    var map = infoWindow;
    return map !== null && typeof map !== 'undefined';
  }

  setMarkers() {
    let bounds = new google.maps.LatLngBounds();

    if (this.reports.length) {
      this.reports.map((report, i) => {
        const { latitude, longitude, course } = report;

        const icon = {
          url: '../assets/tampering-marker2.gif',
          scaledSize: new google.maps.Size(30, 30),
          offset: '10%',
          scale: 0.16,
          anchor: new google.maps.Point(15, 10),
        };

        let latLng = new google.maps.LatLng(report.latitude, report.longitude);
        let marker = new google.maps.Marker({
          position: latLng,
          map: this.map,
          icon: icon,
          optimized: false,
        });
        this.markers.push(marker);
        report.marker = marker;

        // var clusters = new markerClusterer.MarkerClusterer({
        //   map: this.map,
        //   markers: this.markers,
        // });
        // clusters.setMap(this.map);

        google.maps.event.addListener(marker, 'click', () => {
          this.renderMarker(this.reports, report, i, marker, i);
        });

        bounds.extend({ lat: latitude, lng: longitude });
      });
    }

    this.map.fitBounds(bounds);
  }

  rowClick(report, row, rowIndex, i) {
    let latLng = new google.maps.LatLng(row.latitude, row.longitude);
    let marker = new google.maps.Marker({
      position: latLng,
      map: this.map,
      visible: false,
    });

    this.renderMarker(report, row, rowIndex, marker, i);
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
