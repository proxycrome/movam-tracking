import { Component, EventEmitter, OnDestroy, OnInit, Output, SimpleChange } from '@angular/core';
import { MapsServices } from '../../maps.services';
import { MiscellaneousService } from '../../miscellaneous.service';
import { TimeService } from '../../time.service';
import { WebsocketService } from 'src/app/shared/websocket.service';
import { Subscription } from 'rxjs';
import { sampleTime, filter } from 'rxjs/operators';
import { truncateString } from 'src/app/shared/_helperFuctions';
import { NotificationInfo, VehicleData } from './models/model';

@Component({
  selector: 'app-notifications',
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.scss'],
})
export class NotificationsComponent implements OnInit, OnDestroy {
  @Output() countNotifications = new EventEmitter();
  show: boolean = false;
  isShipment: boolean = localStorage.getItem('mov_track_shipment') === 'yes' ? true : false;
  mobileDevice: boolean;
  avatarUrl =
    'https://images.unsplash.com/photo-1494708001911-679f5d15a946?ixid=MXwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHw%3D&ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80';
  visibleIcon = true;
  oldResult: any = {};
  realData: any;
  allNotifications: NotificationInfo[] = [];
  showNotifications: any;
  badgeCount = 0;
  userVehicles: VehicleData[] = [];
  poiData: any[] = [];
  types: any = [
    { color: '#bdbdbd', text: 'OFFLNE' },
    { color: '#388e3c', text: 'ONLINE' },
    { color: '#e40000', text: 'IGNITION OFF' },
    { color: '#fbc02d', text: 'IGNITION ON' },
    { color: '#388e3c', text: 'DEVICE MOVING' },
    { color: '#1976d2', text: 'DEVICE STOPPED' },
    { color: '#0d47a1', text: 'ALARM ON' },
    { color: '#424242', text: 'ALARM OFF' },
    { color: '#e40000', text: 'OVERSPEEDING' },
    { color: '#388E3C', text: 'GEOFENCE ENTERED' },
    { color: '#e40000', text: 'GEOFENCE EXITED' },
    { color: '#e40000', text: 'UNKNOWN' },
  ];
  _truncateText = truncateString;
  constructor(
    public mapService: MapsServices,
    private TimeService: TimeService,
    public misc: MiscellaneousService,
    private webss: WebsocketService
  ) {
    this.setNotificationCallInterval();
    this.mapService.allPoiMobileBSubject.subscribe((res) => {
      if (res) {
        this.poiData = res;
      }
    });
  }

  ngOnInit(): void {
    this.getUserVehicles();
    this.responsiveDesign();
  }
  ngOnDestroy(): void {}

  ngOnChanges(changes: SimpleChange) {
    //console.log(changes)
  }

  responsiveDesign() {
    if (window.innerWidth < 600) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }

  toggleIcon() {
    this.visibleIcon = !this.visibleIcon;
  }

  getVehicleName(deviceId, allVeh) {
    for (let i = 0; i < allVeh.length; i++) {
      const veh = allVeh[i];
      if (veh.device) {
        if (veh.device.deviceId == deviceId) {
          return veh.vehicleNo;
        }
      } else {
        if (veh.shipmentId && veh.vehicleDetails) {
          if (veh.vehicleDetails.data[0].device.deviceId == deviceId) {
            return veh.vehicleNo;
          }
        }
      }
    }
  }

  syncWithVehicle(data) {
    let allVehicles: any = localStorage.getItem('mov_vehicleDetails')
      ? JSON.parse(localStorage.getItem('mov_vehicleDetails'))
      : [];
    let retunrer: any = [];
    //console.log('asdasd', data, allVehicles)
    return new Promise(async (resolve) => {
      for (let i = 0; i < data.length; i++) {
        let not: any = data[i];
        //console.log(i)
        not.vehicleNo = this.getVehicleName(not.deviceId, allVehicles);
        if (i === data.length - 1) resolve(data);
      }
    });
  }

  addReadStatus(data) {
    let user = localStorage.getItem('mov_usr_id');
    return new Promise((resolve) => {
      for (let index = 0; index < data.length; index++) {
        const element = data[index];
        if (element.readBy) {
          let arr: any = element.readBy;
          if (arr.includes(user)) data.readNotification = true;
        } else data.readNotification = false;
        // LAST INDEX
        if (index === data.length - 1) resolve(data);
      }
    });
  }

  __userVehicles() {
    let ls = localStorage.getItem('mov_vehicleDetails');
    let veh: any = ls ? JSON.parse(ls) : [];
    let devices: any = [];
    return new Promise((resolve) => {
      for (let index = 0; index < veh.length; index++) {
        const vehicle: any = veh[index];
        if (vehicle.device) {
          devices.push(vehicle.device.deviceId);
        }
        if (index === veh.length - 1) resolve(devices);
      }
    });
  }

  async getNotify() {
    let body = {
      deviceIds: await this.__userVehicles(),
    };

    this.mapService.getNotificationsData(body).subscribe(async (data: any) => {
      if (data.response.data) {
        this.mapService.notificationCallSubject.next({ status: false });
        let a: any = await this.addReadStatus(data.response.data);
        let notif_veh: any = await this.syncWithVehicle(a);
        let allNot = notif_veh.sort((a, b) => {
          return new Date(b.eventtime).getTime() - new Date(a.eventtime).getTime();
        });
        this.allNotifications = allNot;
        this.allNotifications = this.allNotifications.filter((x) => x.id !== null);
        this.allNotifications
          .filter((x) => x.id !== null)
          .map((item) => {
            item.updatedAt = item?.eventtime
              ? this.TimeService.returnFromNow(new Date(item?.eventtime).toISOString())
              : '---';
          });

        this.poiData.forEach((res) => {
          let updatedItem = this.allNotifications.find((item) => item.geofenceid === res.poiId);
          if (updatedItem) {
            updatedItem.name = res.name;
          }
        });

        this.allNotifications.forEach((element) => {
          if (element.deviceid) {
            let foundItem = this.userVehicles?.find((item) => item?.device?.deviceId == element.deviceid);
            if (foundItem) {
              element.vehicleNo = foundItem.device.name;
            }
          }
        });
        let filt = this.allNotifications.filter((x) => x.hasOwnProperty('vehicleNo') && x.vehicleNo !== null);

        //remove geofence notification when geofenceName not found
        filt = this.allNotifications.filter((x) => {
          if ((x.type === 'geofenceExit' || x.type === 'geofenceEnter') && (!x.name || x.name === null)) {
            return false;
          }
          return true;
        });

        //return the filter notication and sort with earliest time using eventtime:prop
        this.allNotifications = filt.sort(function (a, b) {
          return b.eventtime.localeCompare(a.eventtime);
        });
        this.calcUnreadCount(this.allNotifications);
      } else {
        this.allNotifications = [];
      }
    });
  }

  setNotificationCallInterval() {
    setInterval(() => {
      this.mapService.notificationCallSubject.next({ status: true });
      this.getNotify();
    }, 300000);
  }
  getDisplayList(count = false) {
    this.allNotifications = this.allNotifications.filter((notif) => notif.vehicleNo !== undefined);

    if (count) {
      return Object.keys(this.allNotifications).length;
    }

    return this.show ? this.allNotifications : this.allNotifications.slice(0, 3);
  }
  getUserVehicles() {
    if (this.isShipment) {
      const veh: any = localStorage.getItem('mov_vehicleDetails')
        ? JSON.parse(localStorage.getItem('mov_vehicleDetails'))
        : [];
      this.userVehicles = veh;
      this.getNotify();
    } else {
      this.mapService.getVehicles(true).subscribe((data: any) => {
        this.userVehicles = data.response.data;
        this.getNotify();
      });
    }
  }

  getRealTime(data) {
    return this.TimeService.returnFromNow(data);
  }
  returnNotificationType(type, attr?) {
    if (type === 'deviceOffline') return { color: '#bdbdbd', text: 'OFFLNE' };
    else if (type === 'geofenceEnter') return { color: '#388E3C', text: 'GEOFENCE ENTERED' };
    else if (type === 'geofenceExit') return { color: '#388E3C', text: 'GEOFENCE EXITED' };
    else if (type === 'deviceOverspeed') return { color: '#e40000', text: 'OVERSPEEDING' };
    else if (type === 'deviceOnline') return { color: '#388E3C', text: 'ONLINE' };
    else if (type === 'deviceUnknown') return { color: '#bdbdbd', text: 'OFFLINE' };
    else if (type.toLowerCase().includes('low') && type.toLowerCase().includes('battery'))
      return { color: '#e40000', text: 'BATTERY LOW' };
    else return this.types[this.types.length - 1];
  }

  toggleShow() {
    this.show = !this.show;
    if (this.show) this.showNotifications = [...this.allNotifications];
    else {
      let allNot = [...this.allNotifications];
      this.showNotifications = allNot.length > 2 ? [...allNot.slice(0, 3)] : allNot;
    }
  }

  markAsRead(data, index) {
    let user = localStorage.getItem('mov_usr_id');
    if (!data.readBy) {
      data.readBy = [];
      data.readBy.push(user);
      this.showNotifications[index].readNotification = true;
      this.mapService.updateNotification(data.id, { readBy: data.readBy }).subscribe((data) => {
        this.badgeCount--;
        this.countNotifications.emit(this.badgeCount);
      });
    }
  }

  calcUnreadCount(data) {
    this.countNotifications.emit(this.getDisplayList(true));
    // let user = localStorage.getItem('mov_usr_id');
    // this.badgeCount = 0;
    // for (let i = 0; i < data.length; i++) {
    //   const notification = data[i];
    //   if (!notification.readBy) this.badgeCount++;
    //   else if (notification.readBy && notification.readBy) {
    //     if (!notification.readBy.includes(user)) this.badgeCount++;
    //   }
    //   if (i === data.length - 1) this.countNotifications.emit(this.badgeCount);
    // }
  }
}
