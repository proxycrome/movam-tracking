import { Component, ElementRef, OnInit, Renderer2, ViewChild } from '@angular/core';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { ReportService } from 'src/app/pages/reports/services/report.service';
import { IRoutesDetails, ISchedules } from 'src/app/shared/model';
import { Location } from '@angular/common';
import { ActionConfig } from 'src/app/components/custom-table/custom-table.component';
import { RoutesService } from 'src/app/routes-service';
import { ROUTE_STATUS_UPDATED } from 'src/app/shared/constants';
import { routeColOption } from 'src/app/shared/utils';
import { formatDate } from 'src/app/shared/_helperFuctions';

@Component({
  selector: 'app-overview',
  templateUrl: './overview.component.html',
  styleUrls: ['./overview.component.scss'],
})

/**
 *  View Route Component
 *  Author: Andrew Wams
 *   @export
 *   @Class
 */
export class OverviewComponent implements OnInit {
  @ViewChild('routeStatus') routeStatus: ElementRef;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  mobileDevice: boolean;
  menuType: any;
  isBusy: boolean = false;
  isFetching: boolean = false;
  isLoading: boolean = false;
  routeList: any[] = [];
  currentPage = 0;
  pageSize: number = 50;
  reportType: any;
  permissions: any = {};
  itemDetails: any;
  filteredRouteList: IRoutesDetails[] = [];
  canEditRoute: boolean = false;
  canCreateRoute: boolean = false;
  canViewRouteDetails: boolean = false;
  displayedColumns: string[] = ['Route Name', 'Source Point', 'Stop Point(s)', 'Destination Point', 'Status', 'Created At'];
  actionConfigs: ActionConfig[] = [];
  colOption = routeColOption;
  public notifyCount: any;

  constructor(
    public misc: MiscellaneousService,
    private _location: Location,
    private router: Router,
    public matSnackBar: MatSnackBar,
    private routesService: RoutesService,
    private renderer: Renderer2
  ) {}

  ngOnInit(): void {
    this.permissions = JSON.parse(localStorage.getItem('mov_userDetails'));
    this.responsiveDesign();
    this.initialize();
    this.getRoutes();
    this.canEditRoute = this.permissions.permissions.hasOwnProperty('track_route_edit');
    this.canCreateRoute = this.permissions.permissions.hasOwnProperty('track_route_create');
    this.canViewRouteDetails = this.permissions.permissions.hasOwnProperty('track_route_index');
  }

  columnMap: { [key: string]: string } = {
    'Route Name': 'name',
    'Source Point': `sourcePoint.name`,
    'Stop Point(s)': 'stopPoint.length',
    'Destination Point': 'destinationPoint.name',
    Status: 'status',
    'Created At': 'createdAt',
    Actions: 'actions',
  };

  filterOps: ActionConfig[] = [
    { label: 'All', handler: (element) => this.filterList('all') },
    { label: 'Active', handler: () => this.filterList('active') },
    { label: 'Deactivated', handler: () => this.filterList('deactivated') },
  ];

  viewDetail(queryparam: string) {
    this.router.navigateByUrl(`/routes/details?id=${queryparam}`);
  }

  editRoute(queryparam: string) {
    this.router.navigateByUrl(`/routes/create?id=${queryparam}`);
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

  getRoutes(filter?: boolean, query?: routeQueryParams) {
    this.checkFilter(filter, true);
    this.routesService.fetchRoutes(query).subscribe({
      next: (res) => {
        this.routeList = res.data;
        this.filteredRouteList = [...this.routeList];
        this.routeList.forEach((item) => {
          item.actionConfigs = this.setActionConfigs(item);
        });
        this.checkFilter(filter, false);
      },
      error: (error) => {
        if (error.error) {
          this.matSnackBar.open(error.error, 'OK', {
            duration: 2500,
            verticalPosition: 'top',
          });
        } else {
          this.matSnackBar.open(error.message, 'OK', {
            duration: 2500,
            verticalPosition: 'top',
          });
        }
      },
    });
  }

  checkFilter(filter: boolean, status: boolean) {
    if (filter) {
      this.isLoading = status;
    } else {
      this.isFetching = status;
    }
  }

  onApplySearch(event: string) {
    this.getRoutes(true, { search: event, all: true });
  }
  setActionConfigs(text: IRoutesDetails): ActionConfig[] {
    const actionConfigs: ActionConfig[] = [];

    if (!text) return actionConfigs;

    const statusActionMap: {
      [key: string]: Array<{ condition: boolean; label: string; handler: (id: string) => void }>;
    } = {
      active: [
        { condition: this.canViewRouteDetails, label: 'View Details', handler: (id) => this.viewDetail(id) },
        { condition: this.canEditRoute, label: 'Edit', handler: (id) => this.editRoute(id) },
        { condition: true, label: 'Deactivate', handler: (id) => this.getItemDetails(id) },
      ],
      deactivated: [
        { condition: this.canViewRouteDetails, label: 'View Details', handler: (id) => this.viewDetail(id) },
        { condition: true, label: 'Activate', handler: (id) => this.getItemDetails(id) },
      ],
    };

    const actions = statusActionMap[text.status] || [];

    actions.forEach((action) => {
      if (action.condition) {
        actionConfigs.push({ label: action.label, handler: (element) => action.handler(element._id) });
      }
    });

    return actionConfigs;
  }

  showModal() {
    this.renderer.addClass(this.routeStatus.nativeElement, 'show');
    this.renderer.setStyle(this.routeStatus.nativeElement, 'display', 'block');
    this.renderer.setStyle(this.routeStatus.nativeElement, 'opacity', '1');
  }
  hideModal() {
    this.renderer.removeClass(this.routeStatus.nativeElement, 'show');
    this.renderer.setStyle(this.routeStatus.nativeElement, 'display', 'none');
    this.renderer.setStyle(this.routeStatus.nativeElement, 'opacity', '0');
  }
  getItemDetails(id: any) {
    if (id !== undefined) {
      this.itemDetails = this.routeList.find((item) => item._id === id);

      this.showModal();
    }
  }
  resetStatus(status: string, id: string) {
    this.isBusy = true;

    this.routesService.updateRouteStatus(status, id).subscribe({
      next: (res) => {
        this.isBusy = false;
        this.matSnackBar.open(ROUTE_STATUS_UPDATED, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.hideModal();
        this.getRoutes();
      },
      error: (err) => {
        this.matSnackBar.open(err.error, 'OK', {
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
  filterList(status: string) {
    if (status === 'all') {
      this.filteredRouteList = [...this.routeList];
    } else {
      this.filteredRouteList = this.routeList.filter((route) => route.status === status);
    }
  }
  constructExportObj(item: any, id: number) {
    return {
      'S/N': id + 1,
      'Route Name': item?.name ? item?.name : '--',
      'Source Point': item?.sourcePoint?.name ? item?.sourcePoint?.name : '--',
      'Count Of Stop Point(s)': item?.stopPoint ? item?.stopPoint.length : '--',
      'Destination Point': item?.destinationPoint?.name ? item?.destinationPoint?.name : '--',
      Status: item.status ? item.status : '--',
      'Date Created': item?.createdAt ? formatDate(item?.createdAt) : '-',
    };
  }
}

export interface routeQueryParams {
  page?: number;
  limit?: number;
  all?: boolean;
  search?: string;
}
