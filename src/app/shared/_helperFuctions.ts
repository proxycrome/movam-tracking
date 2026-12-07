import * as moment from 'moment';

export const getCurrentDate = () => {
  var options = { hour12: true };
  let today = new Date();
  let time = new Date().toLocaleTimeString('en-US', options);
  let date =
    today.getFullYear() + '-' + ('0' + (today.getMonth() + 1)).slice(-2) + '-' + ('0' + today.getDate()).slice(-2);
  // let date =
  //   ('0' + today.getDate()).slice(-2) + '/' + ('0' + (today.getMonth() + 1)).slice(-2) + '/' + today.getFullYear();
  const obj = {
    date,
    time,
  };
  return obj;
};

export const formatDate = (dateobj: any) => {
  const dateObject = new Date(dateobj);
  const formattedDate = moment(dateObject).format('DD MMM yyyy');
  return formattedDate;
};

export const formatTime = (dateobj: any) => {
  const dateObject = new Date(dateobj);
  const formattedTime = moment(dateObject).format('HH:mm:ss');
  return formattedTime;
};

export const getCurrentDateWithParam = (dt: string) => {
  let today = new Date(dt);
  let date =
    today.getFullYear() + '-' + ('0' + (today.getMonth() + 1)).slice(-2) + '-' + ('0' + today.getDate()).slice(-2);

  return date;
};

export const truncateString = (str: string, num: number) => {
  if (str?.length > num) {
    return str?.slice(0, num) + '...';
  } else {
    return str;
  }
};
export const compareObjects = (obj1: any, obj2: any) => {
  if (obj1?.vehicleNo == obj2?.vehicleNo && obj1?.id == obj2?.id) return true;
  else return false;
};
export const compareObjects_ = () => {
  return false;
};

export const setMaxDate = () => {
  const dtToday = new Date();
  let month = String(dtToday.getMonth() + 1);
  let day = String(dtToday.getDate());
  let year = dtToday.getFullYear();

  if (parseInt(month, 10) < 10) {
    month = '0' + month.toString();
  }
  if (parseInt(day, 10) < 10) {
    day = '0' + day.toString();
  }
  return `${year}-${month}-${day}`;
};

export const setReportType = (identifier: any) => {
  let value: string;
  switch (identifier) {
    case (identifier = 'back tracking'):
      value = 'back tracking';
      return value;
    case (identifier = 'parking'):
      value = 'parking';
      return value;
    case (identifier = 'idle'):
      value = 'idle';
      return value;
    case (identifier = 'general summary'):
      value = 'general summary';
      return value;
    case (identifier = 'daily summary'):
      value = 'daily summary report';
      return value;
    case (identifier = 'geofence'):
      value = 'geofence';
      return value;
    case (identifier = 'over speeding'):
      value = 'over speeding';
      return value;
    case (identifier = 'tampering'):
      value = 'tampering';
      return value;
    case (identifier = 'night driving'):
      value = 'night driving';
      return value;
    case (identifier = 'customized-report'):
      value = 'customized';
      return value;
    case (identifier = 'management-report'):
      value = 'vehicle utilization';
      return value;
    default:
      return;
  }
};

export const setDateQuery = (query: string) => {
  let inputedDate = new Date(query);
  let today = new Date();
  let date =
    today.getFullYear() + '-' + ('0' + (today.getMonth() + 1)).slice(-2) + '-' + ('0' + today.getDate()).slice(-2);
  if (query !== '' && query !== undefined) {
    inputedDate.setDate(inputedDate.getDate() + 1);
    date = inputedDate.toISOString().split('T')[0];
  }
  return date;
};
export const customDateType: any[] = ['Daily', 'Weekly', 'Monthly'];
export const customDateTypes: any = ['Yesterday', 'This week', 'Last week', 'This month', 'Last month'];
export const customReportTypeList: any[] = ['combined history and parking', 'customized stoppage and distance'];
export const managementReportTypeList: any[] = ['vehicle utilization'];
export const visibilityLossTypeList: any[] = ['visibility loss'];
export const emailTime: string[] = [
  '07:00 AM',
  '08:00 AM',
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 AM',
  '13:00 PM',
  '14:00 PM',
  '15:00 PM',
  '16:00 PM',
  '17:00 PM',
  '18:00 PM',
  '19:00 PM',
  '20:00 PM',
  '21:00 PM',
  '22:00 PM',
  '23:00 PM',
];
export const reportTableList = [
  {
    id: 1,
    title: 'Backtracking Report',
    url: '/back-tracking',
    url2: '/schedules/create-schedule',
    icon: 'assets/backTracking.png',
    query: false,
    queryValue: null,
    queryValue2: 'back tracking',
  },
  {
    id: 2,
    title: 'Parking Report',
    url: '/report/report',
    url2: '/schedules/create-schedule',
    icon: 'assets/p-report.svg',
    query: true,
    queryValue: 'p-report',
    queryValue2: 'parking',
  },
  {
    id: 3,
    title: 'Idle Report',
    url: '/report/report',
    url2: '/schedules/create-schedule',
    icon: 'assets/idle-report-ico.svg',
    query: true,
    queryValue: 'idle-report',
    queryValue2: 'idle',
  },
  {
    id: 4,
    title: 'General Summary Report',
    url: '/report/report',
    url2: '/schedules/create-schedule',
    icon: 'assets/s-report.svg',
    query: true,
    queryValue: 's-report',
    queryValue2: 'general summary',
  },
  {
    id: 5,
    title: 'Daily Summary Report',
    url: '/report/report',
    url2: '/schedules/create-schedule',
    icon: 'assets/daily-report-ico.svg',
    query: true,
    queryValue: 'daily-report',
    queryValue2: 'daily summary',
  },
  {
    id: 6,
    title: 'Geofence Report',
    url: '/report/geofencing',
    url2: '/schedules/create-schedule',
    icon: 'assets/geo-fence.svg',
    query: false,
    queryValue: null,
    queryValue2: 'geofence',
  },
  {
    id: 7,
    title: 'Overspeeding Report',
    url: '/report/over-speeding',
    url2: '/schedules/create-schedule',
    icon: 'assets/overspeeding.svg',
    query: false,
    queryValue: null,
    queryValue2: 'over speeding',
  },
  {
    id: 8,
    title: 'Tampering Report',
    url: '/report/tampering',
    url2: '/schedules/create-schedule',
    icon: 'assets/tampering.svg',
    query: false,
    queryValue: null,
    queryValue2: 'tampering',
  },
  {
    id: 9,
    title: 'Night Driving Report',
    url: '/report/night-driving',
    url2: '/schedules/create-schedule',
    icon: 'assets/night-driving-icon.svg',
    query: false,
    queryValue: null,
    queryValue2: 'night driving',
  },
  {
    id: 10,
    title: 'Customized Report',
    url: '/schedules/download',
    url2: '/schedules/custom',
    icon: 'assets/carbon_report.svg',
    query: true,
    queryValue: 'c-report',
    queryValue2: 'customized-report',
  },
  {
    id: 11,
    title: 'Management Report',
    url: '/schedules/download',
    url2: '/schedules/custom',
    icon: 'assets/management-rep-icon.svg',
    query: true,
    queryValue: 'm-report',
    queryValue2: 'management-report',
  },
  {
    id: 12,
    title: 'Visibility Loss Report',
    url: '/schedules/download',
    url2: '/schedules/custom',
    icon: 'assets/daily-report-ico.svg',
    query: true,
    queryValue: 'v-report',
    queryValue2: 'visibility-report',
  },
  {
    id: 13,
    title: 'Safety Violation Report',
    url: '/report/safety-report',
    url2: '/schedules/create-schedule',
    icon: 'assets/geo-fence.svg',
    query: false,
    queryValue: 'safety-report',
    queryValue2: 'safety report',
  },
];
export const nightStartOptions: string[] = [
  '18:00 (6:00 PM)',
  '19:00 (7:00 PM)',
  '20:00 (8:00 PM)',
  '21:00 (9:00 PM)',
  '22:00 (10:00 PM)',
  '23:00 (11:00 PM)',
  '00:00 (12:00 AM)',
];
export const nightEndOptions: string[] = [
  '00:00 (12:00 AM)',
  '01:00 AM',
  '02:00 AM',
  '03:00 AM',
  '04:00 AM',
  '05:00 AM',
  '06:00 AM',
  '07:00 AM',
];

export const sumTotal = (arr: any) => {
  let sum = 0;
  for (let i = 0; i < arr.length; i++) {
    sum += arr[i];
  }
  return sum;
};

export const fetchConsecutiveItems = (array, callback) => {
  let i = 0;

  return new Promise<void>((resolve) => {
    const intervalId = setInterval(() => {
      const items = array.slice(i, i + 50);
      i += 50;

      if (items.length > 0) {
        callback(items);
      }

      if (i >= array.length) {
        clearInterval(intervalId);
        resolve();
      }
    }, 3000);
  });
};

export const getChunkOfArrayItems = (startIndex: number, myArray): Promise<number[]> => {
  try {
    const endIndex = startIndex + 50;
    const chunkOfArrayItems = myArray.slice(startIndex, endIndex);
    new Promise((resolve) => setTimeout(resolve, 1500));
    return chunkOfArrayItems; // return the chunk of array items
  } catch (error) {
    console.error(error);
  }
};

export const removeDuplicates = (arr) => {
  let uniqueArr = [];
  let seen = {};
  for (let i = 0; i < arr.length; i++) {
    let key = arr[i].device.latitude.toFixed(2) + '_' + arr[i].device.longitude.toFixed(2);
    if (arr[i].speed === 0) {
      if (!(key in seen)) {
        uniqueArr.push(arr[i]);
        seen[key] = true;
      } else {
        seen[key] = true;
      }
    } else {
      uniqueArr.push(arr[i]);
    }
  }

  return uniqueArr;
};

export const findMinMax = (arr) => {
  let min = null;
  let max = null;
  for (let i = 0; i < arr.length; i++) {
    const element = arr[i].attributes.totalDistance;
    if (element !== 0) {
      if (min === null || element < min) {
        min = element;
      }
      if (max === null || element > max) {
        max = element;
      }
    }
  }
  return [min, max];
};

export const isEmpty = (obj) => {
  return Object.keys(obj).length === 0;
};

export const currentDateHypened = () => {
  var options = { hour12: true };
  let today = new Date();
  let time = new Date().toLocaleTimeString('en-US', options);
  let date =
    ('0' + today.getDate()).slice(-2) + '-' + ('0' + (today.getMonth() + 1)).slice(-2) + '-' + today.getFullYear();
  const obj = {
    date,
    time,
  };
  return obj;
};

export const getCurrentDatetime = () => {
  const now = new Date();

  // Get the ISO string and split to remove the milliseconds part
  const isoString = now.toISOString();
  const [date, time] = isoString.split('T');
  const [seconds, milliseconds] = time.split('.');

  const formattedTime = `${seconds}.${milliseconds.slice(0, 3)}Z`;

  const formattedDatetime = `${date}T${formattedTime}`;

  return formattedDatetime;
};

export const extractDeviationPairs = (eventsArray: any) => {
  let result = [];
  let tempPair = [];
  let positionIdSet = new Set();

  let started = false;

  for (const event of eventsArray) {
    if (event.name === 'deviation out') {
      // Check for duplicate positionId
      if (positionIdSet.has(event.positionId)) {
        continue;
      }
      started = true;
      if (tempPair.length > 0) {
        result.push(...tempPair);
        tempPair = [];
      }
      tempPair.push(event);
      positionIdSet.add(event.positionId);
    } else if (event.name === 'deviation in' && started) {
      tempPair.push(event);
      result.push(...tempPair);
      tempPair = [];
      started = false;
    }
  }

  // In case there's an unmatched "deviation out" at the end
  if (tempPair.length > 0) {
    result.push(...tempPair);
  }
  return result;
};

/**
 * Extract chunks of array objects.
 * @param {Array} ExtractedEvents - The array of objects to filter.
 * @param {Array} BDTData - The backtracking data to compare id with.
 * @returns {Array} result - The result chunks.
 */

export const extractChunks = (ExtractedEvents, BDTData) => {
  const result = [];

  // Iterate through ExtractedEvents
  for (let i = 0; i < ExtractedEvents.length; i++) {
    const event = ExtractedEvents[i];
    const nextEvent = ExtractedEvents[i + 1];

    if (event.name === 'deviation out') {
      // Find BDTData from current event.positionId to nextEvent.positionId (if exists)
      const startIndex = BDTData.findIndex((data) => data.id === event.positionId);
      let endIndex = BDTData.length - 1; // Default to the last index

      if (nextEvent && nextEvent.name === 'deviation in') {
        endIndex = BDTData.findIndex((data) => data.id === nextEvent.positionId);
      }

      if (startIndex !== -1) {
        // Ensure endIndex is valid
        endIndex = endIndex !== -1 ? endIndex : BDTData.length - 1;

        // Extract the chunk from BDTData
        const chunk = BDTData.slice(startIndex, endIndex + 1);

        // Push the chunk to result
        result.push({
          deviationOut: event,
          deviationIn: nextEvent && nextEvent.name === 'deviation in' ? nextEvent : null,
          data: chunk,
        });

        // Move to the next pair directly if nextEvent is 'deviation in'
        if (nextEvent && nextEvent.name === 'deviation in') {
          i++; // Increment i to skip nextEvent in the next iteration
        }
      }
    }
  }

  return result;
};

export const trackUserPresence = () => {
  const FIVE_MINUTES = 5 * 60 * 1000;
  let isActive = true;
  let visibilityTimer;

  const startTimer = () => {
    clearTimeout(visibilityTimer);
    isActive = true;
    visibilityTimer = setTimeout(() => {}, FIVE_MINUTES);
    return isActive;
  };

  const stopTimer = () => {
    clearTimeout(visibilityTimer);
    isActive = false;
    return isActive;
  };

  if (typeof document.hidden !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopTimer();
      } else {
        startTimer();
      }
    });
    if (!document.hidden) {
      startTimer();
    }
  } else {
    console.log('Page Visibility API is not supported in this browser.');
  }

  return isActive;
};

/**
 * Filters an array of objects to return all objects from the specified one to the end of the array.
 * @param {Array} arr - The array of objects to filter.
 * @param {String} key - The key to check for the specified value.
 * @param {any} value - The value to match for the specified key.
 * @returns {Array} - The filtered array from the matching object to the end.
 */
export const filterFromSpecificValue = (arr, key, value) => {
  const startIndex = arr.findIndex((obj) => obj[key] === value);

  // If the object is found, return the array from that index to the end
  if (startIndex !== -1) {
    return arr.slice(startIndex);
  }

  return [];
};

/**
 * Filters an array of objects to return objects before and from the specified one.
 * @param {Array} arr - The array of objects to filter.
 * @param {String} key - The key to check for the specified value.
 * @param {any} value - The value to match for the specified key.
 * @returns {Object} - An object containing two arrays: 'preceding' and 'subsequent'.
 */
export const filterAndSplitArray = (arr, key, value) => {
  // Find the index of the first object that has the specified key with the specified value
  const startIndex = arr && arr.findIndex((obj) => obj[key] === value);

  // If the object is found, split the array into preceding and subsequent parts
  if (startIndex !== -1) {
    return {
      preceding: arr && arr.slice(0, startIndex),
      subsequent: arr && arr.slice(startIndex),
    };
  }

  // If the object is not found, return the entire array as 'preceding' and an empty 'subsequent'
  return {
    preceding: arr,
    subsequent: [],
  };
};

export const isPointInPolygon = (point: LatLng, polygon: LatLng[]): boolean => {
  let isInside = false;
  const { lat, lng } = point;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lat,
      yi = polygon[i].lng;
    const xj = polygon[j].lat,
      yj = polygon[j].lng;

    const intersect = yi > lng !== yj > lng && lat < ((xj - xi) * (lng - yi)) / (yj - yi) + xi;
    if (intersect) isInside = !isInside;
  }

  return isInside;
};
export const findEvent = (data: any[], eventNames: any[]) => {
  for (const eventName of eventNames) {
    const event = data.find((item: any) => item.name === eventName);
    if (event) return event;
  }
  return null;
};

export const calculatePolygonArea = (coords: LatLng[]) => {
  const R = 6378137;
  let area = 0;
  const n = coords.length;

  for (let i = 0; i < n; i++) {
    const x1 = toRadians(coords[i].lng),
      y1 = toRadians(coords[i].lat);
    const x2 = toRadians(coords[(i + 1) % n].lng),
      y2 = toRadians(coords[(i + 1) % n].lat);

    area += x1 * Math.sin(y2) - x2 * Math.sin(y1);
  }

  area = (area * R * R) / 2;
  return Math.abs(area);
};
const toRadians = (degrees) => {
  return degrees * (Math.PI / 180);
};

interface LatLng {
  lat: number;
  lng: number;
}

export const isInternationalPhoneNumber = (number: string) => {
  // Regular expression to match international phone numbers
  const internationalPhoneRegex = /^\+\d{1,3}\d{4,14}$/;

  // Test the number against the regular expression
  return internationalPhoneRegex.test(number);
};
