import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { MatDrawer, MatSidenav } from '@angular/material/sidenav';
import { Router } from '@angular/router';
@Component({
  selector: 'app-sidenav',
  templateUrl: './sidenav.component.html',
  styleUrls: ['./sidenav.component.scss'],
})
export class SidenavComponent implements OnInit {
  @ViewChild('drawer') drawer: any;
  // @Output() openNav = new EventEmitter();
  @Input() showLiveDataOriginal: any;
  @Input() screen: any;
  @Output() showPoi = new EventEmitter();
  @Output() showDirections = new EventEmitter();
  @Output() showMenuType = new EventEmitter();
  @Output() getPoiVeh = new EventEmitter();
  @Output() openBtmSheet = new EventEmitter();
  @Output() liveDevice = new EventEmitter();
  mobileDevice: boolean;
  tabDevice: boolean;
  menuType: any;
  notifyCount: any;
  isChecked = false;
  mapLat: any;
  mapLng: any;
  lat: any;
  lng: any;
  changeMenuLtIsActive: boolean;

  public hideR: boolean;
  public showPOI: boolean;

  constructor(public misc: MiscellaneousService, public router: Router) {}

  ngOnInit(): void {}
  responsiveDesign() {
    if (window.innerWidth < 600) {
      this.mobileDevice = true;
      this.misc.isMobile = true;
      this.tabDevice = false;
    } else if (window.innerWidth < 960) {
      this.misc.isMobile = false;
      this.tabDevice = true;
      this.mobileDevice = false;
    } else {
      this.misc.isMobile = false;
      this.tabDevice = false;
      this.mobileDevice = false;
    }
  }
  notificationCount(data) {
    this.notifyCount = data;
  }
  changeMenuType(type, drawer?: MatSidenav, evt?) {
    // CHANGES THE MENU TYPE
    this.menuType = type;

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
      drawer ? drawer.open() : '';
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
  gotoReport(type) {
    this.router.navigate(['/report'], {
      state: { data: { type, vehicles: this.showLiveDataOriginal } },
      queryParams: { type },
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
}
