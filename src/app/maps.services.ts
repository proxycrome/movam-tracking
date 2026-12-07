import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  event_url,
  movam_track_url,
  movam_track_url_two,
  movam_url,
  movam_waybill_test,
  movam_tracking_schedule,
} from './config';

var moment = require('moment-timezone');

@Injectable()
export class MapsServices {
  public iconUrl: any = movam_url + 'uploads/icons/download/';

  behave = new BehaviorSubject<any>(null);
  btDataBSubject: BehaviorSubject<any> = new BehaviorSubject([]);
  poiDataMobileBSubject: BehaviorSubject<any> = new BehaviorSubject({});
  allPoiMobileBSubject: BehaviorSubject<any> = new BehaviorSubject([]);
  showBackTrackBSubject: BehaviorSubject<boolean> = new BehaviorSubject(false);
  polyCenterBSubject: BehaviorSubject<any> = new BehaviorSubject({});
  polyCenterFromPoiDialogBSubject: BehaviorSubject<any> = new BehaviorSubject({});
  callPoiGetRequestBSubject: BehaviorSubject<any> = new BehaviorSubject('');
  poiformValueBSubject: BehaviorSubject<any> = new BehaviorSubject({});
  poiformValueBSubjectForMapComp: BehaviorSubject<any> = new BehaviorSubject({});
  statusFilterBSubject: BehaviorSubject<any> = new BehaviorSubject('');
  updatePoiDataSourceBSubject: BehaviorSubject<any> = new BehaviorSubject([]);
  selectedPoiBSubject: BehaviorSubject<any> = new BehaviorSubject({});
  livetrackBSubject: BehaviorSubject<any> = new BehaviorSubject({});
  resetStatusFilterBSubject: BehaviorSubject<boolean> = new BehaviorSubject(false);
  openDrawControl: BehaviorSubject<any> = new BehaviorSubject<any>(false);
  geofenceTypeBSubject: BehaviorSubject<any> = new BehaviorSubject<any>(null);
  resetFormBSubject: BehaviorSubject<any> = new BehaviorSubject<any>(null);
  notificationCallSubject: BehaviorSubject<any> = new BehaviorSubject<any>(null);

  constructor(private http: HttpClient) {}

  backTrackingBoldBI(obj): Observable<any> {
    let url = movam_track_url_two + '/api/boldBI/backtracking-report';
    return this.http.post(url, obj);
  }

  backTracking(obj): Observable<any> {
    let url = movam_track_url_two + '/api/report/backtracking-report';
    return this.http.post(url, obj).pipe(map((data: any) => data.data));
  }

  getReports(id, from, to) {
    let filter = '{"where":{"deviceId": ' + id + ',  "updatedAt": {"between": [' + from + ', ' + to + ']}}}';
    let url = movam_url + 'Reports?filter=' + filter;
    return this.http.get(url);
  }

  liveDeviceDataURL: any = movam_url + 'devices/liveDeviceData';
  getLiveTacking(): any {
    return this.http.get(this.liveDeviceDataURL);
  }

  settingsURL = movam_url + 'events/'; //UPSERT WITH WHERE
  updateSettings(type, body): any {
    return this.http.put(`${movam_track_url}/api/${type}_setting/update`, body);
  }

  updateNotificationSettings(type: string, body: any): any {
    return this.http.put(`${movam_track_url}/api/notification-setting/${type}/update`, body);
  }

  getSettings(type?): any {
    let filter = type ? '?filter={"where": {"type": "' + type + '"}}' : '';
    return this.http.get(this.settingsURL + filter);
  }

  getUserSettings(type?): any {
    let user = localStorage.getItem('mov_usr_id');
    let filter = type ? '?filter={"where": {"userId": "' + user + '", "type": "' + type + '"}}' : '';
    let query = '';
    if (type === 'general') {
      query = '?userId=' + user;
    }
    return this.http.get(`${movam_track_url}/api/${type}_setting/get${query}`);
  }

  getNotificationSettings(type: string): any {
    return this.http.get(`${movam_track_url}/api/notification-setting/${type}/get`);
  }

  pointOfInterestPost(obj) {
    let url = movam_track_url_two + '/api/poi/create';
    obj.userId = localStorage.getItem('mov_usr_id');
    return this.http.post(url, obj);
  }

  poiGet(date?) {
    if (date) {
      date = new Date(date).setHours(23, 59, 0, 0);
    }
    let usrToken = localStorage.getItem('mov_usr_token');
    let dateFilter = date
      ? ', "where": {"or":[{"type":{"eq":"Circle"}}, {"type":{"eq":"Polygon"}}], "createdAt": {"lte": ' + date + '}}'
      : ', "where":{"or":[{"type":{"eq":"Circle"}}, {"type":{"eq":"Polygon"}}]}';
    // let url = movam_url + 'POIs?filter={"order": "createdAt DESC" ' + dateFilter + '}';
    let url = movam_track_url_two + '/api/poi/get';
    return this.http.get(url).pipe(map((data: any) => data.data));
  }

  poiUpdate(obj, id) {
    let url = movam_track_url_two + `/api/poi/update/${id}`;
    return this.http.put(url, obj);
  }

  poiDelete(id) {
    let url = movam_track_url_two + `/api/poi/delete/${id}`;
    return this.http.delete(url);
  }

  createGroup(obj) {
    let url = movam_url + `Groups`;
    return this.http.post(url, obj);
  }

  getExistingGroups() {
    return this.http.get(`${movam_track_url}/api/group/get`).pipe(map((data: any) => data.data));
  }

  patchExistingGroup(id, obj) {
    let url = movam_url + `Groups/${id}`;
    return this.http.patch(url, obj);
  }

  getNotificationsData(body) {
    // let url = movam_url + 'notifications/getNotifications';
    // return this.http.post(url, body);
    let url = event_url + '/api/notification/transporter';
    return this.http.get(url).pipe(
      map((data) => {
        return { response: data };
      })
    );
  }
  _backTrackingDownload(obj: any) {
    let from = moment(obj.fromDate).valueOf();
    let to = moment(obj.toDate).valueOf();
    let url =
      movam_track_url_two +
      `/api/download/${obj.format}?deviceId=${obj.deviceId}&limit=${obj.limit}&page=${obj.page}&fromDate=${from}&toDate=${to}`;
    return this.http.get(url, { responseType: 'blob' });
  }

  updateNotification(id, body): any {
    let url = movam_url + 'Reports/' + id;
    return this.http.patch(url, body);
  }

  filterGroupDevices(ids: any, data: any) {
    let returner = [];
    return new Promise((resolve) => {
      for (let i = 0; i < data.length; i++) {
        const device = data[i];
        if (ids.includes(device.id)) returner.push(device);
        if (i === data.length - 1) resolve(returner);
      }
    });
  }

  getVehicles(cache?): any {
    let token = localStorage.getItem('mov_usr_token');
    let url = movam_track_url_two + `${cache ? '/api/device/get?latest=false' : '/api/device/get'}`;
    return this.http.get(url).pipe(
      map((data: any) => {
        return { response: data };
      })
    );
  }

  getVehicleArray(): any {
    return new Promise((resolve) => {
      let token = localStorage.getItem('mov_usr_token');
      let url = movam_url + 'devices/getVehicleDevice/' + token;
      return this.http.get(url).subscribe((data: any) => {
        resolve(data.response.data.data);
      });
    });
  }

  attachDevice(postBody) {
    // let url = movam_track_url_two + '/api/device/create';
    let url = movam_track_url_two + '/api/deviceAttachment/attach';
    // this.appendUserIdAndName(postBody);
    return this.http.post(url, postBody);
  }

  updateDevice(data, deviceId) {
    // let url = movam_track_url_two + '/api/device/update/' + data.deviceId;
    let url = movam_track_url_two + '/api/deviceAttachment/modify/' + deviceId;
    return this.http.put(url, {
      uniqueId: data.uniqueId,
      phone: data.phone,
      vehicleNo: data.vehicleNo,
      vehicleId: data.vehicleId,
    });
  }

  reattachDevice(data) {
    let url = movam_track_url_two + '/api/deviceAttachment/reattach/' + data.deviceId;
    return this.http.put(url, { uniqueId: data.uniqueId, phone: data.phone });
  }

  private appendUserIdAndName(body: any) {
    body.userId = localStorage.getItem('mov_usr_id');
    body.userName = JSON.parse(localStorage.getItem('mov_userDetails')).name;
  }

  deleteDevice(id) {
    // let url = movam_track_url_two + '/api/device/delete/' + id;
    let url = movam_track_url_two + '/api/deviceAttachment/detach/' + id;
    return this.http.delete(url);
  }

  deleteTraccerDevice(traccarId) {
    // traccarId IS DEVICEID AT TRACCAR
    let url = movam_url + 'devices/delete/' + traccarId;
    return this.http.delete(url);
  }

  initialAuth(body): any {
    let url = movam_track_url + '/api/request_external_data/check';
    return this.http.post(url, body);
  }

  track_waybill(body): any {
    const reqHeader = new HttpHeaders({
      accept: `application/json`,
    });
    let url = movam_waybill_test + '/api/v1/trip/details/' + body;
    return this.http.get(url, {
      headers: reqHeader,
    });
  }

  getLocation(object) {
    let url = movam_track_url_two + '/api/device/get/regNum';
    return this.http.post(url, object);
  }

  getUserToken(): any {
    let body = {
      email: 'movam_tracking@movam.ng',
      password: 'Sgewti@582',
    };
    let url = movam_url + 'getToken';
    return new Promise((resolve) => {
      this.http.post(url, body).subscribe((data: any) => {
        resolve(data.data);
      });
    });
  }

  getMovamVehicles() {
    let url = movam_url + 'devices/getVehicleDevice/' + localStorage.getItem('mov_usr_token');
    return this.http.get(url);
  }

  capitaliseFirstWord(text) {
    return text?.toLowerCase().replace(/(^\w{1})|(\s{1}\w{1})/g, (match) => match.toUpperCase());
  }

  getReport(obj, path) {
    let url = movam_track_url_two + '/api/report/' + path;
    return this.http.post(url, obj);
  }

  downloadReport(obj, path) {
    let url = movam_track_url_two + '/api/report/' + path;
    return this.http.post(url, obj, { responseType: 'blob' });
  }
  downloadGenSummaryReport(obj, path) {
    let url = movam_track_url_two + '/api/boldBI/' + path;
    return this.http.post(url, obj);
  }

  // downloadParkingReport(obj) {
  //   let url = movam_track_url_two + '/api/boldBI/parkingReport';
  //   return this.http.post(url, obj);
  // }
}
