import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { MapsServices } from 'src/app/maps.services';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { Location } from '@angular/common';
import { reportTableList } from 'src/app/shared/_helperFuctions';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
@Component({
  selector: 'app-report-overview',
  templateUrl: './report-overview.component.html',
  styleUrls: ['./report-overview.component.scss'],
})
export class ReportOverviewComponent implements OnInit {
  @ViewChild(MatPaginator) paginator: MatPaginator;
  mobileDevice: boolean;
  menuType: any;
  data = reportTableList;
  currentPage = 0;
  pageSize: number = 50;
  permissions: any = {};
  public notifyCount: any;
  public dataSource: MatTableDataSource<any> = new MatTableDataSource();

  constructor(
    public misc: MiscellaneousService,
    private _location: Location,
    private router: Router,
    public matSnackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.responsiveDesign();
    this.initialize();
    this.permissions = JSON.parse(localStorage.getItem('mov_userDetails'));
  }
  displayedColumns = ['sn', 'name', 'action'];
  initialize() {
    this.dataSource = new MatTableDataSource(this.data);
  }
  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }
  gotoReport() {
    this.router.navigate(['/report/report-overview']);
  }
  gotoRoute() {
    this._location.back();
  }
}
