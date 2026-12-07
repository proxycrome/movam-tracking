import { Component, Input, OnInit } from '@angular/core';
import { MatSidenav } from '@angular/material/sidenav';
import { Router } from '@angular/router';
import { MiscellaneousService } from 'src/app/miscellaneous.service';

@Component({
  selector: 'app-side-nav',
  templateUrl: './side-nav.component.html',
  styleUrls: ['./side-nav.component.scss'],
})
export class SideNavComponent implements OnInit {
  @Input() mobileDevice: boolean;
  @Input() misc: any;
  permissions: any = {};
  canViewTrips: boolean = false;
  canViewRoute: boolean = false;
  canViewLocation: boolean = false;
  constructor(public router: Router) {}

  ngOnInit(): void {
    this.permissions = JSON.parse(localStorage.getItem('mov_userDetails'));

    this.canViewTrips = this.permissions.permissions.hasOwnProperty('track_trip_index');
    this.canViewRoute = this.permissions.permissions.hasOwnProperty('track_route_index');
    this.canViewLocation = this.permissions.permissions.hasOwnProperty('track_location_index');
  }
  gotoReport() {
    this.router.navigate(['/report/report-overview']);
  }
  gotoRoute(route, drawer?: MatSidenav) {
    if (this.mobileDevice) {
      drawer ? drawer.close() : '';
    } else {
      drawer ? drawer.open() : '';
    }
    this.router.navigate([`/${route}`]);
  }
}
