import { SharedService } from 'src/app/shared/shared.service';
import { ISchedules } from 'src/app/shared/model';
import { AfterViewInit, Component, OnChanges, OnInit, SimpleChange, ViewChild } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { Location } from '@angular/common';
import { ReportService } from '../../services/report.service';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { FormBuilder, FormGroup } from '@angular/forms';

@Component({
  selector: 'app-view-warehouse-reports',
  templateUrl: './view-warehouse-reports.component.html',
  styleUrls: ['./view-warehouse-reports.component.scss'],
})
export class ViewWarehouseReportsComponent implements OnInit, AfterViewInit {
  @ViewChild('closebtn1') closebtn1: any;
  @ViewChild('closebtn2') closebtn2: any;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  mobileDevice: boolean;
  menuType: any;
  isBusy: boolean = false;
  isFetching: boolean = false;
  fetchingReports: boolean = false;
  reportList: any[] = [];
  currentPage = 0;
  pageSize: number = 50;
  itemDetails: any;
  reportType: any;
  permissions: any = {};
  statusItems: string[] = ['pending', 'in-progress', 'completed', 'failed'];
  reportClasses: string[] = ['on-demand', 'scheduled'];
  public notifyCount: any;
  public dataSource: MatTableDataSource<any> = new MatTableDataSource();
  reportForm: FormGroup;

  constructor(
    public misc: MiscellaneousService,
    private _location: Location,
    private router: Router,
    private reportServe: ReportService,
    private matSnackBar: MatSnackBar,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.permissions = JSON.parse(localStorage.getItem('mov_userDetails'));
    this.responsiveDesign();
    this.initialize();
    this.getAllReports();
    this.reportForm = this.fb.group({
      name: [null],
      status: [null],
      reportClass: [null],
    });
  }

  displayedColumns = ['sn', 'report name', 'report type', 'duration', 'report class', 'created at', 'status', 'action'];

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
  }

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

  onDownload(data: any) {
    var temp = 'data:application/vnd.ms-excel;base64,' + encodeURIComponent(data.report);
    var download = document.createElement('a');
    download.href = temp;
    download.download = `${data.reportType + ' report'} - ${new Date().toISOString()}.xlsx`;
    document.body.appendChild(download);
    download.click();
    document.body.removeChild(download);
  }

  pageChanged(event: PageEvent) {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    if(this.filterValid) {
      this.triggerSearch()
    } else {
      this.getAllReports();
    }
  }

  filterValid() {
    return (
      this.reportForm.controls['name'].value ||
      this.reportForm.controls['status'].value ||
      this.reportForm.controls['reportClass'].value
    );
  }

  onRefresh() {
    this.getAllReports(); 
    this.reportForm.reset();
  }

  getAllReports() {
    this.isFetching = true;
    this.reportServe.fetchReportRequests().subscribe(
      (res: any) => {
        this.isFetching = false; 
        this.reportList = res.data.map((data, i) => {
          return {
            ...data,
            reportId: i + 1,
          };
        });
        
        this.dataSource = new MatTableDataSource(this.reportList);
        this.paginator.pageIndex = this.currentPage;
        this.paginator.length = this.reportList.length;
        this.dataSource.paginator = this.paginator;
      },
      (error) => {
        this.isFetching = false;
      },
      () => {
        this.isFetching = false;
      }
    );
  }

  triggerSearch() {
    this.fetchingReports = true;
    this.reportServe.filteredReportRequests(this.reportForm.getRawValue()).subscribe({
      next: (res) => {
        this.fetchingReports = false;
        this.reportList = res.data.map((data, i) => {
          return {
            ...data,
            reportId: i + 1,
          };
        });

        this.dataSource = new MatTableDataSource(this.reportList);
        this.paginator.pageIndex = this.currentPage;
        this.paginator.length = this.reportList.length;
        this.dataSource.paginator = this.paginator;
      },
      error: (err) => {
        this.fetchingReports = false;
      },
      complete: () => {
        this.fetchingReports = false;
      },
    });
  }

  getItemDetails(id: number) {
    this.itemDetails = this.reportList.find((i) => i.id === id);
    if (typeof this.itemDetails === 'undefined') {
      this.itemDetails = null;
      return this.itemDetails;
    }
  }

  retryReport() {
    this.isBusy = true;
    const payload = {
      requestId: this.itemDetails.id,
    };

    this.reportServe.retryFailedReport(payload).subscribe({
      next: (res: any) => {
        this.isBusy = false;
        this.closebtn2._elementRef.nativeElement.click();
        this.matSnackBar.open(res.message, 'OK', {
          duration: 3000,
          verticalPosition: 'top',
        });
        this.getAllReports();
      },
      error: (error) => {
        this.isBusy = false;
        this.matSnackBar.open(error.message, 'OK', {
          duration: 2000,
          verticalPosition: 'top',
        });
      },
      complete() {
        this.isBusy = false;
      },
    });
  }
}
