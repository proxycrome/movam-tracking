import { Component, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CupertinoPane } from 'cupertino-pane';
import { MiscellaneousService } from '../../miscellaneous.service';
import { ShipmentService } from '../../shipment.service';
import { TimezonePipe } from '../../timezone.pipe';
import { WebsocketService } from 'src/app/shared/websocket.service';
import { sampleTime } from 'rxjs/operators';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-shipment-tracking-ecommerce',
  templateUrl: './shipment-tracking-ecommerce.component.html',
  styleUrls: ['./shipment-tracking-ecommerce.component.scss'],
})
export class ShipmentTrackingEcommerceComponent implements OnInit {
  map: any;
  myPane: CupertinoPane;
  params;
  isLoading: boolean;
  shipmentDetails;
  location: any[];
  doneStatus = ['rto', 'paid', 'delivered'];
  eta: any;
  deviceData: any;
  shipmentType: any;
  marker: google.maps.Marker;
  oldResult = [];
  position: any[];
  numDeltas = 100;
  i = 0;
  deltaLat: number;
  deltaLng: number;
  delay: number = 10;
  latlng: google.maps.LatLng;
  infowindow: google.maps.InfoWindow;
  private realtimeVehiclesSub: Subscription;
  constructor(
    private shipmentService: ShipmentService,
    private snackBar: MatSnackBar,
    private misc: MiscellaneousService,
    public timezone: TimezonePipe,
    private webss: WebsocketService
  ) {}

  ngOnInit(): void {
    this.isLoading = true;
    this.shipmentService.shipmentParamsSubject.subscribe((params) => {
      if (params.callback_url) {
        console.log('params :>> ', params);
        this.params = params;
        localStorage.setItem('movam_shipmentparams', JSON.stringify(params));
      } else {
        this.params = JSON.parse(localStorage.getItem('movam_shipmentparams'));
      }

      if (!this.params) {
        this.snackBar.open('You are not authenticated', 'Close', { duration: 0 });
        return;
      }

      const { callback_url, token } = this.params;
      this.shipmentService.getShipmentDetails(callback_url, token).subscribe(
        (res: any) => {
          console.log('res getShipmentDetails', res);
          this.shipmentType = res.type;
          this.shipmentDetails = res.shipment;
          this.location = [
            {
              latLng: {
                lat: this.shipmentDetails.startLocation.latitude,
                lng: this.shipmentDetails.startLocation.longitude,
              },
            },
          ];
          this.shipmentDetails.orders.map((order) => {
            this.location.push({
              latLng: { lat: order.orderLocation.latitude, lng: order.orderLocation.longitude },
              orderStatus: order.orderStatus,
            });
          });
          this.getLastKnownData();
        },
        (err) => {
          console.log('err getShipmentDetails', err);
        }
      );
    });

    // this.renderPane();
  }

  private getLastKnownData() {
    this.shipmentService.getLastKnownData(this.shipmentDetails.device.traccer_id).subscribe((res: any) => {
      console.log('res getLastKnownData', res);
      this.deviceData = res.data;
      this.getEta();
      setInterval(() => {
        this.getEta(true);
      }, 300000);
    });
  }

  private getEta(atInterval?: boolean) {
    const loc = {
      locations: [
        { latLng: { lat: this.deviceData.latitude, lng: this.deviceData.longitude } },
        ...this.location.slice(1),
      ],
    };
    this.shipmentService.getEta(loc).subscribe((res: any) => {
      this.eta = res.data;
      this.mergeEtaToOrders();
      if (!atInterval) {
        setTimeout(() => {
          this.renderPane();
          this.setMapDatas(this.deviceData.latitude, this.deviceData.longitude);
          this.isLoading = false;
        }, 2000);
      }
    });
  }

  private mergeEtaToOrders() {
    this.shipmentDetails.orders.map((order, i) => {
      this.eta.map((time, j) => {
        if (i === j) {
          order.eta = time.time;
        }
      });
    });
  }

  private renderPane() {
    if (window.innerWidth < 641) {
      this.myPane = new CupertinoPane('.side-section', {
        fitScreenHeight: true,
        lowerThanBottom: false,
        initialBreak: 'bottom',
        buttonDestroy: false,
        cssClass: 'custom-cupertino-class',
        dragBy: [
          '.pane .draggable',
          '.draggable-by-cupertino-1',
          '.draggable-by-cupertino-2',
          '.draggable-by-cupertino-3',
        ],
        freeMode: true,
        breaks: {
          bottom: { enabled: true, height: 232, bounce: true },
        },
      });
      this.myPane.present({ animate: true });
    }
  }

  formatTime(time) {
    return Math.ceil(time / 60);
  }

  mapReady(map) {
    this.map = map;
    console.log('map', this.map);
  }

  private setMapDatas(lat, lng) {
    this.position = [lat, lng];
    this.latlng = new google.maps.LatLng(lat, lng);
    // this.map.setCenter(latlng);
    // this.map.setZoom(11);

    let bounds = new google.maps.LatLngBounds();

    bounds.extend({ lat: lat, lng: lng });

    this.infowindow = new google.maps.InfoWindow({
      content: `
      <p><strong>Shipment Details</strong></p>
      <p>Speed: ${this.misc.speedConverter(this.deviceData.speed, 'Kmph')}Kmph</p>
      <p>Address: ${this.deviceData.address}</p>
      <p>Last Update: ${this.timezone.transform(this.deviceData.lastUpdate, null, 'Africa/Lagos')}</p>
      `,
    });

    this.marker = new google.maps.Marker({
      position: this.latlng,
      map: this.map,
      icon: 'assets/ecom-shipment/circle_loc.svg',
      title: 'Latitude:' + lat + ' | Longitude:' + lng,
    });

    google.maps.event.addListener(this.marker, 'click', () => {
      this.infowindow.open(this.map, this.marker);
    });

    this.location.slice(1).map((loc, i) => {
      const Loclatlng = new google.maps.LatLng(loc.latLng.lat, loc.latLng.lng);
      new google.maps.Marker({
        position: Loclatlng,
        map: this.map,
        // icon: this.truckIdle,
        icon: this.doneStatus.includes(loc.orderStatus.toLowerCase())
          ? 'assets/ecom-shipment/done-location.svg'
          : 'assets/ecom-shipment/inprog-location.svg',
      });

      bounds.extend({ lat: loc.latLng.lat, lng: loc.latLng.lng });
    });

    this.map.fitBounds(bounds);

    this.liveData();
  }

  dailNo(phoneNumber: string) {
    window.location.href = `tel:${phoneNumber}`;
  }

  liveData() {
    this.realtimeVehiclesSub = this.webss.traccarsocket.pipe(sampleTime(1000)).subscribe((res: any) => {
      if (res) {
        if (res.positions) {
          let result = [res.positions[0].latitude, res.positions[0].longitude];
          // if(data.data[0].deviceId === 282) {
          if (this.oldResult[0] !== result[0]) {
            const latlng = new google.maps.LatLng(res.positions[0].latitude, res.positions[0].longitude);
            this.deviceData = { ...res.positions[0] };
            this.infowindow.setContent(
              `<p><strong>Shipment Details</strong></p>
                  <p>Speed: ${this.misc.speedConverter(this.deviceData.speed, 'Kmph')}Kmph</p>
                  <p>Address: ${this.deviceData.address}</p>
                  <p>Last Update: ${this.timezone.transform(this.deviceData.lastUpdate, null, 'Africa/Lagos')}</p>`
            );
            this.map.setCenter(latlng);

            this.transition(result);
          }

          this.oldResult = [...result];
          // }
        }
      }
    });
  }

  transition = (result) => {
    this.i = 0;
    this.deltaLat = (result[0] - this.position[0]) / this.numDeltas;
    this.deltaLng = (result[1] - this.position[1]) / this.numDeltas;
    this.moveMarker();
  };

  moveMarker = (resolve: any = '') => {
    this.position[0] += this.deltaLat;
    this.position[1] += this.deltaLng;
    const latlng = new google.maps.LatLng(this.position[0], this.position[1]);
    this.marker.setPosition(latlng);
    if (this.i != this.numDeltas) {
      this.i++;
      setTimeout(this.moveMarker, this.delay);
    }
  };

  truckIdle: any = {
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
}
