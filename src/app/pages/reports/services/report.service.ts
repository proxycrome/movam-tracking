import { HttpClient, HttpBackend, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { IActive, IDownload, ISchedules } from 'src/app/shared/model';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ReportService {
  credentials: string;
  constructor(private http: HttpClient, private handler: HttpBackend) {}
  createSchedule(payload: ISchedules): Observable<any> {
    return this.http.post<any>(environment.MOVAM_TRACKING_SCHEDULE + `/api/schedules`, payload);
  }
  deleteSchedule(id: any): Observable<any> {
    return this.http.delete<any>(environment.MOVAM_TRACKING_SCHEDULE + `/api/schedules/${id}`);
  }

  fetchAllSchedules(): Observable<any> {
    return this.http.get<any>(environment.MOVAM_TRACKING_SCHEDULE + `/api/schedules`);
  }
  fetchScheduleDetails(id: any): Observable<any> {
    return this.http.get<any>(environment.MOVAM_TRACKING_SCHEDULE + `/api/schedules/${id}`);
  }
  updateSchedule(id: any, payload: ISchedules): Observable<any> {
    return this.http.put<any>(environment.MOVAM_TRACKING_SCHEDULE + `/api/schedules/${id}`, payload);
  }
  statusReset(id: any, payload: IActive): Observable<any> {
    return this.http.put<any>(environment.MOVAM_TRACKING_SCHEDULE + `/api/schedules/active/${id}`, payload);
  }

  createReportRequest(obj) {
    let url = environment.MOVAM_TRACKING_SCHEDULE + '/api/report-requests';
    return this.http.post(url, obj);
  }

  fetchReportRequests() {
    let url = environment.MOVAM_TRACKING_SCHEDULE + '/api/report-requests';
    return this.http.get(url);
  }

  filteredReportRequests({name, status, reportClass}): Observable<any> {
    let queryParams = new HttpParams();
    name ? (queryParams = queryParams.append('name', name)) : null;
    status ? (queryParams = queryParams.append('status', status)) : null;
    reportClass
      ? (queryParams = queryParams.append('reportClass', reportClass))
      : null;
    let url = environment.MOVAM_TRACKING_SCHEDULE + '/api/report-requests';
    return this.http.get<any>(url, { params: queryParams });
  }

  downloadCustomReport(payload: IDownload): Observable<any> {
    return this.http.post<any>(
      environment.MOVAM_TRACKING_BACKEND_MAIN_V1_TWO + `/api/boldBI/customized-report`,
      payload
    );
  }
  downloadManagementReport(payload: IDownload): Observable<any> {
    return this.http.post<any>(
      environment.MOVAM_TRACKING_BACKEND_MAIN_V1_TWO + `/api/boldBI/management-report`,
      payload
    );
  }

  retryFailedReport(payload: any) {
    const url = environment.MOVAM_TRACKING_SCHEDULE + '/api/report-requests/retry';
    return this.http.put(url, payload);
  }
}
