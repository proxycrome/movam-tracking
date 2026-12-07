import { Subscription } from 'rxjs';
import { Component, ViewChild, AfterViewInit, OnInit, ChangeDetectionStrategy, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { SocketIOService } from 'src/app/socketio.service';
import { environment } from 'src/environments/environment';
import { TripDetailsService } from './pages/trip-details/trip-details.service';
import { MapsServices } from './maps.services';
import { MiscellaneousService } from './miscellaneous.service';
import { MovamService } from './movam.service';

// declare const google;

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements OnInit, OnDestroy {
  auth: any;
  messageDialogClosed: boolean = false;
  loadCompSubscription: Subscription;
  constructor(
    public socket: SocketIOService,
    public misc: MiscellaneousService,
    public movam: MovamService,
    public ms: MapsServices,
    public tripDetailsService: TripDetailsService,
    public route: ActivatedRoute
  ) {
    // this.asynAuthentication()
    // console.log(this.route, this.route.snapshot.queryParams)
  }

  getLocalStorage(qp) {
    let isShipper = localStorage.getItem('mov_track_shipment');
    let data: any = {
      token: localStorage.getItem('eu_acc_token'),
      // userId: localStorage.getItem('mov_usr_id'),
      userId: qp.user,
      userToken: localStorage.getItem('mov_usr_token'),
    };
    // if (isShipper === 'yes') data.shipmentId = localStorage.getItem('mov_shipment_id');
    if (isShipper === 'yes') data.shipmentId = qp.shipment;
    else data.vehicleId = 0;

    return data;
  }

  checkUser() {
    this.route.queryParams.subscribe((query) => {
      if (query.shipment) {
        let queryParams: any = this.getLocalStorage(query);
        let qp: any = { ...this.route.snapshot.queryParams };
        this.ms.initialAuth(queryParams).subscribe((response) => {
          if (response.statusCode == 401) {
            if (!window.location.href.includes('?token=')) {
              // setTimeout(() => {
              //   window.location.href = environment.MOVAM_URL
              // }, 5000);
              this.misc.openSnackBar('The User with this ID cannot be Found', 'OK', 5000);
            }
          } else if (response.statusCode == 404 && response.message === 'Shipment not found') {
            if (!window.location.href.includes('?token=')) {
              // setTimeout(() => {
              //   window.location.href = environment.MOVAM_URL
              // }, 5000);
              this.misc.openSnackBar('Shipment not found!', 'OK', 5000);
            }
          } else {
            // HANDLE MORE ERRORS ABOVE
            this.loadCompSubscription = this.tripDetailsService.fromLoadCompBSubject.subscribe((fromLoadComponent) => {
              if (!fromLoadComponent) {
                this.tripDetailsService.requestExtDataBSubject.next(response);
              }
            });
            this.misc.authUser = response.data.userDetail || response.data.userDetails;
            if (response.data.tripDetails)
              localStorage.setItem('mov_vehicleDetails', JSON.stringify(response.data.tripDetails));
            else localStorage.setItem('mov_vehicleDetails', JSON.stringify(response.data.data));
          }
        });
      }
    });
  }

  ngOnInit() {
    this.misc.getTimezones().subscribe((data) => {
      this.misc.allTimezones = data;
    });
    this.checkUser();
    // console.log(this.route, this.route.snapshot.queryParams)
  }

  ngOnDestroy() {
    this.loadCompSubscription.unsubscribe();
  }
}
