import { ENTER, COMMA, SPACE } from '@angular/cdk/keycodes';
import { FlatTreeControl } from '@angular/cdk/tree';
import { Component, ElementRef, OnInit, ViewChild, ViewChildren } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormArray } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { MatTreeFlattener, MatTreeFlatDataSource } from '@angular/material/tree';
import { Router, ActivatedRoute } from '@angular/router';
import { SelectionModel } from '@angular/cdk/collections';
import * as moment from 'moment';
import { filter } from 'rxjs/operators';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { ISchedules } from 'src/app/shared/model';
import {
  customDateType,
  emailTime,
  compareObjects,
  compareObjects_,
  setDateQuery,
  setReportType,
  customReportTypeList,
  managementReportTypeList,
  getCurrentDate,
  customDateTypes,
  visibilityLossTypeList,
} from 'src/app/shared/_helperFuctions';
import { ReportService } from '../../services/report.service';
import { Location } from '@angular/common';
import { MatChipInputEvent } from '@angular/material/chips';
import { MapsServices } from 'src/app/maps.services';
@Component({
  selector: 'app-download-schedule',
  templateUrl: './download-schedule.component.html',
  styleUrls: ['./download-schedule.component.scss'],
})
export class DownloadScheduleComponent implements OnInit {
  @ViewChild('allSelected') allSelected: any;
  @ViewChild('zoneAllSelected') zoneAllSelected: any;
  @ViewChild('text') text: ElementRef;
  @ViewChild('matSelect') select: any;
  @ViewChildren('options') _options: any;
  readonly separatorKeysCodes = [ENTER, COMMA, SPACE] as const;
  allVehlicles: any = [];
  allZones: any[] = [];
  allVeh: any;
  mobileDevice: boolean;
  isBusy: boolean = false;
  vehicleItems: any[] = [];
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

  dateEventChange: any;
  customDateType = customDateTypes;
  emailTime = emailTime;
  emails: string[] = [];
  selectedReportType: any;
  isZoneSelected: boolean = false;
  selectedZones: any[] = [];
  flatNodeMap = new Map<BaseRootNode, ChildNode>();
  nestedNodeMap = new Map<ChildNode, BaseRootNode>();
  selectedParent: BaseRootNode | null = null;
  treeControl: FlatTreeControl<BaseRootNode>;
  treeFlattener: MatTreeFlattener<ChildNode, BaseRootNode>;
  matTreeDataSources: MatTreeFlatDataSource<ChildNode, BaseRootNode>;
  isAllSelected: boolean = false;
  compareFunc = compareObjects;
  compareFunc_ = compareObjects_;
  setDate = setDateQuery;
  getReportTitle = setReportType;
  customRepTypeList = customReportTypeList;
  managementRepTypeList = managementReportTypeList;
  visibilityRepTypeList = visibilityLossTypeList;
  checklistSelection = new SelectionModel<BaseRootNode>(true /* multiple */);
  public notifyCount: any;
  public dataSource: MatTableDataSource<any> = new MatTableDataSource();
  public downloadForm: FormGroup = new FormGroup({});
  constructor(
    public misc: MiscellaneousService,
    private router: Router,
    private fb: FormBuilder,
    public matSnackBar: MatSnackBar,
    private _location: Location,
    private route: ActivatedRoute,
    private reportServe: ReportService,
    private mapsService: MapsServices
  ) {
    let tZone = JSON.parse(localStorage.getItem('gen-settings'));
    this.timezone = tZone;
    this.treeFlattener = new MatTreeFlattener(this.transformer, this.getLevel, this.isExpandable, this.getChildren);
    this.treeControl = new FlatTreeControl<BaseRootNode>(this.getLevel, this.isExpandable);
    this.matTreeDataSources = new MatTreeFlatDataSource(this.treeControl, this.treeFlattener);

    this.downloadForm = this.fb.group({
      reportName: [null, Validators.required],
      reportType: [null, Validators.required],
      startDate: [null],
      endDate: [true],
      offset: [null],
      vehicleIds: [null, Validators.required],
      frequency: [null],
      recipientEmails: [[], Validators.required],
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

  get stripedObjValue() {
    if (this.allVeh?.length !== 0) {
      return this.vehicleItems.slice(0, 2).map((x: any) => x.vehicleNo);
    }
  }

  get emailValues(): any {
    return this.downloadForm.get('recipientEmails') as FormArray;
  }
  gotoReport() {
    this.router.navigate(['/report/report-overview']);
  }
  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }

  handleVehicleSelect(event: any) {
    let result = event.source._value.filter((t) => t !== 0);
    this.vehicleItems = result;
  }
  onTypeSelect(evt) {
    if (evt.value == 'zone') {
      this.isZoneSelected = true;
    } else {
      this.isZoneSelected = false;
      this.treeControl.dataNodes.forEach((r, index) => {
        this.treeControl.expand(this.treeControl.dataNodes[index]);
        this.isAllSelected
          ? this.checklistSelection.select(this.treeControl.dataNodes[index])
          : this.checklistSelection.deselect(this.treeControl.dataNodes[index]);
      });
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
    }
  }

  changeCustomDate(event) {
    // CUSTOM DATE CHANGE EVENT
    let type = event.value.toLowerCase();
    let date: any = new Date();
    date = new Date().setHours(0);
    date = new Date().setMinutes(0);
    if (type === 'today') {
      this.from = moment()
        .tz(this.misc.timezone.utc[0])
        .set({ hour: 0, minutes: 0, seconds: 0, millisecond: 10 })
        .format();
      this.to = moment().tz(this.misc.timezone.utc[0]).format();
      this.toDateFilter = moment().format('yyyy-MM-DD');
      this.fromDateFilter = moment().format('yyyy-MM-DD');
      this.fromTime = '00:00';
      this.toTime = '23:59';
    } else if (type === 'yesterday') {
      let today = moment().tz(this.misc.timezone.utc[0]).date();
      this.from = moment()
        .tz(this.misc.timezone.utc[0])
        .date(today - 1)
        .set({ hour: 0, minutes: 0, seconds: 0, millisecond: 10 })
        .format();
      this.to = moment()
        .tz(this.misc.timezone.utc[0])
        .date(today - 1)
        .set({ hour: 23, minutes: 59, seconds: 59, millisecond: 0 })
        .format();
      this.toDateFilter = moment()
        .tz(this.misc.timezone.utc[0])
        .date(today - 1)
        .format('yyyy-MM-DD');
      this.fromDateFilter = moment()
        .tz(this.misc.timezone.utc[0])
        .date(today - 1)
        .format('yyyy-MM-DD');
      this.fromTime = '00:00';
      this.toTime = '23:59';
    } else if (type.includes('this')) {
      if (type.includes('week')) {
        let d = this.misc.getWeek('this', date);
        this.from = moment(d.from).format();
        this.to = moment(d.to).format();
        this.toDateFilter = moment(d.to).format('yyyy-MM-DD');
        this.fromDateFilter = moment(d.from).format('yyyy-MM-DD');
        this.toTime = moment(d.to).format('HH:mm');
        this.fromTime = moment(d.from).format('HH:mm');
      } else {
        let d = this.misc.getMonth('this', date);
        this.from = moment(d.from).format();
        this.to = moment(d.to).format();
        this.toDateFilter = moment(d.to).format('yyyy-MM-DD');
        this.fromDateFilter = moment(d.from).format('yyyy-MM-DD');
        this.toTime = moment(d.to).format('HH:mm');
        this.fromTime = moment(d.from).format('HH:mm');
      }
    } else if (type.includes('last')) {
      if (type.includes('week')) {
        let d = this.misc.getWeek('last', date);
        this.from = moment(d.from).format();
        this.to = moment(d.to).format();
        this.toDateFilter = moment(d.to).format('yyyy-MM-DD');
        this.fromDateFilter = moment(d.from).format('yyyy-MM-DD');
        this.toTime = moment(d.to).format('HH:mm');
        this.fromTime = moment(d.from).format('HH:mm');
      } else {
        let d = this.misc.getMonth('last', date);
        this.from = moment(d.from).format();
        this.to = moment(d.to).format();
        this.toDateFilter = moment(d.to).format('yyyy-MM-DD');
        this.fromDateFilter = moment(d.from).format('yyyy-MM-DD');
        this.toTime = moment(d.to).format('HH:mm');
        this.fromTime = moment(d.from).format('HH:mm');
      }
    }
  }

  runDateChange(type) {
    let date: any = new Date();
    date = new Date().setHours(0);
    date = new Date().setMinutes(0);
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
      this.reportType = params.type;
      this.reportID = params.id;
    });
  }

  onReportRequest() {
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
      vehicleItemsId = this.vehicleItems
        .filter((x: any) => x !== 0)
        .map((a: any) => {
          return Number(a.device.deviceId);
        });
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
      if (this.downloadForm.controls['vehicleIds'].value) {
        vehicleItemsId = this.downloadForm.controls['vehicleIds'].value
          .filter((x: any) => x !== 0)
          .map((a: any) => {
            return Number(a.device.deviceId);
          });
      }
    }
    if (this.downloadForm.invalid) {
      this.downloadForm.controls['vehicleIds'].setValue(null);
      this.isBusy = false;
      return;
    }
    const payload = {
      reportName: this.downloadForm.controls['reportName'].value,
      reportType: this.downloadForm.controls['reportType'].value,
      recipientEmails: this.emails,
      deviceIds: vehicleItemsId,
      from: this.fromDateFilter,
      to: this.toDateFilter,
      offset: '+0' + this.timezone.timezone.offset + ':00',
      attributes: null
    };
    if (this.downloadForm.invalid) {
      this.isBusy = false;
      return;
    }

    this.reportServe.createReportRequest(payload).subscribe({
      next: (res: any) => {
        this.isBusy = false;
        this.matSnackBar.open(res.message, 'OK', {
          duration: 3000,
          verticalPosition: 'top',
        });
        this.router.navigateByUrl('/schedules/view-warehouse-reports');
      },
      error: (error) => {
        this.isBusy = false;
        this.misc.openSnackBar(error.message, 'OK', 3000);
      },
      complete: () => {
        this.downloadForm.reset();
        this.fromDateFilter = null;
        this.toDateFilter = null;
        this.fromTime = null;
        this.toTime = null;
        this.emails = []
      },
    });
  }

  onDownload() {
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
      vehicleItemsId = this.vehicleItems
        .filter((x: any) => x !== 0)
        .map((a: any) => {
          return a.device.deviceId;
        });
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
      if (this.downloadForm.controls['vehicleIds'].value) {
        vehicleItemsId = this.downloadForm.controls['vehicleIds'].value
          .filter((x: any) => x !== 0)
          .map((a: any) => {
            return a.device.deviceId.toString();
          });
      }
    }
    if (this.downloadForm.invalid) {
      this.downloadForm.controls['vehicleIds'].setValue(null);
      this.isBusy = false;
      return;
    }
    const payload = {
      reportType: this.downloadForm.controls['reportType'].value,
      vehicleIds: vehicleItemsId,
      startDate: this.fromDateFilter + ' ' + this.fromTime + ':00',
      endDate: this.toDateFilter + ' ' + this.toTime + ':00',
      offset: '+0' + this.timezone.timezone.offset + ':00',
    };
    if (this.downloadForm.invalid) {
      this.isBusy = false;
      return;
    }
    if (this.reportType == 'c-report') {
      this.reportServe.downloadCustomReport(payload).subscribe(
        (resp: any) => {
          this.isBusy = false;
          const { data } = resp;
          var temp = 'data:application/vnd.ms-excel;base64,' + encodeURIComponent(data.reportData);
          var download = document.createElement('a');
          download.href = temp;
          download.download = `Customized Report-${new Date().toISOString()}.xlsx`;
          document.body.appendChild(download);
          download.click();
          document.body.removeChild(download);
          this.matSnackBar.open(resp.message, 'OK', {
            duration: 1500,
            verticalPosition: 'top',
          });
          this.downloadForm.reset();
          this.fromDateFilter = null;
          this.toDateFilter = null;
          this.fromTime = null;
          this.toTime = null;
        },
        (err) => {
          this.isBusy = false;
          this.matSnackBar.open(err.message, 'OK', {
            duration: 1500,
            verticalPosition: 'top',
          });
        }
      );
    } else if (this.reportType == 'm-report') {
      this.reportServe.downloadManagementReport(payload).subscribe(
        (resp: any) => {
          this.isBusy = false;
          const { data } = resp;
          var temp = 'data:application/vnd.ms-excel;base64,' + encodeURIComponent(data.reportData);
          var download = document.createElement('a');
          download.href = temp;
          download.download = `Management Report-${new Date().toISOString()}.xlsx`;
          document.body.appendChild(download);
          download.click();
          document.body.removeChild(download);
          this.matSnackBar.open(resp.message, 'OK', {
            duration: 1500,
            verticalPosition: 'top',
          });
          this.downloadForm.reset();
          this.fromDateFilter = null;
          this.toDateFilter = null;
          this.fromTime = null;
          this.toTime = null;
        },
        (err) => {
          this.isBusy = false;
          this.matSnackBar.open(err.message, 'OK', {
            duration: 1500,
            verticalPosition: 'top',
          });
        }
      );
    }
  }
  getLevel = (node: BaseRootNode) => node.level;

  isExpandable = (node: BaseRootNode) => node.expandable;

  getChildren = (node: ChildNode): ChildNode[] => node.labelSubTypes;

  hasChild = (_: number, _nodeData: BaseRootNode) => _nodeData.expandable;

  hasNoContent = (_: number, _nodeData: BaseRootNode) => _nodeData.labelType === '';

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
    this.downloadForm.controls['vehicleIds'].setValue(this.selectedZones);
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
    this.downloadForm.controls['vehicleIds'].setValue(this.selectedZones);
  }

  childItemSelectionToggle(node: BaseRootNode): void {
    this.checklistSelection.toggle(node);
    this.checkAllParentsSelection(node);

    this.selectedZones = this.checklistSelection.selected.filter((item) => item.labelSubType !== undefined);
    let all = this.selectedZones.filter((item) => item.labelSubType !== undefined);
    let result = [].concat(...all).map(({ labelSubType }) => labelSubType);
    this.selectedZones = result;
    this.selectedZones = this.selectedZones.map((item) => item.replace(/\*/g, ''));
    this.downloadForm.controls['vehicleIds'].setValue(this.selectedZones);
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
        this.downloadForm.patchValue({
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
