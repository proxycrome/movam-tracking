import { AfterViewInit, Component, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, NgModel, Validators } from '@angular/forms';
import { COMMA, ENTER, SPACE } from '@angular/cdk/keycodes';
import { MapsServices } from '../maps.services';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { marker, rout } from '../marker';
import { DialogComponent } from '../components/dialog/dialog.component';
import { MatSidenav } from '@angular/material/sidenav';
import { BottomSheetComponent } from '../components/bottom-sheet/bottom-sheet.component';
import { Location } from '@angular/common';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { MiscellaneousService } from '../miscellaneous.service';
import { AttDetDeviceComponent } from '../components/dialog/att-det-device/att-det-device.component';
import { MatChipInputEvent } from '@angular/material/chips';
import { isInternationalPhoneNumber } from 'src/app/shared/_helperFuctions';

declare const google;
@Component({
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss'],
})
export class SettingsComponent implements AfterViewInit {
  userPermissions: any;
  permissionList: any;
  permissionListItem: any[] = [];
  statusForm: FormGroup = new FormGroup({});
  readonly separatorKeysCodes = [ENTER, COMMA, SPACE] as const;
  constructor(
    private fb: FormBuilder,
    public location: Location,
    private ms: MapsServices,
    public dialog: MatDialog,
    public bottomSheet: MatBottomSheet,
    public matSnackBar: MatSnackBar,
    public misc: MiscellaneousService // public matDialogRef: MatDialogRef<AttDetDeviceComponent>
  ) {}
  eventsArr: any = ['EMAIL', 'SMS', 'WEB NOTIFICATION'];
  notificationFor: any = ['OFFLINE', 'OVERSPEED', 'LOW BATTERY', 'ENTERED GEOFENCE'];
  datasource: any;
  eventSettings: any = [
    {
      key: 'overspeed',
      event: 'overspeed',
      values: [
        { key: 'sms', type: 'sms', value: false },
        { key: 'email', type: 'email', value: false },
        { key: 'web', type: 'web notification', value: false },
      ],
    },
    {
      key: 'enteredGeofence',
      // event: 'entered geofence',
      event: 'geofence',
      values: [
        { key: 'sms', type: 'sms', value: false },
        { key: 'email', type: 'email', value: false },
        { key: 'web', type: 'web notification', value: false },
      ],
    },
    // {
    //   key: 'offline',
    //   event: 'offline',
    //   values: [
    //     { key: 'sms', type: 'sms', value: false },
    //     { key: 'email', type: 'email', value: false },
    //     { key: 'web', type: 'web notification', value: false },
    //   ],
    // },
    // {
    //   key: 'batteryLow',
    //   event: 'battery low',
    //   values: [
    //     { key: 'sms', type: 'sms', value: false },
    //     { key: 'email', type: 'email', value: false },
    //     { key: 'web', type: 'web notification', value: false },
    //   ],
    // },
  ];

  url: string = 'assets/m3.png';
  width: number = 400;
  zoomOptions: any = [];
  connEmails: string[] = [];
  tripEmails: string[] = [];
  tripPhones: string[] = [];
  capacity: any = '';
  distance: any = '';
  temperature: any = '';
  timeZone: any = '';
  defaultScreen: any = '';
  defaultPlace: any = '';
  allFilters: any = [
    { value: 'Moving', text: 'Moving', image: 'assets/m4.png' },
    { value: 'Offline', text: 'Offline', image: 'assets/m3.png' },
    { value: 'Idle', text: 'Idle', image: 'assets/m2.png' },
    { value: 'Parked', text: 'Parked', image: 'assets/m1.png' },
  ];

  liveTrackDetails: any = [
    { type: 'Vehicle Number', value: false },
    { type: 'Driver', value: false },
    { type: 'Last Updated', value: false },
    { type: 'Battery Level', value: false },
    { type: 'Ignition', value: false },
    { type: 'Power Status', value: false },
  ];

  public placeInput = new FormControl('');

  mobileDevice: boolean;
  tabDevice: boolean;
  allVehicles: any;
  isLoading: boolean;
  isConnLostChecked: boolean = false;
  notificationTrackList: any[] = [];
  notificationList: any[] = [];
  notificationType: string = '';
  notificationData: any;
  canSetConnectionLost: boolean = false;
  canSetTrip: boolean = false;

  ngOnInit() {
    this.statusForm = this.fb.group({
      tripSmsStatus: [false],
      tripEmailStatus: [false],
      allTripStatus: [false],
      isTripsChecked: [false],
    });
    this.getUserPermissions();
    if (this.misc.authUser.role === 'shipper') {
      this.getUserSettings();
      this.getEventSettings();
      this.zoomOptions.length = 20;
      this.responsiveDesign();
    } else {
      this.getVehicles(false);
      this.getUserSettings();
      this.getEventSettings();
      this.getConnNotificationSettings();
      this.getTripNotificationSettings();
      this.zoomOptions.length = 20;
      this.responsiveDesign();
      this.selectedIndex = localStorage.getItem('settingsTab_movam')
        ? parseInt(localStorage.getItem('settingsTab_movam'))
        : 0;
    }
    this.canSetConnectionLost = this.permissionListItem.includes('track_vehicle_status_notification_update');
    this.canSetTrip = this.permissionListItem.includes('track_trip_notification_update');
    this.checkNotificationPermissions();
    this.openNotification();
  }

  ngAfterViewInit() {}

  isVehicleAttached(veh): boolean {
    if (veh.disabled) {
      return false;
    } else if (veh.device) {
      return true;
    } else {
      return false;
    }
  }

  getVehicles(latest: boolean) {
    this.allVehicles = null;
    this.ms.getVehicles(latest).subscribe(
      (data) => {
        if (data.response.data) {
          this.datasource = new MatTableDataSource(data.response.data);
          this.allVehicles = this.datasource.filteredData;
        } else this.allVehicles = [];
      },
      (err) => {
        this.allVehicles = [];
      }
    );
  }

  searchVehicles(text) {
    this.datasource.filter = text;
    this.allVehicles = this.datasource.filteredData;
  }

  back() {
    this.location.back();
  }

  // <<-- WINDOW WIDTH CHANGE -->>
  responsiveDesign() {
    if (window.innerWidth < 600) {
      this.mobileDevice = true;
      this.tabDevice = false;
    } else if (window.innerWidth < 960) {
      this.tabDevice = true;
      this.mobileDevice = false;
    } else {
      this.tabDevice = false;
      this.mobileDevice = false;
    }
  }

  selectedIndex: any = 0;
  selectedTabChange(event) {
    localStorage.setItem('settingsTab_movam', event.index);
  }

  defaultLocation: any;
  zoomLevel: any = 0;
  searchPlace() {
    // <<-- SEARCH PLACE -->>
    const searchBox = new google.maps.places.Autocomplete(document.getElementById('search_input') as HTMLInputElement);
    let placeValues: any;
    searchBox.addListener('place_changed', () => {
      placeValues = searchBox.getPlace();
      const placeName = placeValues.name;
      const location = placeValues.geometry.location;
      this.defaultLocation = {
        name: placeName,
        lat: location.lat(),
        lng: location.lng(),
      };
    });
  }

  getConnNotificationSettings() {
    this.misc.isLoading.subscribe((load) => {
      this.isLoading = load;
    });
    this.ms.getNotificationSettings('connection-lost').subscribe((data) => {
      this.isLoading = false;
      this.setConnNotificationSettings(data.data);
    });
  }

  getTripNotificationSettings() {
    this.misc.isLoading.subscribe((load) => {
      this.isLoading = load;
    });
    this.ms.getNotificationSettings('trip').subscribe((data) => {
      this.isLoading = false;
      this.setTripNotificationSettings(data.data);
    });
  }

  getUserSettings() {
    this.ms.getUserSettings('general').subscribe((data) => {
      this.setSettings_gen(data.data);
    });
  }

  getUserPermissions() {
    let perm = localStorage.getItem('mov_userDetails');
    this.userPermissions = JSON.parse(perm);
    this.permissionList = Object.keys(this.userPermissions.permissions);
    console.log(this.permissionList);
    this.permissionList.map((item) => {
      this.permissionListItem.push(item);
    });
  }

  checkNotificationPermissions() {
    this.notificationList = [
      { condition: this.canSetConnectionLost, name: 'Connection Lost', value: 'connectionLost' },
      { condition: this.canSetTrip, name: 'Trips', value: 'trips' },
    ];
    this.notificationList.forEach((item) => {
      if (item.condition) {
        this.notificationTrackList.push(item);
      }
    })
  }

  setSettings_gen(data) {
    this.defaultLocation = data.map.location;
    this.defaultPlace = this.defaultLocation.name;
    this.zoomLevel = data.map.zoom;
    this.capacity = data.unit.capacity;
    this.distance = data.unit.distance;
    this.temperature = data.unit.temperature;
    this.timeZone = data.other.timeZone;
    this.defaultScreen = data.other.screen;
    this.liveTrackDetails = data.liveTrackDetails;
  }

  setConnNotificationSettings(data) {
    this.connEmails = data?.email?.recipients || [];
    this.isConnLostChecked = data?.status;
  }

  setTripNotificationSettings(data) {
    this.statusForm.patchValue({
      tripSmsStatus: data?.sms?.status,
      tripEmailStatus: data?.email?.status,
      allTripStatus: !data?.allTrip,
      isTripsChecked: data?.status,
    });
    this.tripPhones = data?.sms?.recipients || [];
    this.tripEmails = data?.email?.recipients || [];
  }

  attachDevice(data, veh?) {
    if (veh?.disabled || veh?.device) {
      this.misc.isLoading.subscribe((load) => {
        this.isLoading = load;
      });
      this.ms.reattachDevice({ ...data, deviceId: veh.device.deviceId }).subscribe(
        (res: any) => {
          this.getVehicles(false);
          this.misc.openSnackBar('Device re attached successfully', 'OK', 3000);
          this.isLoading = false;
        },
        (err) => {
          this.misc.openSnackBar(
            err.message && err.statusCode !== 500
              ? 'Failed to attach device. ' + err.message
              : 'Failed to attach device',
            'OK',
            3000
          );
          this.isLoading = false;
        }
      );
    } else {
      this.ms.attachDevice(data).subscribe(
        (res: any) => {
          if (res.statusCode == 201) {
            this.getVehicles(false);
            this.misc.openSnackBar('Device attached successfully', 'OK', 3000);
          } else {
            if (res.statusCode == 400) this.misc.openSnackBar(res.message, 'OK', 3000);
            else this.misc.openSnackBar('Failed to attach device', 'OK', 3000);
          }
        },
        (err) => {
          this.misc.openSnackBar(
            err.message && err.statusCode !== 500
              ? 'Failed to attach device. ' + err.message
              : 'Failed to attach device',
            'OK',
            3000
          );
        }
      );
    }
  }

  updateDevice(body) {
    // REMOVES LINKED VEHICLES FROM DEVICE
    return new Promise((resolve) => {});
  }

  attDetDevice(vehicle, modify?) {
    let type = this.isVehicleAttached(vehicle) && !modify ? 'detach' : 'attach';
    this.dialog
      .open(AttDetDeviceComponent, {
        width: '400px',
        autoFocus: false,
        disableClose: true,
        data: { type: type, vehicle: vehicle },
      })
      .afterClosed()
      .subscribe(async (data) => {
        if (data) {
          if (type == 'attach') {
            if (!modify) {
              this.attachDevice(data, vehicle);
            } else {
              let body = {
                vehicleId: Number(data.vehicleId),
                vehicleNo: data.vehicleNo,
                uniqueId: data.uniqueId,
                phone: data.phone,
              };
              this.misc.isLoading.subscribe((load) => {
                this.isLoading = load;
              });
              this.ms.updateDevice(body, data.deviceId).subscribe(
                (data) => {
                  this.isLoading = false;
                  this.misc.openSnackBar('Vehicle updated successfully', 'Ok', 5000);
                  this.getVehicles(false);
                },
                (err) => {
                  this.misc.openSnackBar('Failed to remove vehicle from attached device', '', 5000);
                  this.isLoading = false;
                }
              );
            }
          } else {
            //CALL DETACH API HERE
            // this.ms.deleteTraccerDevice(vehicle.device.deviceId).subscribe(
            //   (res) => {

            // no need to make api (ie this.ms.deleteTraccerDevice) call to detach from traccar as new node BE is handling it
            this.misc.isLoading.subscribe((load) => {
              this.isLoading = load;
            });
            this.ms.deleteDevice(vehicle.device.deviceId).subscribe(
              (del) => {
                this.misc.openSnackBar('Vehicle detached successfully', 'Ok', 5000);
                this.isLoading = false;
                this.getVehicles(false);
              },
              (err) => {
                this.misc.openSnackBar('Failed to detach vehcile', 'Ok', 5000);
                this.isLoading = false;
              }
            );
          }
        }
      });
  }

  detDetDevice(vehicle) {
    this.dialog
      .open(AttDetDeviceComponent, {
        width: 'auto',
        autoFocus: false,
        disableClose: false,
        data: { type: 'attach', vehicle: vehicle },
      })
      .afterClosed()
      .subscribe((data) => {
        if (data) {
          this.ms.attachDevice(data).subscribe(
            (res: any) => {
              if (res.statusCode == 200) {
                this.getVehicles(false);
                this.misc.openSnackBar('Device attached successfully', 'OK', 3000);
              } else {
                this.misc.openSnackBar('Failed to attach device', 'OK', 3000);
              }
            },
            (err) => {
              this.misc.openSnackBar('Failed to attach device', 'OK', 3000);
            }
          );
        }
      });
  }

  detailsSettingsChange(event) {
    let valueObject: any = event.option.value;
    this.liveTrackDetails[valueObject.index].value = event.option.selected;
  }

  saveGeneralSettings() {
    let postObject: any = {
      type: 'general',
      userId: localStorage.getItem('mov_usr_id'),
      map: { zoom: this.zoomLevel, location: this.defaultLocation },
      unit: { capacity: this.capacity, distance: this.distance, temperature: this.temperature },
      other: { timeZone: this.timeZone, screen: this.defaultScreen },
      liveTrackDetails: this.liveTrackDetails,
    };
    this.ms.updateSettings('general', postObject).subscribe(
      (data) => {
        if (data && data.statusCode === 200) {
          this.matSnackBar.open('General settings saved successfully!', 'DONE', {
            duration: 5000,
            panelClass: 'success-toast',
          });
        }
      },
      (err) => {
        this.matSnackBar.open('Failed to save settings!', '', {
          duration: 5000,
          panelClass: 'error-toast',
        });
      }
    );
  }

  getEventSettings() {
    this.ms.getUserSettings('event').subscribe((data) => {
      this.setEventSettings(data.data);
    });
  }

  timezoneChange(event) {
    // console.log(event, this.timeZone);
  }

  compareObjects(o1: any, o2: any) {
    if (o1.text == o2.text && o1.offset == o2.offset) return true;
    else return false;
  }

  setEventSettings(data) {
    for (let i = 0; i < this.eventSettings.length; i++) {
      for (let j = 0; j < this.eventSettings[i].values.length; j++) {
        if (data[this.eventSettings[i].values[j].key]) {
          let key = this.eventSettings[i].values[j].key;
          let anotherKey = this.eventSettings[i].key;
          this.eventSettings[i].values[j].value = data[key][anotherKey];
          this.eventSettings[i].values[j].value, data[key][anotherKey];
        }
      }
    }
  }

  eventSelectionChange(event, index, type) {
    let optIndex = event.option.value;
    this.eventSettings[index].values[optIndex].value = event.option.selected;
  }

  saveEventSettings() {
    let postBody: any = {
      type: 'event',
      userId: localStorage.getItem('mov_usr_id'),
      // sms: {
      //   offline: this.eventSettings[0].values[0].value,
      //   overspeed: this.eventSettings[1].values[0].value,
      //   batteryLow: this.eventSettings[2].values[0].value,
      //   enteredGeofence: this.eventSettings[3].values[0].value,
      // },
      // email: {
      //   offline: this.eventSettings[0].values[1].value,
      //   overspeed: this.eventSettings[1].values[1].value,
      //   batteryLow: this.eventSettings[2].values[1].value,
      //   enteredGeofence: this.eventSettings[3].values[1].value,
      // },
      // web: {
      //   offline: this.eventSettings[0].values[2].value,
      //   overspeed: this.eventSettings[1].values[2].value,
      //   batteryLow: this.eventSettings[2].values[2].value,
      //   enteredGeofence: this.eventSettings[3].values[2].value,
      // },
      sms: {
        overspeed: this.eventSettings[0].values[0].value,
        enteredGeofence: this.eventSettings[1].values[0].value,
      },
      email: {
        overspeed: this.eventSettings[0].values[1].value,
        enteredGeofence: this.eventSettings[1].values[1].value,
      },
      web: {
        overspeed: this.eventSettings[0].values[2].value,
        enteredGeofence: this.eventSettings[1].values[2].value,
      },
    };

    this.ms.updateSettings('event', postBody).subscribe(
      (data) => {
        if (data && data.statusCode === 200) {
          this.matSnackBar.open('Events settings saved successfully!', 'DONE', {
            duration: 5000,
            panelClass: 'success-toast',
          });
        }
      },
      (err) => {
        this.matSnackBar.open('Failed to save settings!', '', {
          duration: 5000,
          panelClass: 'error-toast',
        });
      }
    );
  }

  saveTripNotifications() {
    for (let i = 0; i < this.tripPhones.length; i++) {
      if (this.tripPhones.length > 0 && !isInternationalPhoneNumber(this.tripPhones[i])) {
        this.matSnackBar.open('Please make sure phone numbers are valid and contain your country code', 'OK', {
          duration: 3000,
          panelClass: 'error-toast',
        });
        return;
      }
    }

    const postBody = {
      status: this.statusForm.value.isTripsChecked,
      email: { status: this.statusForm.value.tripEmailStatus, recipients: this.tripEmails },
      sms: { status: this.statusForm.value.tripSmsStatus, recipients: this.tripPhones },
      allTrip: !this.statusForm.value.allTripStatus,
    };

    this.ms.updateNotificationSettings('trip', postBody).subscribe(
      (data) => {
        if (data && data.statusCode === 200) {
          this.matSnackBar.open('Notification settings saved successfully!', 'DONE', {
            duration: 5000,
            panelClass: 'success-toast',
          });
          this.getTripNotificationSettings();
        }
      },
      (err) => {
        this.matSnackBar.open('Failed to save settings!', '', {
          duration: 5000,
          panelClass: 'error-toast',
        });
      }
    );
  }

  saveConnNotifications() {
    const postBody = {
      status: this.isConnLostChecked,
      email: {
        recipients: this.connEmails,
      },
    };

    this.ms.updateNotificationSettings('connection-lost', postBody).subscribe(
      (data) => {
        if (data && data.statusCode === 200) {
          this.matSnackBar.open('Notification settings saved successfully!', 'DONE', {
            duration: 5000,
            panelClass: 'success-toast',
          });
          this.getConnNotificationSettings();
        }
      },
      (err) => {
        this.matSnackBar.open('Failed to save settings!', '', {
          duration: 5000,
          panelClass: 'error-toast',
        });
      }
    );
  }

  openNotification(evt?: any, notify?: any) {
    var i, tabcontent, tablinks;
    tabcontent = document.getElementsByClassName('tabcontent');

    for (i = 0; i < tabcontent.length; i++) {
      tabcontent[i].style.display = 'none';
    }
    tablinks = document.getElementsByClassName('tablinks');
    for (i = 0; i < tablinks.length; i++) {
      tablinks[i].className = tablinks[i].className.replace(' active', '');
    }
    if(notify?.value){
      document.getElementById(notify.value).style.display = 'block';
    }
    if(evt) {
      evt.currentTarget.className += ' active';
    }
  }

  add(event: MatChipInputEvent, type: string): void {
    const value = (event.value || '').trim();
    if (value) {
      if (type === 'tripEmails') {
        this.tripEmails.push(value);
      } else if (type === 'tripPhones') {
        this.tripPhones.push(value);
      } else {
        this.connEmails.push(value);
      }
    }
    event.input.value = '';
  }

  remove(email: string, type: string): void {
    if (type === 'tripEmails') {
      const tripEmailIndex = this.tripEmails.indexOf(email);
      if (tripEmailIndex >= 0) {
        this.tripEmails.splice(tripEmailIndex, 1);
      }
    } else if (type === 'tripPhones') {
      const tripPhoneIndex = this.tripPhones.indexOf(email);
      if (tripPhoneIndex >= 0) {
        this.tripPhones.splice(tripPhoneIndex, 1);
      }
    } else {
      const index = this.connEmails.indexOf(email);

      if (index >= 0) {
        this.connEmails.splice(index, 1);
      }
    }
  }
}
