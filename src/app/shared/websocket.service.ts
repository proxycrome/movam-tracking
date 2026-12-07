import { Injectable, isDevMode, NgZone } from '@angular/core';
import { HttpBackend, HttpClient, HttpHeaders } from '@angular/common/http';
import { movam_route_deviation, movam_track_url_two } from '../config';
import { filter, map } from 'rxjs/operators';
import { throttleTime } from 'rxjs/operators';
import {
  BehaviorSubject,
  fromEvent,
  Observer,
  interval,
  merge,
  Observable,
  of,
  Subject,
  throwError,
  timer,
} from 'rxjs';
import { environment as env } from 'src/environments/environment';
import { environment as env_ } from 'src/environments/environment.prod';
import { ActivatedRoute, Router } from '@angular/router';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root',
})
export class WebsocketService {
  socket$: WebSocketSubject<any>;
  session: any;
  _vehicleId: number;
  public ws: any;
  traccarsocket: BehaviorSubject<any> = new BehaviorSubject({});
  tripsocket: BehaviorSubject<any> = new BehaviorSubject({});
  socketInitiated: Subject<any> = new Subject();
  socketReadyState: BehaviorSubject<any> = new BehaviorSubject(null);
  traccarWebsocketUrl: string;
  tripWebsocketUrl: string;
  cookie: string;
  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    public router: Router,
    public matSnackBar: MatSnackBar
  ) {
    this.traccarWebsocketUrl = `${env.TRACCAR_WEBSOCKET_URL_HTTPS}/api/socket`;
    this.tripWebsocketUrl = `${env.TRIP_WEBSOCKET_URL_HTTPS}/api/socket`;
  }

  async _connectToBackend() {
    let url = '';
    let apiCall: any;
    if (this.router.url.includes('trip-details')) {
      url = movam_track_url_two + '/api/traccarAuth/shipmentTracking';
      apiCall = this.http.post(url, { vehicleId: this._vehicleId });
    }
    if (this.router.url.includes('trips')) {
      url = movam_route_deviation + '/trip/cookies';
      apiCall = this.http.get(url);
    } else {
      url = movam_track_url_two + '/api/traccarAuth/';
      apiCall = this.http.post(url, null);
    }

    return apiCall;
  }
  async connectTripsWs() {
    (await this._connectToBackend()).subscribe((res: any) => {
      const { data } = res;
      this.cookie = data['set-cookie'];
      let cleanedString = this.cookie.replace('; Path=/', '');
      this.cookie = cleanedString;

      this.tripconnect();
    });
  }
  async connectWs() {
    (await this._connectToBackend()).subscribe((res: any) => {
      const { data } = res;
      const { session } = data;
      this.cookie = session['set-cookie'][0];
      let cleanedString = this.cookie.replace('; Path=/', '');
      this.cookie = cleanedString;
      this.connect();
    });
  }
  getRoutes() {
    this.route.queryParams.pipe(filter((params) => params.vehicle)).subscribe((params) => {
      this._vehicleId = parseInt(params.vehicle);
    });
  }
  private connect() {
    this.ws = new WebSocket(`${this.traccarWebsocketUrl}?${this.cookie}`);
    this.ws.onopen = () => {
      console.log('traccar Connected');
    };

    this.ws.onmessage = (message) => {
      this.traccarsocket.next(JSON.parse(message.data));
    };

    this.ws.onclose = () => {
      console.log('Traccar Disconnected');
    };

    this.ws.onerror = (error) => {
      console.log('Error:', error);
      setTimeout(() => {
        this.connect();
      }, 20000);
    };
  }

  private tripconnect() {
    this.ws = new WebSocket(`${this.tripWebsocketUrl}?${this.cookie}`);

    this.ws.onopen = () => {
      console.log('Trip Connected');
    };

    this.ws.onmessage = (message) => {
      this.tripsocket.next(JSON.parse(message.data));
    };

    this.ws.onclose = () => {
      console.log('Disconnected');
    };

    this.ws.onerror = (error) => {
      console.log('Error:', error);
      setTimeout(() => {
        this.tripconnect();
      }, 20000);
    };
  }
  public close() {
    this.ws.close();
  }
  reconnect() {
    this.connect();
  }
  checkNetworkOnline(): Observable<any> {
    return merge<boolean>(
      fromEvent(window, 'offline').pipe(map(() => false)),
      fromEvent(window, 'online').pipe(map(() => true)),
      new Observable((sub: Observer<boolean>) => {
        sub.next(navigator.onLine);
        sub.complete();
      })
    );
  }
  checkConnection() {
    this.checkNetworkOnline().subscribe((res) => {
      if (!res) {
        this.matSnackBar.open('Network Connection Lost', 'Dismiss', {
          duration: 3000,
        });
        setTimeout(() => {
          this.matSnackBar.open('Reconnecting websocket, please wait...', 'Dismiss', {
            duration: 3000,
          });
        }, 3500);
        this.reconnect();
      }
    });
  }
  // private tripConnect() {
  //   this.socket$ = webSocket({
  //     url: this.tripWebsocketUrl,
  //     openObserver: {
  //       next: () => {
  //         this.matSnackBar.open('WebSocket connection opened', 'Dismiss', {
  //           duration: 3000,
  //         });
  //       },
  //     },
  //   });
  //   this.socket$.subscribe(
  //     (event) => {
  //       this.tripsocket.next(event);
  //     },
  //     (error: any) => {
  //       setTimeout(() => {
  //         this.tripConnect();
  //       }, 20000);
  //     },
  //     () => {
  //       console.log('WebSocket connection closed');
  //     }
  //   );
  // }
}
