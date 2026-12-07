import { Component, Input, OnChanges, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import * as copy from 'copy-to-clipboard';
import { ActionConfig } from 'src/app/components/custom-table/custom-table.component';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { currentDateHypened, filterAndSplitArray, formatDate, formatTime } from 'src/app/shared/_helperFuctions';
import { ExportExcelService } from 'src/app/shared/export-service';
import { ITripsDetails } from 'src/app/shared/model';
import { tripdetailsColOption } from 'src/app/shared/utils';
import { TimezonePipe } from 'src/app/timezone.pipe';

@Component({
  selector: 'app-events-table',
  templateUrl: './events-table.component.html',
  styleUrls: ['./events-table.component.scss'],
})
export class EventsTableComponent implements OnInit, OnChanges {
  @Input() mobileDevice;
  @Input() showSpinner: boolean;
  @Input() eventsReports: any;
  @Input() tripDetails: ITripsDetails;
  @Input() tripEvents: any;
  @Input() tripType: string;
  @Input() timeTrav: any;
  @Input() callMarkerInfo: (datapoint: any, index: number) => void;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  tableIndex: number = 0;
  exportFileName: string = 'Trip Events';
  exportTitle: string = 'Trip Report';
  columnOption = tripdetailsColOption;
  exportOptions: ActionConfig[] = [];
  filteredEventList: any = [];
  filterBy: string = 'All';
  filterOptions: ActionConfig[] = [
    {
      label: 'All',
      handler: () => {
        this.filterList('all');
        this.filterBy = 'All';
      },
    },
    {
      label: 'Arrived at stop point',
      handler: () => {
        this.filterList('arrived at stop point');
        this.filterBy = 'at stop point ';
      },
    },
    {
      label: 'Arrived at source point',
      handler: () => {
        this.filterList('arrived at source point');
        this.filterBy = 'at source point';
      },
    },
    {
      label: 'Arrived at destination point',
      handler: () => {
        this.filterList('arrived at destination point');
        this.filterBy = 'at destionation point';
      },
    },
    {
      label: 'Connection lost',
      handler: () => {
        this.filterList('connection lost');
        this.filterBy = 'connection lost';
      },
    },
    {
      label: 'Connection restored',
      handler: () => {
        this.filterList('connection restored');
        this.filterBy = 'connection restored';
      },
    },
    {
      label: 'Deviation out',
      handler: () => {
        this.filterList('deviation out');
        this.filterBy = 'deviation out';
      },
    },
    {
      label: 'Deviation in',
      handler: () => {
        this.filterList('deviation in');
        this.filterBy = 'deviation in';
      },
    },
    {
      label: 'Exit stop point',
      handler: () => {
        this.filterList('exit stop point');
        this.filterBy = 'exit stop point';
      },
    },
    {
      label: 'Fro trip start',
      handler: () => {
        this.filterList('fro trip start');
        this.filterBy = 'fro trip start';
      },
    },
    {
      label: 'Trip start',
      handler: () => {
        this.filterList('trip start');
        this.filterBy = 'trip start';
      },
    },
    {
      label: 'Trip end',
      handler: () => {
        this.filterList('trip end');
        this.filterBy = 'trip end';
      },
    },
  ];
  tripReportDetails: any = {};
  tableClicked: boolean = false;
  selectedRow: number = -1;
  isFocused: boolean = true;
  constructor(public matSnackBar: MatSnackBar, public timezonePipe: TimezonePipe, private misc: MiscellaneousService) {}

  ngOnInit(): void {}

  ngOnChanges(changes: SimpleChanges): void {
    let showExpMenu: boolean = false;
    if (changes) {
      if (changes['tripEvents']) {
        let data = this.eventsReports.data;
        let result = filterAndSplitArray(data, 'name', 'fro trip start');
        showExpMenu = result?.subsequent?.length ? true : false;
        this.filteredEventList = data;
      }
      this.exportOptions = [
        {
          label: this.tripType == 'trip start' ? 'Export TO' : 'Export FRO',
          handler: () => {
            this.exportData(this.tripType);
          },
        },
      ];
      if (showExpMenu) {
        this.exportOptions.push({
          label: 'Export TO and FRO',
          handler: (element) => {
            this.exportData();
          },
        });
      }
      let estDistance =
        this.tripDetails?.type == 'two-way'
          ? `${((this.tripDetails?.route?.tileGeofence.distance / 1000) * 2).toFixed(2)}`
          : (this.tripDetails?.route?.tileGeofence.distance / 1000).toFixed(2);

      this.tripReportDetails = {
        tripId: this.tripDetails?.name,
        tripType: this.tripDetails?.type,
        driverInfo: this.tripDetails?.driver,
        status: this.tripDetails?.status.toUpperCase(),
        vehicle: this.tripDetails?.vehicle?.number,
        createdAt: `${this.timezonePipe.transform(this.tripDetails?.createdAt)}`,
        estimatedJourney: this.tripDetails?.estimatedJourneyTime
          ? this.tripDetails?.estimatedJourneyTime + 'mins'
          : '0',
        totalEstimatedDistance: estDistance + 'km',
        estimatedDistance: (this.tripDetails?.route?.tileGeofence?.distance / 1000).toFixed(2) + 'km',
      };
    }
  }
  ngAfterViewInit(): void {
    this.eventsReports.paginator = this.paginator;
  }
  copyCoord(val1, val2) {
    if (val1 && val2) {
      let values = val1 + ', ' + val2;
      copy(values);
      this.matSnackBar.open('Coordinates Copied to Clipboard', 'OK', {
        duration: 1000,
      });
    }
  }

  constructExportObj(item: any, id: number) {
    return {
      'S/N': id + 1,
      Date: item?.eventTime ? formatDate(item?.eventTime) : '--',
      Time: item?.eventTime ? formatTime(item?.eventTime) : '--',
      Event: item?.name ? item?.name : '--',
      Speed: item?.data?.event_attributes && this.verifyJsonObj(item) ? this.verifyJsonParse(item) : '---',
      Address: item?.address ? item?.address : '--',
      Coordinates: item.coordinate ? `${item.coordinate.lat}, ${item.coordinate.long}` : '--',
    };
  }

  exportData(type?: string) {
    let result = filterAndSplitArray(this.filteredEventList, 'name', 'fro trip start');

    const edata: any = [];
    const _rawData: any = [];
    const fileName = `${this.exportFileName}-${currentDateHypened().date}`;
    const udt: any = {
      data: [],
    };
    if (type == 'trip start') {
      result.preceding.forEach((item: any, id: number) => {
        udt.data.push(this.constructExportObj(item, id));
      });

      edata.push(udt);
      edata[0].data.forEach((row: any) => {
        _rawData.push(Object.values(row));
      });
      const padZero = (num) => String(num).padStart(2, '0');

      this.tripReportDetails = {
        ...this.tripReportDetails,
        totalTimeTraveled: this.timeTrav
          ? `${this.timeTrav.days}:${padZero(this.timeTrav.hours)}:${padZero(this.timeTrav.minutes)}:${padZero(
              this.timeTrav.seconds
            )}`
          : '--',
      };
    } else if (type == 'fro trip start') {
      result.subsequent.forEach((item: any, id: number) => {
        udt.data.push(this.constructExportObj(item, id));
      });

      edata.push(udt);
      edata[0].data.forEach((row: any) => {
        _rawData.push(Object.values(row));
      });
      const padZero = (num) => String(num).padStart(2, '0');

      this.tripReportDetails = {
        ...this.tripReportDetails,
        totalTimeTraveled: this.timeTrav
          ? `${this.timeTrav.days}:${padZero(this.timeTrav.hours)}:${padZero(this.timeTrav.minutes)}:${padZero(
              this.timeTrav.seconds
            )}`
          : '--',
      };
    } else {
      this.tripEvents.forEach((item: any, id: number) => {
        udt.data.push(this.constructExportObj(item, id));
      });

      edata.push(udt);
      edata[0].data.forEach((row: any) => {
        _rawData.push(Object.values(row));
      });

      this.tripReportDetails = {
        ...this.tripReportDetails,
        totalTimeTraveled: '--',
      };
    }

    const dataExport = {
      title: this.exportTitle,
      fileName: fileName,
      data: _rawData,
      headers: Object.keys(udt.data[0]),
      details: this.tripReportDetails,
    };
    const exportService = new ExportExcelService();
    exportService.exportExcel(dataExport, {
      adjustColums: this.columnOption,
    });
  }

  verifyJsonObj(item) {
    let value: boolean;
    value = Object.keys(JSON.parse(item?.data?.event_attributes)).length !== 0;
    return value;
  }

  verifyJsonParse(item) {
    let value = null;
    value = JSON.parse(item?.data?.event_attributes)?.speed;
    return value ? this.misc.speedConverter(value) + 'kmph' : '--';
  }

  rowClick(data: any, index: number, event: any) {
    this.tableClicked = true;
    event.preventDefault();
    this.selectedRow = index;
    this.callMarkerInfo(data, index);
  }

  filterList(status: string) {
    if (status === 'all') {
      this.filteredEventList = [...this.eventsReports.data];
    } else {
      this.filteredEventList = this.eventsReports.data.filter((event: any) => event.name === status);
    }
  }
}
