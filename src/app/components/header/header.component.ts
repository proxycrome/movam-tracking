import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatDrawer, MatSidenav } from '@angular/material/sidenav';
import { Router } from '@angular/router';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { MapComponent } from 'src/app/pages/map/map.component';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
})
export class HeaderComponent implements OnInit {
  @Input() drawer: any;
  @Input() notification: any;
  @Input() screen: any;
  @Input() mobileDevice: boolean = false;
  @Input() menuType: any;
  @Input() notifyCount: any;
  @Input() showLiveDataOriginal: any;
  @Output() openBtmSheet = new EventEmitter();
  @Output() getPoiVeh = new EventEmitter();
  @Output() liveDevice = new EventEmitter();
  @Output() showDirections = new EventEmitter();
  @Output() showPoi = new EventEmitter();
  @Output() showMenuType = new EventEmitter();
  arr: any[] = [];
  isChecked = false;
  mapLat: any;
  mapLng: any;
  lat: any;
  lng: any;
  changeMenuLtIsActive: boolean;

  hasBackdrop: false;
  isDownloadActive: boolean = false;
  isFileDownloading: boolean = false;
  permissions: any = {};
  canViewTrips: boolean = false;
  canViewRoute: boolean = false;
  canViewLocation: boolean = false;
  public hideR: boolean;
  public showPOI: boolean;
  constructor(public bottomSheet: MatBottomSheet, public router: Router, public misc: MiscellaneousService) {}

  ngOnInit(): void {
    this.responsiveDesign();
    this.showPOI = this.router.url.includes('home');
    this.permissions = JSON.parse(localStorage.getItem('mov_userDetails'));

    this.canViewTrips = this.permissions.permissions.hasOwnProperty('track_trip_index');
    this.canViewRoute = this.permissions.permissions.hasOwnProperty('track_route_index');
    this.canViewLocation = this.permissions.permissions.hasOwnProperty('track_location_index');
  }

  changeMenuType(type, drawer?: MatSidenav, evt?) {
    // CHANGES THE MENU TYPE
    this.menuType = type;
    this.arr = [];
    this.isChecked = false;
    if (this.mobileDevice) {
      drawer ? drawer.close() : '';
      if (this.menuType == 'lt') {
        this.showDirections.emit(false);
        this.hideR = true;
        this.screen = 'Live Tracking';
        this.showPoi.emit(false);
        this.mapLat = this.lat;
        this.mapLng = this.lng;
        this.changeMenuLtIsActive = true;
        this.showMenuType.emit(this.menuType);
      } else if (this.menuType == 'poi') {
        this.getPoiVeh.emit(true);
        this.showDirections.emit(false);
        this.showPoi.emit(true);
        this.liveDevice.emit(null);
        this.mapLat = this.lat;
        this.mapLng = this.lng;
        this.showMenuType.emit(this.menuType);
      }
      this.openBtmSheet.emit(true);
    } else {
      // drawer ? drawer.open() : '';
      if (this.menuType == 'poi') {
        this.screen = 'Point of Interest';
        this.showMenuType.emit(this.menuType);
        this.getPoiVeh.emit(true);
        this.showDirections.emit(false);
        this.showPoi.emit(true);
        this.mapLat = this.lat;
        this.mapLng = this.lng;
      } else if (this.menuType == 'lt') {
        this.showMenuType.emit(this.menuType);
        this.showDirections.emit(false);
        this.hideR = true;
        this.showPoi.emit(false);
        this.mapLat = this.lat;
        this.mapLng = this.lng;
        this.changeMenuLtIsActive = true;
      }
    }
    // this.misc.emitEvent({ event: 'routeChange', type: this.menuType });
  }
  responsiveDesign() {
    if (window.innerWidth < 600) {
      this.mobileDevice = true;
      this.misc.isMobile = true;
    } else if (window.innerWidth < 960) {
      this.misc.isMobile = false;
      this.mobileDevice = false;
    } else {
      this.misc.isMobile = false;
      this.mobileDevice = false;
    }
  }
  gotoReport() {
    this.router.navigate(['/report/report-overview']);
  }
  notificationCount(data) {
    this.notifyCount = data;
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
