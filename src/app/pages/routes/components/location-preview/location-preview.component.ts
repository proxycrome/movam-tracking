import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output } from '@angular/core';
import { MarkerService } from 'src/app/shared/marker.service';
import * as L from 'leaflet';
import 'leaflet-draw';
import 'leaflet-editable';
import { RoutesService } from 'src/app/routes-service';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { Observable, Subscription } from 'rxjs';
import { calculatePolygonArea, isEmpty, isPointInPolygon } from 'src/app/shared/_helperFuctions';
import { MatSnackBar } from '@angular/material/snack-bar';
@Component({
  selector: 'app-location-preview',
  templateUrl: './location-preview.component.html',
  styleUrls: ['./location-preview.component.scss'],
})
export class LocationPreviewComponent implements OnInit, OnChanges, OnDestroy {
  @Output() dismiss = new EventEmitter<any>();
  @Input() keyIdent: string;
  mobileDevice: boolean;
  menuType: any;
  leafletMap: any;
  mapType!: string;
  currentZoom: number;
  data: any;
  geopolyCoord: any[] = [];
  polyFeatureGroup: L.FeatureGroup;
  drawPolygonControl: L.Control;
  locationAddress: string = '';
  marker: L.Marker<any>;
  isPolygonDrawn: boolean = false;
  defaultCoord: any = [6.5244, 3.3792];
  geoCenterBSub: Subscription;
  isInPolygonInside: boolean = false;
  isAreaAccepted: boolean = false;
  minAreaThreshold = 10000;
  private reverseGeocodeEndpoint = 'https://maps.googleapis.com/maps/api/geocode/json?';
  constructor(
    private markerService: MarkerService,
    private routesService: RoutesService,
    public matSnackBar: MatSnackBar
  ) {
    this.geoCenterBSub = this.routesService.geoCenterBSubject.subscribe({
      next: (res: any) => {
        if (res && !isEmpty(res)) {
          this.defaultCoord = res.geo;
          this.locationAddress = res.addr;
          this.renderMarkerPointer(this.defaultCoord);
        }
      },
    });
  }

  ngOnInit(): void {}

  ngAfterViewInit(): void {
    this.initMap();
    this.renderPolyGonDrawControl();
    this.addPolygon();
  }
  ngOnChanges(): void {}
  private initMap(): void {
    this.markerService.setMapLayer();
    this.leafletMap = L.map('map', {
      attributionControl: false,
      layers: [this.setMapType()],
      center: [9.08, 8.67],
      zoom: 18,
      // maxZoom: 30,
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

    this.renderMarkerPointer(this.defaultCoord);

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

  renderMarkerPointer(locationCoord: any) {
    const pinIcon = L.icon({
      iconUrl: 'assets/pin-icon-green.svg',
      iconSize: [25, 41],
    });

    if (this.marker) {
      // Update marker position and draggable property
      this.marker.setLatLng([locationCoord[0], locationCoord[1]]);
      if (this.isPolygonDrawn) {
        this.marker.dragging.disable();
      } else {
        this.marker.dragging.enable();
      }
    } else {
      // Create marker if it doesn't exist
      this.marker = L.marker([locationCoord[0], locationCoord[1]], {
        icon: pinIcon,
        draggable: !this.isPolygonDrawn,
      }).addTo(this.leafletMap);

      this.marker.on('dragend', () => {
        const markerLatLng = this.marker.getLatLng();

        this.reverseGeocode(markerLatLng.lat, markerLatLng.lng).subscribe((locationDetails: any) => {
          if (locationDetails.results.length) {
            const { formatted_address } = locationDetails.results[0];
            const address = formatted_address;
            this.defaultCoord = [markerLatLng.lat, markerLatLng.lng];
            this.locationAddress = address;
          }
        });
      });
    }

    this.leafletMap.panTo(locationCoord);
  }

  renderPolyGonDrawControl() {
    this.polyFeatureGroup = L.featureGroup();
    this.drawPolygonControl = new (L.Control as any).Draw({
      position: 'topright',
      draw: {
        polygon: true,
        circle: false,
        circlemarker: false,
        marker: false,
        polyline: false,
        rectangle: false,
      },
      edit: {
        featureGroup: this.polyFeatureGroup,
      },
    });
    this.leafletMap.addControl(this.drawPolygonControl);
    this.leafletMap.addLayer(this.polyFeatureGroup);
  }
  updateMarkerDragging() {
    if (this.marker) {
      if (this.isPolygonDrawn) {
        this.marker.dragging.disable();
      } else {
        this.marker.dragging.enable();
      }
    }
  }
  addPolygon() {
    this.leafletMap.off('draw:created');
    this.leafletMap.on('draw:created', (event: any) => {
      const layer = event.layer;
      const latLngs = layer.getLatLngs();
      this.polyFeatureGroup.addLayer(event.layer);
      let coords: any = [];
      for (let i = 0; i < latLngs.length; i++) {
        const segment = latLngs[i];
        for (let j = 0; j < segment.length; j++) {
          const latLng = segment[j];
          coords.push({
            lat: latLng.lat,
            lng: latLng.lng,
          });
          this.geopolyCoord = coords;
        }
      }

      const points = {
        lat: this.defaultCoord[0],
        lng: this.defaultCoord[1],
      };

      const area = calculatePolygonArea(this.geopolyCoord);

      this.updateAreaInfo(area);
      this.isInPolygonInside = isPointInPolygon(points, this.geopolyCoord);
      this.showMessage();
      this.isPolygonDrawn = true;
      this.updateMarkerDragging.call(this);
    });
    this.leafletMap.off('draw:edited');
    this.leafletMap.on('draw:edited', (event: any) => {
      const layers = event.layers;
      const coords: any = [];
      layers.eachLayer((layer) => {
        // Do something with the edited layer, e.g. get its new coordinates
        var editCords = layer.getLatLngs();
        for (let i = 0; i < editCords.length; i++) {
          const segment = editCords[i];
          for (let j = 0; j < segment.length; j++) {
            const latLng = segment[j];
            coords.push({
              lat: latLng.lat,
              lng: latLng.lng,
            });
            this.geopolyCoord = coords;
          }
        }
        const points = {
          lat: this.defaultCoord[0],
          lng: this.defaultCoord[1],
        };
        const area = calculatePolygonArea(this.geopolyCoord);

        this.updateAreaInfo(area);
        this.isInPolygonInside = isPointInPolygon(points, this.geopolyCoord);
        this.showMessage();
      });
      this.isPolygonDrawn = true;
      this.updateMarkerDragging.call(this);
    });
    this.leafletMap.off('draw:deleted');
    this.leafletMap.on('draw:deleted', (event) => {
      if (event) {
        this.isPolygonDrawn = false;
        this.updateMarkerDragging.call(this);
        this.routesService.locationPanelGeoDataBSub.next(['deleted', 'polygon']);
        this.isInPolygonInside = false;
      }
    });
  }

  getValue(val: any) {
    if (val) {
      this.dismiss.emit([false, val]);
    } else {
      this.dismiss.emit(false);
    }
  }
  reverseGeocode(lat: number, lng: number): Observable<any> {
    const url = `${this.reverseGeocodeEndpoint}key=${environment.GoogleMapKey}&latlng=${lat},${lng}`;

    return this.routesService.getPlacesAddress(url);
  }
  showMessage() {
    if (!this.isInPolygonInside) {
      this.matSnackBar.open('Draw polygon around marker point ', 'OK', {
        duration: 2000,
        verticalPosition: 'top',
        panelClass: ['warning'],
      });
    }
  }
  updateAreaInfo(area: number) {
    if (area > this.minAreaThreshold) {
      this.isAreaAccepted = true;
    } else {
      this.isAreaAccepted = false;

      this.matSnackBar.open(`The area of the geofence is ${area.toFixed(2)}m², which is too small.`, 'OK', {
        duration: 2500,
        verticalPosition: 'top',
        panelClass: ['warning'],
      });
      setTimeout(() => {
        this.matSnackBar.open(`Your geofence area should be at least ${this.minAreaThreshold}m².`, 'OK', {
          duration: 3000,
          verticalPosition: 'top',
          panelClass: ['info'],
        });
      }, 3000);
    }
  }

  ngOnDestroy() {
    if (this.geoCenterBSub) {
      this.geoCenterBSub.unsubscribe();
      this.routesService.geoCenterBSubject.next(null);
    }
  }
}
