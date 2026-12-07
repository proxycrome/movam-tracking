import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, forkJoin } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ShipmentService {
  shipmentParamsSubject:BehaviorSubject<any> = new BehaviorSubject({});

  constructor(
    private http: HttpClient
  ) { }

  getAllRequest(location, id) {
    const  eta = this.http.post(`${environment.MOVAM_TRACKING_BACKEND_MAIN_V1_TWO}/api/requestEtaToNextPointOSRM/multiple`, location).pipe(map(res=>{
      return res;
    }),catchError(err=>{
      console.log('erro', err)
      throw new Error(JSON.stringify(err));
    }));
    
    const  lastKnownData = this.http.get(`${environment.MOVAM_TRACKING_BACKEND_MAIN_V1}/api/backtracking/getDeviceLastData?uniqueId=${id}`).pipe(map(res=>{
      return res;
    }),catchError(err=>{
      console.log('erro', err)
      throw new Error(JSON.stringify(err));
    }));

    return forkJoin([eta, lastKnownData]);
  }

  getEta(location) {
    return this.http.post(`${environment.MOVAM_TRACKING_BACKEND_MAIN_V1_TWO}/api/requestEtaToNextPointOSRM/multiple`, location)
  }

  getLastKnownData(id) {
    return this.http.get(`${environment.MOVAM_TRACKING_BACKEND_MAIN_V1}/api/backtracking/getDeviceLastData?uniqueId=${id}`)
  }

  getShipmentDetails(callback, token) {
    return this.http.post(callback, {}, {
      headers: new HttpHeaders({
        "X-Tracking-Token": token,
      })
    });
  }
}
