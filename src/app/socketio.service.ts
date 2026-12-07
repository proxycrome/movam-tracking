import { Injectable } from '@angular/core';
import { socket_url } from 'src/app/config';
import { Observable } from 'rxjs';
import { MapsServices } from './maps.services';
// declare var require: any;
import { io, Socket } from 'socket.io-client';
import { HttpClient } from '@angular/common/http';

// ensure to use socket.io-client v2.4.0
// let socket;

@Injectable({
  providedIn: 'root',
})
export class SocketIOService {
  id: string = '';
  socket;

  constructor(private mapService: MapsServices) {
    // let token;
    // if (window.location.href.includes('?token=')) {
    //   let hrefArr = window.location.href.split('&');
    //   let tokenIndex = hrefArr.findIndex((v) => v.includes('userToken'));
    //   token = hrefArr[tokenIndex].split('=')[1];
    //   // console.log(`token query`, token)
    //   // console.log(`token window`, window.location.href)
    // } else {
    //   token = localStorage.getItem('mov_usr_token');
    // }
    // this.socket = io(socket_url + '/live_tracking?token=' + token, { transports: ['websocket'] });
  }

  // establishConnection() {
  //   this.socket.on('connect', () => {
  //     this.id = this.socket.id;
  //     // console.log('Connection established', socket, socket.id);
  //   });
  // }

  // disconnect() {
  //   this.socket.disconnect();
  // }

  // initShipmentSocket(token, uniqueId) {
  //   // socket = io(socket_url+'?token='+token+'&test=true&uniqueId='+uniqueId, { transports : ['websocket'] });
  //   this.socket = io(socket_url + '/shipment_tracking?token=' + token + '&uniqueId=' + uniqueId, {
  //     transports: ['websocket'],
  //   });
  // }

  // getDeviceEvent() {
  //   return new Observable((observer) => {
  //     this.socket.on('deviceUpdatedData', (data: any) => {
  //       data = {
  //         data: [data],
  //       };
  //       observer.next(data);
  //     });
  //   });
  // }

  // getShipmentDeviceEvent() {
  //   return new Observable((observer) => {
  //     this.socket.on('shipmentDeviceUpdatedData', (data: any) => {
  //       data = {
  //         data: [data],
  //       };
  //       observer.next(data);
  //     });
  //   });
  // }

  // getNotifications() {
  //   return new Observable((observer) => {
  //     this.socket.on('notificationData', (data: any) => {
  //       observer.next(data);
  //     });
  //   });
  // }

  // getUpdatedPointData() {
  //   return new Observable((observer) => {
  //     this.socket.on('pointData', (data) => {
  //       observer.next(data);
  //     });
  //   });
  // }
}
