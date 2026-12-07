import { formatDate } from '@angular/common';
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
import { map } from 'rxjs/operators';
import { BottomSheetComponent } from 'src/app/components/bottom-sheet/bottom-sheet.component';
import { MapsServices } from 'src/app/maps.services';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { ExportExcelService } from 'src/app/shared/export-excel.service';
import {
  compareObjects,
  compareObjects_,
  getCurrentDate,
  setMaxDate,
  truncateString,
} from 'src/app/shared/_helperFuctions';
import { TimeService } from 'src/app/time.service';
import { TimezonePipe } from 'src/app/timezone.pipe';
import { NightDrivingRes } from '../../models/model';
import { COMMA, ENTER, SPACE } from '@angular/cdk/keycodes';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ReportService } from 'src/app/pages/reports/services/report.service';
import { MatChipInputEvent } from '@angular/material/chips';

const timerRegex = /^([0-1]?\d|2[0-3])(?::([0-5]?\d))?(?::([0-5]?\d))?$/g;
declare var markerClusterer: any;

@Component({
  selector: 'app-night-driving',
  templateUrl: './night-driving.component.html',
  styleUrls: ['./night-driving.component.scss'],
})
export class NightDrivingComponent implements OnInit, AfterViewInit {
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
  displayedColumns: string[] = ['s/n', 'address', 'date & time', 'speed (kmph)', 'ignition', 'coordinates'];
  nightStartOptions: string[] = [
    '18:00 (6:00 PM)',
    '19:00 (7:00 PM)',
    '20:00 (8:00 PM)',
    '21:00 (9:00 PM)',
    '22:00 (10:00 PM)',
    '23:00 (11:00 PM)',
    '00:00 (12:00 AM)',
  ];
  nightEndOptions: string[] = [
    '00:00 (12:00 AM)',
    '01:00 AM',
    '02:00 AM',
    '03:00 AM',
    '04:00 AM',
    '05:00 AM',
    '06:00 AM',
    '07:00 AM',
  ];

  public historyData: any;
  public vehicleData;
  bckPolyline = [];
  filteredMarkers: any[];
  totalPolyLines: any = [];
  filteredPolyLines: any = [];
  _filteredData: Subscription;
  currVehlicle: any;
  public pages = 0;
  public limit = 100;

  mobileDevice: boolean;
  allVeh: any;
  selectedVehicle: any;
  selectedCustomDate: any;
  showSpinner: boolean;
  from: any;
  to: any;
  fromTime: any;
  toTime: any;
  nightStart: any;
  nightEnd: any;
  fromDateFilter: any = '';
  toDateFilter: any = '';
  max = new Date();
  panelOpenState = false;
  reports: any;
  reported: any[] = [];
  reportDSource: MatTableDataSource<unknown>;
  vehicleItems: any[] = [];
  waiting: boolean = false;
  isLoading: boolean;
  exporting: boolean;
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
  _invalidDate: boolean = false;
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
  compareFunc = compareObjects;
  compareFunc_ = compareObjects_;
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
  msc = JSON;
  vehicleCount: number;
  deviceId: any;
  settingsUnit: any = {};
  vehicleName: any;
  driverObject: any;
  public resultData: any = [];
  public responseData: any = [];
  nightPolyLine: any;
  filteredData: any;
  combinedReports: any;
  preFilter: any[] = [];
  tobeDisplayed: any[] = [];
  prevDay: any;
  nextDay: any;
  finalDay: any;
  filtered: any[] = [];
  array: any[] = [];
  time1: any;
  time2: any;
  avgSpeed: any = 0;
  disTravelled: number;
  maxSpeed: number;
  totalDistance: number = 0;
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

  ngOnInit(): void {
    this.responsiveDesign();
    this.isLoading = true;
    this.initializeDevices();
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

  defaultReportName() {
    this.reportForm.patchValue({
      reportName: 'Night Driving Report',
    });
  }

  closeModal() {
    this.showSpinner = false;
    this.waiting = false;
  }

  _requestWarehouseReport(value) {
    this.clearAllMarkers();
    this.showSpinner = true;
    this.waiting = true;
    this.exporting = true;
    let deviceSelected = [];

    deviceSelected.push(value.deviceId);

    let __obj = {
      reportName: this.reportForm.controls['reportName'].value,
      reportType: 'night driving',
      recipientEmails: this.emails,
      deviceIds: deviceSelected,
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

  getNightReport(value) {
    this.clearAllMarkers();

    this.showSpinner = true;
    var endDate: any = new Date(this.endDateVal);
    var startDate: any = new Date(this.startDateVal);
    const diffTime = Math.abs(endDate - startDate);
    this._diffDays = diffTime / (1000 * 3600);

    let deviceSelected = [];
    deviceSelected.push({
      id: value.deviceId,
      name: value.name,
    });
    let toDate = new Date(this.to);
    toDate.setSeconds(59);
    // toDate.setMinutes(59);

    const payload = {
      devices: deviceSelected,
      from: moment(this.from).utc().format('YYYY-MM-DD HH:mm:ss'),
      to: moment(toDate).utc().format('YYYY-MM-DD HH:mm:ss'),
      offset: '+0' + this.misc.timezone.offset + ':00',
      nightStart: this.nightStart.slice(0, 2),
      nightEnd: this.nightEnd.slice(0, 2),
    };

    const path = 'night-driving-report';
    this.reports = [];
    this.mapServices.getReport(payload, path).subscribe(
      (resp: any) => {
        this.combinedReports = resp.data.reportData;
        let reports = resp.data.reportData;
        for (let device of deviceSelected) {
          let data = reports.filter((item) => item.deviceid === device.id);
          this.reported.push({
            deviceId: device.id,
            vehicleNo: device.name,
            reports: data,
          });
        }
        this.calcTotalDistance(resp.data.reportData);
        const values = this.combinedReports.map((obj) => obj.speed);
        const highestValue = Math.max(...values);
        this.maxSpeed = highestValue;
        this.map.setZoom(10);
        this.showSpinner = false;
        this.previousMarker = this.selectedMarker = null;

        this.showSummary();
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
        if (err.message) {
          this.matSnackBar.open(err.message, 'Dismiss', {
            duration: 2000,
          });
        } else {
          this.matSnackBar.open('An error occured.', 'Dismiss', {
            duration: 2000,
          });
        }
      }
    );
  }

  sumOfNumbers(data: any[]): number {
    return data.reduce((acc, currentValue) => acc + currentValue, 0);
  }

  calcTotalDistance(data: NightDrivingRes[]) {
    let distanceArray: any[] = [];
    let result = this.objectToArray(this.groupByDateAttribute(data, 'the_date'));
    let totalShift1: number = 0;
    let totalShift2: number = 0;

    result.forEach((item, i) => {
      let shift1 = item.filter((item) => item.shift === 1);
      let shift2 = item.filter((item) => item.shift === 2);
      if (shift1.length !== 0) {
        let lastDistanceShift1 = JSON.parse(shift1[shift1.length - 1].attributes).totalDistance;
        let firstDistanceShift1 = JSON.parse(shift1[0].attributes).totalDistance;
        totalShift1 = parseInt(lastDistanceShift1) - parseInt(firstDistanceShift1);
      }
      if (shift2.length !== 0) {
        let lastDistanceShift2 = JSON.parse(shift2[shift2.length - 1].attributes).totalDistance;
        let firstDistanceShift2 = JSON.parse(shift2[0].attributes).totalDistance;
        totalShift2 = parseInt(lastDistanceShift2) - parseInt(firstDistanceShift2);
      }
      this.totalDistance = totalShift1 + totalShift2;
      distanceArray.push(this.totalDistance);
      this.totalDistance = this.sumOfNumbers(distanceArray);
    });
  }

  //Group data into different days
  groupByDateAttribute(items: NightDrivingRes[], attribute: string): { [key: string]: any[] } {
    return items.reduce((acc, item) => {
      const dateKey = item[attribute];

      if (!acc[dateKey]) {
        acc[dateKey] = [];
      }

      acc[dateKey].push(item);

      return acc;
    }, {});
  }
  //Convert days object data into arrays
  objectToArray(data): any {
    return Object.keys(data).map((key) => data[key]);
  }

  showSummary() {
    this.reports = this.reported.map((report, i) => {
      report.color = this.setBg();
      if (report.reports.length > 2500) {
        this.actionBtn.nativeElement.click();
      }
      report.reports.map((res) => {
        let newTime = new Date(res.fixtime);
        newTime.setHours(newTime.getHours() + this.misc.timezone.offset);
        const fixtimeLocale = new Date(newTime).toISOString();
        res.updatedFixtime = fixtimeLocale;
      });
      let totalSpeed = 0;
      this.disTravelled = this.calcDistance(report);
      this.combinedReports = report.reports.sort(function (a, b) {
        return a.updatedFixtime.localeCompare(b.updatedFixtime);
      });

      //Sorting the total data into days
      let totalData = new Set(this.combinedReports.map((item) => item.updatedFixtime.slice(0, 10)));
      totalData.forEach((updatedFixtime) => {
        this.resultData.push({
          day: updatedFixtime,
          reps: this.combinedReports.filter((i) => i.updatedFixtime.slice(0, 10) === updatedFixtime),
          color: this.setBg(),
        });
      });

      for (i = 0; i < this.resultData.length; i++) {
        this.finalDay = new Date(this.resultData[this.resultData.length - 1].day + 'T' + this.nightStart.slice(0, 5));

        if (i < this.resultData.length - 1) {
          this.prevDay = new Date(this.resultData[i].day + 'T' + this.nightStart.slice(0, 5));
          this.nextDay = new Date(this.resultData[i + 1].day + 'T' + this.nightEnd.slice(0, 3) + '59');

          this.time1 = this.prevDay;
          this.time2 = this.nextDay;
          this.time1.setHours(this.time1.getHours() + this.misc.timezone.offset);
          this.time2.setHours(this.time2.getHours() + this.misc.timezone.offset);
        } else {
          this.prevDay = new Date(this.resultData[i].day + 'T' + this.nightStart.slice(0, 5));
          this.nextDay = new Date(this.resultData[i].day + 'T' + this.nightEnd.slice(0, 3) + '59');

          this.time1 = this.prevDay;
          this.time2 = this.nextDay;
          this.time1.setHours(this.time1.getHours() + this.misc.timezone.offset);
          this.time2.setHours(this.time2.getHours() + this.misc.timezone.offset);
        }

        for (const filtered of this.combinedReports) {
          let a = new Date(filtered.fixtime);
          if (a > this.prevDay && a <= this.nextDay) {
            this.array.push(filtered);
          }
        }

        this.tobeDisplayed.push({
          night: new Date(this.time1).toISOString() + ' --- ' + new Date(this.time2).toISOString(),
          info: this.combinedReports.filter(
            (i) =>
              i.updatedFixtime > new Date(this.time1).toISOString() &&
              i.updatedFixtime <= new Date(this.time2).toISOString()
          ),
        });
      }

      this.tobeDisplayed.push({
        night: 'final day ',
        info: this.combinedReports.filter((i) => new Date(i.updatedFixtime) > this.finalDay),
      });
      const expected = new Set();
      const unique = this.tobeDisplayed.filter((item) =>
        !expected.has(JSON.stringify(item)) ? expected.add(JSON.stringify(item)) : false
      );

      //Getting the first and last days for total data
      let firstDay = this.resultData.map((map) => map.reps[0]);
      let lastDay = this.resultData.map((map) => map.reps[map.reps.length - 1]);

      //Getting Polylines from days
      this.resultData.map((res) => {
        this.totalPolyLines.push({
          points: res.reps,
          color: this.setBg(),
        });
      });

      this.resultData.map((res) => {
        res.reps.map((info) => {
          info.color = res.color;
        });
      });

      let tobeFiltered = [];
      this.totalPolyLines.map((res) => {
        tobeFiltered.push(...res.points);
      });
      this.filteredMarkers = tobeFiltered;

      if (this.filteredMarkers.length) {
        let _bckPolyline = [];
        _bckPolyline = this.filteredMarkers;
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
        this.mobileDevice ? this.myPane.moveToHeight(400) : this.myPaneDesktop.moveToHeight(400);
        this.preFilter = [...filter, ...firstDay, ...lastDay];

        //Removes duplicates
        this.preFilter = [...new Set(this.preFilter)];

        //Re-arrange the array to descending order
        this.preFilter.sort((a, b) => {
          const timeA = a.updatedFixtime;
          const timeB = b.updatedFixtime;

          if (timeA < timeB) return 1;
          if (timeA > timeB) return -1;
          return 0;
        });
        this.bckPolyline = [..._bckPolyline];
      }
      report.reportD = new MatTableDataSource(this.preFilter);
      report.reportD.paginator = this.paginator['_results'][i];
      report.total_distance_covered = this.calcDistance(report);
      report.totalSpeed = totalSpeed;
      return report;
    });
    let lastData = this.reports[0].reports[this.reports[0].reports.length - 1];
    let firstData = this.reports[0].reports[0];
    this.avgSpeed = this.calAvgSpeed(lastData, firstData, this.misc.distanceConverter(this.disTravelled));
  }
  calcDistance(data) {
    // CALCULATE DISTANCE
    let total_distance_covered = 0;
    data.reports.filter((currentValue, index, arr) => {
      const attributes = JSON.parse(currentValue.attributes);
      if (attributes) {
        total_distance_covered = total_distance_covered + attributes.distance;
      }
    });
    return total_distance_covered;
  }
  calAvgSpeed(lstData: any, fstData: any, totalDist) {
    let firstData: any;
    let lastData: any;
    if (JSON.parse(fstData.attributes).hours) {
      firstData = JSON.parse(fstData.attributes).hours;
    } else {
      firstData = new Date(this.timezonePipe.transform(fstData.fixTime)).getTime();
    }
    if (JSON.parse(lstData.attributes).hours) {
      lastData = JSON.parse(lstData.attributes).hours;
    } else {
      lastData = new Date(this.timezonePipe.transform(lstData.fixTime)).getTime();
    }
    const diffTime = lastData - firstData;
    let diffInHours = diffTime / (1000 * 60 * 60);
    let res: any = totalDist / diffInHours;
    return res;
  }

  setMarkers() {
    let bounds = new google.maps.LatLngBounds();
    if (this.preFilter.length) {
      this.preFilter.map((item, index) => {
        const { latitude, longitude, course, color } = item;
        item.marker = {
          path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
          anchor: new google.maps.Point(0, 4),
          scale: 4,
          strokeColor: '#000000a3',
          strokeWeight: 0,
          fillOpacity: 0,
          fillColor: color,
          offset: '0%',
          rotation: course,
        };
        let latLng = new google.maps.LatLng(latitude, longitude);
        let marker = new google.maps.Marker({
          position: latLng,
          map: this.map,
          icon: this.markerIconGen(color, course),
          optimized: true,
        });

        google.maps.event.addListener(marker, 'click', () => {
          this.renderMarker(this.preFilter, item, index, marker, index);
        });
        this.markers.push(marker);
        bounds.extend({ lat: latitude, lng: longitude });
      });
    }
    this.map.fitBounds(bounds);
  }

  sourceReportInfo(value) {
    console.log(value);
    this.exporting = true;
    let deviceSelected = [];
    deviceSelected.push({
      id: value.deviceId,
      name: value.name,
    });

    const payload = {
      devices: deviceSelected,
      from: moment(this.from).utc().format('YYYY-MM-DD HH:mm:ss'),
      to: moment(this.to).add(59, 'seconds').utc().format('YYYY-MM-DD HH:mm:ss'),
      offset: '+0' + this.misc.timezone.offset + ':00',
      nightStart: this.nightStart.slice(0, 2),
      nightEnd: this.nightEnd.slice(0, 2),
    };

    const path = 'night-driving-report';
    this.mapServices.getReport(payload, path).subscribe(
      (resp: any) => {
        let respo = resp.data.reportData;
        let reportDataSource = [];

        for (let device of deviceSelected) {
          let data = respo.filter((item) => item.deviceid === device.id);
          reportDataSource.push({
            deviceId: device.id,
            vehicleNo: device.name,
            reports: data,
          });
          this.result = reportDataSource;
        }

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
    const fileName: string = `Night Driving Report - ${this._currDate().date}- ${this._currDate().time}`;
    const udt: any = {
      data: [],
    };
    this.result.map((info) => {
      let response = info.reports;
      let device = this.getDevice();
      response.map((data, i) => {
        this.assignUdtData(device, udt, data, info, i);
      });
    });

    edata.push(udt);
    edata[0].data.forEach((row: any) => {
      _rawData.push(Object.values(row));
    });

    let reportData = {
      title: 'NIGHT DRIVING REPORT',
      fileName: fileName,
      data: _rawData,
      headers: Object.keys(udt.data[0]),
    };
    this.exportExcelService.exportExcel(
      reportData,
      {
        adjustColums: [
          {
            columnNumber: 1,
            columWidth: 7,
          },
          {
            columnNumber: 2,
            columWidth: 25,
          },
          {
            columnNumber: 3,
            columWidth: 50,
          },
          {
            columnNumber: 4,
            columWidth: 25,
          },
          {
            columnNumber: 5,
            columWidth: 15,
          },
          {
            columnNumber: 6,
            columWidth: 15,
          },
          {
            columnNumber: 7,
            columWidth: 45,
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
      3,
      null,
      {
        title: 'Duration',
        from: moment(this.from).format('YYYY-MM-DD HH:mm:ss'),
        to:
          moment(this.to).format('YYYY-MM-DD HH:mm:ss').slice(17, 19) == '00'
            ? moment(this.to).add(59, 'seconds').format('YYYY-MM-DD HH:mm:ss')
            : moment(this.to).format('YYYY-MM-DD HH:mm:ss'),
      },
      {
        title: 'Night Driving Range',
        nightStart: this.nightStart,
        nightEnd: this.nightEnd,
      }
    );
  }

  assignUdtData(device, udt, data, info, i) {
    udt.data.push({
      'S/N': i + 1,
      'Vehicle Reg Number': info.vehicleNo,
      Address: `${data.address} - ${data.latitude} - ${data.longitude} `,
      'Date & Time': this.time.formatDateNew(data.fixtime),
      'Speed (Kmph)': `${this.misc.speedConverter(data.speed, this.misc.defaultSettings?.distance)}`,
      Ignition: JSON.parse(data.attributes).ignition ? 'ON' : 'OFF',
      Coordinates: data.latitude + ', ' + data.longitude,
      Zone: device.zone ? device.zone.labelType : '',
      'Sub-Zone':
        device.zone && device.zone?.labelSubTypes?.length > 0
          ? `${device.zone.labelSubTypes.map((item: any) => item.labelSubType).join(', ')}`
          : '',
    });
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

  clearDevices() {
    this.liveDevice = null;
    this.backTrackDevice = null;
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
    this.resultData = [];
    this.reports = [];
    this.reported = [];
    this.preFilter = [];
    this.filteredMarkers = [];
    this.filteredData = [];
    this.totalPolyLines = [];

    if (this.markers.length) {
      for (let i = 0; i < this.markers.length; i++) {
        this.markers[i].setMap(null);
      }
    }
  }

  dropItem(index) {
    let x = index;
    this.allSelected.deselect();
    this.select.selected[x].deselect();
    this._options._results.splice(x, 1);
  }

  toggleAllSelection() {
    if (this.allSelected.selected) {
      this.select.options._results.map((item) => {
        item.select();
      });
    }
  }
  toggleAllSelection_() {
    if (this.allSelected_.selected) {
      this.select_.options._results.map((item) => {
        item.select();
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
  }

  renderPane() {
    if (this.mobileDevice) {
      this.myPane = new CupertinoPane(
        // ".mobile-view",
        '.desktop-pnell',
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
            middle: { enabled: true, height: 520, bounce: true },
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
      this.myPaneDesktop = new CupertinoPane('.desktop-pnell', {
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
          middle: { enabled: true, height: 450, bounce: true },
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
      .querySelector('.desktop-pnell')
      .getBoundingClientRect().top;
    let offsetHeightDesktop = this.elementRef.nativeElement.ownerDocument.querySelector('.desktop-pnell').offsetHeight;
    this.dynamicHeight = offsetHeightDesktop - offsetTopDesktop - 29;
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

  private renderMarker(report: any, row: any, rowIndex: any, marker: google.maps.Marker, i: number, fromMarkerClick?) {
    this.map.setZoom(20);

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
    let deviceId = '';
    report.map((res) => {
      deviceId = res.deviceid;
    });
    let id = i.toString() + rowIndex.toString() + deviceId;

    setTimeout(() => {
      this.reCalculateHeight();
    }, 500);

    setTimeout(() => {
      this.elementRef.nativeElement.ownerDocument
        .getElementById(id)
        .scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 500);

    this.mobileDevice ? this.myPane.moveToHeight(500) : this.myPaneDesktop.moveToHeight(460);
    this.map.panTo({ lat: row.latitude, lng: row.longitude });

    if (this.infowindow && this.infowindow['anchor']) {
      this.infowindow.close();
    }

    this.infowindow = new google.maps.InfoWindow({
      content: `
          <div class="agm-info-window-content">
            <p style="color: #262626; font-size: 16px; text-decoration: underline;">
              <b>Night Driving Details</b>
              </p>

            <b>Time</b>
            <p>${this.timeService.formatDate(row.fixtime)}</p>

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
      path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
      scale: 3,
      strokeColor: '#000000a3',
      strokeWeight: 1.3,
      fillOpacity: 1,
      fillColor: color,
      offset: '10%',
      rotation,
    };
  }

  initializeDevices() {
    this.mapServices.getVehicles().subscribe((data: any) => {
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
