import { Directive, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { GoogleMapsAPIWrapper } from '@agm/core';
import { MiscellaneousService } from 'src/app/miscellaneous.service';

import { TimezonePipe } from 'src/app/timezone.pipe';

// YOU CAN USE ANY OTHER INTERFACE FOR ORIGIN AND DESTINATION, BUT IT MUST CONTAIN LATLNG DATA
export interface ILatLng {
  latitude: number;
  longitude: number;
}

export interface DIRECTION_PROP {
  origin: any;
  destination: any;
  waypoints: any;
  waypointData: any;
  showDirection: boolean;
}

// THE WILL KEEP TYPESCRIPT FROM THROWING ERRORS W.R.T THE GOOGLE OBJECT
declare var google: any;

@Directive({
  selector: '[appDirectionsMap]',
})
export class DirectionsMapDirective implements OnInit, OnChanges {
  @Input() origin: ILatLng;
  @Input() waypoints: any = [];
  @Input() destination: ILatLng;
  @Input() showDirection: boolean;

  @Input() directionProp: DIRECTION_PROP;

  @Output() directionResponse = new EventEmitter();

  // WE'LL KEEP A SINGLE GOOGLE MAPS DIRECTIONS RENDERER INSTANCE SO WE GET TO REUSE IT.
  // USING A NEW RENDERER INSTANCE EVERY TIME WILL LEAVE THE PREVIOUS ONE STILL ACTIVE AND VISIBLE ON THE PAGE
  private directionsRenderer: any;

  originIcon: any = 'assets/flag_green.png';

  destinationIcon: any = 'assets/flag_red.png';

  wpIcon: any = 'assets/wp.png';

  completePath: any = [];

  map;
  // WE INJECT AGM'S GOOGLE MAPS API WRAPPER THAT HANDLES THE COMMUNICATION WITH THE GOOGLE MAPS JAVASCRIPT
  constructor(
    private misc: MiscellaneousService,
    private gmapsApi: GoogleMapsAPIWrapper,
    private timezone: TimezonePipe
  ) {
    // OBSERVER INITIATED
    this.misc.listen().subscribe((data) => {
      if (data.event === 'routeChange') {
        this.removeMarker();
      }
    });
  }

  ngOnInit() {
    // this.drawDirectionsRoute();
  }

  markerInfo: any = [];
  allMarkers: any = [];
  drawDirectionsRoute() {
    this.gmapsApi.getNativeMap().then((map) => {
      this.map = map;
      //console.log(map)
      if (!this.directionsRenderer) {
        // IF YOU ALREADY HAVE A MARKER AT THE COORDINATE LOCATION ON THE MAP, USE SUPPRESSMARKERS OPTION
        // SUPPRESSMARKERS PREVENTS GOOGLE MAPS FROM AUTOMATICALLY ADDING A MARKER FOR YOU
        this.directionsRenderer = new google.maps.DirectionsRenderer({
          suppressMarkers: true,
          suppressPolylines: false,
          suppressInfoWindow: true,
          markerOptions: {
            icon: 'assets/wp.png',
          },
          polylineOptions: {
            strokeColor: '#1976d2',
            strokeWeight: 5,
            strokeOpacity: 0.5,
          },
        });
      }

      const directionsRenderer = this.directionsRenderer;

      if (this.showDirection) {
        console.log('DirectionsRenderer', 'das');
        if (this.waypoints.length === 0) {
          directionsRenderer.setMap(null);
          this.waypts = [];
          this.markerInfo = [];
          this.removeMarker();
        } else {
          let wp = [...this.waypoints].reverse();
          this.markerInfo = [...this.misc.directionDetails].reverse();
          this.markerInfo.push(this.misc.directionDetails[0]);
          this.removeMarker();
          const directionsService = new google.maps.DirectionsService();
          directionsRenderer.setMap(map);
          directionsService.route(
            {
              origin: wp[0].location,
              destination: wp[wp.length - 1].location,
              waypoints: wp,
              optimizeWaypoints: true,
              travelMode: 'DRIVING',
            },
            (response, status) => {
              console.log('DirectionsRenderer', response, status);
              if (status === 'OK') {
                console.log('DirectionsRenderer', response);
                directionsRenderer.setDirections(response);
                this.defineRoutePath(response);
              } else {
                this.directionResponse.emit(status);
              }
            }
          );
        }
      } else {
        console.log('DirectionsRenderer', 'NO ROUTES');
      }
    });
  }

  removeMarker() {
    for (var i = 0; i < this.allMarkers.length; i++) {
      this.allMarkers[i].setMap(null);
    }
    this.allMarkers.length = 0;
  }

  addMarker(position, map, type) {
    // JUST ADDS SOURCE AND DESTINATION MARKER
    let m = new google.maps.Marker({
      icon: type === 'org' ? 'assets/origin.png' : 'assets/destination.png',
      position: position,
      map: map,
      zIndex: 99,
    });
    this.allMarkers.push(m);
    return this.allMarkers;
  }

  ngOnChanges(changes: any) {
    if (changes.showDirection && !changes.showDirection.currentValue) {
      if (this.directionsRenderer !== undefined) {
        this.directionsRenderer.setDirections({ routes: [] });
        return;
      }
    } else {
      // this.drawDirectionsRoute();
    }
  }

  startLocation: any;
  endLocation: any;
  waypts: any = [];
  defineRoutePath(response) {
    this.waypts = [];
    let bounds = new google.maps.LatLngBounds();
    let route = response.routes[0];
    this.startLocation = new Object();
    this.endLocation = new Object();
    let path = response.routes[0].overview_path;
    let legs = response.routes[0].legs;
    for (let i = 0; i < legs.length; i++) {
      if (i === 0) {
        this.startLocation.latlng = legs[i].start_location;
        this.startLocation.address = legs[i].start_address;
        this.startLocation.marker = this.createMarker(
          legs[i].start_location,
          'start',
          legs[i].start_address,
          'green',
          String.fromCharCode('A'.charCodeAt(0)),
          i
        );
      } else if (i > 0 && i < legs.length - 1) {
        this.waypts[i] = new Object();
        this.waypts[i].latlng = legs[i].start_location;
        this.waypts[i].address = legs[i].start_address;
        if (i > 1)
          this.waypts[i].marker = this.createMarker(
            legs[i].start_location,
            'waypoint' + i,
            legs[i].start_address,
            'yellow',
            String.fromCharCode('A'.charCodeAt(0) + i),
            i
          );
      } else {
        this.endLocation.latlng = legs[i].end_location;
        this.endLocation.address = legs[i].end_address;
        this.endLocation.marker = this.createMarker(
          this.endLocation.latlng,
          'end',
          this.endLocation.address,
          'red',
          String.fromCharCode('A'.charCodeAt(0) + this.waypts.length),
          i
        );
        // google.maps.event.trigger(this.endLocation.marker, 'click');
      }
      let steps = legs[i].steps;
      for (let j = 0; j < steps.length; j++) {
        var nextSegment = steps[j].path;
        for (let k = 0; k < nextSegment.length; k++) {
          bounds.extend(nextSegment[k]);
        }
      }
    }
  }

  iconShape = {
    coord: [
      9, 0, 6, 1, 4, 2, 2, 4, 0, 8, 0, 12, 1, 14, 2, 16, 5, 19, 7, 23, 8, 26, 9, 30, 9, 34, 11, 34, 11, 30, 12, 26, 13,
      24, 14, 21, 16, 18, 18, 16, 20, 12, 20, 8, 18, 4, 16, 2, 15, 1, 13, 0,
    ],
    type: 'poly',
  };

  infowindow: any;

  createMarker(latlng, title, html, color, label, index) {
    var contentString = `
            <p style="color: '#262626'; font-size: 16px; text-decoration: underline;"><b>${
              title === 'start' ? 'Origin' : title === 'end' ? 'Destination' : 'Details'
            }</b></p>
            <b>Time</b><br>
            <p>${this.timezone.transform(this.markerInfo[index].time)}</p>
            <b>Speed</b><br>
            <p>${this.misc.speedConverter(this.markerInfo[index].speed)}&nbsp;${
      this.misc.defaultSettings.distance == 'miles' ? 'mph' : 'kmph'
    }</p>
            <b>Address</b><br>
            <p>${html}</p>
        `;
    var marker = new google.maps.Marker({
      position: latlng,
      draggable: false,
      map: this.map,
      icon: title === 'start' ? this.originIcon : title === 'end' ? this.destinationIcon : this.wpIcon,
      shape: this.iconShape,
      zIndex: title === 'start' ? 9 : title === 'end' ? 9 : Math.round(latlng.lat() * -100000) << 5,
    });
    marker.myname = title;
    this.allMarkers.push(marker);
    google.maps.event.addListener(marker, 'click', function () {
      let info = new google.maps.InfoWindow({
        size: new google.maps.Size(150, 50),
      });
      info.setContent(contentString);
      info.open(this.map, marker);
    });

    return marker;
  }

  icons = new Array();

  getMarkerImage(iconColor) {
    if (typeof iconColor == 'undefined' || iconColor == null) {
      iconColor = 'red';
    }
    if (!this.icons[iconColor]) {
      this.icons[iconColor] = {
        url: 'http://maps.google.com/mapfiles/ms/micons/' + iconColor + '.png',
        // THIS MARKER IS 32 PIXELS WIDE BY 32 PIXELS TALL.
        size: new google.maps.Size(32, 32),
        // THE ORIGIN FOR THIS IMAGE IS 0,0.
        origin: new google.maps.Point(0, 0),
        // THE ANCHOR FOR THIS IMAGE IS AT 16,32.
        anchor: new google.maps.Point(16, 32),
        labelOrigin: new google.maps.Point(16, 10),
      };
    }
    return this.icons[iconColor];
  }
}
