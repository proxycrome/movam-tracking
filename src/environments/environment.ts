// This file can be replaced during build by using the `fileReplacements` array.
// `ng build --prod` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.
// trackapidev.movam.ng

export const environment = {
  production: false,
  BASE_URL: process.env.base_url,
  TRIP_ETA_URL: process.env.trip_eta_url,
  MAPQUEST_API_KEY: process.env.mapquest_api_key,
  MOVAM_URL: process.env.movam_url,
  TRACCAR_WEBSOCKET_URL_HTTP: process.env.traccar_websocket_url_http,
  TRACCAR_WEBSOCKET_URL_HTTPS: process.env.traccar_websocket_url_https,
  TRIP_WEBSOCKET_URL_HTTPS: process.env.trip_websocket_url_https,
  TRIP_WEBSOCKET_URL_HTTP: process.env.trip_websocket_url_http,

  WEB_SOCKET_SERVICE: process.env.web_socket_service,
  EVENTS_SERVICE: process.env.events_service,
  MOVAM_TRACKING_BACKEND_MAIN_V1: process.env.movam_tracking_backend_main_v1,
  MOVAM_TRACKING_BACKEND_MAIN_V1_TWO: process.env.movam_tracking_backend_main_v1_two,
  MOVAM_TRACKING_SCHEDULE: process.env.movam_tracking_schedule,
  MOVAM_ROUTES_DEVIATION: process.env.movam_routes_deviation,
  MOVAM_TEST_WAYBILL: process.env.movam_test_waybill,

  // GoogleMapKey: 'AIzaSyBClqTiVBDejbzvcHLcUhheuMM5U50eXTE',
  GoogleMapKey: process.env.GoogleMapKey,
  MapBoxKey: process.env.MapBoxKey,
  SITE_URL: process.env.site_url
};
/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/dist/zone-error';  // Included with Angular CLI.
