import { ActionConfig } from '../components/custom-table/custom-table.component';

export interface excelOptions {
  adjustColums: IAdjustColumns[];
}
interface IAdjustColumns {
  columnNumber: number;
  columWidth: number;
}

export interface ISchedules {
  scheduleName: string;
  reportType: string;
  frequency: string;
  active?: IActive;
  recipientEmails: string[];
  offset: string;
  deviceIds: number[];
  emailTime: string;
  userDate: string;
  recurring: boolean;
  _id?: any;
  startDate?: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
  attributes?: IScheduleAttributes;
}

interface IScheduleAttributes {
  nightStart?: string;
  nightEnd?: string;
  nightDrivingHours?: string;
  isZoneSelected?: boolean;
  zones?: string[];
}
export interface IActive {
  active: boolean;
}

export interface IDownload {
  startDate: string;
  endDate: string;
  vehicleIds: string[];
}

export interface IRoutesDetails {
  _id: string;
  name: string;
  orgId: number;
  tileGeofenceId?: number;
  sourcePoint: SourcePoint;
  stopPoint: StopPoint[];
  destinationPoint: DestinationPoint;
  speedLimit: number;
  status: string;
  createdAt: string;
  tileGeofence: ItileGeofence;
  updatedAt: string;
  actionConfigs?: ActionConfig[];
  __v: number;
}

export interface ItileGeofence {
  id: number;
  coordinate: number[][];
  distance: number;
  duration: number;
}
export interface ITripsDetails {
  _id: string;
  name: string;
  status: string;
  orgId: number;
  type: string;
  vehicle: IVehicle;
  driver: IDriver;
  estimatedJourneyTime: number;
  stopPointDuration: number;
  route: IRoutesDetails;
  attributes: IAttributes;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface IAttributes {
  pendingTime: string;
  creatorId: number;
  organisationName: string;
}

export interface IVehicle {
  id: string;
  number: string;
  deviceId: number;
  device?: any;
}

export interface IDriver {
  id: string;
  name: string;
  phoneNumber: string;
}

export interface SourcePoint {
  _id: string;
  address: string;
  name: string;
  orgId: number;
  geofenceId: number;
  coordinates: Coordinates;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface Coordinates {
  type: string;
  middlePoint: MiddlePoint;
  others: Other[];
  radius?: number;
}

export interface MiddlePoint {
  lat: number;
  lng: number;
}

export interface Other {
  lat: number;
  lng: number;
}

export interface StopPoint {
  _id: string;
  address: string;
  name: string;
  orgId: number;
  geofenceId: number;
  coordinates: Coordinates2;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface Coordinates2 {
  type: string;
  middlePoint: MiddlePoint2;
  others: Other2[];
}

export interface MiddlePoint2 {
  lat: number;
  lng: number;
}

export interface Other2 {
  lat: number;
  lng: number;
}

export interface DestinationPoint {
  _id: string;
  address: string;
  name: string;
  orgId: number;
  geofenceId: number;
  coordinates: Coordinates3;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface Coordinates3 {
  type: string;
  middlePoint: MiddlePoint3;
  others: Other3[];
  radius?: number;
}

export interface MiddlePoint3 {
  lat: number;
  lng: number;
}

export interface Other3 {
  lat: number;
  lng: number;
}

export interface ILocationList {
  _id: string;
  address: string;
  name: string;
  orgId: number;
  geofenceId: number;
  coordinates: Coordinates;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface MiddlePoint {
  lat: number;
  lng: number;
}

export interface IEta {
  coordinates: IEtaCoordinate[];
}

export interface IEtaCoordinate {
  lat: number;
  lng: number;
}
