import { SharedService } from 'src/app/shared/shared.service';
import { ISchedules } from 'src/app/shared/model';
import { Component, OnInit, ViewChild } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { Location } from '@angular/common';
import { ReportService } from '../../services/report.service';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { BehaviorSubject } from 'rxjs';

@Component({
  selector: 'app-view-schedules',
  templateUrl: './view-schedules.component.html',
  styleUrls: ['./view-schedules.component.scss'],
})
export class ViewSchedulesComponent implements OnInit {
  @ViewChild('closebtn1') closebtn1: any;
  @ViewChild('closebtn2') closebtn2: any;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  mobileDevice: boolean;
  menuType: any;
  isBusy: boolean = false;
  isFetching: boolean = false;
  scheduleList: any[] = [];
  currentPage = 0;
  pageSize: number = 50;
  itemDetails: ISchedules;
  reportType: any;
  permissions: any = {};
  public notifyCount: any;
  public dataSource: MatTableDataSource<any> = new MatTableDataSource();

  constructor(
    public misc: MiscellaneousService,
    private _location: Location,
    private router: Router,
    private reportServe: ReportService,
    public matSnackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.permissions = JSON.parse(localStorage.getItem('mov_userDetails'));
    this.responsiveDesign();
    this.initialize();
    this.getAllSchedules();
  }
  displayedColumns = [
    'sn',
    'report type',
    'schedule name',
    'frequency',
    'recurring',
    'start duration',
    'end duration',
    'status',
    'action',
  ];

  initialize() {}
  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }
  gotoBack() {
    this._location.back();
  }
  gotoReport() {
    this.router.navigate(['/report/report-overview']);
  }
  getItemDetails(id: number) {
    this.itemDetails = this.scheduleList.find((i) => i._id === id);
    if (typeof this.itemDetails === 'undefined') {
      this.itemDetails = null;
      return this.itemDetails;
    }
  }
  goToLink() {
    this.reportType = this.itemDetails.reportType.split(' ');

    const link = this.isReportTypeInclusive(this.reportType.join('-'))
      ? '/schedules/custom'
      : '/schedules/create-schedule';
    this.router.navigate([`${link}`], {
      queryParams: {
        type: this.getQueryParams(this.reportType.join('-')),
        id: this.itemDetails._id,
      },
    });
  }
  pageChanged(event: PageEvent) {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.getAllSchedules();
  }
  getAllSchedules() {
    this.isFetching = true;
    this.reportServe.fetchAllSchedules().subscribe(
      (res) => {
        this.isFetching = false;
        this.scheduleList = res.data;
        this.dataSource = new MatTableDataSource(this.scheduleList);
        this.paginator.pageIndex = this.currentPage;
        this.paginator.length = this.scheduleList.length;
      },
      (error) => {
        this.isFetching = false;
      },
      () => {
        this.isFetching = false;
      }
    );
  }
  isReportTypeInclusive = (type: any) => {
    switch (type) {
      case (type = 'combined-history-and-parking'):
        return true;
      case (type = 'customized-stoppage-and-distance'):
        return true;
      case (type = 'vehicle-utilization'):
        return true;
      default:
        return false;
    }
  };
  getQueryParams = (type) => {
    let res: string = type;
    let text = type;
    switch (text) {
      case (text = 'combined-history-and-parking'):
        res = 'customized-report';
        return res.replace(/text/gi, res);
      case (text = 'customized-stoppage-and-distance'):
        res = 'customized-report';
        return res.replace(/text/gi, res);
      case (text = 'vehicle-utilization'):
        res = 'management-report';
        return res.replace(/text/gi, res);
      default:
        return type;
    }
  };
  confirmDelete() {
    this.isBusy = true;
    this.reportServe.deleteSchedule(this.itemDetails._id).subscribe({
      next: (res) => {
        this.isBusy = false;
        this.matSnackBar.open(res.message, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.closebtn1._elementRef.nativeElement.click();
        this.getAllSchedules();
      },
      error: (err) => {
        this.matSnackBar.open(err.message, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
      },
      complete: () => {
        this.isBusy = false;
      },
    });
  }
  resetStatus(type: string) {
    this.isBusy = true;
    const payload = {
      active: type == 'deactivate' ? false : true,
    };
    this.reportServe.statusReset(this.itemDetails._id, payload).subscribe({
      next: (res) => {
        this.isBusy = false;
        this.matSnackBar.open(res.message, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.closebtn2._elementRef.nativeElement.click();
        this.getAllSchedules();
      },
      error: (err) => {
        this.matSnackBar.open(err.message, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
      },
      complete: () => {
        this.isBusy = false;
      },
    });
  }
}
