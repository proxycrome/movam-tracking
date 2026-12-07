import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, forkJoin, Observable } from 'rxjs';
import { environment as env } from 'src/environments/environment';
import { movam_track_url, movam_track_url_two, movam_url } from '../../config';

@Injectable({
  providedIn: 'root',
})
export class TripDetailsService {
  requestExtDataBSubject: BehaviorSubject<any> = new BehaviorSubject({});
  fromLoadCompBSubject: BehaviorSubject<any> = new BehaviorSubject(false);
  constructor(private http: HttpClient) {}

  public getTripETA({ points, currentLocation }: { points: Array<any>; currentLocation: any }): Observable<any> {
    let position = 0;
    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      if (point.status === 'completed') {
        if (i === points.length - 1) {
          return;
        } else {
          position++;
        }
      }
    }
    const locations = [
      {
        latLng: {
          lng: currentLocation.lng,
          lat: currentLocation.lat,
        },
      },
      {
        latLng: {
          lng: points[position].longitude,
          lat: points[position].latitude,
        },
      },
    ];
    const url = `${movam_track_url_two}/api/eta/requestEtaToNextPoint`;
    return this.http.post(url, { locations });
  }

  public getCompletedTripETA(points): Observable<any> {
    const locations = [
      {
        latLng: {
          lng: points[0].longitude,
          lat: points[0].latitude,
        },
      },
      {
        latLng: {
          lng: points[points.length - 1].longitude,
          lat: points[points.length - 1].latitude,
        },
      },
    ];
    const url = `${movam_track_url_two}/api/eta/requestEtaToNextPoint`;
    return this.http.post(url, { locations });
  }

  shipmentCompletedPointsIP(tripDetails) {
    let pointStatus = [];
    this.checkPointStatus(pointStatus, tripDetails.points);

    if (tripDetails?.shipment.shipmentStatus === 'completed' && pointStatus.includes(false)) {
      // if(tripDetails?.shipment.shipmentStatus === 'completed') {
      return true;
    } else {
      return false;
    }
  }

  private checkPointStatus(pointStatus: any[], tripPoints) {
    tripPoints?.map((point) => {
      if (point.status == 'completed') {
        pointStatus.push(true);
      } else {
        pointStatus.push(false);
      }
    });
  }

  public getPolylinePoints(
    {
      points,
      deviceId,
      limit = 200000,
    }: {
      points: Array<any>;
      deviceId: number;
      limit?: number;
    },
    tripDetail?
  ): Observable<Array<any>> {
    let url = movam_url + 'devices/backtracking2';

    const backtracks = [];

    if (this.shipmentCompletedPointsIP(tripDetail)) {
      const body = {
        deviceId,
        limit,
        fromDate: points[0].updatedAt,
        toDate: tripDetail.updatedAt,
      };
      backtracks.push(body);
    } else {
      for (let i = 0; i < points.length; i++) {
        const point = points[i];
        const nextPoint = points[i + 1];

        if (nextPoint) {
          // Backtracking
          if (point.status === 'completed' && nextPoint.status === 'completed') {
            const body = {
              deviceId,
              limit,
              fromDate: point.updatedAt,
              toDate: nextPoint.updatedAt,
            };
            backtracks.push(body);
          }

          // Backtracking with partial Livetracking
          if (point.status === 'completed' && nextPoint.status === 'in_progress') {
            const body = {
              deviceId,
              limit,
              fromDate: point.updatedAt,
              toDate: nextPoint.updatedAt || new Date().toISOString(),
            };
            backtracks.push(body);
          }
        }
      }
    }

    return forkJoin(
      backtracks.map((backtrack) => {
        return this.http.post(url, backtrack);
      })
    );
  }

  public getVehicleIcon(device) {
    let icon: any = {};
    if (
      device.status === 'ignitionOff' ||
      device.status === 'offline' ||
      device.status === 'stopped' ||
      device.status === 'deviceStopped'
    )
      icon = { ...this.truckOffline };
    else if (device.status === 'ignitionOn' && device.speed < 1) icon = { ...this.truckIdle };
    else if (
      device.status === 'deviceMoving' ||
      device.status === 'deviceOverspeed' ||
      (device.speed > 1 && device.status === 'alarm') ||
      (device.status === 'ignitionOn' && device.speed >= 1) ||
      device.status === 'online' ||
      device.status === 'geofenceEntered'
    )
      icon = { ...this.truckOnline };
    else icon = { ...this.truckConnLost };
    return icon;
  }

  public transformInputLocation(input: any) {
    return {
      ...input,
      transporter: {
        name: input['transporter']['name'],
        driver: input['transporter']['driver'],
        vehicle: input['vehicle'],
        device: input['vehicleDetails']['data'][0]['device'],
      },
      points: input['points']
        .map((point) => {
          const { type, latitude, longitude } = point;
          return {
            ...point,
            latitude: Number(latitude),
            longitude: Number(longitude),
            icon: type === 'source' ? 'fas fa-map-marker-alt big-font-size icon-fa' : 'fas fa-square-full',
          };
        })
        .sort((pointA, pointB) => (pointA.order > pointB.order ? 1 : -1)),
    };
  }

  public transformPoints(points): [] {
    return (points = points.map((point) => {
      point.icon = point.type === 'source' ? 'fas fa-map-marker-alt big-font-size icon-fa' : 'fas fa-square-full';
      return point;
    }));
  }

  private truckOnline: any = {
    path: `M11.004 104.242L52 14.8L92.996 104.242L52.8202 86.1759L52 85.8071L51.1798 86.1759L11.004 104.242Z`,
    scale: 0.16,
    strokeColor: '#43a047',
    strokeWeight: 1.3,
    fillOpacity: 0.8,
    fillColor: '#43a047',
    offset: '10%',
    rotation: 0,
    anchor: new google.maps.Point(10, 25), // orig 10,50 back of car, 10,0 front of car, 10,25 center of car
  };

  private truckOffline: any = {
    path: `M11.004 104.242L52 14.8L92.996 104.242L52.8202 86.1759L52 85.8071L51.1798 86.1759L11.004 104.242Z`,
    scale: 0.16,
    strokeColor: '#1565c0',
    strokeWeight: 1.3,
    fillOpacity: 0.8,
    fillColor: '#1565c0',
    offset: '10%',
    rotation: 0,
    anchor: new google.maps.Point(10, 25), // orig 10,50 back of car, 10,0 front of car, 10,25 center of car
  };

  private truckConnLost: any = {
    path: `M11.004 104.242L52 14.8L92.996 104.242L52.8202 86.1759L52 85.8071L51.1798 86.1759L11.004 104.242Z`,
    scale: 0.16,
    strokeColor: '#d32f2f',
    strokeWeight: 1.3,
    fillOpacity: 0.8,
    fillColor: '#d32f2f',
    offset: '10%',
    rotation: 30,
    anchor: new google.maps.Point(10, 25), // orig 10,50 back of car, 10,0 front of car, 10,25 center of car
  };

  private truckIdle: any = {
    path: `M11.004 104.242L52 14.8L92.996 104.242L52.8202 86.1759L52 85.8071L51.1798 86.1759L11.004 104.242Z`,
    scale: 0.16,
    strokeColor: '#fbc02d',
    strokeWeight: 1.3,
    fillOpacity: 0.8,
    fillColor: '#fbc02d',
    offset: '10%',
    rotation: 0,
    anchor: new google.maps.Point(10, 25), // orig 10,50 back of car, 10,0 front of car, 10,25 center of car
  };
}
