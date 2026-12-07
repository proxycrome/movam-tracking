import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { SocketIOService } from 'src/app/socketio.service';
import { TripDetailsService } from '../../pages/trip-details/trip-details.service';
import { DialogComponent } from '../dialog/dialog.component';
import { MapsServices } from '../../maps.services';
import { MiscellaneousService } from '../../miscellaneous.service';
import { MovamService } from '../../movam.service';
import { TripWaybillService } from 'src/app/pages/trip-waybill/trip-waybill.service';
import { WaybillDetails } from 'src/app/pages/trip-waybill/models/model';

@Component({
  selector: 'app-load',
  templateUrl: './load.component.html',
  styleUrls: ['./load.component.scss'],
})
export class LoadComponent implements OnInit {
  auth: any;
  invalidShipment: boolean = false;
  messageDialogClosed: boolean = false;
  constructor(
    public route: ActivatedRoute,
    public matDialog: MatDialog,
    public router: Router,
    public movam: MovamService,
    public socket: SocketIOService,
    public misc: MiscellaneousService,
    public ms: MapsServices,
    public tripDetailsService: TripDetailsService,
    public tripWaybillService: TripWaybillService,
    public mapService: MapsServices
  ) {}

  ngOnInit(): void {
    this.getUrlQueryParams();
  }

  async getUrlQueryParams() {
    // GET ALL THE URL QUERY PARAMETERS
    let qp: any = { ...this.route.snapshot.queryParams };
    this.authenticateParams(qp);
  }

  authenticateParams(params) {
    // GET ALL THE DATA ACCORDING TO THE URL QUERY PARAMETERS - AUTHENTICATION OF MOVAM APPLICATION IS DONE BELOW - GET VEHICLES  DETAILS
    if (!params.waybillId) {
      this.ms.initialAuth(params).subscribe(
        async (response) => {
          if (response.statusCode == 401) {
            if (response.message === 'Token is invalide!!') {
              this.misc.openSnackBar('The User with this ID cannot be Found', 'OK', 3000);
              this.auth = false;
            } else {
              this.misc.openSnackBar('The User with this ID cannot be Found', 'OK', 3000);
              this.auth = false;
            }
          } else if (response.statusCode == 404 && response.message === 'Shipment not found') {
            this.misc.openSnackBar('Shipment not found!', 'OK', 3000);
            this.auth = false;
            this.invalidShipment = true;
          } else {
            // HANDLE MORE ERRORS ABOVE
            this.misc.authUser = response.data.userDetail || response.data.userDetails;
            this.clearLocalStorage();
            if (!params.shipmentId) {
              this.__setLocalStorage(params, response);
              setTimeout(() => {
                this.checkScreenSetting();
                // this.router.navigate(['/home']);
              }, 1000);
            } else if (params.shipmentId == '0') {
              this._setLocalStorage(params, response);
              this.checkScreenSetting();
              // this.router.navigate(['/home']);
            } else {
              this.tripDetailsService.requestExtDataBSubject.next(response);
              this.setLocalStorage(params, response);
              let vh = await this.findVehicle(response.data.tripDetails, params.shipmentId);
              this.tripDetailsService.fromLoadCompBSubject.next(true);
              this.router.navigate(['/trip-details'], {
                queryParams: { vehicle: vh, user: params.userId, shipment: params.shipmentId },
              });
            }
          }
        },
        (error) => {
          console.log(error);
        }
      );
    } else {
      this.setLocalStorage(params, null);
      this.router.navigate(['/trip-waybill'], {
        queryParams: { user: params.userId, waybillId: params.waybillId },
      });
    }
  }

  findVehicle(data, shipmentId) {
    let i = '';
    return new Promise((resolve) => {
      for (let index = 0; index < data.length; index++) {
        const element = data[index];
        if (element.shipment.shipmentId == shipmentId) {
          i = element.vehicle.id;
        }
        if (index === data.length - 1) resolve(i);
      }
    });
  }

  setLocalStorage(params: any, data: any) {
    localStorage.setItem('eu_acc_token', params.token);
    localStorage.setItem('mov_usr_token', params.userToken);
    localStorage.setItem('mov_usr_id', params.userId);
    if (data) {
      localStorage.setItem('mov_vehicleDetails', JSON.stringify(data.tripDetails));
      localStorage.setItem('mov_userDetails', JSON.stringify(data.userDetails));
    }
    localStorage.setItem('mov_track_shipment', 'yes');
    localStorage.setItem('mov_shipment_id', params.shipmentId);
    // localStorage.setItem('mov_vehicleDetails', JSON.stringify(data.vehicleDetails))
  }

  __setLocalStorage(params: any, data: any) {
    localStorage.setItem('eu_acc_token', params.token);
    localStorage.setItem('mov_usr_token', params.userToken);
    localStorage.setItem('mov_usr_id', params.userId);
    localStorage.setItem('mov_vehicleDetails', JSON.stringify(data.data.data));
    localStorage.setItem('mov_userDetails', JSON.stringify(data.data.userDetail));
    localStorage.setItem('mov_track_shipment', 'no');
    // localStorage.setItem('mov_vehicleDetails', JSON.stringify(data.vehicleDetails))
  }

  _setLocalStorage(params: any, data: any) {
    localStorage.setItem('eu_acc_token', params.token);
    localStorage.setItem('mov_usr_token', params.userToken);
    localStorage.setItem('mov_usr_id', params.userId);
    localStorage.setItem('mov_vehicleDetails', JSON.stringify(data.data.tripDetails));
    localStorage.setItem('mov_userDetails', JSON.stringify(data.data.userDetails));
    localStorage.setItem('mov_track_shipment', 'yes');
    localStorage.setItem('mov_shipment_id', params.shipmentId);
    // localStorage.setItem('mov_vehicleDetails', JSON.stringify(data.vehicleDetails))
  }

  clearLocalStorage() {
    localStorage.removeItem('eu_acc_token');
    localStorage.removeItem('mov_usr_token');
    localStorage.removeItem('mov_usr_id');
    localStorage.removeItem('mov_vehicleDetails');
    localStorage.removeItem('mov_userDetails');
    localStorage.removeItem('mov_track_shipment');
    localStorage.removeItem('mov_shipment_id');
  }

  checkScreenSetting() {
    this.mapService.getUserSettings('general').subscribe((data) => {
      let screen = data.data.other.screen;
      if (screen == 'lt') {
        this.router.navigate(['/home']);
      } else if (screen == 'bt') {
        this.router.navigate(['/back-tracking']);
      }
    });
  }
  //TILL HERE ***
}
