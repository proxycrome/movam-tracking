// export const filterEvents = [
//   'Deviation out',
//   'Deviation in',
//   'Arrived stop point',
//   'Exited stop point',
//   'Connection restored',
//   'Connection lost',
//   'Arrived destination point',
// ];

export const filterEvents = [
  'Connection lost',
  'Connection restored',
  'Trip start',
  'Trip end',
  'Stop point entered',
  'Stop point exited',
  'Deviation in',
  'Deviation out',
  'Arrived at source point',
  'Arrived at destination point',
  'Fro trip start',
  'Vehicle moving',
  'Vehicle stopped',
  'Vehicle overspeed',
  'Powercut'
];

export const statusList = [
  "draft",
  "pending",
  "in_progress",
  "ended",
  "cancelled"
]

export const ROUTE_STATUS_UPDATED = 'Route Updated';
export const ROUTE_CREATED_SUCCESS = 'Route Created';
export const TRIP_CREATED_SUCCESS = 'Trip Created';
export const TRIP_UPDATED_SUCCESS = 'Trip Updated';
export const DRAFT_CREATED_SUCCESS = 'Draft Created'
export const INITIATE_TRIP_SUCCESS = 'Trip Initiated';
export const CANCEL_TRIP_SUCCESS = 'Trip Canceled'
export const START_TRIP_SUCCESS = 'Trip Started Manually'