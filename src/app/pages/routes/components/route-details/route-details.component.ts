import { AfterViewInit, Component, OnInit, ViewChild } from '@angular/core';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { MarkerService } from 'src/app/shared/marker.service';
import * as L from 'leaflet';
import { Location } from '@angular/common';
import { DetailsPanelComponent } from '../details-panel/details-panel.component';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, filter } from 'rxjs/operators';
import { RoutesService } from 'src/app/routes-service';
import { ObservableInput, throwError } from 'rxjs';
import { IRoutesDetails } from 'src/app/shared/model';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-route-details',
  templateUrl: './route-details.component.html',
  styleUrls: ['./route-details.component.scss'],
})
export class RouteDetailsComponent implements OnInit, AfterViewInit {
  @ViewChild('detailsPanel') detailsPanel: DetailsPanelComponent;
  mobileDevice: boolean;
  menuType: any;
  leafletMap: any;
  mapType!: string;
  currentZoom: number;
  _id: string;
  routeList: any[] = [];
  itemDetails: IRoutesDetails;
  isFetching: boolean = false;
  pathCoordinates: any;
  hasTileGeofence: boolean = true;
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
  });
  constructor(
    public misc: MiscellaneousService,
    private route: ActivatedRoute,
    private router: Router,
    public matSnackBar: MatSnackBar,
    private routesService: RoutesService,
    private markerService: MarkerService,
    private _location: Location
  ) {}

  ngOnInit(): void {
    this.responsiveDesign();
    this.getRoutes();
  }

  responsiveDesign() {
    if (window.innerWidth <= 640) {
      this.mobileDevice = true;
    } else {
      this.mobileDevice = false;
    }
  }
  ngAfterViewInit(): void {}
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
  toggleDetailsPanel() {
    this.detailsPanel.toggleDrawer();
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
        .bindPopup(this.infoWindowContent(markerInfoData, markerInfoData.id))
        .addTo(this.leafletMap);
    }

    const polyline = L.polyline(
      data.tiles.map((coord) => [coord?.points?.lat, coord?.points?.lng]) as [number, number][],
      {
        color: '#339a67',
      }
    ).addTo(this.leafletMap);
    this.renderGeofenceShape(data);
    this.leafletMap.fitBounds(polyline.getBounds());
  }

  infoWindowContent(data: any, index?: number): string {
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
      coordinates: data?.tiles[0]?.points,
    };

    const endMarkerData = {
      address: data?.markersData[data?.markersData.length - 1]?.address,
      name: data?.markersData[data?.markersData.length - 1]?.name,
      id: data.markersData[data?.markersData.length - 1]?.id,
      coordinates: data?.tiles[data?.tiles.length - 1].points,
    };

    L.marker(startLatLng, { icon: this.startIcon })
      .bindPopup(this.infoWindowContent(startMarkerData, startMarkerData.id))
      .addTo(this.leafletMap);

    L.marker(endLatLng, { icon: this.endIcon })
      .bindPopup(this.infoWindowContent(endMarkerData, endMarkerData.id))
      .addTo(this.leafletMap);
  }
  fetchRoute(id: string) {
    this.isFetching = true;
    this.routesService.fetchSingleRoute(id).subscribe({
      next: (res) => {
        this.isFetching = false;
        this.itemDetails = res.data;

        if (typeof this.itemDetails !== 'undefined') {
          this.itemDetails?.stopPoint.unshift(this.itemDetails?.sourcePoint);
          this.itemDetails?.stopPoint.push(this.itemDetails?.destinationPoint);
          if (typeof this.itemDetails.tileGeofence === 'object') {
            const transformCoordinates = this.itemDetails.tileGeofence.coordinate.map((point) => ({
              points: {
                lat: point[0],
                lng: point[1],
              },
            }));

            const pathCoord = {
              tiles: transformCoordinates,
              markersData: this.itemDetails.stopPoint,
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
  getRoutes() {
    this.route.queryParams.subscribe((params) => {
      if (!params.id || params.id === '') {
        this.router.navigate(['/routes/overview']);
        return;
      }

      this._id = params.id;
      this.fetchRoute(this._id);
    });
  }
  renderGeofenceShape(data): void {
    if (this.itemDetails) {
      if (this.itemDetails.destinationPoint.coordinates.type == 'polygon') {
        this.drawPolygon(data.markersData[data.markersData.length - 1].coordinates?.others);
      } else {
        this.drawCircle(
          data.markersData[0].coordinates?.middlePoint,
          this.itemDetails.destinationPoint.coordinates.radius
        );
      }
      if (this.itemDetails.sourcePoint.coordinates.type == 'polygon') {
        this.drawPolygon(data.markersData[0].coordinates?.others);
      } else {
        this.drawCircle(
          data.markersData[data.markersData.length - 1].coordinates?.middlePoint,
          this.itemDetails.destinationPoint.coordinates.radius
        );
      }
    }
  }
  private drawPolygon(coordinates: L.LatLngLiteral[]): void {
    if (coordinates) {
      const polygon = L.polygon(coordinates, { color: '#369FFF' });
      polygon?.addTo(this.leafletMap);
      this.leafletMap.fitBounds(polygon.getBounds());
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
}
