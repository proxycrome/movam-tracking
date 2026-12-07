import { Location } from '@angular/common';
import { Component, ElementRef, OnInit, Renderer2, ViewChild } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { ActionConfig } from 'src/app/components/custom-table/custom-table.component';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { RoutesService } from 'src/app/routes-service';
import { formatDate } from 'src/app/shared/_helperFuctions';
import { ILocationList } from 'src/app/shared/model';
import { locationColOption } from 'src/app/shared/utils';

@Component({
  selector: 'app-overview',
  templateUrl: './overview.component.html',
  styleUrls: ['./overview.component.scss'],
})
export class OverviewComponent implements OnInit {
  @ViewChild('locationDetails') locationDetails: ElementRef;
  mobileDevice: boolean;
  menuType: any;
  permissions: any = {};
  displayStyle = 'none';
  locationData: any[] = [];
  isFetching: boolean = false;
  isLoading: boolean = false;
  modalData: any;
  colOption = locationColOption;
  filterOptions: ActionConfig[] = [
    { label: 'All', handler: (element) => {} },
    { label: 'Active', handler: (element) => {} },
    { label: 'Deactivated', handler: (element) => {} },
  ];
  actionConfigs: ActionConfig[] = [];
  viewLocationDetails: boolean = false;
  columns: string[] = ['S/N', 'Location Name', 'Address', 'Created At'];
  filteredLocationList: ILocationList[] = [];
  columnMap: { [key: string]: string } = {
    'S/N': 'id',
    'Location Name': 'name',
    Address: 'address',
    Status: 'status',
    'Created At': 'createdAt',
    Actions: 'actions'
  };
  public notifyCount: any;
  constructor(
    private _location: Location,
    private router: Router,
    public misc: MiscellaneousService,
    private routesService: RoutesService,
    public matSnackBar: MatSnackBar,
    private renderer: Renderer2
  ) {}

  ngOnInit(): void {
    this.permissions = JSON.parse(localStorage.getItem('mov_userDetails'));
    this.responsiveDesign();
    this.getLocations();
    this.viewLocationDetails = this.permissions.permissions.hasOwnProperty('track_location_index');
  }

  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }

  getLocations(filter?: boolean, query?: locationQueryParams) {
    this.checkFilter(filter, true);
    this.routesService.fetchLocations(query).subscribe({
      next: (res) => {
        this.locationData = res.data;
        this.filteredLocationList = [...this.locationData];
        this.locationData.forEach((item) => {
          item.actionConfigs = this.setActionConfigs();
        });
        this.locationData.forEach((_data, i) => {
          _data.id = i + 1;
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

  onApplySearch(event: string): void {
    this.getLocations(true, { search: event, all: true });
  }

  filterList(status: string) {
    if (status === 'all') {
      this.filteredLocationList = [...this.locationData];
    } else {
      this.filteredLocationList = this.locationData.filter((location) => location.status === status);
    }
  }

  setActionConfigs(): ActionConfig[] {
    const actionConfigs: ActionConfig[] = [];
    if (this.viewLocationDetails) {
      actionConfigs.push({ label: 'View Details', handler: (element) => this.viewDetails(element) });
    }

    return actionConfigs;
  }

  viewDetails(data: any) {
    this.showModal();
    this.modalData = data;
  }

  gotoBack() {
    this._location.back();
  }

  showModal() {
    this.renderer.addClass(this.locationDetails.nativeElement, 'show');
    this.renderer.setStyle(this.locationDetails.nativeElement, 'display', 'block');
    this.renderer.setStyle(this.locationDetails.nativeElement, 'opacity', '1');
  }

  hideModal() {
    this.renderer.removeClass(this.locationDetails.nativeElement, 'show');
    this.renderer.setStyle(this.locationDetails.nativeElement, 'display', 'none');
    this.renderer.setStyle(this.locationDetails.nativeElement, 'opacity', '0');
  }

  viewMap() {
    this.router.navigateByUrl(`/locations/map?id=${this.modalData._id}`);
  }

  constructExportObj(item: any, id: number) {
    return {
      'S/N': id + 1,
      'Location Name': item?.name ? item?.name : '--',
      Address: item?.address ? item?.address : '--',
      'Date Created': item?.createdAt ? formatDate(item?.createdAt) : '--',
    };
  }
}

export interface locationQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  all?: boolean;
}
