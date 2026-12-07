import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { HttpHeaders } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';

import { movam_url, movam_server_url } from './config';
@Injectable({
  providedIn: 'root',
})
export class MovamService {
  constructor(private http: HttpClient) {}

  getAuthentication(token): any {
    let url = movam_server_url + 'authentication/' + token;
    return this.http.get(url);
  }
}
