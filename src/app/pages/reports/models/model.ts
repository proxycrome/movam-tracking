export interface NightDrivingRes {
  rnk: string;
  id: number;
  protocol: string;
  deviceid: number;
  servertime: string;
  devicetime: string;
  fixtime: string;
  valid: boolean;
  latitude: number;
  longitude: number;
  speed: number;
  course: number;
  address: string;
  attributes: string;
  totaldistance: number;
  local_time: string;
  the_date: string;
  the_hour: number;
  shift: number;
  concat_date: string;
}
