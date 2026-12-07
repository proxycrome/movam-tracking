import { AfterViewInit, Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { DialogComponent } from '../../../../components/dialog/dialog.component';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { MapsServices } from '../../../../maps.services';
import { trigger, transition, style, animate } from '@angular/animations';
import { FormGroup, FormControl, Validators, FormArray, FormBuilder } from '@angular/forms';
import { type } from 'os';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { MatTableDataSource } from '@angular/material/table';
import { BehaviorSubject, Subject, Subscription } from 'rxjs';
import { MarkerService } from 'src/app/shared/marker.service';
import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { MatSnackBar } from '@angular/material/snack-bar';
@Component({
  selector: 'app-point-of-interest',
  templateUrl: './point-of-interest.component.html',
  styleUrls: ['./point-of-interest.component.scss'],
  animations: [
    trigger('slideInOut', [
      transition(':enter', [
        style({ transform: 'translateY(-100%)' }),
        animate('300ms ease-in', style({ transform: 'translateY(0%)' })),
      ]),
      transition(':leave', [animate('300ms ease-in', style({ transform: 'translateY(-100%)' }))]),
    ]),
  ],
})
export class PointOfInterestComponent implements OnInit, AfterViewInit {
  @Input() poiData: any;
  @ViewChild(CdkVirtualScrollViewport) viewport: CdkVirtualScrollViewport;
  @Input() fromBottomSheet: boolean;
  @Output() editpOI: any = new EventEmitter();
  @Output() deletePOI: any = new EventEmitter();

  selectedDate: any;
  modifyPoi: any;
  selectedPoi: any;
  poiFormGroup: FormGroup;
  coordinateGroup: FormGroup;
  selectedPolyCoords: any = [];
  mode: string;
  showSpinner: boolean;
  poiDialogValue: any;
  dataSource: MatTableDataSource<unknown>;
  poiInput: string;
  polyCenterBSubjectSub: any;
  scrollViewBSubject: Subscription;
  resetFormBSub: Subscription;
  selectedRow: any;
  polygonMode: string = '';

  constructor(
    public dialog: MatDialog,
    public misc: MiscellaneousService,
    private markerService: MarkerService,
    private MapsServices: MapsServices,
    public matSnackBar: MatSnackBar,
    private fb: FormBuilder
  ) {
    // this.poiManualFormGroup = this.fb.group({
    //   latitude: [null],
    //   longitude: [null]
    // })
    this.poiFormGroup = this.fb.group({
      name: [null, Validators.required],
      type: ['Circle'],
      longitude: [null],
      latitude: [null],
      radius: [null],
      coordinates: this.fb.array([]),
    });
    this.resetFormBSub = this.MapsServices.resetFormBSubject.subscribe((status) => {
      if (status && status[0] == 'deleted' && status[1] == 'circle') {
        this.poiFormGroup.reset();
        this.poiFormGroup.get('type').setValue('Polygon');
        this.showSpinner = false;
      } else if (status && status[0] == 'deleted' && status[1] == 'polygon') {
        this.selectedPolyCoords = [];
        this.poiFormGroup.get('type').setValue('Circle');
      }
    });
    this.poiFormGroup.get('type').valueChanges.subscribe((type) => {
      if (type && this.mode === 'add' && this.poiFormGroup.value.type !== type) {
        this.MapsServices.geofenceTypeBSubject.next(type);
        this.addPolygon(type);
      }
    });
    this.polyCenterBSubjectSub = this.MapsServices.polyCenterBSubject.subscribe((value) => {
      if (value) {
        Object.keys(this.poiFormGroup.value).map((key) => {
          if (key !== 'name') {
            if (value[key]) {
              this.poiFormGroup.get(key).patchValue(value[key]);
            }
          }
        });
        if (value.radius) {
          this.poiFormGroup.get('radius').setValue(value.radius);
          this.polygonMode = '';
        }
        if (value.coords) {
          this.selectedPolyCoords = value.coords;
          this.polygonMode = 'auto';
        }
      }
    });
  }
  ngAfterViewInit(): void {
    this.scrollViewBSubject = this.markerService.geofencScrollViewValue.subscribe((item) => {
      if (item) {
        this.viewport?.scrollToIndex(item[1], 'auto');
        this.selectedRow = item[0].id;
      }
    });
  }

  ngOnInit(): void {
    this.dataSource = new MatTableDataSource(this.poiData);
    this.dataSource.filterPredicate = function (record: any, filter: string) {
      return record.name.toLowerCase().includes(filter.toLowerCase());
    };

    // Initial set of polygon Coordinates
    for(let i = 0; i < 3; i++){
      this.addPoint();
    };
  }
  ngOnDestroy(): void {
    this.runFilter('');
    this.scrollViewBSubject.unsubscribe();
    this.resetFormBSub.unsubscribe();
    // if(this.fromBottomSheet && this.modifyPoi) {
    if (this.modifyPoi) {
      this.polyCenterBSubjectSub.unsubscribe();
      this.MapsServices.poiformValueBSubject.next({
        active: true,
        mode: this.mode,
        formValue: this.poiFormGroup.value,
      });
      this.MapsServices.selectedPoiBSubject.next(this.selectedPoi);
    }
  }
  searchPOI(input) {
    this.runFilter(input);
  }

  get coordinatesArray(): FormArray {
    return this.poiFormGroup.get('coordinates') as FormArray;
  }

  get checkName() {
    return this.poiFormGroup.get('name').value;
  }

  addPoint(): void {
    this.coordinateGroup = this.fb.group({
      lat: [null],
      lng: [null],
    });

    this.coordinatesArray.push(this.coordinateGroup);
    this.polygonMode = 'manual';
  }

  removeCoordinates(index: number) {
    this.coordinatesArray.removeAt(index);
  }

  areFieldsEmpty(): boolean {
    return this.coordinatesArray.controls.some((control) => {
      const latitude = control.get('lat').value;
      const longitude = control.get('lng').value;
      return !latitude || !longitude;
    });
  }

  private runFilter(input: any) {
    this.dataSource.filter = input;
    this.poiData = this.dataSource.filteredData;
    this.MapsServices.poiDataMobileBSubject.next({ poiData: this.poiData });
  }

  buildJustificationFields(x: any): FormGroup {
    return new FormGroup({
      lat: new FormControl(x.lat),
      lng: new FormControl(x.lng),
    });
  }

  showNewPoi(mode) {
    this.mode = mode;
    this.poiFormGroup.reset();
    if (mode === 'add') {
      this.MapsServices.openDrawControl.next(true);
      this.selectedPoi = null;
      if (this.poiDialogValue) {
        this.poiFormGroup.get('type').setValue(this.poiDialogValue);
        this.poiDialogValue = '';
        this.modifyPoi = true;
        return;
      } else {
        this.poiFormGroup.get('type').setValue('Circle');
      }
    }
    if (mode === 'disableAlterPoints') {
      this.MapsServices.callPoiGetRequestBSubject.next({ disableAlterPoints: true });
      this.MapsServices.openDrawControl.next(false);
      this.MapsServices.poiformValueBSubject.next({ active: false });
    }
    this.modifyPoi = !this.modifyPoi;
  }

  deleteDialog(id) {
    this.dialog
      .open(DialogComponent, {
        width: '400px',
        autoFocus: false,
        data: { type: 'delete', title: 'Delete' },
      })
      .afterClosed()
      .subscribe((data) => {
        if (data) {
          this.deletePOI.emit(id);
        }
      });
  }
  filterByDate() {
    this.misc.emitEvent({ event: { date: new Date(this.selectedDate).getTime() }, type: 'poi-datefilter' });
  }
  formatDate(dat) {
    let date = new Date(dat);
    let month: any = date.getMonth() + 1;
    if (date.getMonth() + 1 < 10) {
      month = '0' + month;
    }

    return date.getFullYear() + '-' + month + '-' + date.getDate();
  }

  showPoint(poi, i) {
    this.selectedRow = poi.id;
    this.misc.emitEvent({ event: { data: poi, index: i }, type: 'poi' });
  }
  addPolygon(type) {
    this.misc.emitEvent({ event: 'add-polygon', type: type });
    this.MapsServices.poiformValueBSubjectForMapComp.next({ mode: this.mode, formValue: type });
    this.selectedDate = null;
  }
  editPoi(data, i) {
    this.editpOI.emit(data);
    // this.misc.emitEvent({ event: 'update-polygon', type: [data, i] });
    this.selectedDate = null;
    setTimeout(() => {
      this.poiFormGroup.reset();
      this.selectedPoi = data;
      if (this.selectedPoi.type === 'Circle') {
        this.selectedPoi.longitude = this.selectedPoi['co-ordinate'].lng;
        this.selectedPoi.latitude = this.selectedPoi['co-ordinate'].lat;
      } else {
        this.selectedPoi.longitude = this.polyCenter(data, 'lng');
        this.selectedPoi.latitude = this.polyCenter(data, 'lat');
      }
      this.modifyPoi = true;
      this.mode = 'update';
      this.poiFormGroup.patchValue(this.selectedPoi);
    }, 0);
  }

  polyCenter(data: any, type) {
    let coord: any = data['co-ordinates'];
    let lat = [];
    let lng = [];
    for (let i = 0; i < coord.length; i++) {
      lat.push(coord[i].lat);
      lng.push(coord[i].lng);
      if (i === coord.length - 1) {
        let latc = Math.min(...lat) + (Math.max(...lat) - Math.min(...lat)) / 2;
        let lngc = Math.min(...lng) + (Math.max(...lng) - Math.min(...lng)) / 2;
        return type === 'lat' ? latc : lngc;
      }
    }
  }

  resetForm ():void {
    let arr = this.coordinatesArray;
    arr.controls = []
    for(let i = 0; i < 3; i++){
      this.addPoint();
    };
  }

  saveUpdatePOI(formVal) {
    this.showSpinner = true;
    let obj: any = {};
    if (formVal.type === 'Circle' && !this.selectedPoi?.id) {
      let { type, radius, name, latitude: lat, longitude: lng } = formVal;
      if (radius < 200 || radius > 1000) {
        this.showSpinner = false;
        this.matSnackBar.open('Radius should be between 200 meters and less than a 1000', 'OK', {
          duration: 1000,
        });
        return;
      }
      let obj = {
        'co-ordinate': {
          lat,
          lng,
        },
        type,
        radius: Math.round(radius),
        name,
      };
      console.log('here 1');
      this.MapsServices.pointOfInterestPost(obj).subscribe(
        (data: any) => {
          this.showSpinner = false;
          this.MapsServices.callPoiGetRequestBSubject.next('latest');
          this.showNewPoi('disableAlterPoints');
          this.misc.openSnackBar('POI added successfully!', 'OK', 3000);
        },
        (err) => {
          this.showSpinner = false;
          this.misc.openSnackBar('Failed to add POI!', 'OK', 3000);
        }
      );
    } else {
      if (this.polygonMode === 'auto') {
        let { type, name } = formVal;

        let obj = {
          'co-ordinates': this.selectedPolyCoords,
          type,
          name,
        };

        console.log('here 2');
        this.MapsServices.pointOfInterestPost(obj).subscribe(
          (data: any) => {
            this.showSpinner = false;
            this.MapsServices.callPoiGetRequestBSubject.next('latest');
            this.showNewPoi('disableAlterPoints');
            this.misc.openSnackBar('POI added successfully!', 'OK', 3000);
            this.selectedPolyCoords = [];
            this.polygonMode = "";
          },
          (err) => {
            this.showSpinner = false;
            this.misc.openSnackBar('Failed to add POI!', 'OK', 3000);
          }
        );
      } else if (this.polygonMode === 'manual') {
        let { type, name, coordinates } = formVal;

        let obj = {
          'co-ordinates': coordinates,
          type,
          name,
        };

        console.log('here 2');
        this.MapsServices.pointOfInterestPost(obj).subscribe(
          (data: any) => {
            this.showSpinner = false;
            this.MapsServices.callPoiGetRequestBSubject.next('latest');
            this.showNewPoi('disableAlterPoints');
            this.misc.openSnackBar('POI added successfully!', 'OK', 3000);
            this.resetForm()
            this.polygonMode = "";
          },
          (err) => {
            this.showSpinner = false;
            this.misc.openSnackBar('Failed to add POI!', 'OK', 3000);
          }
        );
      }
    }
    if (this.selectedPoi?.id) {
      // UPDATE HERE
      let { type, radius, name, latitude: lat, longitude: lng } = formVal;
      let obj = {
        'co-ordinate': {
          lat,
          lng,
        },
        type,
        radius: Math.round(radius),
        name,
      };
      const currPoly = this.selectedPoi.id;
      console.log('here 3');
      this.MapsServices.poiUpdate(obj, this.selectedPoi.id).subscribe(
        (data: any) => {
          // this.alterPoints = false;
          this.MapsServices.callPoiGetRequestBSubject.next(this.selectedPoi.id);
          this.selectedPoi.id = '';
          // this.poiGetRequest(currPoly);
          this.showNewPoi('disableAlterPoints');
          this.misc.openSnackBar('POI updated successfully!', 'OK', 3000);
          this.showSpinner = false;
        },
        (err) => {
          this.misc.openSnackBar('Failed to update POI!', 'OK', 3000);
          this.showSpinner = false;
        }
      );
    } else {
      // ADD HERE
      if (this.selectedPoi?.id) {
        const currPoly = this.selectedPoi.id;

        console.log('here 4');
        this.MapsServices.poiUpdate(obj, this.selectedPoi.id).subscribe(
          (data: any) => {
            // this.alterPoints = false;
            this.MapsServices.callPoiGetRequestBSubject.next(this.selectedPoi.id);
            this.selectedPoi.id = '';
            this.showSpinner = false;
            this.showNewPoi('disableAlterPoints');
            // this.poiGetRequest(currPoly);
            this.misc.openSnackBar('POI updated successfully!', 'OK', 3000);
          },
          (err) => {
            this.showSpinner = false;
            this.misc.openSnackBar('Failed to update POI!', 'OK', 3000);
          }
        );
      }
      // this.MapsServices.pointOfInterestPost(obj).subscribe(
      //   (data: any) => {
      //     // this.alterPoints = false;
      //     // this.poiGetRequest('latest');
      //     this.MapsServices.callPoiGetRequestBSubject.next('latest');
      //     this.showNewPoi('disableAlterPoints');
      //     this.misc.openSnackBar('POI added successfully!', 'OK', 3000);
      //     this.showSpinner = false;
      //   },
      //   (err) => {
      //     this.misc.openSnackBar('Failed to add POI!', 'OK', 3000);
      //     this.showSpinner = false;
      //   }
      // );
    }
  }
}
