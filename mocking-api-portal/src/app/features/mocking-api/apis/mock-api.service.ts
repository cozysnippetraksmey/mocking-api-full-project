import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, map, finalize } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import {
  MockApiEndpoint,
  CreateMockApiRequest,
  ApiResponse,
  PaginatedResponse,
  ApiError
} from '../models/mock-api.models';

@Injectable({
  providedIn: 'root'
})
export class MockApiService {
  private readonly baseUrl = environment.apiUrl;
  private loadingSubject = new BehaviorSubject<boolean>(false);
  public loading$ = this.loadingSubject.asObservable();

  constructor(private http: HttpClient) {}

  private setLoading(loading: boolean): void {
    this.loadingSubject.next(loading);
  }

  private handleError = (error: HttpErrorResponse): Observable<never> => {
    let apiError: ApiError;

    if (error.error instanceof ErrorEvent) {
      // Client-side error
      apiError = {
        message: 'A client-side error occurred',
        code: 'CLIENT_ERROR',
        details: error.error.message
      };
    } else {
      // Server-side error
      apiError = {
        message: error.error?.message || 'An unexpected error occurred',
        code: error.error?.code || 'SERVER_ERROR',
        details: error.error
      };
    }

    console.error('API Error:', apiError);
    return throwError(() => apiError);
  };

  // Get all mock API endpoints with pagination
  getMockApis(page: number = 1, limit: number = 10, search?: string): Observable<PaginatedResponse<MockApiEndpoint>> {
    this.setLoading(true);

    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    if (search) {
      params = params.set('search', search);
    }

    return this.http.get<ApiResponse<PaginatedResponse<MockApiEndpoint>>>(`${this.baseUrl}/mock-apis`, { params })
      .pipe(
        map(response => response.data),
        catchError(this.handleError),
        finalize(() => this.setLoading(false))
      );
  }

  // Get single mock API endpoint
  getMockApi(id: string): Observable<MockApiEndpoint> {
    this.setLoading(true);

    return this.http.get<ApiResponse<MockApiEndpoint>>(`${this.baseUrl}/mock-apis/${id}`)
      .pipe(
        map(response => response.data),
        catchError(this.handleError),
        finalize(() => this.setLoading(false))
      );
  }

  // Create new mock API endpoint
  createMockApi(mockApi: CreateMockApiRequest): Observable<MockApiEndpoint> {
    this.setLoading(true);

    return this.http.post<ApiResponse<MockApiEndpoint>>(`${this.baseUrl}/mock-apis`, mockApi)
      .pipe(
        map(response => response.data),
        catchError(this.handleError),
        finalize(() => this.setLoading(false))
      );
  }

  // Update existing mock API endpoint
  updateMockApi(id: string, mockApi: Partial<CreateMockApiRequest>): Observable<MockApiEndpoint> {
    this.setLoading(true);

    return this.http.put<ApiResponse<MockApiEndpoint>>(`${this.baseUrl}/mock-apis/${id}`, mockApi)
      .pipe(
        map(response => response.data),
        catchError(this.handleError),
        finalize(() => this.setLoading(false))
      );
  }

  // Delete mock API endpoint
  deleteMockApi(id: string): Observable<void> {
    this.setLoading(true);

    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/mock-apis/${id}`)
      .pipe(
        map(() => void 0),
        catchError(this.handleError),
        finalize(() => this.setLoading(false))
      );
  }

  // Toggle mock API endpoint active status
  toggleMockApiStatus(id: string): Observable<MockApiEndpoint> {
    this.setLoading(true);

    return this.http.patch<ApiResponse<MockApiEndpoint>>(`${this.baseUrl}/mock-apis/${id}/toggle`, {})
      .pipe(
        map(response => response.data),
        catchError(this.handleError),
        finalize(() => this.setLoading(false))
      );
  }

  // Test mock API endpoint
  testMockApi(id: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/mock-apis/${id}/test`)
      .pipe(
        catchError(this.handleError)
      );
  }
}
