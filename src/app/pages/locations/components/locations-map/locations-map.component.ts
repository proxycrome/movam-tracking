import { Component, OnInit } from '@angular/core';
import { MarkerService } from 'src/app/shared/marker.service';
import * as L from 'leaflet';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { RoutesService } from 'src/app/routes-service';
import { ILocationList } from 'src/app/shared/model';

@Component({
  selector: 'app-locations-map',
  templateUrl: './locations-map.component.html',
  styleUrls: ['./locations-map.component.scss'],
})
export class LocationsMapComponent implements OnInit {
  mobileDevice: boolean;
  menuType: any;
  public notifyCount: any;
  leafletMap: any;
  currentZoom: number;
  mapType!: string;
  _id: string;
  isFetching: boolean = false;
  locationDataList: any[] = [];
  locationDetails: any;
  itemDetails: any;

  constructor(
    public markerService: MarkerService,
    public misc: MiscellaneousService,
    private location: Location,
    private route: ActivatedRoute,
    private routesService: RoutesService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.responsiveDesign();
    this.getLocation();
  }

  private initMap(): void {
    this.markerService.setMapLayer();
    this.leafletMap = L.map('leafletmap', {
      attributionControl: false,
      layers: [this.setMapType()],
      center: [9.08, 8.67], // set the center of the map
      zoom: 8,
      zoomControl: false,
      // maxZoom: 30,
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
      .layers(baseMaps, null, {
        position: 'topright',
        hideSingleBase: true,
      })
      .addTo(this.leafletMap);

    L.control
      .zoom({
        position: 'topright',
      })
      .addTo(this.leafletMap);

    this.renderPopupData(this.itemDetails);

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
        return this.markerService.googleStreets;
      }
    } else {
      return this.markerService.googleStreets;
    }
  }

  renderPopupData(data: any) {
    const midPointIcon = L.icon({
      iconUrl: 'assets/pin-icon-green.svg',
      iconSize: [25, 41],
    });

    L.marker([data?.coordinates?.middlePoint.lat, data?.coordinates?.middlePoint.lng], { icon: midPointIcon })
      .bindPopup(this.infoWindowContent(data?.address, data?._id))
      .addTo(this.leafletMap);
  }

  infoWindowContent(data: any, index?: number): string {
    const popupContent = `
    <div class="popup-container" data-popup-id="${index}">
    <p>Address: ${data}</p>
    <hr/>
    `;
    return popupContent;
  }

  getLocation() {
    this.route.queryParams.subscribe((params) => {
      if (!params.id || params.id === '') {
        this.router.navigate(['/locations/overview']);
        return;
      }

      this._id = params.id;
      this.fetchLocation(this._id);
    });
  }

  fetchLocation(id: string) {
    this.isFetching = true;
    this.routesService.fetchSingleLocation(id).subscribe({
      next: (res) => {
        this.isFetching = false;
        this.itemDetails = res.data;
        if (!this.leafletMap && this.itemDetails) {
          this.initMap();
          this.renderGeofenceShape();
        }
      },
    });
  }

  private drawPolygon(coordinates: L.LatLngLiteral[]): void {
    if (coordinates) {
      const polygon = L.polygon(coordinates, { color: '#369FFF' });
      polygon?.addTo(this.leafletMap);
      this.leafletMap.fitBounds(polygon.getBounds());
    }
  }

  renderGeofenceShape(): void {
    if (this.itemDetails) {
      if (this.itemDetails.coordinates.type == 'polygon') {
        this.drawPolygon(this.itemDetails?.coordinates?.others);
      } else {
        this.drawCircle(this.itemDetails?.coordinates?.middlePoint, this.itemDetails?.coordinates?.radius);
      }
    }
  }

  private drawCircle(coordinates: L.LatLngLiteral, radius: number): void {
    const circle = L.circle(coordinates, {
      fillColor: '#2190d4',
      fillOpacity: 0.2,
      color: '#2190d4',
      opacity: 0.5,
      weight: 1,
      radius: radius,
    });
    circle?.addTo(this.leafletMap);
    this.leafletMap.fitBounds(circle.getBounds());
  }

  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }

  gotoRoute() {
    this.location.back();
  }
}
