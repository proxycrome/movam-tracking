import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import { movam_track_url_two } from './config';
import { IEta } from './shared/model';

@Injectable({
  providedIn: 'root',
})
export class TripsService {
  private httpClient: HttpClient;
  constructor(private http: HttpClient, private handler: HttpBackend) {
    this.httpClient = new HttpClient(handler);
  }

  createTrip(payload: ITrips): Observable<any> {
    return this.http.post<any>(environment.MOVAM_ROUTES_DEVIATION + `/trip`, payload);
  }

  backTracking(obj): Observable<any> {
    let url = movam_track_url_two + '/api/report/backtracking-report';
    return this.http.post(url, obj).pipe(map((data: any) => data.data));
  }

  eta(obj: IEta): Observable<any> {
    let url = environment.MOVAM_ROUTES_DEVIATION + '/trip/eta';
    return this.http.post(url, obj).pipe(map((data: any) => data.data));
  }

  fetchTrips(payload?: any): Observable<any> {
    return this.http.get<any>(environment.MOVAM_ROUTES_DEVIATION + `/trip`, { params: { ...payload } });
  }

  fetchTripsEvents(id: string, payload?: any): Observable<any> {
    return this.http.get<any>(environment.MOVAM_ROUTES_DEVIATION + `/trip-event/${id}`, { params: { ...payload } });
  }
  fetchSingleTrip(id: string): Observable<any> {
    return this.http.get<any>(environment.MOVAM_ROUTES_DEVIATION + `/trip/${id}`);
  }

  updateTrip(payload: ITrips, id: string): Observable<any> {
    return this.http.put<any>(environment.MOVAM_ROUTES_DEVIATION + `/trip/${id}`, payload);
  }

  tripAction(action: string, id: string): Observable<any> {
    return this.http.put<any>(environment.MOVAM_ROUTES_DEVIATION + `/trip/${action}/${id}`, null);
  }
}

export interface ITrips {
  name?: string;
  type: string;
  vehicle: {
    id: string;
    number: string;
    deviceId: number;
  };
  driver: {
    id: string;
    name: string;
    phoneNumber: string;
  };
  estimatedJourneyTime?: number;
  stopPointDuration?: number;
  routeId: string;
  isDraft?: boolean;
}
