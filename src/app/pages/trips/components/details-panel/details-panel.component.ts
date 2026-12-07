import { Component, Input, OnChanges, OnInit, Output, SimpleChanges, EventEmitter } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';
import { ObservableInput, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MiscellaneousService } from 'src/app/miscellaneous.service';
import { filterAndSplitArray, getCurrentDatetime } from 'src/app/shared/_helperFuctions';
import { WebsocketService } from 'src/app/shared/websocket.service';
import { TripsService } from 'src/app/trips.service';

@Component({
  selector: 'app-details-panel',
  templateUrl: './details-panel.component.html',
  styleUrls: ['./details-panel.component.scss'],
})
export class DetailsPanelComponent implements OnInit, OnChanges {
  @Input() data!: any;
  @Input() tripsEvents: any;
  @Input() bckData: any;
  @Input() timeTrav: any;
  @Input() snapValue: boolean;
  @Input() callBdt: (val: any, from: string, to: string) => void;
  @Input() toggleSnap: () => void;
  @Input() callTripsEvent: (id: string, payload: any) => void;
  @Output() eventsSource = new EventEmitter();
  @Output() openpreview = new EventEmitter<boolean>();
  @Output() tt = new EventEmitter<boolean>();
  @Output() tripType = new EventEmitter();
  isFlatButton: boolean = true;
  tripEv: any;
  showFroBtn: boolean = false;
  etaData: any;
  totalDistanceCovered: number;
  _id: string;
  constructor(
    private tripService: TripsService,
    private route: ActivatedRoute,
    public misc: MiscellaneousService,
    public matSnackBar: MatSnackBar,
    private webss: WebsocketService
  ) {
    this.getRoute();
  }

  ngOnInit(): void {}
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['tripsEvents']) {
      let data = changes['tripsEvents'].currentValue;
      if (data) {
        let result = filterAndSplitArray(data, 'name', 'fro trip start');
        this.showFroBtn = result.subsequent.length ? true : false;
        this.tripEv = data.find((item: any) => item.name === 'trip start' || item.name === 'fro trip start');
      }
    }
    if (changes['bckData']) {
      if (this.bckData && this.bckData.length) {
        this.etaData = null;
        let bckCoords = this.bckData[this.bckData.length - 1];
        this.totalDistanceCovered = this.sumAccDist(this.bckData);
        let trackToTrip = this.tripsEvents.find((item: any) => item.name === 'arrived at destination point');
        let trackFroTrip = this.tripsEvents.find((item: any) => item.name === 'trip end');

        if (this.data.type === 'two-way') {
          if (!trackToTrip && this.isFlatButton) {
            this.getEta(bckCoords, this.getTripsMiddleCoords());
          }
          if (!trackFroTrip && !this.isFlatButton) {
            this.getEta(bckCoords, this.getTripsMiddleCoords());
          }
        } else {
          if (!trackToTrip) {
            this.getEta(bckCoords, this.getTripsMiddleCoords());
          }
        }
      }
    }
  }

  convertString(input) {
    if (input === 'in_progress') {
      return 'In Progress'.toUpperCase();
    } else {
      return input.toUpperCase();
    }
  }

  toggleButtonType() {
    this.isFlatButton = !this.isFlatButton;
    if (this.isFlatButton) {
      this.tripType.emit('trip start');
      let payload = {
        direction: 'all',
      };
      this.callTripsEvent(this._id, payload);
    } else {
      this.tripType.emit('fro trip start');
      let payload = {
        direction: 'all',
      };
      this.callTripsEvent(this._id, payload);
    }
  }

  getEta(bckCoord: any, dataCoord: any) {
    let __obj = {
      coordinates: [
        {
          lat: bckCoord?.latitude,
          lng: bckCoord?.longitude,
        },
        dataCoord,
      ],
    };

    this.tripService
      .eta(__obj)
      .pipe(
        catchError((res): ObservableInput<any> => {
          if (res.statusCode == 400) {
            this.matSnackBar.open(res.data, 'Dismiss', {
              duration: 1500,
            });
          }
          return throwError(res);
        })
      )
      .subscribe(async (temp) => {
        this.etaData = temp;
      });
  }
  getRoute() {
    this.route.queryParams.subscribe((params) => {
      this._id = params.id;
    });
  }

  sumAccDist(arr: any) {
    return arr.reduce((total, obj) => {
      return total + (obj.acc_total_distance || 0);
    }, 0);
  }
  getTripsMiddleCoords = () => {
    let coords: any;
    if (this.data) {
      if (this.data.type == 'two-way') {
        !this.isFlatButton
          ? (coords = this.data?.route?.sourcePoint?.coordinates.middlePoint)
          : (coords = this.data?.route?.destinationPoint?.coordinates.middlePoint);
      } else {
        coords = this.data?.route?.destinationPoint?.coordinates.middlePoint;
      }
      return coords;
    }
  };
}
