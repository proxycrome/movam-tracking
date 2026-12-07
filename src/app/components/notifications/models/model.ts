export interface VehicleData {
  vehicleNo: string;
  status: string;
  name: string;
  id: string;
  driver: Driver;
  zone: any;
  device: Device;
}

export interface Driver {
  driverId: string;
  name: string;
  mobile: string;
  image: string;
}

export interface Device {
  id: number;
  name: string;
  attributes: Attributes;
  phone: string;
  model: string;
  contact: any;
  category: any;
  disabled: boolean;
  status: string;
  geofenceids: string;
  expirationtime: any;
  motionstate: boolean;
  motiontime: any;
  motiondistance: number;
  overspeedstate: boolean;
  overspeedtime: any;
  overspeedgeofenceid: any;
  protocol: string;
  servertime: string;
  valid: boolean;
  latitude: number;
  longitude: number;
  altitude: number;
  speed: number;
  course: number;
  address: string;
  accuracy: number;
  network: string;
  deviceId: number;
  positionId: number;
  uniqueId: string;
  groupId: number;
  lastUpdate: string;
  deviceTime: string;
  fixTime: string;
}

export interface Attributes {
  rssi: number;
  charge: boolean;
  batteryLevel: any;
  ignition: boolean;
  status: number;
  io1: string;
  io2: string;
  io3: string;
  io4: string;
  io5: string;
  io6: string;
  io7: string;
  distance: number;
  totalDistance: number;
  ip: string;
  motion: boolean;
  hours: number;
}

export interface NotificationInfo {
  id: number;
  type: string;
  eventtime: string;
  deviceid: number;
  positionid: number;
  geofenceid: number;
  attributes: string;
  maintenanceid: any;
  protocol: string;
  servertime: string;
  devicetime: string;
  fixtime: string;
  valid: boolean;
  latitude: number;
  longitude: number;
  altitude: number;
  speed: number;
  course: number;
  address: string;
  accuracy: number;
  network: string;
  updatedAt: string;
  name: string;
  vehicleNo: string;
}
