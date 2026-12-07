import {
  Component,
  OnInit,
  Output,
  EventEmitter,
  Input,
  SimpleChange,
  AfterViewInit,
  OnDestroy,
  NgZone,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  AfterContentChecked,
  OnChanges,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { MapsServices } from '../../../../maps.services';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DialogComponent } from '../../../../components/dialog/dialog.component';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { SocketIOService } from 'src/app/socketio.service';
import { MatTableDataSource } from '@angular/material/table';
import { TimeService } from '../../../../time.service';
import { Subscription } from 'rxjs';
import { Router } from '@angular/router';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import * as copy from 'copy-to-clipboard';
import { truckConnLost, truckIdle, truckOffline, truckOnline } from '../../../../shared/icons_object';
import { WebsocketService } from '../../../../shared/websocket.service';
import { auditTime, throttleTime, sampleTime } from 'rxjs/operators';
import { MarkerService } from 'src/app/shared/marker.service';
import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
@Component({
  selector: 'app-live-tracking',
  templateUrl: './live-tracking.component.html',
  styleUrls: ['./live-tracking.component.scss'],
})
export class LiveTrackingComponent implements OnInit, AfterContentChecked, OnChanges, OnDestroy {
  @Output() isChecked = new EventEmitter<boolean>();
  @Input() group: any;
  @Output() focusDevice = new EventEmitter<any>();
  @Output() markersEv = new EventEmitter<any>();
  @Output() gotoBT = new EventEmitter<any>();
  @Output() getLiveData = new EventEmitter<any>();
  @ViewChild(CdkVirtualScrollViewport) viewport: CdkVirtualScrollViewport;
  originalAllDevices = [];
  allDevicesChecked: boolean;
  firstTimeSearchAfterVehFilterClick: boolean;
  selectedStatus: any;
  searchField: any = '';
  isFocused: boolean = true;
  onHover: boolean[] = [];
  changeImage: boolean;
  allDevices: any;
  changeCheck: any = [];
  dataSource: any;
  isShipment = localStorage.getItem('mov_track_shipment');
  shipmentId = localStorage.getItem('mov_shipment_id');
  truckOnline = truckOnline;
  truckIdle = truckIdle;
  truckOffline = truckOffline;
  truckConnLost = truckConnLost;
  allMarkers: any = [];
  selectedVehicles: any = [];
  allSelected: boolean = false;
  beforeSelectionDevices: any = [];
  isInitiated: boolean;
  throtthleValue: number;
  scrollViewBSubject: Subscription;
  selectedRow: any;
  private realtimeVehiclesSub: Subscription;
  private statusSubscription: Subscription;
  public displayGroupData: any = [];
  public vehicleInput: any;
  public dets: any;

  constructor(
    public misc: MiscellaneousService,
    private ms: MapsServices,
    public matDialog: MatDialog,
    public bottomSheet: MatBottomSheet,
    public socket: SocketIOService,
    public matSnackBar: MatSnackBar,
    private mapService: MapsServices,
    public TimeService: TimeService,
    private router: Router,
    private zone: NgZone,
    private webss: WebsocketService,
    private cdRef: ChangeDetectorRef,
    private markerService: MarkerService
  ) {
    this._getRealtimeVehicles();
  }

  ngOnInit(): void {
    this.initializeVehicles();
    setTimeout(() => {
      this.webss.connectWs();
    }, 3000);
    this.statusSubscription = this.mapService.statusFilterBSubject.subscribe((status) => {
      if (status) {
        this.triggerStatusFilter(status);
      }
    });
    // this.webss.checkConnection();
  }

  ngAfterContentChecked() {
    this.cdRef.detectChanges();
  }
  ngAfterViewInit() {
    this.scrollViewBSubject = this.markerService.liveTrackingScrollViewValue.subscribe((item) => {
      if (item) {
        this.viewport?.scrollToIndex(item[0], 'auto');
        this.selectedRow = item[1];
      }
    });
  }
  ngOnDestroy() {
    if (this.realtimeVehiclesSub) {
      if (this.webss.ws) {
        this.webss.close();
      }
      this.realtimeVehiclesSub.unsubscribe();
    }
    this.statusSubscription.unsubscribe();
    this.scrollViewBSubject.unsubscribe();
  }
  ngOnChanges(changes: SimpleChanges): void {}

  truckDetails: any = [
    'Vehicle Number',
    'Driver',
    'Last Updated',
    'Battery Level',
    'Signal Strength',
    'Ignition',
    'Power Status',
  ];

  _getRealtimeVehicles() {
    this.realtimeVehiclesSub = this.webss.traccarsocket.pipe().subscribe((res: any) => {
      if (res !== undefined) {
        if ((this.allDevices && this.allDevices.length) || this.originalAllDevices?.length) {
          this._updateVehicle(res);
        }
      }
    });
  }
  async initializeVehicles() {
    // GET ALL THE LIVE TRACKING VEHICLES
    this.mapService.getVehicles().subscribe(async (data: any) => {
      if (data?.response?.data?.length == 0) {
        this.allDevices = data.response.data;
        this.misc.emitEvent({ event: this.allDevices, type: 'socket-liveTrack', apiReq: true });
      } else {
        let d = localStorage.getItem('mov_vehicleDetails')
          ? JSON.parse(localStorage.getItem('mov_vehicleDetails'))
          : [];
        const all: any = await this.matchDevice(data.response.data, d);
        localStorage.setItem('mov_vehicleDetails', JSON.stringify(all));
        let allVeh: any = await this.deviceWithVehicle(all);
        let temp: any = (await this.updateLastSeen(allVeh)) || [];
        this.triggerStatusFilter('reset', temp);
        this.allDevices = this.allDevices.filter((a) => a.device !== undefined && a.device.disabled == false);
        this.onHover = new Array(this.allDevices?.length);
        this.onHover.fill(false);
        this.allDevices.sort(function (a, b) {
          return b.device.lastUpdate.localeCompare(a.device.lastUpdate);
        });

        if (this.allDevices && this.allDevices.length >= 1200) {
          this.throtthleValue = 3000;
        } else {
          this.throtthleValue = 1000;
        }

        this.misc.emitEvent({ event: this.allDevices, type: 'socket-liveTrack', apiReq: true });
      }
    });
  }

  deviceWithVehicle(array) {
    return new Promise((resolve) => {
      for (let index = 0; index < array.length; index++) {
        let vehicle: any = array[index];
        if (vehicle.vehicleDetails) {
          vehicle.device = vehicle.vehicleDetails.data[0].device;
          vehicle.driver = vehicle.vehicleDetails.data[0].driver;
          vehicle.id = vehicle.vehicleDetails.data[0].id;
          vehicle.status = vehicle.vehicleDetails.data[0].status;
          vehicle.name = vehicle.vehicleDetails.data[0].name;
        }
        if (index === array.length - 1) resolve(array);
      }
    });
  }

  matchDevice(now, prev) {
    return new Promise((resolve) => {
      if (prev?.length === now?.length) {
        for (let _index = 0; _index < prev.length; _index++) {
          const fromLS = prev[_index];
          for (let index = 0; index < now.length; index++) {
            const fromDB = now[index];
            if (fromDB.vehicleNo === fromLS.vehicleNo) {
              if (fromLS.device && !fromDB.device) fromDB.device = fromLS.device;
              if (index === now.length - 1 && _index === prev.length - 1) resolve(now);
            }
          }
        }
      } else resolve(now?.length ? now : prev);
    });
  }
  _updateVehicle(updatedData) {
    // UPDATE VEHICLE ON Websocket EVENT EMIT
    if (!this.allDevicesChecked) {
      this.originalAllDevices = [...this.allDevices];
      this.allDevicesChecked = true;
    }
    if (this.selectedStatus) {
      this.dataSource.filter = { this: this, status: this.selectedStatus, searchField: this.searchField };
      this.dataSource.filteredData = this.dataSource.filteredData.filter(
        (a) => a.device !== undefined && a.device.disabled == false
      );

      this.allDevices = this.dataSource.filteredData;
      this.getLiveData.emit(this.allDevices);
      this.misc.emitEvent({
        event: this.allDevices,
        type: 'socket-liveTrack',
        originalAllDevices: this.originalAllDevices,
      });
    }
    if (updatedData.devices) {
      for (let i = 0; i < updatedData.devices.length; i++) {
        let updatedItem = this.originalAllDevices.find((item) => item.device.deviceId == updatedData.devices[i].id);
        const index = this.originalAllDevices.findIndex((data) => data.device.deviceId == updatedData.devices[i].id);
        if (updatedItem) {
          updatedItem.device.lastUpdate = updatedData.devices[i].lastUpdate;
          updatedItem.lastSeen = this.TimeService.returnFromNow(updatedData.devices[i].lastUpdate);
          this.originalAllDevices[index] = updatedItem;
          this.getLiveData.emit(this.allDevices);
          this.misc.emitEvent({
            event: this.allDevices,
            type: 'socket-liveTrack',
            originalAllDevices: this.originalAllDevices,
          });
        } else {
          this.misc.emitEvent({
            event: this.allDevices,
            type: 'socket-liveTrack',
            originalAllDevices: this.originalAllDevices,
          });
        }
      }
    }
    if (updatedData.positions) {
      for (let i = 0; i < updatedData.positions.length; i++) {
        let updatedItem = this.originalAllDevices.find(
          (item) => item.device.deviceId == updatedData.positions[i].deviceId
        );
        const index = this.originalAllDevices.findIndex(
          (data) => data.device.deviceId == updatedData.positions[i].deviceId
        );
        if (updatedItem) {
          updatedItem.device.latitude = updatedData.positions[i].latitude;
          updatedItem.device.longitude = updatedData.positions[i].longitude;
          updatedItem.device.speed = updatedData.positions[i].speed;
          updatedItem.device.address = updatedData.positions[i].address;
          updatedItem.device.course = updatedData.positions[i].course;
          updatedItem.device.fixTime = updatedData.positions[i].fixTime;
          updatedItem.device.attributes.ignition = updatedData.positions[i].attributes.ignition;
          updatedItem.device.attributes.alarm = updatedData.positions[i].attributes?.alarm;
          this.originalAllDevices[index] = updatedItem;
          this.misc.emitEvent({
            event: this.allDevices,
            type: 'socket-liveTrack',
            originalAllDevices: this.originalAllDevices,
          });
        } else {
          this.misc.emitEvent({
            event: this.allDevices,
            type: 'socket-liveTrack',
            originalAllDevices: this.originalAllDevices,
          });
        }
      }
    }
  }
  updateLastSeen(array) {
    // TIME SINCE LAST UPDATED
    this.allMarkers = []; //ENSURES THE COORDINATE WILL NOT REPEAT IF THE FUNCTION IS CALLED AGAIN
    return new Promise(async (resolve) => {
      for (let index = 0; index < array.length; index++) {
        let device: any = array[index];
        if (device.device) {
          device.device.marker = await this.addTruckIcon(device.device);
          device.lastSeen = this.TimeService.returnFromNow(device.device.lastUpdate);
          this.getMarkers(device, array.length);
        }
        if (index === array.length - 1) resolve(array);
      }
    });
  }
  triggerStatusFilter(status, temp?) {
    this.selectedStatus = status;
    if (status === 'reset') {
      this.selectedStatus = null;
      if (this.originalAllDevices?.length || temp) {
        this.allDevices = temp && !this.originalAllDevices?.length ? temp : this.originalAllDevices;
      }
      this.triggerSearchFilter(this.allDevices);
      if (this.searchField) {
        this.searchVehicle(this.searchField);
      }
      return;
    } else {
      this.dataSource = new MatTableDataSource(
        this.originalAllDevices?.length ? this.originalAllDevices : this.allDevices
      );

      this.dataSource.filterPredicate = (record, filter) => {
        if (record.device?.deviceId && record.name.toLowerCase().includes(filter.searchField.toLowerCase())) {
          let speedLimit = 0;
          let ignitionPlaceHolder: boolean = record.device.attributes.ignition
            ? record.device.attributes.ignition
            : false;
          let speed = parseFloat(this.misc.speedConverter(record.device.speed, 'km'));

          let timeDiff = this.TimeService.checkConnectionLost(record.device.lastUpdate);
          if (timeDiff && status === 'connectionLost') {
            return record;
          } else {
            if (speed > speedLimit && !timeDiff) {
              if (status === 'running') {
                return record;
              }
            } else if (ignitionPlaceHolder === true && speed === speedLimit && !timeDiff) {
              if (status === 'idle') {
                return record;
              }
            } else if (ignitionPlaceHolder === false && !timeDiff) {
              if (status === 'parked') {
                return record;
              }
            }
          }
        }
      };
    }
  }

  gotoBackTrack(item: any) {
    this.router.navigate(['/back-tracking'], { state: { data: item } });
    this.bottomSheet.dismiss();
  }
  searchVehicle(input) {
    this.searchField = input;
    this.dataSource.filter = { this: this, status: this.selectedStatus, searchField: input };
    this.dataSource.filteredData = this.dataSource?.filteredData?.filter(
      (a) => a.device !== undefined && a.device.disabled == false
    );
    this.allDevices = this.dataSource?.filteredData;
    this.misc.emitEvent({
      event: this.allDevices,
      type: 'socket-liveTrack',
      originalAllDevices: this.originalAllDevices,
    });
  }

  triggerSearchFilter(data) {
    this.dataSource = new MatTableDataSource(data);
    this.dataSource.filterPredicate = function (record, filter) {
      if (filter !== '') {
        return record?.name?.toLowerCase().includes(filter?.searchField?.toLowerCase());
      }
    };
  }

  disableClickHandler(val) {
    if (val) {
      this.isFocused = false;
    } else {
      this.isFocused = true;
    }
  }
  copyCoord(val1, val2) {
    let values = val1 + ', ' + val2;
    copy(values);
    this.matSnackBar.open('Coordinates Copied to Clipboard', 'OK', {
      duration: 1000,
    });
  }

  matchDevice__ship(now, prev) {
    let retunrer: any = [];
    return new Promise((resolve) => {
      for (let index = 0; index < now.length; index++) {
        const fromDB = now[index];
        for (let _index = 0; _index < prev.length; _index++) {
          const fromLS = prev[_index].vehicleDetails.data[0];
          if (fromLS.device && fromDB.device && fromLS.device.deviceId === fromDB.device.deviceId) {
            retunrer.push(fromDB);
            break;
          }
        }
        if (index === now.length - 1) resolve(retunrer);
      }
    });
  }

  currVehicleStatus(device) {
    //RETURNS THE STATUS ACCORDING TO THE EULOGIK DECLARED STATUS
    if (device) {
      if (
        device.status === 'ignitionOff' ||
        device.status === 'offline' ||
        device.status === 'stopped' ||
        device.status === 'deviceStopped'
      )
        return 'Parked';
      else if (device.status === 'ignitionOn' && device.speed < 1) return 'Idle';
      else if (
        device.status === 'deviceMoving' ||
        (device.speed > 1 && device.status === 'alarm') ||
        (device.status === 'ignitionOn' && device.speed >= 1) ||
        device.status === 'online' ||
        device.status === 'geofenceEntered' ||
        device.status === 'deviceOverspeed'
      )
        return 'Running';
      else if (device.status === 'deviceOnline') return 'ONLINE';
      else return 'Connection lost';
    } else return 'NO DEVICE';
  }

  addTruckIcon(device) {
    // ADDS TRUCK ICON
    return new Promise((resolve) => {
      let i: any = {};
      if (
        device.status === 'ignitionOff' ||
        device.status === 'offline' ||
        device.status === 'stopped' ||
        device.status === 'deviceStopped'
      )
        i = { ...this.truckOffline };
      else if (device.status === 'ignitionOn' && device.speed < 1) i = { ...this.truckIdle };
      else if (
        device.status === 'deviceMoving' ||
        (device.speed > 1 && device.status === 'alarm') ||
        (device.status === 'ignitionOn' && device.speed >= 1) ||
        device.status === 'online' ||
        device.status === 'geofenceEntered' ||
        device.status === 'deviceOverspeed'
      )
        i = { ...this.truckOnline };
      else i = { ...this.truckConnLost };
      if (i) resolve(i);
    });
  }
  getMarkers(device, length) {
    this.allMarkers.push(device);
    if (this.allMarkers.length === length) this.markersEv.emit(device);
  }
  deviceClicked(device, index) {
    this.selectedRow = device.device.id;
    if (device.disabled) {
      return;
    }
    if (device.device) {
      this.focusDevice.emit(device);
    }
  }
}
