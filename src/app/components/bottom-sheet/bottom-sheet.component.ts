import { Component, Inject, OnInit, Output, ViewChild } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatDialog } from '@angular/material/dialog';
import { DialogComponent } from '../dialog/dialog.component';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { Subscription } from 'rxjs';
import { MapsServices } from 'src/app/maps.services';
import { MarkerService } from 'src/app/shared/marker.service';

@Component({
  selector: 'app-bottom-sheet',
  templateUrl: './bottom-sheet.component.html',
  styleUrls: ['./bottom-sheet.component.scss'],
})
export class BottomSheetComponent implements OnInit {
  allPoiMobileBSubjectSub: Subscription;
  menuType: any = 'lt';
  mobileDevice: boolean;
  tabDevice: boolean;
  showLiveData: any;
  poiData: any;
  currY: any = 0;
  prevY: any = 0;
  diff: any = 0;
  bottomSheetHeight: any = 0;
  isChecked: boolean = false;
  arr: any = [];
  ltGrpoups: any = [];
  groupname: any;
  markers: any = [];
  fromDate: any;
  toDate: any;
  maxdateFrom: any;
  maxdateTo: any;
  markerRef: any;

  constructor(
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: any,
    public matBottomSheet: MatBottomSheetRef,
    public dialog: MatDialog,
    private mapsServices: MapsServices,
    public markerService: MarkerService,
    public misc: MiscellaneousService
  ) {}

  //	map:MapComponent;

  ngOnInit(): void {
    this.responsiveDesign();
    this.menuType = this.data.menutype;
    // this.livetrack();
    this.poi();
    this.catchEvents(); //OBSERVER INITIATED TO CATCH ALL CUSTOM EVENTS

    this.allPoiMobileBSubjectSub = this.mapsServices.allPoiMobileBSubject.subscribe((allPoiFromParentComp) => {
      if (allPoiFromParentComp.length) {
        this.poiData = allPoiFromParentComp;
      }
    });
  }

  deletePOI(event) {
    this.mapsServices.poiDelete(event).subscribe(
      (data) => {
        this.poiData = [];
        this.poiGetRequest();
        this.misc.openSnackBar('POI removed successfully!', 'OK', 3000);
      },
      (err) => {
        this.misc.openSnackBar('Failed to remove POI!', 'OK', 3000);
      }
    );
  }

  poiGetRequest(id?: any) {
    this.mapsServices.poiGet().subscribe((data: any) => {
      this.mapsServices.updatePoiDataSourceBSubject.next(data);
      data.map((poi, i) => {
        poi.no = i + 1;
        poi.fill = '#262626';
        poi.strokeColor = '#262626';
      });

      this.poiData = data;
      //use bSubject to update allPOI in map.component.ts
      // this.mapsServices.poiDataMobileBSubject.next(this.poiData)
      this.mapsServices.poiDataMobileBSubject.next({ poiData: this.poiData, fromMobile: true });
      if (id) {
        if (id === 'latest') {
          this.poiData = [data[0]];
        } else {
          this.poiData = data.filter((poi) => {
            return poi.id === id;
          });
        }
      }
    });
  }

  livetrack() {
    this.mapsServices.getLiveTacking().subscribe((data: any) => {
      this.showLiveData = data.response.data;
    });
  }

  poi() {
    this.mapsServices.poiGet().subscribe((data: any) => {
      data.map((poi, i) => {
        poi.no = i + 1;
        poi.fill = '#262626';
        poi.strokeColor = '#262626';
      });

      this.poiData = data;
    });
  }

  catchEvents() {
    // FUNCTION OBSERVERS ALL THE CUSTOM EVENTS FIRED AND HANDLES THEM ACCORDING TO CONDITIONS
    this.misc.listen().subscribe((data) => {
      if (data.type === 'back-tracking') {
        // EVENT WHEN BACK TRACKING VEHICLE IS CLIKED
        let ev = { event: 'showHistory', data: data.event };
        this.matBottomSheet.dismiss(ev);
      }
    });
  }
  addPolygon(type) {
    this.misc.emitEvent({ event: 'add-polygon', type: type });
  }

  responsiveDesign() {
    if (window.innerWidth < 600) {
      this.mobileDevice = true;
      this.tabDevice = false;
    } else if (window.innerWidth < 960) {
      this.tabDevice = true;
      this.mobileDevice = false;
    } else {
      this.tabDevice = false;
      this.mobileDevice = false;
    }
  }

  displayBData(event) {
    this.misc.emitDirections({ type: 'directions', data: event });
  }
  getValue(event) {
    if (event) {
      this.arr.push(event);
    } else {
      this.arr.splice(event, 1);
    }
    if (this.arr.length) {
      this.isChecked = true;
    } else {
      this.isChecked = false;
    }
  }
  createGroup() {
    this.dialog
      .open(DialogComponent, {
        width: '300px',
        autoFocus: false,
        data: {
          title: 'add',
        },
      })
      .afterClosed()
      .subscribe((data) => {
        if (data) {
          this.groupname = data.value;
        }
      });
  }
  updateRealtime(event) {}
  assessHeight(currY, currX) {
    let centerWidth = window.innerWidth / 2;
    let yPixel = currX / currY;
  }
  move(e, el, arw) {
    this.prevY = this.currY;
    this.currY = e.pointerPosition.y;
    let fullH = window.innerHeight;
    this.bottomSheetHeight = document.getElementsByClassName('mat-bottom-sheet-container')[0].clientHeight;
    if (this.bottomSheetHeight === fullH) {
      document.getElementById('drg-icon').style.transform = 'translate(-50%, 0) rotate(180deg)';
    } else {
      document.getElementById('drg-icon').style.transform = 'translate(-50%, 0)';
    }
    if (this.currY > 75) document.getElementById(el).style.height = fullH - this.currY + 'px';

    let btmH = parseInt(document.getElementById(el).style.height);
    if (btmH < 100) {
      this.matBottomSheet.dismiss();
      document.getElementById(arw).style.display = 'none';
    }
  }
  // showVehicle(data) {
  //   // this.markerService.setFocusMarker(data);
  //   console.log('yessir', data);

  //   this.misc.emitEvent({ event: data, type: 'show-vehicle' });
  // }

  showVehicle(data) {
    this.markerService.map.panTo([data.device.latitude, data.device.longitude]);
    this.markerService.map.setView([data.device.latitude, data.device.longitude], 20);
    setTimeout(() => {
      this.markerRef = this.markerService.markers[data.id];
      let isPopupOpen = this.markerRef.isPopupOpen();
      if (!isPopupOpen) {
        this.markerRef.openPopup();
      }
    }, 500);
  }

  changeMenuType(evt?) {
    if (evt) {
      this.misc.emitEvent({ event: evt, type: 'lt-to-bt' });
    } else {
      this.misc.emitEvent({ event: undefined, type: 'bt-to-lt' });
    }
  }

  setMarkers(markers) {
    //SET MARKERS FOR THE MAP ACCORDING TO THE DEVICE LOCATION
    this.markers = markers;
  }

  /*---------------------------------BackTracking Implementation----------------------------------------*/

  FromDate() {
    let newdate = new Date();
    let fixDate =
      newdate.getFullYear() +
      '/' +
      (newdate.getMonth() + 1 > 10 ? newdate.getMonth() + 1 : '0' + (newdate.getMonth() + 1)) +
      '/' +
      (newdate.getDate() > 10 ? newdate.getDate() : '0' + newdate.getDate());
    let yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    let fixDate1 =
      yesterdayDate.getFullYear() +
      '/' +
      (yesterdayDate.getMonth() + 1 > 10 ? yesterdayDate.getMonth() + 1 : '0' + (yesterdayDate.getMonth() + 1)) +
      '/' +
      (yesterdayDate.getDate() > 10 ? yesterdayDate.getDate() : '0' + yesterdayDate.getDate());
    this.fromDate = new Date(fixDate1);
    this.toDate = new Date(fixDate);
  }

  maxDate() {
    var todaysDate = new Date(); // Gets today's date
    var year = todaysDate.getFullYear(); // YYYY
    var month = ('0' + (todaysDate.getMonth() + 1)).slice(-2); // MM
    var day = ('0' + todaysDate.getDate()).slice(-2); // DD
    var maxDate = year + '-' + month + '-' + day; // Results in "YYYY-MM-DD" for today's date
    this.maxdateTo = maxDate;
    todaysDate = new Date(); // Gets today's date
    todaysDate.setDate(todaysDate.getDate() - 1);
    year = todaysDate.getFullYear(); // YYYY
    month = ('0' + (todaysDate.getMonth() + 1)).slice(-2); // MM
    day = ('0' + todaysDate.getDate()).slice(-2); // DD
    maxDate = year + '-' + month + '-' + day; // Results in "YYYY-MM-DD" for today's date
    this.maxdateFrom = maxDate;
  }

  backtrackingVehicle: any = 'initial';
  // @ViewChild(BackTrackingComponent) childComp: BackTrackingComponent;

  openDownloadMenu() {
    this.misc.emitEvent({ event: 'download', type: 'download-bt' });
  }

  ngOnDestroy() {
    if (this.allPoiMobileBSubjectSub) {
      this.allPoiMobileBSubjectSub.unsubscribe();
    }
  }
}
