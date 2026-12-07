import { Injectable } from '@angular/core';
import { TimeService } from '../time.service';
import { MiscellaneousService } from '../miscellaneous.service';
import { Directive, EventEmitter, HostListener, Output } from '@angular/core';
import { TimezonePipe } from '../timezone.pipe';
@Injectable({
  providedIn: 'root',
})
export class InfowindowService {
  allPoi: any;
  constructor(
    private timeService: TimeService,
    private timezonePipe: TimezonePipe,
    private misc: MiscellaneousService
  ) {
    this.allPoi = JSON.parse(localStorage.getItem('veh_poi'));
  }

  infoWindow(data: any, geofence: number[], index?: any): string {
    const content = `<div class="popup-container" data-popup-id="${index}">
          <p><strong>${data.device.name ? data.device.name : data.name}</strong></p>
          <p>Driver Name: ${data.driver.name}</p>
          <p>Driver Number: ${data.driver.mobile}</p>
          <p>Last Device Updated: ${this.timeService.formatDate(data.device.lastUpdate)}</p>
          <hr/>

          <p><strong>Position Data</strong></p>
          <p>Last Position Time: ${this.timeService.formatDate(data.device.fixTime ?? data.device.lastUpdate)}</p>
          <p>Address: ${data?.device?.address}</p>
          <p>Power Status: ${data.device.attributes.charge ? 'Connected' : 'Disconnected'}</p>
          <p>Speed: ${this.misc.speedConverter(data.device.speed, this.misc.defaultSettings?.distance)}
                    ${data.defaultSettings?.distance === 'miles' ? 'Mph' : 'Kmph'} </p>
          <p>Ignition: ${
            data.device.attributes.ignition ? 'ON' : data.device.attributes.ignition === false ? 'OFF' : 'NOT AVAILABLE'
          } </p>
          <p class="d-flex align-items-center">Direction: <img src="assets/trending_flat.svg" style="transform: rotate(${
            data.device.course
          }deg); width: 21px; class="ms-2"></p>
          <p class="cordinates">Lat: ${data.device.latitude.toFixed(5)},
              <span class="ms-2">Long: ${data.device.longitude.toFixed(5)}</span>
              <img  id="copyIcon" class="_copyIcon" style="cursor: pointer; width: 18px; padding-left: 5px; opacity: 0.7;"
              src= "assets/iconcopy.svg" /> </p>

              ${
                geofence
                  ? `<hr/>

                <p><strong>Geofence Data</strong></p>
                <p>Geofence Name(s): ${this.getGeofence(geofence)?.map((res) => res?.name)}</p>
                `
                  : ' '
              }
                ${`<hr/>
                    <p><strong>Safety Violation Alarm</strong></p>
                    <p>${
                      data.device.attributes?.alarm == 'hardCornering'
                        ? 'Hard Cornering'
                        : data.device.attributes?.alarm == 'hardBraking'
                        ? 'Hard Braking'
                        : data.device.attributes?.alarm == 'hardAcceleration'
                        ? 'Hard Acceleration'
                        : '--'
                    }</p>`}
                ${
                  data.device.attributes?.alarm == 'powerCut'
                    ? `<hr/>
                    <p><strong>PowerCut Data</strong></p>
                    <p>PowerCut At: ${
                      data.device.attributes?.alarm == 'powerCut'
                        ? this.timeService.formatDate(data.device.lastUpdate)
                        : ' '
                    }</p>
                    <p>Address: ${data.device.attributes?.alarm == 'powerCut' ? data?.device?.address : ' '}</p>`
                    : ' '
                }                          
            </div>`;
    return content;
  }
  getGeofence(data) {
    if (data?.length <= 1) {
      let value;
      data?.map((res) => {
        value = this.allPoi?.filter((i) => i?.poiId === res);
      });
      return value;
    } else {
      const findMatchingObjects = (array1, array2) => {
        return array2?.filter((item) => array1?.includes(item.poiId));
      };
      const matchedObjects = findMatchingObjects(data, this.allPoi);
      return matchedObjects;
    }
  }
  liveTripInfoWindowContent(data: any, index?: number): string {
    const popupContent = `
    <div class="popup-container" data-popup-id="${index}">
    <h4>Live Trip Info.</h4>
    <p>Address: ${data?.address}</p>
    <p>Date/Time: ${this.timezonePipe.transform(data.fixTime)}</p>
    <p>Ignition: ${data?.attributes?.ignition}</p>
    <p>Speed: ${data?.speed ? this.misc.speedConverter(data?.speed) + 'kmph' : '--'}</p>
    <p class="d-flex align-items-center">Direction: <img src="assets/trending_flat.svg" style="transform: rotate(${
      data?.course
    }deg); width: 21px; class="ms-2"></p>
    <p class="cordinates">Lat: ${data.latitude.toFixed(5)},
        <span class="ms-2">Long: ${data.longitude.toFixed(5)}</span>
        <img  id="copyIcon" class="_copyIcon" style="cursor: pointer; width: 18px; padding-left: 5px; opacity: 0.7;"
        src= "assets/iconcopy.svg" /> </p>
    <hr/>
    `;
    return popupContent;
  }
  deviationInfoWindowContent(data: any, index?: number): string {
    const popupContent = `
    <div class="popup-container" data-popup-id="${index}">
    <h4>Deviation Info.</h4>
    <h5>Deviation Type: ${data.name}<h5>
    <p>Address: ${data.address}</p>
    <p>Date/Time: ${this.timezonePipe.transform(data.time)}</p>
    <p>Course: ${data?.course ? data?.course : '--'}</p>
    <p>Speed: ${data?.speed ? this.misc.speedConverter(data?.speed) + 'kmph' : '--'}</p>
    <p class="cordinates">Lat: ${data?.coordinates?.lat.toFixed(7)},
        <span class="ms-2">Long: ${data?.coordinates.long.toFixed(7)}</span>
        <img  id="copyIcon" class="_copyIcon" style="cursor: pointer; width: 18px; padding-left: 5px; opacity: 0.7;"
        src= "assets/iconcopy.svg" /> </p>
    <hr/>
    `;
    return popupContent;
  }

  tripInfoWindowContent(data: any, index?: number): string {
    const popupContent = `
    <div class="popup-container" data-popup-id="${index}">
    <h4>Route Info.</h4>
    <h5>Location Name: ${data.name}<h5>
    <p>Address: ${data.address}</p>
    <p class="cordinates">Lat: ${data?.coordinates?.lat.toFixed(7)},
        <span class="ms-2">Long: ${data?.coordinates.lng.toFixed(7)}</span>
        <img  id="copyIcon" class="_copyIcon" style="cursor: pointer; width: 18px; padding-left: 5px; opacity: 0.7;"
        src= "assets/iconcopy.svg" /> </p>
    <hr/>
    `;
    return popupContent;
  }
}
