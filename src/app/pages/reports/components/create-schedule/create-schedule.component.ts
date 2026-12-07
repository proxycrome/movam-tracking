import { ISchedules } from 'src/app/shared/model';
import { SharedService } from 'src/app/shared/shared.service';
import { Component, ElementRef, OnInit, ViewChild, ViewChildren } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { ActivatedRoute, Router } from '@angular/router';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { Location } from '@angular/common';
import * as moment from 'moment';
import { filter, share } from 'rxjs/operators';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { SelectionModel } from '@angular/cdk/collections';
import { FlatTreeControl } from '@angular/cdk/tree';
import { MatTreeFlatDataSource, MatTreeFlattener } from '@angular/material/tree';
import {
  compareObjects,
  compareObjects_,
  customDateType,
  emailTime,
  getCurrentDate,
  nightEndOptions,
  nightStartOptions,
  setDateQuery,
  setReportType,
} from 'src/app/shared/_helperFuctions';
import { ReportService } from '../../services/report.service';
import { COMMA, ENTER, SPACE, X } from '@angular/cdk/keycodes';
import { MatChipInputEvent } from '@angular/material/chips';
@Component({
  selector: 'app-create-schedule',
  templateUrl: './create-schedule.component.html',
  styleUrls: ['./create-schedule.component.scss'],
})
export class CreateScheduleComponent implements OnInit {
  @ViewChild('allSelected') allSelected: any;
  @ViewChild('zoneAllSelected') zoneAllSelected: any;
  @ViewChild('text') text: ElementRef;
  @ViewChild('matSelect') select: any;
  @ViewChildren('options') _options: any;
  readonly separatorKeysCodes = [ENTER, COMMA, SPACE] as const;
  allVehlicles: any = [];
  allZones: any = [];
  allVeh: any;
  mobileDevice: boolean;
  isBusy: boolean = false;
  vehicleItems: any[] = [];
  vehicleItems_: any;
  filteredVehicle: any;
  fromTime: any;
  fromDateFilter: any = '';
  toDateFilter: any = '';
  from: any;
  to: any;
  toTime: any;
  reportType: string;
  reportID: any;
  itemDetails: ISchedules;
  addOnBlur = true;
  timezone: any;
  nightStart: any;
  nightEnd: any;
  dateEventChange: any;
  isAllSelected: boolean = false;
  nightStartOptions = nightStartOptions;
  nightEndOptions = nightEndOptions;
  customDateType = customDateType;
  emailTime = emailTime;
  emails: string[] = [];
  selectedReportType: any;
  isZoneSelected: boolean = false;
  selectedZones: any[] = [];
  zoneSubLength: number;
  startTimeValue: string;
  endTimeValue: string;
  startDateValue: string;
  endDateValue: string;
  compareFunc = compareObjects;
  compareFunc_ = compareObjects_;
  setDate = setDateQuery;
  getReportTitle = setReportType;
  flatNodeMap = new Map<BaseRootNode, ChildNode>();
  nestedNodeMap = new Map<ChildNode, BaseRootNode>();
  selectedParent: BaseRootNode | null = null;
  treeControl: FlatTreeControl<BaseRootNode>;
  treeFlattener: MatTreeFlattener<ChildNode, BaseRootNode>;
  matTreeDataSources: MatTreeFlatDataSource<ChildNode, BaseRootNode>;
  checklistSelection = new SelectionModel<BaseRootNode>(true /* multiple */);
  public notifyCount: any;
  public dataSource: MatTableDataSource<any> = new MatTableDataSource();
  public scheduleForm: FormGroup = new FormGroup({});
  constructor(
    public misc: MiscellaneousService,
    private router: Router,
    private fb: FormBuilder,
    public matSnackBar: MatSnackBar,
    private _location: Location,
    private route: ActivatedRoute,
    private reportServe: ReportService,
    private shareServe: SharedService
  ) {
    let tZone = JSON.parse(localStorage.getItem('gen-settings'));
    this.timezone = tZone;
    this.treeFlattener = new MatTreeFlattener(this.transformer, this.getLevel, this.isExpandable, this.getChildren);
    this.treeControl = new FlatTreeControl<BaseRootNode>(this.getLevel, this.isExpandable);
    this.matTreeDataSources = new MatTreeFlatDataSource(this.treeControl, this.treeFlattener);
    this.scheduleForm = this.fb.group({
      scheduleName: [null, Validators.required],
      reportType: [null],
      frequency: [null, Validators.required],
      active: [true],
      recipientEmails: [[], Validators.required],
      offset: [null],
      deviceIds: [null, Validators.required],
      emailTime: [null, Validators.required],
      userDate: [null],
      recurring: [false],
      attributes: [null],
    });
  }
  ngOnInit(): void {
    this.vehicleInitialization();
    this.zoneInitialization();
    this.getRoutes();
    this.responsiveDesign();
    this.timezone = JSON.parse(localStorage.getItem('gen-settings'));
    this.timezone = this.timezone;
  }
  ngAfterViewInit() {}
  public optionsType: any = [
    { label: 'Vehicle', value: 'vehicle', checked: true },
    { label: 'Zone', value: 'zone', checked: false },
  ];
  public optionsType2: any = [
    { label: 'Vehicle', value: 'vehicle', checked: true },
    // { label: 'Zone', value: 'zone', checked: false },
  ];
  get stripedObjValue() {
    if (this.allVeh?.length !== 0) {
      return this.vehicleItems.slice(0, 2).map((x: any) => x.vehicleNo);
    }
  }

  get emailValues(): any {
    return this.scheduleForm.get('recipientEmails') as FormArray;
  }
  get deviceValue(): any {
    return this.scheduleForm.get('deviceIds').value;
  }

  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }
  gotoReport() {
    this.router.navigate(['/report/report-overview']);
  }
  handleVehicleSelect(event: any) {
    let result = event.source._value.filter((t) => t !== 0);
    this.vehicleItems = result;
  }
  handleVehicleSelect_(event: any) {
    this.vehicleItems_ = event.value.device;
  }
  onTypeSelect(evt) {
    if (evt.value == 'zone') {
      this.isZoneSelected = true;
    } else {
      this.isZoneSelected = false;
      // this.treeControl.dataNodes.forEach((r, index) => {
      //   this.treeControl.expand(this.treeControl.dataNodes[index]);
      //   this.isAllSelected
      //     ? this.checklistSelection.select(this.treeControl.dataNodes[index])
      //     : this.checklistSelection.deselect(this.treeControl.dataNodes[index]);
      // });
    }
  }
  dropItem(index) {
    let x = index;
    this.allSelected.deselect();
    this.select.selected[x].deselect();
    this._options._results.splice(x, 1);
  }
  toggleAllSelection() {
    if (this.allSelected.selected) {
      this.select.options._results.map((item) => {
        item.select();
      });
    } else {
      this.select.options._results.map((item) => {
        item.deselect();
      });
    }
  }
  updateValues(): void {
    this.startTimeValue = this.itemDetails ? this.itemDetails.startTime : this.fromTime;
    this.endTimeValue = this.itemDetails ? this.itemDetails.endTime : this.toTime;
    this.startDateValue = this.itemDetails ? this.setDate(this.itemDetails.startDate) : this.fromDateFilter;
    this.endDateValue = this.itemDetails ? this.setDate(this.itemDetails.endDate) : this.toDateFilter;
  }

  toggleOne(allSlc: any, slc: any) {
    if (allSlc.selected) {
      allSlc.deselect();
      return false;
    }
    if ((slc == this.select && this.select.value.length) == this.allVeh.length) {
      allSlc.select();
    }
  }
  async vehicleInitialization() {
    let devices = localStorage.getItem('mov_vehicleDetails');
    let _settings: any = JSON.parse(localStorage.getItem('gen-settings'));

    this.allVeh = await this.deviceWithVehicle(JSON.parse(devices));
    this.allVeh.sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
    this.misc.timezone = _settings.timezone;
    this.misc.defaultSettings = {};
    this.misc.defaultSettings.distance = _settings.distance;
  }
  async zoneInitialization() {
    let zones: any = localStorage.getItem('mov_userDetails');
    zones = JSON.parse(zones);
    this.allZones = zones.zone;
    this.allZones.sort(function (a, b) {
      return a.labelType.localeCompare(b.labelType);
    });

    if (this.allZones) {
      this.matTreeDataSources = new MatTreeFlatDataSource(this.treeControl, this.treeFlattener);

      let allZones = this.allZones.filter((x: any) => x.labelSubTypes.length >= 0);
      allZones.map((res) => {
        let obj = { labelSubType: res.labelType };
        res.labelSubTypes.unshift(obj);
      });
      this.matTreeDataSources.data = allZones;
      this.zoneSubLength = this.matTreeDataSources.data
        .map((item) => item.labelSubTypes.length)
        .reduce((a, b) => a + b, 0);
    }
  }
  changeCustomDate(event) {
    let type = event.value.toLowerCase();
    let date: any = new Date();
    date = new Date().setHours(0);
    date = new Date().setMinutes(0);
    this.runDateChange(type);
  }

  runDateChange(type) {
    let date: any = new Date();
    date = new Date().setHours(0);
    date = new Date().setMinutes(0);

    if (type === 'daily') {
      this.from = moment()
        .tz(this.timezone.timezone.utc[0])
        .set({ hour: 0, minutes: 0, seconds: 0, millisecond: 10 })
        .format();
      this.to = moment().tz(this.timezone.timezone.utc[0]).format();
      this.toDateFilter = moment().format('yyyy-MM-DD');
      this.fromDateFilter = moment().format('yyyy-MM-DD');
      this.fromTime = '00:00';
      this.toTime = '23:59';
    }

    if (type == 'weekly') {
      let d = this.misc.getWeek('this', date);
      this.from = moment(d.from).format();
      this.to = moment(d.to).format();
      this.toDateFilter = moment(d.to).format('yyyy-MM-DD');
      this.fromDateFilter = moment(d.from).format('yyyy-MM-DD');
      this.toTime = moment(d.to).format('HH:mm');
      this.fromTime = moment(d.from).format('HH:mm');
    }
    if (type == 'monthly') {
      let d = this.misc.getMonth('this', date);
      this.from = moment(d.from).format();
      this.to = moment(d.to).format();
      this.toDateFilter = moment(d.to).format('yyyy-MM-DD');
      this.fromDateFilter = moment(d.from).format('yyyy-MM-DD');
      this.toTime = moment(d.to).format('HH:mm');
      this.fromTime = moment(d.from).format('HH:mm');
    }
  }
  deviceWithVehicle(array) {
    // VEHICLES ALREADY ATTACHED WITH DEVICE
    return new Promise((resolve) => {
      let returner: any = [];
      for (let index = 0; index < array.length; index++) {
        let vehicle: any = array[index];
        if (vehicle.disabled) {
        } else if (vehicle.device) {
          returner.push(vehicle);
        }
        if (index === array.length - 1) resolve(returner);
      }
    });
  }
  gotoRoute() {
    this._location.back();
  }
  getRoutes() {
    this.route.queryParams.pipe(filter((params: any) => params.type)).subscribe((params) => {
      this.reportType = params.type.split('-').toString().replace(/,/g, ' ');
      this.reportID = params.id;
      this.getItemDetails();
    });
  }
  getItemDetails() {
    if (this.reportID !== undefined) {
      this.reportServe.fetchScheduleDetails(this.reportID).subscribe((res) => {
        const { data } = res;
        this.itemDetails = data;
        if (this.itemDetails) {
          let res: any;
          this.emails = this.itemDetails.recipientEmails;
          this.isZoneSelected = this.itemDetails?.attributes?.isZoneSelected;
          if (this.itemDetails?.attributes?.isZoneSelected) {
            this.optionsType[0].checked = false;
            this.optionsType[1].checked = true;
            this.treeControl.dataNodes.map((item) => {
              if (item.labelSubType) {
                item.labelSubType = item.labelSubType.replace(/\*/g, '');
              }
            });
            let filtered = this.treeControl.dataNodes.filter(
              (item) => item.labelSubType !== undefined || item.labelType !== undefined
            );
            let filteredZone = filtered.filter((subArr) => {
              return this.itemDetails?.attributes?.zones.includes(subArr.labelSubType || subArr.labelType);
            });
            this.checklistSelection.select(...filteredZone);
            this.selectedZones = this.checklistSelection.selected.filter(
              (item) => item.labelSubType !== undefined || item.labelType !== undefined
            );

            let all = this.selectedZones.filter(
              (item) => item.labelSubType !== undefined || item.labelType !== undefined
            );
            let result = [].concat(...all).map(({ labelSubType }) => labelSubType);
            let result2 = [].concat(...all).map(({ labelType }) => labelType);
            this.selectedZones = result.concat(result2);
            this.selectedZones = this.selectedZones.filter(
              (item) => item !== undefined && item !== null && item !== ''
            );
            if (this.selectedZones.length == this.zoneSubLength) {
              this.isAllSelected = true;
            }
            this.scheduleForm.controls['deviceIds'].setValue(this.selectedZones);
            res = this.allVeh.filter((element) => {
              return this.itemDetails.deviceIds.includes(element.device.deviceId);
            });
            this.vehicleItems = res;
          } else {
            res = this.allVeh.filter((element) => {
              return this.itemDetails.deviceIds.includes(element.device.deviceId);
            });

            this.vehicleItems = res;
            this.vehicleItems_ = res[0];

            this.scheduleForm.controls['deviceIds'].setValue(this.vehicleItems);
          }
        }
        this.setFormControlElement();
      });
    }
  }

  onCreate() {
    this.isBusy = true;
    let vehicleItemsId: any;
    let zoneItems: any;

    if (this.isZoneSelected) {
      let all = this.allVeh.filter(
        (item) =>
          item.zone !== null &&
          (item.zone.labelSubTypes !== null || item.zone.labelType !== null) &&
          item.zone.labelType !== null
      );
      let filteredZoneVehicle = all.filter((subArr) => {
        if (subArr?.zone?.labelSubTypes !== undefined) {
          return subArr?.zone?.labelSubTypes?.some((val) => this.selectedZones.includes(val?.labelSubType));
        } else {
          return this.selectedZones.includes(subArr?.zone?.labelType);
        }
      });
      this.vehicleItems = filteredZoneVehicle;
      zoneItems = filteredZoneVehicle;
      zoneItems = zoneItems.filter((x) => x !== 0).map((z) => z.zone);
      vehicleItemsId = this.vehicleItems.length
        ? this.vehicleItems
            .filter((x: any) => x !== 0)
            .map((a: any) => {
              return a.device.deviceId;
            })
        : this.vehicleItems_?.deviceId;
      if (this.vehicleItems.length == 0) {
        this.matSnackBar.open('Selected zone has no vehicle ', 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
        return;
      }
    }
    if (this.vehicleItems.length !== 0 && !this.isZoneSelected) {
      if (this.scheduleForm.controls['deviceIds'].value) {
        vehicleItemsId = this.scheduleForm.controls['deviceIds'].value
          .filter((x: any) => x !== 0)
          .map((a: any) => {
            return a.device.deviceId;
          });
      }
    }
    if (this.vehicleItems_ && !this.isZoneSelected && this.reportType == 'back tracking') {
      if (this.scheduleForm.controls['deviceIds'].value) {
        vehicleItemsId = [this.scheduleForm.controls['deviceIds'].value.device.deviceId];
      }
    }
    this.scheduleForm.patchValue({
      deviceIds: vehicleItemsId,
      offset: '+0' + this.timezone.timezone.offset + ':00',
      recipientEmails: this.emails,
      emailTime: this.scheduleForm.controls['emailTime'].value.split(' ')[0],
      reportType: setReportType(this.reportType),
      userDate: getCurrentDate().date,
    });
    if (this.reportType == 'night driving' && !this.isZoneSelected) {
      const obj = {
        nightStart: this.nightStart.slice(0, 2),
        nightEnd: this.nightEnd.slice(0, 2),
      };
      this.scheduleForm.patchValue({
        attributes: obj,
      });
    }
    if (this.reportType == 'night driving' && this.isZoneSelected) {
      const obj = {
        nightStart: this.nightStart.slice(0, 2),
        nightEnd: this.nightEnd.slice(0, 2),
        isZoneSelected: this.isZoneSelected,
        zones: this.selectedZones,
      };
      this.scheduleForm.patchValue({
        attributes: obj,
      });
    }
    if (this.isZoneSelected && this.reportType !== 'night driving') {
      let obj: any;
      obj = {
        isZoneSelected: this.isZoneSelected,
        zones: this.selectedZones,
      };
      this.scheduleForm.patchValue({
        attributes: obj,
      });
    }
    if (this.scheduleForm.invalid) {
      this.scheduleForm.controls['deviceIds'].setValue(null);
      this.isBusy = false;
      return;
    }

    this.reportServe.createSchedule(this.scheduleForm.getRawValue()).subscribe(
      (res) => {
        this.matSnackBar.open(res.message, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
        this.router.navigateByUrl('/schedules/view-schedules');
      },
      (error) => {
        this.isBusy = false;
        this.matSnackBar.open(error.message, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
        this.vehicleItems = [];
        this.scheduleForm.controls['recipientEmails'].setValue(null);
        this.emails = [];
      },
      () => {
        this.isBusy = false;
        this.vehicleItems = [];
        this.scheduleForm.controls['recipientEmails'].setValue(null);
        this.emails = [];
        this.scheduleForm.reset();
      }
    );
  }
  onUpdate() {
    this.isBusy = true;
    let vehicleItemsId: any;
    let zoneItems: any;
    if (this.isZoneSelected) {
      let all = this.allVeh.filter(
        (item) =>
          item.zone !== null &&
          (item.zone.labelSubTypes !== null || item.zone.labelType !== null) &&
          item.zone.labelType !== null
      );

      let filteredZoneVehicle = all.filter((subArr) => {
        if (subArr?.zone?.labelSubTypes !== undefined) {
          return subArr?.zone?.labelSubTypes?.some((val) => this.selectedZones.includes(val?.labelSubType));
        } else {
          return this.selectedZones.includes(subArr?.zone?.labelType);
        }
      });
      this.vehicleItems = filteredZoneVehicle;
      zoneItems = filteredZoneVehicle;
      zoneItems = zoneItems.filter((x) => x !== 0).map((z) => z.zone);
      vehicleItemsId = this.vehicleItems.length
        ? this.vehicleItems
            .filter((x: any) => x !== 0)
            .map((a: any) => {
              return a.device.deviceId;
            })
        : this.vehicleItems_?.deviceId;
      if (this.vehicleItems.length == 0) {
        this.matSnackBar.open('Selected zone has no vehicle ', 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
        return;
      }
    }
    if (this.vehicleItems !== null && !this.isZoneSelected && this.reportType !== 'back tracking') {
      if (this.scheduleForm.controls['deviceIds'].value) {
        vehicleItemsId = this.scheduleForm.controls['deviceIds'].value
          .filter((x: any) => x !== 0)
          .map((a: any) => {
            return a.device.deviceId;
          });
      }
    }
    if (this.vehicleItems_ && !this.isZoneSelected && this.reportType == 'back tracking') {
      if (this.deviceValue[0]) {
        vehicleItemsId = [this.deviceValue[0].device.deviceId];
      } else {
        vehicleItemsId = [this.vehicleItems_.deviceId];
      }
    }
    this.scheduleForm.patchValue({
      deviceIds: vehicleItemsId,
      offset: '+0' + this.timezone.timezone.offset + ':00',
      recipientEmails: this.emails,
      emailTime: this.scheduleForm.controls['emailTime'].value.split(' ')[0],
      reportType: setReportType(this.reportType),
      userDate: getCurrentDate().date,
    });

    if (this.reportType == 'night driving' && !this.isZoneSelected) {
      const obj = {
        nightStart: this.nightStart.slice(0, 2),
        nightEnd: this.nightEnd.slice(0, 2),
      };
      this.scheduleForm.patchValue({
        attributes: obj,
      });
    }
    if (this.reportType == 'night driving' && this.isZoneSelected) {
      const obj = {
        nightStart: this.nightStart.slice(0, 2),
        nightEnd: this.nightEnd.slice(0, 2),
        isZoneSelected: this.isZoneSelected,
        zones: this.selectedZones,
      };
      this.scheduleForm.patchValue({
        attributes: obj,
      });
    }
    if (this.isZoneSelected && this.reportType !== 'night driving') {
      let obj: any;
      obj = {
        isZoneSelected: this.isZoneSelected,
        zones: this.selectedZones,
      };
      this.scheduleForm.patchValue({
        attributes: obj,
      });
    }

    if (this.scheduleForm.invalid) {
      this.isBusy = false;
      return;
    }
    this.reportServe.updateSchedule(this.itemDetails._id, this.scheduleForm.getRawValue()).subscribe(
      (res) => {
        this.matSnackBar.open(res.message, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
        this.scheduleForm.reset();
        this.router.navigateByUrl('/schedules/view-schedules');
      },
      (error) => {
        this.isBusy = false;
        this.matSnackBar.open(error.message, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
      },
      () => {
        this.isBusy = false;
        this.scheduleForm.reset();
      }
    );
  }
  checkNightTimeData(itemDetails: any) {
    let obj: any = {};
    let start: string;
    let end: string;
    let length: any;
    if (itemDetails) {
      length = itemDetails.attributes.nightDrivingHours.length;
      start = itemDetails.attributes.nightStart;
      end = itemDetails.attributes.nightEnd;
    }
    obj = {
      start: parseInt(start) + this.timezone.timezone.offset,
      end: parseInt(end) + this.timezone.timezone.offset,
    };
    return obj;
  }
  setFormControlElement() {
    if (this.itemDetails) {
      this.scheduleForm.get('frequency').disable();
      this.scheduleForm.patchValue({
        scheduleName: this.itemDetails.scheduleName,
        reportType: this.itemDetails.reportType,
        frequency: this.itemDetails.frequency,
        active: this.itemDetails.active,
        recipientEmails: [' '],
        offset: this.itemDetails.offset,
        deviceIds: !this.itemDetails?.attributes?.isZoneSelected ? this.vehicleItems : null,
        emailTime: this.itemDetails?.emailTime,
        userDate: this.itemDetails.userDate,
        recurring: this.itemDetails.recurring,
        attributes: [],
      });
      if (this.reportType == 'night driving') {
        let obj = this.checkNightTimeData(this.itemDetails);
        this.nightStart = obj.start + ':00 ' + `(${obj.start - 12}:00 PM)`;
        if (obj.end == '24') {
          this.nightEnd = '0' + (obj.end - 24) + ':00 ' + `(${obj.end - 12}:00 AM)`;
        } else {
          this.nightEnd = '0' + obj.end + ':00 AM';
        }
      }
    }
    this.updateValues();
  }

  getLevel = (node: BaseRootNode) => node.level;

  isExpandable = (node: BaseRootNode) => node.expandable;

  getChildren = (node: ChildNode): ChildNode[] => node.labelSubTypes;

  hasChild = (_: number, _nodeData: BaseRootNode) => _nodeData.expandable;

  hasNoContent = (_: number, _nodeData: BaseRootNode) => _nodeData.labelSubType === '';

  transformer = (node: ChildNode, level: number) => {
    const existingNode = this.nestedNodeMap.get(node);
    const flatNode = existingNode && existingNode.labelType === node.labelType ? existingNode : new BaseRootNode();
    flatNode.labelType = node.labelType;
    flatNode.labelSubTypes = node.labelSubTypes;
    flatNode.labelSubType = node.labelSubType;
    flatNode.level = level;
    flatNode.expandable = !!node.labelSubTypes?.length;
    this.flatNodeMap.set(flatNode, node);
    this.nestedNodeMap.set(node, flatNode);
    return flatNode;
  };

  descendantsAllSelected(node: BaseRootNode): boolean {
    const descendants = this.treeControl.getDescendants(node);
    const descAllSelected =
      descendants.length > 0 &&
      descendants.every((child) => {
        return this.checklistSelection.isSelected(child);
      });
    return descAllSelected;
  }

  descendantsPartiallySelected(node: BaseRootNode): boolean {
    const descendants = this.treeControl.getDescendants(node);
    const result = descendants.some((child) => this.checklistSelection.isSelected(child));
    return result && !this.descendantsAllSelected(node);
  }
  toggleAllZoneSelection() {
    this.isAllSelected = !this.isAllSelected;
    this.treeControl.dataNodes.forEach((r, index) => {
      this.treeControl.expand(this.treeControl.dataNodes[index]);
      this.isAllSelected
        ? this.checklistSelection.select(this.treeControl.dataNodes[index])
        : this.checklistSelection.deselect(this.treeControl.dataNodes[index]);
    });

    let all = this.checklistSelection.selected.filter((item) => item.labelSubTypes !== undefined);
    let result = [].concat(...all).map(({ labelSubTypes }) => labelSubTypes);
    result = [].concat(...result).map(({ labelSubType }) => labelSubType);
    this.selectedZones = result;
    this.selectedZones = this.selectedZones.map((item) => item.replace(/\*/g, ''));
    this.scheduleForm.controls['deviceIds'].setValue(this.selectedZones);
  }
  baseItemSelectionToggle(node: BaseRootNode): void {
    this.checklistSelection.toggle(node);
    const descendants = this.treeControl.getDescendants(node);
    this.checklistSelection.isSelected(node)
      ? this.checklistSelection.select(...descendants)
      : this.checklistSelection.deselect(...descendants);

    descendants.forEach((child) => this.checklistSelection.isSelected(child));
    this.checkAllParentsSelection(node);
    this.treeControl.getDescendants;

    this.selectedZones = this.checklistSelection.selected.filter((item) => item.labelSubTypes !== undefined);
    let result = [].concat(...this.selectedZones).map(({ labelSubTypes }) => labelSubTypes);
    result = [].concat(...result).map(({ labelSubType }) => labelSubType);
    this.selectedZones = result;
    this.selectedZones = this.selectedZones.map((item) => item.replace(/\*/g, ''));
    this.scheduleForm.controls['deviceIds'].setValue(this.selectedZones);
  }

  childItemSelectionToggle(node: BaseRootNode): void {
    this.checklistSelection.toggle(node);

    this.checkAllParentsSelection(node);

    this.selectedZones = this.checklistSelection.selected.filter((item) => item.labelSubType !== undefined);
    let all = this.selectedZones.filter((item) => item.labelSubType !== undefined);
    let result = [].concat(...all).map(({ labelSubType }) => labelSubType);
    this.selectedZones = result;
    this.selectedZones = this.selectedZones.map((item) => item.replace(/\*/g, ''));
    this.scheduleForm.controls['deviceIds'].setValue(this.selectedZones);
  }

  checkAllParentsSelection(node: BaseRootNode): void {
    let parent: BaseRootNode | null = this.getParentNode(node);
    while (parent) {
      this.checkRootNodeSelection(parent);
      parent = this.getParentNode(parent);
    }
  }

  checkRootNodeSelection(node: BaseRootNode): void {
    const nodeSelected = this.checklistSelection.isSelected(node);
    const descendants = this.treeControl.getDescendants(node);
    const descAllSelected =
      descendants.length > 0 &&
      descendants.every((child) => {
        return this.checklistSelection.isSelected(child);
      });
    if (nodeSelected && !descAllSelected) {
      this.checklistSelection.deselect(node);
    } else if (!nodeSelected && descAllSelected) {
      this.checklistSelection.select(node);
    }
  }

  getParentNode(node: BaseRootNode): BaseRootNode | null {
    const currentLevel = this.getLevel(node);

    if (currentLevel < 1) {
      return null;
    }

    const startIndex = this.treeControl.dataNodes.indexOf(node) - 1;

    for (let i = startIndex; i >= 0; i--) {
      const currentNode = this.treeControl.dataNodes[i];

      if (this.getLevel(currentNode) < currentLevel) {
        return currentNode;
      }
    }
    return null;
  }

  add(event: MatChipInputEvent): void {
    const value = (event.value || '').trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,24}$/
    if (emailRegex.test(value)) {
      this.emails.push(value);
    } else {
      this.matSnackBar.open("Enter a vaild email address", 'Dismiss', {
        duration: 2000,
      });
      if(this.emails.length < 1) {
        this.scheduleForm.patchValue({
          recipientEmails: []
        })
      }
    }
    event.input.value = '';
  }

  remove(email: string): void {
    const index = this.emails.indexOf(email);

    if (index >= 0) {
      this.emails.splice(index, 1);
    }
  }
}
export class ChildNode {
  labelSubTypes: ChildNode[];
  labelSubType: string;
  labelType: string;
}

export class BaseRootNode {
  labelType: string;
  labelSubType: string;
  labelSubTypes: ChildNode[];
  level: number;
  expandable: boolean;
}

export interface IClientEmail {
  recipientEmails: string;
}
