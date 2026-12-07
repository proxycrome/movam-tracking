import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class RoutesService {
  geoCenterBSubject: BehaviorSubject<any> = new BehaviorSubject(null);
  locationPanelGeoDataBSub: BehaviorSubject<any> = new BehaviorSubject(null);
  selectedPlacesBSub: BehaviorSubject<any> = new BehaviorSubject('');
  private httpClient: HttpClient;
  constructor(private http: HttpClient, private handler: HttpBackend) {
    this.httpClient = new HttpClient(handler);
  }
  getPlacesAddress(url: string) {
    return this.httpClient.get(url);
  }

  createRoutes(payload: IRoutes): Observable<any> {
    return this.http.post<IRoutes>(environment.MOVAM_ROUTES_DEVIATION + `/route`, payload);
  }
  editRoute(payload: IRoutes, id: string): Observable<any> {
    return this.http.put<IRoutes>(environment.MOVAM_ROUTES_DEVIATION + `/route/${id}`, payload);
  }

  updateRouteStatus(status: string, id: string): Observable<any> {
    return this.http.put<IRoutes>(environment.MOVAM_ROUTES_DEVIATION + `/route/${status}/${id}`, null);
  }

  fetchLocations(payload?: any): Observable<any> {
    return this.http.get<any>(environment.MOVAM_ROUTES_DEVIATION + `/location`, { params: { ...payload } });
  }
  fetchSingleLocation(id: string): Observable<any> {
    return this.http.get<any>(environment.MOVAM_ROUTES_DEVIATION + `/location/${id}`);
  }
  fetchRoutes(payload?: any): Observable<any> {
    return this.http.get<any>(environment.MOVAM_ROUTES_DEVIATION + `/route`, { params: { ...payload } });
  }
  fetchSingleRoute(id: string): Observable<any> {
    return this.http.get<any>(environment.MOVAM_ROUTES_DEVIATION + `/route/${id}`);
  }

  createLocations(payload): Observable<ILocation> {
    return this.http.post<ILocation>(environment.MOVAM_ROUTES_DEVIATION + `/location`, payload);
  }
}
export interface IRoutes {
  name: string;
  sourcePoint: string;
  stopPoint?: string[];
  destinationPoint: string;
  speedLimit: number;
}

export interface ILocation {
  name: string;
  address: string;
  coordinates: Coordinates;
}

export interface Coordinates {
  type: string;
  middlePoint: MiddlePoint;
  others: Other[];
}

export interface MiddlePoint {
  lat: number;
  lng: number;
}

export interface Other {
  lat: number;
  lng: number;
}
