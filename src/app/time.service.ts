import { Injectable } from '@angular/core';
const moment = require('moment');
@Injectable({
  providedIn: 'root',
})
export class TimeService {
  constructor() {}

  lastUpdate(val: Date) {
    let date: any = {};
    var diff = new Date().getTime() - new Date(val).getTime();
    var days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days > 0) {
      if (days == 1) {
        return days + ' Day';
      }
      return days + ' Days';
    }
    var hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    if (hours > 0) {
      if (hours == 1) {
        return hours + ' Hour';
      }
      return hours + ' Hours';
    }
    var minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (minutes > 0) {
      if (minutes == 1) {
        return minutes + ' Minute';
      }
      return minutes + ' Minutes';
    }
    var seconds = Math.floor((diff % (1000 * 60)) / 1000);
    if (seconds > 0) {
      if (seconds == 1) {
        return seconds + ' Second';
      }
      return seconds + ' Seconds';
    }
  }

  returnFromNow(time) {
    if (time) {
      return moment(time).fromNow();
    } else {
      return;
    }
  }

  checkConnectionLost(time) {
    let timeDiff = moment().diff(moment(time), 'minute');
    let status = timeDiff > 15 ? true : false;
    return status;
  }

  formatDate(time) {
    if (time) {
      return moment(time).format('DD MMM YYYY HH:mm:ss');
    } else {
      return '---';
    }
  }

  formatDateNew(time) {
    if (time) {
      return moment(time).format('MM/DD/YY, h:mm:ss A');
    } else {
      return '---';
    }
  }
}
