import { Injectable, Output, ViewChild } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { HttpClient } from '@angular/common/http';

import { MatSnackBar } from '@angular/material/snack-bar';
var moment = require('moment-timezone');

@Injectable({
  providedIn: 'root',
})
export class MiscellaneousService {
  defaultSettings: any;
  timezone: any;
  directionDetails: any = [];

  authUser: any;

  allStatus: any = [
    'statusUnknown',
    'geofenceExited',
    'statusOffline',
    'geofenceEntered',
    'statusOnline',
    'ignitionOff',
    'deviceMoving',
    'limitExceeded',
    'ignitionOn',
    'commandResult',
    'driverChanged',
    'deviceStopped',
    'fuelDrop',
    'maintenanceRequired',
    'deviceInactive',
  ];

  isMobile: boolean = false;

  reuseData_bt: any = {
    allVehicles: '',
    vehicle: '',
    from: '',
    to: '',
    table: '',
    page: '',
    limit: '',
    tripStart: '',
    tripEnd: '',
    vehicleNo: '',
  };

  selectedBackTracking: any = {};
  private _listners = new Subject<any>();

  allTimezones: any = [];

  private source = new BehaviorSubject<boolean>(true);
  isLoading: Observable<any> = this.source.asObservable();

  constructor(public matSnackBar: MatSnackBar, public http: HttpClient) {
    this.authUser =
      localStorage.getItem('mov_userDetails') && localStorage.getItem('mov_userDetails') !== 'undefined'
        ? JSON.parse(localStorage.getItem('mov_userDetails'))
        : {};
  }

  loader(isLoading: boolean) {
    this.source.next(isLoading);
  }

  listen(): Observable<any> {
    return this._listners.asObservable();
  }

  emitDirections(event: any) {
    this._listners.next(event);
  }

  emitEvent({ event: event, type: type, originalAllDevices = null, apiReq = null }) {
    this._listners.next({ event: event, type: type, originalAllDevices, apiReq });
  }

  lastUpdate(val: Date) {
    let date: any = {};
    var diff = new Date().getTime() - new Date(val).getTime();
    var days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days > 0) {
      date.days = days;
      return date;
    }
    var hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    if (hours > 0) {
      date.hours = hours;
      return date;
    }
    var minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (minutes > 0) {
      date.minutes = minutes;
      return date;
    }
    var seconds = Math.floor((diff % (1000 * 60)) / 1000);
    if (seconds > 0) {
      date.seconds = seconds;
      return date;
    }
  }

  openSnackBar(msg: string, action: string, duration: number, panelClass?: string) {
    this.matSnackBar.open(msg, action, {
      duration: duration,
      horizontalPosition: 'start',
      verticalPosition: 'bottom',
      panelClass: panelClass,
    });
  }

  __meter__km(meter: any) {
    return parseFloat((meter / 1000).toFixed(2));
  }

  __speedConverter(km) {
    let type = this.defaultSettings.distance;
    let speed = type === 'miles' ? parseFloat(km) * 1.15078 : parseFloat(km) * 1;
    return speed.toFixed(2);
  }

  __sq_distance_km(meterSq) {
    return parseFloat((meterSq / 1000000).toFixed(2));
  }

  speedConverter(knots, type?) {
    if (knots || type) {
      type = type ? type : this.defaultSettings?.distance;
      let speed = type === 'miles' ? parseFloat(knots) * 1.15078 : parseFloat(knots) * 1.852;
      return speed.toFixed(2);
    } else {
      return '0';
    }
  }

  distanceConverter(meters, type?) {
    type = type || this.defaultSettings.distance;
    let distance = type === 'miles' ? parseFloat(meters) * 0.000621371 : parseFloat(meters) * 0.001;
    return distance.toFixed(2);
  }

  addTimeToDates(time, date) {
    date = new Date(date);
    date.setHours(time.split(':')[0]);
    date.setMinutes(time.split(':')[1]);
    return new Date(date);
  }

  getWeek(type, date?) {
    if (type == 'this') {
      let from = moment().tz(this.timezone.utc[0]).day(1).set({ hour: 0, minutes: 0, seconds: 0, millisecond: 10 });
      let to = moment().tz(this.timezone.utc[0]).day(7).set({ hour: 23, minutes: 59, seconds: 59, millisecond: 0 });
      return { from: from, to: to };
    } else {
      let from = moment()
        .tz(this.timezone.utc[0])
        .day(1 - 7)
        .set({ hour: 0, minutes: 0, seconds: 0, millisecond: 10 });
      let to = moment().tz(this.timezone.utc[0]).day(0).set({ hour: 23, minutes: 59, seconds: 59, millisecond: 0 });
      return { from: from, to: to };
    }
  }

  getMonth(type, date?) {
    let month = moment().format('M');
    date = this.addTimeToDates('00:00', date);
    let todayDate = new Date(date).getDate();
    if (type === 'this') {
      let from = moment().tz(this.timezone.utc[0]).date(1).set({ hour: 0, minutes: 0, seconds: 0, millisecond: 10 });
      let to = moment()
        .tz(this.timezone.utc[0])
        .month(parseInt(month))
        .date(0)
        .set({ hour: 23, minutes: 59, seconds: 59, millisecond: 0 });
      return { from: from, to: to };
    } else {
      let from = moment()
        .tz(this.timezone.utc[0])
        .month(parseInt(month) - 2)
        .date(1)
        .set({ hour: 0, minutes: 0, seconds: 0, millisecond: 10 });
      let to = moment().tz(this.timezone.utc[0]).date(0).set({ hour: 23, minutes: 59, seconds: 59, millisecond: 0 });
      return { from: from, to: to };
    }
  }

  getTimeOnly(date) {
    date = new Date(date);
    let h = date.getHours();
    let m = date.getMinutes();
    let a = h < 12 ? 'AM' : 'PM';
    return (h < 10 ? '0' + h : h) + ':' + (m < 10 ? '0' + m : m) + ' ' + a;
  }

  getDateOnly(date) {
    date = new Date(date);
    let d = date.getDate() < 10 ? '0' + date.getDate() : date.getDate();
    let m = date.getMonth() < 10 ? '0' + date.getMonth() : date.getMonth();
    let y = date.getFullYear() < 10 ? '0' + date.getFullYear() : date.getFullYear();
    return d + '/' + m + '/' + y;
  }

  getTimezones() {
    return this.http.get('assets/json/timezones.json');
  }

  convertCapacity(value, unit) {
    if (unit === 'kg') return value * 1000;
    else return value;
  }

  // lastWeekDates() {
  // 	let begin = new Date(new Date().getTime() - ((new Date().getDay() - 1 + 7) * 24 * 60 * 60 * 1000)); // -1 for monday
  // 	let end = begin.
  // 	console.log('Last Week Start Date:', begin.getDate())
  // }

  /* ------------------------------------------Start POI------------------------------------------------------------  */

  poiTransporter: any = new BehaviorSubject<any>(null);

  callPOICircle(data) {}

  /*-------------------------------------------End Of POI----------------------------------------------------*/

  __geocoder(coord: any): any {
    let url = `https://geocoder.bhn.ng/reverse/?lat=${coord.lat}&lon=${coord.lng}&zoom=18&format=json&addressdetails=1`;
    return this.http.get(url);
  }
}
