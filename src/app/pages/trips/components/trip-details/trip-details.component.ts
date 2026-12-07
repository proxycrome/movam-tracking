import { InfowindowService } from './../../../../shared/infowindow.service';
import { AfterViewInit, Component, ElementRef, OnInit, Renderer2, ViewChild } from '@angular/core';
import { Location } from '@angular/common';
import { MarkerService } from 'src/app/shared/marker.service';
import * as L from 'leaflet';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { MatTableDataSource } from '@angular/material/table';
import { TimezonePipe } from 'src/app/timezone.pipe';
import { ActivatedRoute, Router } from '@angular/router';
import { ITripsDetails } from 'src/app/shared/model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TripsService } from 'src/app/trips.service';
import { catchError } from 'rxjs/operators';
import { ObservableInput, Subscription, throwError } from 'rxjs';
import {
  extractChunks,
  extractDeviationPairs,
  filterAndSplitArray,
  filterFromSpecificValue,
  findEvent,
  getCurrentDatetime,
  trackUserPresence,
} from 'src/app/shared/_helperFuctions';
import { DetailsPanelComponent } from '../details-panel/details-panel.component';
import { MapsServices } from 'src/app/maps.services';
import { WebsocketService } from 'src/app/shared/websocket.service';
import { SharedService } from 'src/app/shared/shared.service';
var moment = require('moment-timezone');
@Component({
  selector: 'app-trip-details',
  templateUrl: './trip-details.component.html',
  styleUrls: ['./trip-details.component.scss'],
})
export class TripDetailsComponent implements OnInit, AfterViewInit {
  @ViewChild('detailsPanel') detailsPanel: DetailsPanelComponent;
  @ViewChild('repTableRef') repTableRef: ElementRef<HTMLTableElement>;
  mobileDevice: boolean;
  menuType: any;
  leafletMap: any;
  mapType!: string;
  currentZoom: number;
  data: any;
  snapValue: boolean = false;
  toggleMapFull: boolean = true;
  tableClicked: boolean = false;
  selectedRow: number = -1;
  tripList: any[] = [];
  itemDetails: ITripsDetails;
  _id: string;
  isFocused: boolean = true;
  hasTileGeofence: boolean = true;
  isFetching: boolean = false;
  pathCoordinates: any;
  layerGroup: any = L.layerGroup();
  tripEventItems: any;
  timeTravelled: any;
  filteredEvents: any = [];
  tripType: string = 'trip start';
  backtrackingData: any;
  allVehicles = [];
  isUserActive: boolean;
  dataCoord = [];
  startIcon = L.icon({
    iconUrl: 'assets/fire_truck.svg',
    iconSize: [25, 41],
  });

  endIcon = L.icon({
    iconUrl: 'assets/pin-icon-green.svg',
    iconSize: [25, 41],
  });

  midIcon = L.icon({
    iconUrl: 'assets/stop-point-icon.svg',
    iconSize: [25, 41],
    className: 'mid-point',
  });
  deviationOutIcon = L.icon({
    iconUrl: 'assets/deviation_out_icon.svg',
    iconSize: [20, 20],
  });
  deviationInIcon = L.icon({
    iconUrl: 'assets/deviation_in_icon.svg',
    iconSize: [20, 20],
  });
  pulseIcon = L.icon({
    iconUrl: 'assets/tampering-marker2.gif',
    iconSize: [26, 26],
    className: 'pulse-icon',
  });

  devPointsData: { marker: L.Marker; data: any }[] = [];
  markerIcon: L.DivIcon;
  markerUpdates: any;
  currentMarker: L.Marker | null | any = null;
  backtrackingPolyLine: any;
  backtrackingBorderPolyline: any;
  liveBorderPolyline: L.Polyline[] = [];
  livePolyline: L.Polyline[] = [];
  openPrintPrev: boolean;
  printRouteDetails: ITripsDetails;

  private deviationChunks: any[] = [];
  private devOutMarkers: L.Marker[] = [];
  private devInMarkers: L.Marker[] = [];
  private deviationPolys: L.Polyline[] = [];
  private deviationBorderPolys: L.Polyline[] = [];
  private realtimeVehiclesSub: Subscription;
  public dataSource: MatTableDataSource<any> = new MatTableDataSource();
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    public misc: MiscellaneousService,
    private markerService: MarkerService,
    private infowindowService: InfowindowService,
    private tripService: TripsService,
    public matSnackBar: MatSnackBar,
    private webss: WebsocketService,
    private _location: Location,
    private timezonePipe: TimezonePipe,
    private renderer: Renderer2
  ) {
    this._getRealtimeSimulation();

    this.isUserActive = trackUserPresence();
  }

  ngOnInit(): void {
    this.responsiveDesign();
    this.getRoute();
  }
  ngOnDestroy() {
    if (this.realtimeVehiclesSub) {
      if (this.webss.ws) {
        this.webss.close();
      }
      this.realtimeVehiclesSub.unsubscribe();
    }
  }

  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }
  ngAfterViewInit(): void {
    this.initializeCordinates();
  }
  gotoRoute() {
    this._location.back();
  }
  private initMap(): void {
    this.markerService.setMapLayer();
    this.leafletMap = L.map('map', {
      attributionControl: false,
      layers: [this.setMapType()],
      center: [9.08, 8.67],
      zoom: 14,
      zoomControl: false,
    });
    this.currentZoom = this.leafletMap.getZoom();
    this.markerService.setLayerGroup(this.leafletMap);
    this.leafletMap.setZoom();
    let baseMaps = {
      'Mapbox Layer': this.markerService.mapboxLayer,
      'Google Maps Layer': this.markerService.googleStreets,
      'Open Street Map Layer': this.markerService.osmLayer,
    };
    L.control
      .zoom({
        position: 'topright',
      })
      .addTo(this.leafletMap);
    L.control
      .layers(baseMaps, null, {
        position: 'topright',
        hideSingleBase: true,
      })
      .addTo(this.leafletMap);

    this.hasTileGeofence && this.renderPolylineData(this.pathCoordinates);

    this.leafletMap.on('baselayerchange', (eventLayer) => {
      localStorage.setItem('last_map_type', eventLayer.name);
    });
  }
  setMapType() {
    this.mapType = localStorage.getItem('last_map_type');
    if (this.mapType) {
      if (this.mapType.includes('Mapbox')) {
        return this.markerService.mapboxLayer;
      } else if (this.mapType.includes('Google')) {
        return this.markerService.googleStreets;
      } else if (this.mapType.includes('Open')) {
        return this.markerService.osmLayer;
      } else {
        return this.markerService.mapboxLayer;
      }
    } else {
      return this.markerService.mapboxLayer;
    }
  }
  renderPolylineData(data: any) {
    this.renderSourceDestMarkers(data);

    for (let i = 1; i < data.markersData.length - 1; i++) {
      const markerInfoData = {
        address: data?.markersData[i]?.address,
        name: data?.markersData[i]?.name,
        id: data.markersData[i]?.id,
        coordinates: data?.markersData[i]?.coordinates?.middlePoint,
      };
      L.marker([data.markersData[i].coordinates?.middlePoint.lat, data.markersData[i].coordinates?.middlePoint.lng], {
        icon: this.midIcon,
      })
        .bindPopup(this.infowindowService.tripInfoWindowContent(markerInfoData, markerInfoData.id))
        .addTo(this.markerService.layerGroup);
    }
    const tilescoordinates = data.tiles.map((coord) => [coord?.points?.lat, coord?.points?.lng]) as [number, number][];

    const borderPolyline = L.polyline(tilescoordinates, {
      color: '#00a4e7',
      weight: 5,
      opacity: 1,
    });

    const polyline = L.polyline(tilescoordinates, {
      color: '#87CEEB',
      weight: 3,
      opacity: 1,
    });

    this.markerService.layerGroup.addLayer(borderPolyline);
    this.markerService.layerGroup.addLayer(polyline);
    this.renderGeofenceShape(data);
    this.leafletMap.fitBounds(polyline.getBounds());
  }

  addSnap() {
    this.snapValue = !this.snapValue;
  }
  toggleMapFullScreen() {
    this.toggleMapFull = !this.toggleMapFull;
  }

  fetchTrip(id: string) {
    this.isFetching = true;
    this.tripService.fetchSingleTrip(id).subscribe({
      next: (res) => {
        this.isFetching = false;
        this.printRouteDetails = res.data;
        const newObject = { ...res.data };
        const newStopPointArray = [
          newObject.route.sourcePoint,
          ...newObject.route.stopPoint,
          newObject.route.destinationPoint,
        ];
        newObject.route = { ...newObject.route, stopPoint: newStopPointArray };
        this.itemDetails = newObject;
        if (typeof this.itemDetails !== 'undefined') {
          this.initializeWS();
          const payload = {
            direction: 'all',
          };
          this.getTripsEvents(this._id, payload);

          if (typeof this.itemDetails.route.tileGeofence === 'object') {
            const transformCoordinates = this.itemDetails.route.tileGeofence.coordinate.map((point) => ({
              points: {
                lat: point[0],
                lng: point[1],
              },
            }));

            const pathCoord = {
              tiles: transformCoordinates,
              markersData: this.itemDetails.route.stopPoint,
            };
            this.pathCoordinates = pathCoord;
            if (!this.leafletMap && this.itemDetails) {
              this.initMap();
            }
          } else {
            this.hasTileGeofence = false;
            this.matSnackBar.open('No Tile Found!', 'OK', {
              duration: 1500,
              verticalPosition: 'top',
            });
          }
        }
      },
    });
  }
  getRoute() {
    this.route.queryParams.subscribe((params) => {
      if (!params.id || params.id === '') {
        this.router.navigate(['/routes/overview']);
        return;
      }

      this._id = params.id;
      this.fetchTrip(this._id);
    });
  }
  getTripType(ev: string) {
    this.tripType = ev;
    this.dataCoord = [];
    if (this.tripType == 'fro trip start') {
      if (!this.webss.ws && this.checkLiveTracking()) {
        this.initializeWS();
      }
    }
  }
  getTripsEvents = (id: any, payload?: any) => {
    this.tripService.fetchTripsEvents(id, { ...payload }).subscribe({
      next: (res) => {
        this.handleTripsEventsResponse(res);

        this.tripEventItems = res.data;
        if (this.tripEventItems?.length) {
          const events = {
            destination: this.tripEventItems.find((item: any) => item.name === 'arrived at destination point'),
            tripStart: this.tripEventItems.find((item: any) => item.name === 'trip start'),
            tripEnd: this.tripEventItems.find((item: any) => item.name === 'trip end'),
            froTripStart: this.tripEventItems.find((item: any) => item.name === 'fro trip start'),
          };
          let startTime: Date, stopTime: Date;

          if (this.tripType === 'trip start') {
            startTime = new Date(events.tripStart.eventTime);
            stopTime = events.destination?.eventTime
              ? new Date(events.destination.eventTime)
              : new Date(events.tripEnd?.eventTime ?? new Date());
          } else {
            startTime = new Date(events.froTripStart.eventTime);
            stopTime = new Date(events.tripEnd?.eventTime ?? new Date());
          }

          this.timeTravelled = this.distanceTraveledDiff(startTime, stopTime);
        }
      },
    });
  };

  handleTripsEventsResponse = (res: any) => {
    let result = filterAndSplitArray(res.data, 'name', 'fro trip start');
    if (this.tripType == 'trip start') {
      this.dataSource.data = result.preceding;
      this.filteredEvents = extractDeviationPairs(result.preceding);
    } else {
      this.dataSource.data = result.subsequent;
      this.filteredEvents = extractDeviationPairs(result.subsequent);
    }

    if (this.itemDetails.status !== 'pending') {
      if (res.data.length) {
        const prioritizedEventsStartTrip = ['arrived at source point', 'trip start', 'fro trip start'];

        this.processPrioritizedTripEvents(res.data, prioritizedEventsStartTrip);
      }
    }
  };
  processPrioritizedTripEvents = (data: any[], priortizeStart: any) => {
    const tripEvent = findEvent(data, priortizeStart);

    if (!tripEvent) return;

    const result = filterAndSplitArray(data, 'name', 'fro trip start');
    const { fromDate, toDate } = this.calculateDateRange(result);

    this.getBTData(tripEvent.deviceId, fromDate, toDate);
  };

  calculateDateRange = (result: any) => {
    let fromDate: any;
    let toDate: any;

    const getEventTime = (event) => (event ? event.eventTime : getCurrentDatetime());

    if (this.tripType === 'trip start') {
      const trackFroTrip = result.subsequent.find((item: any) => item.name === 'fro trip start');
      const trackTripStart = result.preceding.find(
        (item: any) => item.name === 'arrived at source point' || item.name === 'trip start'
      );
      const trackArrived = result.preceding.find((item: any) => item.name === 'trip end');

      fromDate = trackTripStart?.eventTime;
      toDate =
        trackFroTrip?.eventTime ||
        (this.itemDetails.status !== 'ended' ? getCurrentDatetime() : trackArrived?.eventTime);
    } else {
      const trackFroTrip = result.subsequent.find((item: any) => item.name === 'fro trip start');
      const trackEndTrip = result.subsequent.find((item: any) => item.name === 'trip end');

      fromDate = trackFroTrip?.eventTime;
      toDate = getEventTime(trackEndTrip);
    }

    return { fromDate, toDate };
  };

  renderSourceDestMarkers(data: any) {
    const startLatLng: any = [data?.tiles[0]?.points?.lat, data?.tiles[0]?.points?.lng];
    const endLatLng: any = [
      data?.tiles[data?.tiles.length - 1]?.points?.lat,
      data?.tiles[data?.tiles.length - 1]?.points?.lng,
    ];

    const startMarkerData = {
      address: data?.markersData[0]?.address,
      name: data?.markersData[0]?.name,
      id: data.markersData[0]?.id,
      coordinates: data?.markersData[0]?.coordinates?.middlePoint,
    };

    const endMarkerData = {
      address: data?.markersData[data?.markersData.length - 1]?.address,
      name: data?.markersData[data?.markersData.length - 1]?.name,
      id: data.markersData[data?.markersData.length - 1]?.id,
      coordinates: data?.markersData[data?.markersData.length - 1]?.coordinates?.middlePoint,
    };

    L.marker(startLatLng, { icon: this.startIcon })
      .bindPopup(this.infowindowService.tripInfoWindowContent(startMarkerData, startMarkerData.id))
      .addTo(this.leafletMap);

    L.marker(endLatLng, { icon: this.endIcon })
      .bindPopup(this.infowindowService.tripInfoWindowContent(endMarkerData, endMarkerData.id))
      .addTo(this.leafletMap);
  }

  getBTData = (value, from, to) => {
    let endTime = new Date(moment(to).format('YYYY-MM-DDTHH:mm:ss'));
    let startTime = new Date(moment(from).format('YYYY-MM-DDTHH:mm:ss'));
    endTime.setSeconds(59);
    let __obj = {
      deviceId: value,
      page: 1,
      limit: 20,
      fromDate: startTime.toISOString(),
      toDate: endTime.toISOString(),
      offset: '+01:00',
    };

    this.tripService
      .backTracking(__obj)
      .pipe(
        catchError((res): ObservableInput<any> => {
          return throwError(res);
        })
      )
      .subscribe(async (temp) => {
        this.backtrackingData = temp.reportData;
        this.renderBcktrackPolyline(temp.reportData);
        this.renderDeviationPolyline(this.backtrackingData);

        if (this.itemDetails && this.itemDetails.status === 'in_progress') {
          if (this.tripEventItems) {
            this.removeCurrentMarker();

            if (this.checkLiveTracking()) {
              this.addLiveTripMarker(temp.reportData[temp.reportData.length - 1]);
              this.renderLiveVehiclePolyline(temp.reportData[temp.reportData.length - 1]);
            }
          }
        }
      });
  };

  renderBcktrackPolyline = (data) => {
    if (this.backtrackingPolyLine) {
      this.markerService.layerGroup.removeLayer(this.backtrackingBorderPolyline);
      this.markerService.layerGroup.removeLayer(this.backtrackingPolyLine);
    }
    if (data.length) {
      const coordinates = data.map((coord) => [coord?.latitude, coord?.longitude]) as [number, number][];
      this.backtrackingBorderPolyline = L.polyline(coordinates, {
        color: '#1226f5',
        weight: 5,
        opacity: 1,
      });

      this.backtrackingPolyLine = L.polyline(coordinates, {
        color: '#3469ef',
        weight: 3,
        opacity: 1,
      });
      this.markerService.layerGroup.addLayer(this.backtrackingBorderPolyline);
      this.markerService.layerGroup.addLayer(this.backtrackingPolyLine);
    }
  };

  renderGeofenceShape(data): void {
    if (this.itemDetails) {
      if (this.itemDetails.route.destinationPoint.coordinates.type == 'polygon') {
        this.drawPolygon(data.markersData[data.markersData.length - 1].coordinates?.others);
      } else {
        this.drawCircle(
          data.markersData[data.markersData.length - 1].coordinates?.middlePoint,
          data.markersData[data.markersData.length - 1].coordinates?.radius
        );
      }
      if (this.itemDetails.route.sourcePoint.coordinates.type == 'polygon') {
        this.drawPolygon(data.markersData[0].coordinates?.others);
      } else {
        this.drawCircle(data.markersData[0].coordinates?.middlePoint, data.markersData[0].coordinates?.radius);
      }
    }
  }

  distanceTraveledDiff = (startTime: Date, stopTime: Date) => {
    if (this.itemDetails && this.itemDetails.status !== 'pending') {
      const targetDate1 = new Date(startTime.toISOString());
      const currentDate2 = new Date(stopTime.toISOString());

      // Calculate the difference in milliseconds
      const diffInMs = Math.abs(currentDate2.getTime() - targetDate1.getTime());
      const diffInSeconds = Math.floor(diffInMs / 1000);
      const diffInMinutes = Math.floor(diffInSeconds / 60);
      const diffInHours = Math.floor(diffInMinutes / 60);
      const diffInDays = Math.floor(diffInHours / 24);

      const remainingHours = diffInHours % 24;
      const remainingMinutes = diffInMinutes % 60;
      const remainingSeconds = diffInSeconds % 60;

      return {
        days: diffInDays,
        hours: remainingHours,
        minutes: remainingMinutes,
        seconds: remainingSeconds,
      };
    }
  };

  initializeWS() {
    if (this.itemDetails.status === 'in_progress') {
      setTimeout(() => {
        this.webss.connectTripsWs();
      }, 3000);
    }
  }

  initializeCordinates() {
    this.renderer.listen('document', 'click', (event) => {
      if (event.target && event.target.classList.contains('_copyIcon')) {
        event.preventDefault();
        const cordinatesArray = event.target
          .closest('.popup-container')
          .querySelector('.cordinates')
          .textContent.split();
        let str = cordinatesArray[0];
        let numStr = str.replace(/[^0-9.,-]/g, '');
        let nums = numStr.split(',');
        let numbers = nums.map(parseFloat);
        let latitude = numbers[0];
        let longitude = numbers[1];
        this.markerService.copyCoord(latitude, longitude);
      }
    });
  }

  _getRealtimeSimulation() {
    this.realtimeVehiclesSub = this.webss.tripsocket.pipe().subscribe((res: any) => {
      if (res !== undefined) {
        this._updateVehicle(res);
      }
    });
  }

  renderDeviationPolyline(bckData: any) {
    if (this.filteredEvents) {
      this.clearPreviousDeviationData();

      this.deviationChunks = extractChunks(this.filteredEvents, bckData);

      if (this.deviationChunks?.length) {
        this.deviationChunks.forEach((chunk) => {
          const tOutInfo = this.getEventInfo(chunk.deviationOut);
          const tInInfo = this.getEventInfo(chunk.deviationIn);

          if (chunk.deviationIn) {
            const devInMarker = this.createMarker(chunk.deviationIn.coordinate, this.deviationInIcon, tInInfo);
            this.devInMarkers.push(devInMarker);
          }

          const devOutMarker = this.createMarker(chunk.deviationOut.coordinate, this.deviationOutIcon, tOutInfo);
          this.devOutMarkers.push(devOutMarker);

          const deviationCoordinates = this.getCoordinates(chunk.data);
          this.createAndAddPolyline(deviationCoordinates, '#b88784', 5, this.deviationBorderPolys);
          this.createAndAddPolyline(deviationCoordinates, '#ff938c', 3, this.deviationPolys);
        });
      }
    }
  }

  _updateVehicle(updatedData) {
    let vehicles = localStorage.getItem('mov_vehicleDetails')
      ? JSON.parse(localStorage.getItem('mov_vehicleDetails'))
      : [];

    if (updatedData.positions) {
      this.updateVehiclePosition(updatedData, vehicles);
    }
    if (updatedData.events) {
      this.updateVehiclePositionEvent(updatedData, vehicles);
    }
  }

  removeCurrentMarker = () => {
    if (this.currentMarker) {
      this.markerService.layerGroup.removeLayer(this.currentMarker);
    }
    this.removeLayers(this.liveBorderPolyline);
    this.removeLayers(this.livePolyline);
    this.liveBorderPolyline = [];
    this.livePolyline = [];
  };

  addLiveTripMarker(updatedItem) {
    this.markerIcon = this.pulseIcon;
    this.currentMarker = L.marker([updatedItem.latitude, updatedItem.longitude], {
      icon: this.markerIcon,
    })
      .bindPopup(this.infowindowService.liveTripInfoWindowContent(updatedItem, updatedItem.id))
      .addTo(this.markerService.layerGroup);
  }

  fetchTripsEventsBasedOnType() {
    if (this.itemDetails.type === 'two-way') {
      const payload = { direction: 'all' };
      this.getTripsEvents(this._id, payload);
    } else {
      this.getTripsEvents(this._id);
    }
  }

  checkLiveTracking = () => {
    const { preceding, subsequent } = filterAndSplitArray(this.tripEventItems, 'name', 'fro trip start');

    const froTripStartExists = subsequent.some((item) => item.name === 'fro trip start');
    const hasPreTripEnded = preceding.some((item) => item.name === 'trip end');
    const hasTripEnded = subsequent.some((item) => item.name === 'trip end');

    if (this.itemDetails.type === 'two-way') {
      if (this.tripType === 'trip start') {
        return !froTripStartExists;
      } else {
        return !hasTripEnded;
      }
    } else {
      return !hasPreTripEnded;
    }
  };

  renderLiveVehiclePolyline = (data) => {
    this.dataCoord.push(data);
    if (this.dataCoord.length) {
      const coordinates = this.dataCoord.map((coord) => {
        if (coord) {
          return [coord.latitude, coord.longitude];
        }
      }) as [number, number][];
      if (coordinates) {
        const liveBorderPolyline = L.polyline(coordinates, {
          color: '#609c60',
          weight: 5,
          opacity: 1,
        });

        this.liveBorderPolyline.push(liveBorderPolyline);
        const polyline = L.polyline(coordinates, {
          color: '#69f5af',
          weight: 3,
          opacity: 1,
        }).addTo(this.markerService.layerGroup);
        this.livePolyline.push(polyline);
      }

      // this.leafletMap.fitBounds(polyline.getBounds());
    }
  };

  triggerMarkerPoint = (dataPoint: any, index: number) => {
    if (this.leafletMap) {
      const markerData = this.devPointsData.find((md) => md.data.id === dataPoint._id);
      if (markerData) {
        this.leafletMap.panTo([markerData.data.coordinates.lat, markerData.data.coordinates.long], { duration: 0.5 });
        this.leafletMap.setView([markerData.data.coordinates.lat, markerData.data.coordinates.long], 20, {
          animate: true,
          duration: 0.5,
        });
        markerData.marker.openPopup();
      }
    }
  };

  private updateVehiclePositionEvent(updatedData: any, vehicles: any) {
    for (let i = 0; i < updatedData.events.length; i++) {
      let updatedItem = vehicles.find((item) => item?.device?.deviceId == updatedData.events[i].deviceId);
      updatedItem.device.fixTime = updatedData.events[i].eventTime;
      if (this.itemDetails && this.itemDetails.vehicle.deviceId === updatedItem?.device?.deviceId) {
        if (this.isUserActive) {
          const payload = {
            direction: 'all',
          };
          this.getTripsEvents(this._id, payload);
        }
      }
    }
  }

  private updateVehiclePosition(updatedData: any, vehicles: any) {
    for (let i = 0; i < updatedData.positions.length; i++) {
      let updatedItem = vehicles.find((item) => item?.device?.deviceId == updatedData.positions[i].deviceId);
      if (this.itemDetails && this.itemDetails.vehicle.deviceId === updatedItem?.device?.deviceId) {
        if (updatedItem) {
          updatedItem.device.latitude = updatedData?.positions[i]?.latitude;
          updatedItem.device.longitude = updatedData?.positions[i]?.longitude;
          updatedItem.device.speed = updatedData?.positions[i]?.speed;
          updatedItem.device.address = updatedData?.positions[i]?.address;
          updatedItem.device.course = updatedData?.positions[i]?.course;
          updatedItem.device.fixTime = updatedData?.positions[i]?.fixTime;
          updatedItem.device.attributes.ignition = updatedData?.positions[i]?.attributes?.ignition;
          updatedItem.device.attributes.alarm = updatedData?.positions[i]?.attributes?.alarm;
          this.removeCurrentMarker();
          if (this.checkLiveTracking()) {
            this.addLiveTripMarker(updatedItem.device);
            this.renderLiveVehiclePolyline(updatedItem.device);
          }
        }
      }
    }
  }

  private clearPreviousDeviationData() {
    this.removeLayers(this.devOutMarkers);
    this.removeLayers(this.devInMarkers);
    this.removeLayers(this.deviationPolys);
    this.removeLayers(this.deviationBorderPolys);

    this.devOutMarkers = [];
    this.devInMarkers = [];
    this.deviationPolys = [];
    this.deviationBorderPolys = [];
  }

  private removeLayers(layers: L.Layer[]) {
    layers.forEach((layer) => this.markerService.layerGroup.removeLayer(layer));
  }

  private getEventInfo(event: any) {
    return {
      address: event?.address,
      name: event?.name,
      id: event?._id,
      coordinates: event?.coordinate,
      time: event?.eventTime,
      course: event?.data?.position_course,
      speed: event?.data?.position_speed,
      ignition: event?.data?.position_attribute && JSON.parse(event?.data?.position_attributes)?.ignition,
    };
  }

  private createMarker(coordinate: any, icon: L.Icon, info: any) {
    const marker = L.marker([coordinate?.lat, coordinate?.long], { icon })
      .bindPopup(this.infowindowService.deviationInfoWindowContent(info, info.id))
      .addTo(this.markerService.layerGroup);
    this.devPointsData.push({ marker, data: info });
    return marker;
  }

  private getCoordinates(data: any[]) {
    return data.map((coord) => [coord?.latitude, coord?.longitude]) as [number, number][];
  }

  private createAndAddPolyline(
    coordinates: [number, number][],
    color: string,
    weight: number,
    storageArray: L.Polyline[]
  ) {
    const polyline = L.polyline(coordinates, { color, weight, opacity: 1 }).addTo(this.markerService.layerGroup);
    storageArray.push(polyline);
  }

  private drawPolygon(coordinates: L.LatLngLiteral[]): void {
    if (coordinates) {
      const polygon = L.polygon(coordinates, { color: '#369FFF' }).addTo(this.markerService.layerGroup);
      this.leafletMap.fitBounds(polygon.getBounds());
    }
  }
  private drawCircle(coordinates: L.LatLngLiteral, radius: number): void {
    if (coordinates && radius) {
      const circle = L.circle(coordinates, {
        fillColor: '#2190d4',
        fillOpacity: 0.2,
        color: '#2190d4',
        opacity: 0.5,
        weight: 1,
        radius: radius,
      }).addTo(this.markerService.layerGroup);
      this.leafletMap.fitBounds(circle.getBounds());
    }
  }
}
