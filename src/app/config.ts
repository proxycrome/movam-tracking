import { environment as env } from 'src/environments/environment';
// DECLARE ALL URLs HERE - IMPORT AND EXPORT

/* STAGING */
export const movam_url = `${env.BASE_URL}/api/`; //STAGING
export const socket_url = `${env.WEB_SOCKET_SERVICE}`; //PRODUCTION URL - SOCKET
export const event_url = `${env.EVENTS_SERVICE}`;
export const movam_track_url = `${env.MOVAM_TRACKING_BACKEND_MAIN_V1}`;
export const movam_track_url_two = `${env.MOVAM_TRACKING_BACKEND_MAIN_V1_TWO}`;
export const movam_waybill_test = `${env.MOVAM_TEST_WAYBILL}`;
export const movam_route_deviation = `${env.MOVAM_ROUTES_DEVIATION}`;
export const movam_tracking_schedule = `${env.MOVAM_TRACKING_SCHEDULE}`;

/* LOCAL */
// export const movam_url="http://192.168.1.10:3045/api/"; //LOCAL
// export const socket_url="http://192.168.1.10:3045/"; //LOCAL - SOCKET

/* PRODUCTION */
//NOT AVAILABLE

/* MOVAM TEAM ENDPOINT URL */
export const movam_server_url = 'https://movamdevelopment.xyz/api/v1/'; //THIS END POINT IS NOT USED
