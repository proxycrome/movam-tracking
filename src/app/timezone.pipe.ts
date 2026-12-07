import { Pipe, PipeTransform, Injectable } from '@angular/core';
import { MiscellaneousService } from './miscellaneous.service';

var moment = require('moment-timezone');
@Injectable({
  providedIn: 'root',
})
@Pipe({ name: 'timezone' })
export class TimezonePipe implements PipeTransform {
  constructor(public misc: MiscellaneousService) {}
  transform(date: any, format?: any, utc?: string): any {
    if (format)
      if (date) {
        return moment(date).format(format);
      } else {
        return '---';
      }
    else return moment(date).format('DD MMM yyyy HH:mm:ss ');
  }
}
