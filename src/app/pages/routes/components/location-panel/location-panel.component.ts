import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RoutesService } from 'src/app/routes-service';

@Component({
  selector: 'app-location-panel',
  templateUrl: './location-panel.component.html',
  styleUrls: ['./location-panel.component.scss'],
})
export class LocationPanelComponent implements OnInit {
  @Input() selectedPolyCoords: any = [];
  @Input() address: string = '';
  @Input() name: string = '';
  @Input() centerPoint: number[];
  @Input() keyIdentifier: string;
  @Input() isPolygonOnPoint: boolean;
  @Input() isAreaAccepted: boolean;
  @Output() save = new EventEmitter<any>();

  isBusy: boolean = false;
  locationPanelDetails: any;
  placevalue: string = '';

  constructor(private routesService: RoutesService, public matSnackBar: MatSnackBar) {
    this.routesService.locationPanelGeoDataBSub.subscribe((status) => {
      if (status && status[0] == 'deleted' && status[1] == 'polygon') {
        this.selectedPolyCoords = [];
      }
    });
  }

  ngOnInit(): void {}

  saveLocationDetails() {
    this.locationPanelDetails = {
      latlngPoints: this.selectedPolyCoords,
      address: this.address,
      name: this.name,
      keyId: this.keyIdentifier,
    };
    this.isBusy = true;
    this.routesService.createLocations(this.buildFormFields()).subscribe({
      next: () => {
        this.matSnackBar.open('Location created successfully', 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
        this.save.emit(this.locationPanelDetails);
      },
      error: (error) => {
        this.isBusy = false;
        this.matSnackBar.open(error.message, 'OK', {
          duration: 1500,
          verticalPosition: 'top',
        });
        this.isBusy = false;
      },
      complete: () => {
        this.isBusy = false;
      },
    });
  }
  buildFormFields() {
    return {
      name: this.name,
      address: this.address,
      coordinates: {
        type: 'polygon',
        middlePoint: {
          lat: this.centerPoint[0],
          lng: this.centerPoint[1],
        },
        others: this.selectedPolyCoords,
      },
    };
  }
  handleAdressSearch = (address: string) => {
    this.placevalue = address;
  };
}
