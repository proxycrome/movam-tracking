import { HttpClient } from '@angular/common/http';
import { Injectable, Renderer2 } from '@angular/core';
import * as L from 'leaflet';
import { InfowindowService } from './infowindow.service';
import 'leaflet-polylinedecorator';
import { environment } from 'src/environments/environment';
import { MiscellaneousService } from '../miscellaneous.service';
import { truckOnline, truckIdle, truckOffline, truckConnLost } from './icons_object';
import { TimeService } from '../time.service';
import 'leaflet-control-geocoder';
import * as copy from 'copy-to-clipboard';
import { gsap } from 'gsap';
import 'leaflet.markercluster';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BehaviorSubject } from 'rxjs';
interface RotatedMarkerOptions extends L.MarkerOptions {
  rotationAngle?: number;
}
@Injectable({
  providedIn: 'root',
})
export class MarkerService {
  svgIcon: L.DivIcon;
  markerIcon: L.DivIcon;
  startIcon: L.Icon;
  endIcon: L.Icon;
  marker: L.Marker;
  geocodeMarker: L.Marker;
  markers = {};
  markerUpdates = [];
  markerClusterGroup: any = new L.MarkerClusterGroup({
    disableClusteringAtZoom: 15,
    spiderfyOnMaxZoom: false,
    chunkedLoading: true,
    maxClusterRadius: 50,
    removeOutsideVisibleBounds: true,
    zoomToBoundsOnClick: true,
  });
  layerGroup: any = L.layerGroup();
  selectedId: any;
  tableSelectedId: any;
  map: L.Map;
  lat: any;
  lng: any;
  selectedMarker: any;
  osmLayer: any;
  googleStreets: any;
  geocoder: any;
  defaultIcon = L.icon({
    iconUrl: 'assets/pin 1.svg',
    iconRetinaUrl: null,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    tooltipAnchor: [16, -28],
    shadowUrl: null,
    shadowSize: [41, 41],
    shadowAnchor: [12, 41],
  });
  mapboxLayer: any;
  allVehicles: any;
  recentStatus: any = [];
  truckOnline = truckOnline;
  truckIdle = truckIdle;
  truckOffline = truckOffline;
  truckConnLost = truckConnLost;
  prevLoc: any = [];
  currLoc: any = [];
  currRot: any = [];
  selectedDeviceId: any;
  menuType: string;
  currentZoom: any;
  allPoi: any;
  mapType!: string;

  allStatus: any = [
    { status: 'Running', sum: 0, icon: 'assets/running-ico.svg' },
    { status: 'Parked', sum: 0, icon: 'assets/parked-ico.svg' },
    { status: 'Idle', sum: 0, icon: 'assets/idle-ico.svg' },
    { status: 'Conn. lost', sum: 0, icon: 'assets/con-lost-ico.svg' },
  ];
  allFilters: any = [
    { value: 'Moving', text: 'Moving', image: 'assets/m4.png' },
    { value: 'Offline', text: 'Offline', image: 'assets/m3.png' },
    { value: 'Idle', text: 'Idle', image: 'assets/m2.png' },
    { value: 'Parked', text: 'Parked', image: 'assets/m1.png' },
  ];

  allPolyGons: any = [
    {
      type: 'polygon',
      name: 'P1',
      numberOfPoints: 3,
      points: [
        { lat: 23.25404807744537, lng: 77.26188540029295 },
        { lat: 23.25404807744537, lng: 77.74059530029295 },
        { lat: 23.55224720508605, lng: 77.74059530029295 },
      ],
    },
    {
      type: 'polygon',
      name: 'P2',
      numberOfPoints: 3,
      points: [
        { lat: 23.464590009680435, lng: 76.66862368154295 },
        { lat: 23.464590009680435, lng: 77.14733358154295 },
        { lat: 23.762313407667197, lng: 77.14733358154295 },
      ],
    },
  ];
  allStatusCount: any = {
    idle: 0,
    online: 0,
    parked: 0,
    connLost: 0,
  };
  liveTrackingScrollViewValue: BehaviorSubject<any> = new BehaviorSubject<any>(null);
  geofencScrollViewValue: BehaviorSubject<any> = new BehaviorSubject<any>(null);
  private requestUpdate = false;
  private markersToUpdate: { marker: L.Marker; item: any }[] = [];

  constructor(
    private infoWindowService: InfowindowService,
    public timeService: TimeService,
    public matSnackBar: MatSnackBar,
    public misc: MiscellaneousService
  ) {
    this.allPoi = JSON.parse(localStorage.getItem('veh_poi'));
    this.startIcon = L.icon({ iconUrl: 'assets/flag_green.png' });
    this.endIcon = L.icon({ iconUrl: 'assets/flag_red.png' });
    this.svgIcon = L.divIcon({
      html: `
      <svg  #markerIcon version="1.0" xmlns="http://www.w3.org/2000/svg"
      width="10pt" height="10pt" viewBox="0 0 50.000000 53.000000"
      class="my-svg"
      preserveAspectRatio="xMidYMid meet">
     <g transform="translate(0.000000,53.000000) scale(0.100000,-0.100000)"
     fill="#1C498C" stroke="none">
     <path d="M235 470 c-13 -22 -155 -375 -155 -387 0 -19 2 -18 82 34 40 25 78
     46 83 46 6 0 43 -21 83 -46 79 -52 82 -53 82 -34 0 18 -154 397 -162 397 -4 0
     -9 -4 -13 -10z"/>
     </g>
     </svg>
    `,
      className: 'arrow-icon',
      iconSize: [20, 22],
    });
  }
  //[live-tracking]
  public initMap(): void {
    this.setMapLayer();
    this.map = L.map('leafletmap', {
      attributionControl: false,
      layers: [this.setMapType()],
      center: [this.lat, this.lng], // set the center of the map
      zoom: this.currentZoom,
      zoomControl: false,
    });
    this.setLayerGroup(this.map);
    let baseMaps = {
      'Mapbox Layer': this.mapboxLayer,
      'Google Maps Layer': this.googleStreets,
      'Open Street Map Layer': this.osmLayer,
    };
    L.control
      .zoom({
        position: 'topright',
      })
      .addTo(this.map);
    L.control
      .layers(baseMaps, null, {
        position: 'topright',
        hideSingleBase: true,
      })
      .addTo(this.map);
    this.geocoder = (L.Control as any)
      .geocoder({
        defaultMarkGeocode: false,
        placeholder: 'Search place',
        errorMessage: 'No results found.',
        markerIcon: this.defaultIcon,
      })
      .addTo(this.map);
    this.geocoder
      .on('markgeocode', (event) => {
        if (this.geocodeMarker) {
          this.geocodeMarker.remove();
        }
        const { center, name } = event.geocode;
        const { options } = event.target;
        this.map.panTo(center);
        this.geocodeMarker = L.marker(center, { icon: options.markerIcon }).addTo(this.map);
        this.geocodeMarker.bindPopup(name);
        this.geocodeMarker.openPopup();
      })
      .addTo(this.map);
    this.map.on('baselayerchange', (eventLayer) => {
      localStorage.setItem('last_map_type', eventLayer.name);
    });
  }

  setMapType() {
    this.mapType = localStorage.getItem('last_map_type');
    if (this.mapType) {
      if (this.mapType.includes('Mapbox')) {
        return this.mapboxLayer;
      } else if (this.mapType.includes('Google')) {
        return this.googleStreets;
      } else if (this.mapType.includes('Open')) {
        return this.osmLayer;
      } else {
        return this.googleStreets;
      }
    } else {
      return this.googleStreets;
    }
  }

  //[live-tracking]
  setLayerGroup(map) {
    this.map = map;
    this.layerGroup = L.layerGroup().addTo(map);
    this.markerClusterGroup = L.markerClusterGroup(this.layerGroup);
    this.map.addLayer(this.markerClusterGroup);
  }
  setMapLayer() {
    this.osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 20,
      minZoom: 0,
      attribution: '© OpenStreetMap',
    });
    this.mapboxLayer = L.tileLayer(
      'https://api.mapbox.com/styles/v1/{id}/tiles/{z}/{x}/{y}?access_token={accessToken}',
      {
        attribution:
          '<a href="https://www.mapbox.com/about/maps/" target="_blank">&copy; Mapbox &copy; OpenStreetMap</a>',
        subdomains: ['a', 'b', 'c', 'd'],
        id: 'mapbox/streets-v11',
        accessToken: environment.MapBoxKey,
        maxZoom: 20,
      }
    );
    this.googleStreets = L.tileLayer('http://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
    });
  }
  //Create [backtracking] markers
  createMarkers(map: L.Map, data: any): void {
    this.fetchConsecutiveItems(map, data);
  }
  //Render [backtracking] markers
  renderMarker(data, item, index) {
    var markerIcon = index === 0 ? this.startIcon : index === data.length - 1 ? this.endIcon : this.svgIcon;

    var markerIcon = index === 0 ? this.startIcon : index === data.length - 1 ? this.endIcon : this.svgIcon;
    this.marker = L.marker([item.latitude, item.longitude], {
      icon: markerIcon,
    }).addTo(this.layerGroup);
    const arrowElement = document.querySelectorAll('svg');

    arrowElement.forEach((data, i) => {
      let el = document.getElementsByClassName('my-svg');
      if (index == i + 1) {
        if (el[i]) {
          setTimeout(() => {
            // Set the rotation angle here
            arrowElement[index].setAttribute('transform', 'rotate(' + item.course + ')');
          }, 3000);
        }
      }
    });

    this.onMarkerClick(index, item);
  }

  //marker click on [backtracking]
  onMarkerClick(index, item) {
    this.marker.on('click', (e) => {
      this.removeHighlight();
      this.setActiveMarker(index);
      this.selectedId = index.toString() + index.toString() + item.deviceid;
      // Add the highlight class to the clicked marker's corresponding table row
      var tableRow = document.getElementById(this.selectedId);
      tableRow.classList.add('highlight');
      setTimeout(() => {
        document.getElementById(this.selectedId).scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 500);
    });
  }

  //View marker on table click on [backtracking]
  viewMarker(index) {
    this.setActiveMarker(index);
  }
  //Remove highlight colors on [backtracking] table
  removeHighlight() {
    let highlightedRows = document.querySelectorAll('.highlight');
    highlightedRows.forEach(function (row) {
      row.classList.remove('highlight');
    });
  }

  //Load data [backtracking]
  fetchConsecutiveItems(map, data) {
    let i = 0;
    const intervalId = setInterval(() => {
      const items = data.slice(i, i + 50);
      items.forEach((item, a) => {
        this.renderMarker(data, item, i + a);
        // L.featureGroup([this.marker]).addTo(map);
        // this.marker.bindPopup(this.infoWindowService.infoWindow(item));
      });
      i += 50;
      if (i >= data.length) {
        clearInterval(intervalId);
      }
    }, 500);
  }
  //Set active marker on click [backtracking]
  setActiveMarker(index) {
    const arrowElement = document.querySelectorAll('.my-svg');
    arrowElement.forEach((item, i) => {
      if (index == i + 1) {
        arrowElement[i].classList.add('active');
        if (arrowElement[i]) {
          arrowElement[i].setAttribute('width', '13pt');
          arrowElement[i].setAttribute('height', '13pt');
          let path = arrowElement[i].querySelector('path');
          path.setAttribute('fill', 'red');
        }
      } else {
        const arrowElement = document.getElementsByClassName('my-svg');
        if (arrowElement[i]) {
          arrowElement[i].setAttribute('width', '10pt');
          arrowElement[i].setAttribute('height', '10pt');
          let path = arrowElement[i].querySelector('path');
          path.setAttribute('fill', '#1C498C');
        }
      }
    });
  }
  //clear all markers [back-tracking]
  clearAllMarkers() {
    this.map.eachLayer((layer) => {
      if (layer instanceof L.Marker) {
        this.map.removeLayer(layer);
      }
    });
  }

  //Get feofence name
  getGeofence(data) {
    let geofenceIDs = data.device.geofenceids;
    let geofenceArray: number[] = JSON.parse(geofenceIDs);
    return geofenceArray;
  }

  //Render live-tracking markers
  renderLiveTrackingMarkers(data) {
    const updatedMarkers: any = [];
    data.forEach((item, index) => {
      let marker = this.markers[item.id];

      if (!marker) {
        this.markerIcon = L.divIcon(item.device.marker.options);
        marker = L.marker([item.device.latitude, item.device.longitude], {
          icon: this.markerIcon,
        });
        this.markerClusterGroup.addLayer(marker);
        this.markers[item.id] = marker;
      } else {
        this.livetrackingOnMarkerClick(marker, item.device.id, index);
        this.markersToUpdate.push({
          marker,
          item,
        });
      }
      updatedMarkers.push(marker);
    });
    this.updateLiveTrackingMarkers();

    // remove any markers that are no longer needed
    for (const [id, marker] of Object.entries(this.markers)) {
      if (!updatedMarkers.includes(marker)) {
        this.markerClusterGroup.removeLayer(marker);
        delete this.markers[id];
      }
    }
  }
  // Live tracking on marker click
  livetrackingOnMarkerClick(marker: L.Marker, item: any, index: any) {
    marker.on('click', (e) => {
      this.liveTrackingScrollViewValue.next([index, item]);
      if (item) {
        let tableRow = document.getElementById(item);
        if (tableRow && tableRow !== null) {
          tableRow.classList.add('highlight');
        }
      }
    });
  }
  // update the markers[Live tracking]
  updateLiveTrackingMarkers(): void {
    if (!this.requestUpdate) {
      this.requestUpdate = true;
      requestAnimationFrame(() => {
        for (let i = 0; i < this.markersToUpdate.length; i++) {
          const { marker, item } = this.markersToUpdate[i];
          // Bind a unique popup ID to each popup container
          const popupId = `popup-${i}`;
          let data = this.getGeofence(item);
          const popupContent = this.infoWindowService.infoWindow(item, data ?? null, popupId);
          const popup = marker.getPopup() || L.popup({ autoClose: true });
          popup.setContent(popupContent);
          marker.bindPopup(popup, { autoClose: true });
          marker.setLatLng([item.device.latitude, item.device.longitude]);
          popup.update();
          // marker.bindPopup(popup, { autoClose: true });
          // marker.setLatLng([item.device.latitude, item.device.longitude]);
        }
        this.markerClusterGroup.refreshClusters();
        this.map.addLayer(this.markerClusterGroup);
        this.requestUpdate = false;
        this.markersToUpdate = [];
      });
    }
  }
  //[live-tracking]
  eleminateNonDevice(array) {
    let ret: any = [];
    return new Promise((resolve) => {
      if (array.length > 0) {
        for (let index = 0; index < array.length; index++) {
          const element = array[index];
          if (element.disabled) {
          } else if (element.device) {
            ret.push(element);
          }
          if (index === array.length - 1) resolve(ret);
        }
      } else {
        resolve(ret);
      }
    });
  }
  //[live-tracking]
  async createLiveData(__data, originalAllDevices?) {
    let event: any = await this.eleminateNonDevice(__data);

    this.allVehicles = event;
    this.calculateCount(originalAllDevices ? await this.eleminateNonDevice(originalAllDevices) : event);
    let returner: any = [];
    if (!__data.length) return [];
    return new Promise(async (resolve) => {
      for (let i = 0; i < event.length; i++) {
        let ev = event[i];
        if (ev.device) {
          let marker: any = await this.returnIcon(ev.device);

          ev.device.marker = { ...marker };
          if (this.recentStatus[ev.index] !== ev.device.status) {
            this.recentStatus[ev.index] = ev.device.status;
          }
          ev.device.marker ? (ev.device.marker.rotation = this.currRot[ev.index]) : '';
          if (!this.currLoc[ev.index]) {
            let lat = parseFloat(ev.device.latitude);
            let lng = parseFloat(ev.device.longitude);
            let latlng = L.latLng(lat, lng);
            this.prevLoc[ev.index] = latlng;
          } else {
            this.prevLoc[ev.index] = L.latLng(this.currLoc[ev.index].lat, this.currLoc[ev.index].lng);
          }
          let lat = parseFloat(ev.device.latitude);
          let lng = parseFloat(ev.device.longitude);
          let latlng = L.latLng(lat, lng);
          this.currLoc[ev.index] = latlng;
          ev.device.latitude = +ev.device.latitude;
          ev.device.longitude = +ev.device.longitude;
          ev.device.marker.rotation = ev.device.course;
          returner.push(ev);
        }
        if (i === event.length - 1) {
          resolve(returner);
        }
      }
    });
  }
  //[live-tracking]
  calculateCount(device) {
    this.allStatus[0].sum = 0;
    this.allStatus[1].sum = 0;
    this.allStatus[2].sum = 0;
    this.allStatus[3].sum = 0;

    for (let index = 0; index < device.length; index++) {
      const element = device[index];
      const speedLimit = 0;
      let ignitionPlaceHolder = element.device.attributes.ignition ? element.device.attributes.ignition : false;
      const speed = parseFloat(this.misc.speedConverter(element.device.speed, 'km'));
      let timeDiff = this.timeService.checkConnectionLost(element.device.lastUpdate);
      if (timeDiff) {
        this.allStatus[3].sum = this.allStatus[3].sum + 1;
        element.vehicleStatus = this.allStatus[3].status;
      } else {
        if (speed > speedLimit) {
          this.allStatus[0].sum = this.allStatus[0].sum + 1;
          element.vehicleStatus = this.allStatus[0].status;
        } else if (ignitionPlaceHolder === true && speed == speedLimit) {
          this.allStatus[2].sum = this.allStatus[2].sum + 1;
          element.vehicleStatus = this.allStatus[2].status;
        } else if (ignitionPlaceHolder === false && speed == speedLimit) {
          this.allStatus[1].sum = this.allStatus[1].sum + 1;
          element.vehicleStatus = this.allStatus[1].status;
        } else {
          this.allStatus[3].sum = this.allStatus[3].sum + 1;
          element.vehicleStatus = this.allStatus[3].status;
        }
      }
    }
  }
  //[live-tracking]
  getSelectedDeviceId(id) {
    this.selectedDeviceId = id;
  }
  //[live-tracking]
  getMenuType(type) {
    this.menuType = type;
  }
  //[live-tracking]
  returnIcon(device) {
    return new Promise((resolve) => {
      let i: any = {};
      const speedLimit = 0;
      const kilometerPerSecond = Number(0.00833333);

      const lastUpdatedTime = +new Date() - +new Date(device.lastUpdate);
      const refinedTime: any = lastUpdatedTime / 60 / 1000;
      const distance = Number(parseFloat(refinedTime) * parseFloat(device.speed));
      let ignitionPlaceHolder = device.attributes.ignition;
      const temp = device.attributes.ignition;
      const speed = parseFloat(this.misc.speedConverter(device.speed, 'km'));

      // ignitionPlaceHolder === false || !ignitionPlaceHolder  || ignitionPlaceHolder == 'NOT AVAILABLE' &&
      if (speed > speedLimit) {
        i = { ...this.truckOnline };
      } else if (ignitionPlaceHolder === true && speed == speedLimit) {
        i = { ...this.truckIdle };
      } else if (ignitionPlaceHolder === false && speed == speedLimit) {
        i = { ...this.truckOffline };
      } else {
        i = { ...this.truckConnLost };
      }

      let timeDiff = this.timeService.checkConnectionLost(device.lastUpdate);
      if (timeDiff) {
        i = { ...this.truckConnLost };
      }

      if (i) resolve(i);
    });
  }

  //[live-tracking]
  getMapCoords(data) {
    this.lat = data[0].map.location.lat;
    this.lng = data[0].map.location.lng;
    this.currentZoom = data[0].map.zoom;
  }
  copyCoord(val1, val2) {
    let values = val1 + ', ' + val2;
    copy(values);
    this.matSnackBar.open('Coordinates Copied to Clipboard', 'OK', {
      duration: 1000,
    });
  }

  //Without clusters
  // renderLiveTrackingMarkers(data) {
  //   data.forEach((item) => {
  //     if (!this.markers[item.id]) {
  //       this.markerIcon = L.divIcon(item.device.marker.options);
  //       this.marker = L.marker([item.device.latitude, item.device.longitude], {
  //         icon: this.markerIcon,
  //       });
  //       this.layerGroup.addLayer(this.marker);
  //       this.map.addLayer(this.layerGroup);
  //       this.marker.bindPopup(this.infoWindowService.infoWindow(item));
  //       const svgElement = this.marker.getElement().querySelector('.my-svg') as HTMLElement;
  //       svgElement.style.transform += ` rotate(${item.device.course}deg)`;
  //       this.marker.addTo(this.layerGroup);
  //       // Add the marker to the markers object
  //       this.markers[item.id] = this.marker;
  //     } else {
  //       // Update the position of the existing marker
  //       let marker = this.markers[item.id];
  //       let currentLatLng = marker.getLatLng();
  //       gsap.to(currentLatLng, {
  //         lat: item.device.latitude,
  //         lng: item.device.longitude,
  //         duration: 1,
  //         onUpdate: () => {
  //           marker.setPopupContent(this.infoWindowService.infoWindow(item));
  //           marker.setLatLng(currentLatLng);
  //         },
  //       });
  //     }
  //   });
  // }
}
