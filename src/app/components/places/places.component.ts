import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Component, ElementRef, Input, OnInit, ViewChild } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { environment } from 'src/environments/environment';
import { Modal } from 'bootstrap';
import { RoutesService } from 'src/app/routes-service';
import { catchError, map, switchMap, take, tap } from 'rxjs/operators';
import { Observable, Subject, throwError } from 'rxjs';

@Component({
  selector: 'app-places',
  templateUrl: './places.component.html',
  styleUrls: ['./places.component.scss'],
})
export class PlacesComponent implements OnInit {
  @Input() value: string;
  @Input() handleAdressSearch: (address: string) => void;
  @Input() name: string;
  @Input() placeholder: string;
  @Input() disbl: boolean;
  @Input() autoComplete: string;
  @Input() keyId: string;

  suggestions: google.maps.places.AutocompletePrediction[] = [];
  loading = false;
  searchValue: any;

  private autocompleteService = new google.maps.places.AutocompleteService();
  private textSubject = new Subject<string>();
  private apiKey: string = environment.GoogleMapKey;
  private geocodeUrl: string = 'https://maps.googleapis.com/maps/api/geocode/json';
  constructor(private routesService: RoutesService) {
    this.processResponse();
  }

  ngOnInit(): void {}

  getSuggestions(input: string): void {
    if (!input) {
      this.suggestions = [];
      return;
    }

    this.loading = true;
    this.autocompleteService.getPlacePredictions({ input }, (predictions, status) => {
      this.loading = false;
      if (status === google.maps.places.PlacesServiceStatus.OK) {
        this.suggestions = predictions || [];
      } else {
        this.suggestions = [];
      }
    });
  }
  handleSelect(text: string) {
    this.textSubject.next(text);
  }
  processResponse() {
    this.textSubject
      .pipe(
        switchMap((text) => {
          const url = `${this.geocodeUrl}?address=${text}&key=${this.apiKey}`;
          return this.routesService.getPlacesAddress(url);
        })
      )
      .subscribe({
        next: (response: any) => {
          const { results } = response;
          if (results.length) {
            const [geometry] = results;
            const location = geometry.geometry;
            const { lat, lng } = location.location;
            this.routesService.geoCenterBSubject.next({
              keyId: this.keyId,
              geo: [lat, lng],
              addr: geometry.formatted_address,
            });
          }
        },
      });
  }
  onInputChange(ev: any) {
    const isvalidCoord = this.isCoordinate(ev.target.value);
    if (isvalidCoord) {
      setTimeout(() => {
        this.onBlur(ev);
      }, 1000);
    } else {
      if (ev.target.value !== '') {
        this.getSuggestions(ev.target.value);
      }
    }
  }
  onBlur(ev) {
    const t = ev.target.value.split(',');
    this.getLocation(parseFloat(t[0]), parseFloat(t[1])).subscribe(
      (response: any) => {
        if (response) {
          const geometry = response.results[0];
          const location = geometry.geometry;
          const { lat, lng } = location.location;
          this.routesService.geoCenterBSubject.next({
            keyId: this.keyId,
            geo: [lat, lng],
            addr: response.results[0].formatted_address,
          });
        }
      },
      (error: string) => {
        console.error(error);
      }
    );
  }

  onSelect(event: MatAutocompleteSelectedEvent): void {
    const selectedPlace = this.suggestions.find((suggestion) => suggestion.description === event.option.value);

    if (selectedPlace) {
      this.handleSelect(selectedPlace.description);
    }
  }
  isCoordinate = (input: string): boolean => {
    const coordinatePattern = /^(\-?\d+(\.\d+)?),\s*(\-?\d+(\.\d+)?)$/;
    if (!coordinatePattern.test(input)) {
      return false;
    }

    const [latitude, longitude] = input.split(',').map((coord) => parseFloat(coord.trim()));

    if (isNaN(latitude) || isNaN(longitude)) {
      return false;
    }

    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return false;
    }

    return true;
  };

  getLocation(lat: number, lng: number): Observable<string> {
    const url = `${this.geocodeUrl}?latlng=${lat},${lng}&key=${this.apiKey}`;
    return this.routesService.getPlacesAddress(url).pipe(
      map((response: any) => {
        if (response.status === 'OK' && response.results.length > 0) {
          return response;
        } else {
          throw new Error('No results found');
        }
      }),
      catchError((error) => {
        return throwError('Geocoder failed');
      })
    );
  }
}
