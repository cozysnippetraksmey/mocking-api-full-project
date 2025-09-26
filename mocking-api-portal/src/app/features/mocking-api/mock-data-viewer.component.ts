import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

interface MockDataRecord {
  id: string;
  mockEndpointId: string;
  mockEndpointName: string;
  path: string;
  method: string;
  requestData: string;
  responseData: string;
  statusCode: number;
  clientIp: string;
  userAgent: string;
  createdAt: string;
  dataType: string;
  recordKey: string;
}

interface MockEndpoint {
  id: string;
  name: string;
  path: string;
  method: string;
  description: string;
  isActive: boolean;
}

@Component({
  selector: 'app-mock-data-viewer',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="mock-data-viewer">
      <!-- Remove the redundant header since the parent tab already has one -->

      <!-- Endpoint Selection -->
      <div class="endpoint-selector">
        <h3>Select Mock Endpoint</h3>
        <div class="endpoint-cards">
          <div
            class="endpoint-card"
            [class.active]="selectedEndpointId === null"
            (click)="selectEndpoint(null)">
            <div class="endpoint-method all">ALL</div>
            <div class="endpoint-info">
              <div class="endpoint-name">All Endpoints</div>
              <div class="endpoint-path">View data from all endpoints</div>
            </div>
            <div class="endpoint-stats">
              <span class="record-count">{{ totalRecords }}</span>
            </div>
          </div>

          @for (endpoint of mockEndpoints; track endpoint.id) {
            <div
              class="endpoint-card"
              [class.active]="selectedEndpointId === endpoint.id"
              [class.inactive]="!endpoint.isActive"
              (click)="selectEndpoint(endpoint.id)">
              <div class="endpoint-method" [attr.data-method]="endpoint.method">
                {{ endpoint.method }}
              </div>
              <div class="endpoint-info">
                <div class="endpoint-name">{{ endpoint.name }}</div>
                <div class="endpoint-path">{{ endpoint.path }}</div>
                <div class="endpoint-description">{{ endpoint.description }}</div>
              </div>
              <div class="endpoint-stats">
                <span class="record-count">{{ endpointRecordCounts[endpoint.id] || 0 }}</span>
              </div>
            </div>
          }
        </div>
      </div>

      <!-- Data Records Section -->
      <div class="data-records-section">
        <div class="section-header">
          <h3>
            @if (selectedEndpoint) {
              Data for "{{ selectedEndpoint.name }}"
              <span class="method-badge" [attr.data-method]="selectedEndpoint.method">
                {{ selectedEndpoint.method }}
              </span>
            } @else {
              All Mock Data Records
            }
          </h3>

          <div class="section-actions">
            <button class="btn btn-primary" (click)="refreshData()">
              🔄 Refresh Data
            </button>
            <button class="btn btn-secondary" (click)="toggleRecentView()">
              {{ showRecentOnly ? '📊 Show All' : '🕒 Recent Only' }}
            </button>
            @if (selectedEndpointId) {
              <button class="btn btn-warning" (click)="clearEndpointData()">
                🧹 Clear Data
              </button>
            }
          </div>
        </div>

        @if (loading) {
          <div class="loading">
            <div class="spinner"></div>
            <p>Loading data records...</p>
          </div>
        }

        @if (!loading && dataRecords.length === 0) {
          <div class="no-data">
            <div class="no-data-icon">📭</div>
            <h4>No Data Records Found</h4>
            <p>
              @if (selectedEndpoint) {
                No data has been created through the "{{ selectedEndpoint.name }}" endpoint yet.
                <br>Try making requests to <code>{{ selectedEndpoint.path }}</code> via Postman or your application.
              } @else {
                No data has been created through any mock endpoints yet.
                <br>Create some mock endpoints and make requests to see data here.
              }
            </p>
          </div>
        }

        @if (!loading && dataRecords.length > 0) {
          <div class="records-container">
            <div class="records-header">
              <span class="record-count-info">
                Showing {{ dataRecords.length }} record{{ dataRecords.length !== 1 ? 's' : '' }}
              </span>

              <div class="view-controls">
                <label>
                  <input type="checkbox" [(ngModel)]="showRequestData"> Show Request Data
                </label>
                <label>
                  <input type="checkbox" [(ngModel)]="showResponseData" checked> Show Response Data
                </label>
              </div>
            </div>

            <div class="records-list">
              @for (record of dataRecords; track record.id) {
                <div class="record-card">
                  <div class="record-header">
                    <div class="record-basic-info">
                      <span class="record-method" [attr.data-method]="record.method">
                        {{ record.method }}
                      </span>
                      <span class="record-path">{{ record.path }}</span>
                      <span class="record-status" [class.success]="record.statusCode < 400">
                        {{ record.statusCode }}
                      </span>
                    </div>

                    <div class="record-meta">
                      <span class="record-time">{{ formatDate(record.createdAt) }}</span>
                      <span class="record-ip">{{ record.clientIp }}</span>
                      <button class="btn btn-sm btn-danger" (click)="deleteRecord(record.id)">
                        🗑️
                      </button>
                    </div>
                  </div>

                  <div class="record-details">
                    @if (record.dataType) {
                      <div class="record-type">
                        Type: <span class="badge">{{ record.dataType }}</span>
                      </div>
                    }

                    @if (record.recordKey) {
                      <div class="record-key">
                        Key: <span class="badge">{{ record.recordKey }}</span>
                      </div>
                    }
                  </div>

                  <!-- Request Data -->
                  @if (showRequestData && record.requestData) {
                    <div class="record-data request-data">
                      <div class="data-header">
                        <h5>📤 Request Data</h5>
                      </div>
                      <pre class="data-content">{{ formatJson(record.requestData) }}</pre>
                    </div>
                  }

                  <!-- Response Data -->
                  @if (showResponseData && record.responseData) {
                    <div class="record-data response-data">
                      <div class="data-header">
                        <h5>📨 Response Data</h5>
                      </div>
                      <pre class="data-content">{{ formatJson(record.responseData) }}</pre>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        }
      </div>

      @if (error) {
        <div class="error-message">
          <p>❌ {{ error }}</p>
          <button class="btn btn-sm btn-secondary" (click)="clearError()">Dismiss</button>
        </div>
      }

      @if (successMessage) {
        <div class="success-message">
          <p>✅ {{ successMessage }}</p>
          <button class="btn btn-sm btn-secondary" (click)="clearSuccess()">Dismiss</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .mock-data-viewer {
      max-width: 1400px;
      margin: 0 auto;
      padding: 20px;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }

    .endpoint-selector {
      margin-bottom: 30px;
    }

    .endpoint-selector h3 {
      color: #2c3e50;
      margin-bottom: 15px;
      text-align: center;
    }

    /* Multi-column grid layout matching user dashboard */
    .endpoint-cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 20px;
      margin-bottom: 30px;
    }

    .endpoint-card {
      display: flex;
      align-items: center;
      padding: 20px;
      border: 1px solid #dee2e6;
      border-radius: 10px;
      cursor: pointer;
      transition: all 0.2s ease;
      background: white;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      height: 100px;
    }

    .endpoint-card:hover {
      border-color: #3498db;
      transform: translateY(-2px);
      box-shadow: 0 8px 15px rgba(0,0,0,0.15);
    }

    .endpoint-card.active {
      border-color: #3498db;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.1);
    }

    .endpoint-card.active .endpoint-name,
    .endpoint-card.active .endpoint-path,
    .endpoint-card.active .endpoint-description {
      color: white;
    }

    .endpoint-card.inactive {
      opacity: 0.6;
    }

    .endpoint-method {
      padding: 8px 12px;
      border-radius: 5px;
      font-weight: bold;
      font-size: 0.8em;
      margin-right: 15px;
      min-width: 60px;
      text-align: center;
      color: white;
    }

    .endpoint-method.all {
      background: #3498db;
    }

    .endpoint-method[data-method="GET"] { background: #28a745; }
    .endpoint-method[data-method="POST"] { background: #007bff; }
    .endpoint-method[data-method="PUT"] { background: #ffc107; color: #212529; }
    .endpoint-method[data-method="DELETE"] { background: #dc3545; }

    .endpoint-info {
      flex: 1;
    }

    .endpoint-name {
      font-weight: 600;
      color: #2c3e50;
      margin-bottom: 5px;
      font-size: 1em;
    }

    .endpoint-path {
      font-family: monospace;
      color: #6c757d;
      font-size: 0.9em;
      margin-bottom: 3px;
    }

    .endpoint-description {
      font-size: 0.8em;
      color: #8a8a8a;
    }

    .endpoint-stats {
      text-align: center;
    }

    .record-count {
      display: inline-block;
      background: #3498db;
      color: white;
      padding: 8px 12px;
      border-radius: 50%;
      font-weight: bold;
      min-width: 40px;
    }

    .endpoint-card.active .record-count {
      background: rgba(255, 255, 255, 0.3);
    }

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      padding: 15px;
      background: #f8f9fa;
      border-radius: 8px;
    }

    .section-header h3 {
      color: #2c3e50;
      margin: 0;
    }

    .section-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .method-badge {
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 0.7em;
      margin-left: 10px;
      color: white;
    }

    .method-badge[data-method="GET"] { background: #28a745; }
    .method-badge[data-method="POST"] { background: #007bff; }
    .method-badge[data-method="PUT"] { background: #ffc107; color: #212529; }
    .method-badge[data-method="DELETE"] { background: #dc3545; }

    .btn {
      padding: 10px 20px;
      border: none;
      border-radius: 5px;
      cursor: pointer;
      font-weight: 500;
      transition: all 0.2s;
    }

    .btn-primary { background-color: #3498db; color: white; }
    .btn-secondary { background-color: #95a5a6; color: white; }
    .btn-warning { background-color: #f39c12; color: white; }
    .btn-danger { background-color: #e74c3c; color: white; }

    .btn:hover {
      opacity: 0.8;
      transform: translateY(-1px);
    }

    .btn-sm {
      padding: 5px 10px;
      font-size: 0.8em;
    }

    .records-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      padding: 15px;
      background: #f8f9fa;
      border-radius: 8px;
    }

    .view-controls {
      display: flex;
      gap: 15px;
    }

    .view-controls label {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 0.9em;
    }

    /* Multi-column grid for records matching user dashboard */
    .records-list {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
      gap: 20px;
    }

    .record-card {
      border: 1px solid #dee2e6;
      border-radius: 10px;
      padding: 20px;
      background: white;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      transition: all 0.2s ease;
    }

    .record-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 15px rgba(0,0,0,0.15);
    }

    .record-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
    }

    .record-basic-info {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .record-method {
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 0.8em;
      font-weight: bold;
      color: white;
    }

    .record-method[data-method="GET"] { background: #28a745; }
    .record-method[data-method="POST"] { background: #007bff; }
    .record-method[data-method="PUT"] { background: #ffc107; color: #212529; }
    .record-method[data-method="DELETE"] { background: #dc3545; }

    .record-path {
      font-family: monospace;
      background: #f8f9fa;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 0.9em;
    }

    .record-status {
      padding: 4px 8px;
      border-radius: 4px;
      font-weight: bold;
      color: white;
      background: #dc3545;
    }

    .record-status.success {
      background: #28a745;
    }

    .record-meta {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 0.9em;
      color: #6c757d;
    }

    .record-details {
      display: flex;
      gap: 15px;
      margin-bottom: 15px;
    }

    .badge {
      background: #e9ecef;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 0.8em;
    }

    .record-data {
      margin-top: 15px;
      border: 1px solid #e9ecef;
      border-radius: 6px;
      overflow: hidden;
    }

    .data-header {
      background: #f8f9fa;
      padding: 10px 15px;
      border-bottom: 1px solid #e9ecef;
    }

    .data-header h5 {
      margin: 0;
      font-size: 0.9em;
      color: #495057;
    }

    .data-content {
      padding: 15px;
      background: #f8f9fa;
      margin: 0;
      font-size: 0.8em;
      line-height: 1.4;
      overflow-x: auto;
      max-height: 200px;
      overflow-y: auto;
    }

    .request-data {
      border-left: 4px solid #ffc107;
    }

    .response-data {
      border-left: 4px solid #28a745;
    }

    .no-data {
      text-align: center;
      padding: 40px 20px;
      color: #6c757d;
    }

    .no-data-icon {
      font-size: 3em;
      margin-bottom: 15px;
    }

    .no-data h4 {
      color: #495057;
      margin-bottom: 10px;
    }

    .no-data code {
      background: #f8f9fa;
      padding: 2px 6px;
      border-radius: 4px;
      color: #495057;
    }

    .loading {
      text-align: center;
      padding: 40px;
    }

    .spinner {
      border: 4px solid #f3f3f3;
      border-top: 4px solid #3498db;
      border-radius: 50%;
      width: 40px;
      height: 40px;
      animation: spin 1s linear infinite;
      margin: 0 auto 20px;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .error-message {
      background: #e74c3c;
      color: white;
      padding: 15px;
      border-radius: 5px;
      margin: 20px 0;
    }

    .success-message {
      background: #27ae60;
      color: white;
      padding: 15px;
      border-radius: 5px;
      margin: 20px 0;
    }

    @media (max-width: 768px) {
      .endpoint-cards {
        grid-template-columns: 1fr;
      }

      .records-list {
        grid-template-columns: 1fr;
      }

      .record-header {
        flex-direction: column;
        gap: 10px;
        align-items: flex-start;
      }

      .records-header {
        flex-direction: column;
        gap: 10px;
        align-items: flex-start;
      }

      .section-actions {
        flex-direction: column;
        width: 100%;
      }
    }

    @media (min-width: 1200px) {
      .endpoint-cards {
        grid-template-columns: repeat(4, 1fr);
      }

      .records-list {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (min-width: 1600px) {
      .endpoint-cards {
        grid-template-columns: repeat(5, 1fr);
      }

      .records-list {
        grid-template-columns: repeat(3, 1fr);
      }
    }
  `]
})
export class MockDataViewerComponent implements OnInit {
  @Input() mockEndpoints: MockEndpoint[] = [];

  dataRecords: MockDataRecord[] = [];
  selectedEndpointId: string | null = null;
  selectedEndpoint: MockEndpoint | null = null;
  endpointRecordCounts: { [key: string]: number } = {};
  totalRecords = 0;
  loading = false;
  error: string | null = null;
  successMessage: string | null = null;
  showRecentOnly = true;
  showRequestData = false;
  showResponseData = true;

  constructor(private http: HttpClient) {}

  async ngOnInit() {
    await this.loadMockEndpoints();
    await this.refreshData();
  }

  async loadMockEndpoints() {
    try {
      const response = await firstValueFrom(
        this.http.get<any>('http://localhost:8080/api/mock-apis')
      );
      this.mockEndpoints = response.data.data || [];
      await this.loadEndpointRecordCounts();
    } catch (error) {
      console.error('Failed to load mock endpoints:', error);
    }
  }

  async loadEndpointRecordCounts() {
    for (const endpoint of this.mockEndpoints) {
      try {
        const response = await firstValueFrom(
          this.http.get<any>(`http://localhost:8080/api/mock-data/endpoints/${endpoint.id}/stats`)
        );
        this.endpointRecordCounts[endpoint.id] = response.data.totalRecords || 0;
      } catch (error) {
        this.endpointRecordCounts[endpoint.id] = 0;
      }
    }

    this.totalRecords = Object.values(this.endpointRecordCounts).reduce((sum, count) => sum + count, 0);
  }

  async selectEndpoint(endpointId: string | null) {
    // Clear any previous state first
    this.loading = true;
    this.error = null;

    // Update selection state
    this.selectedEndpointId = endpointId;
    this.selectedEndpoint = endpointId ?
      this.mockEndpoints.find(e => e.id === endpointId) || null : null;

    // Force UI update by clearing current data
    this.dataRecords = [];

    // Load new data
    await this.loadDataRecords();
  }

  async refreshData() {
    await this.loadEndpointRecordCounts();
    await this.loadDataRecords();
  }

  async loadDataRecords() {
    this.loading = true;
    this.error = null;

    try {
      let response;

      if (this.selectedEndpointId) {
        // Load records for specific endpoint
        response = await firstValueFrom(
          this.http.get<any>(`http://localhost:8080/api/mock-data/endpoints/${this.selectedEndpointId}/records`)
        );
      } else if (this.showRecentOnly) {
        // Load recent records across all endpoints
        response = await firstValueFrom(
          this.http.get<any>('http://localhost:8080/api/mock-data/recent?limit=100')
        );
      } else {
        // This would require a new endpoint to get all records
        response = await firstValueFrom(
          this.http.get<any>('http://localhost:8080/api/mock-data/recent?limit=1000')
        );
      }

      this.dataRecords = response.data || [];
    } catch (error: any) {
      this.error = 'Failed to load data records. Make sure the backend is running.';
      console.error('Error loading data records:', error);
    } finally {
      this.loading = false;
    }
  }

  async deleteRecord(recordId: string) {
    if (!confirm('Are you sure you want to delete this record?')) {
      return;
    }

    try {
      await firstValueFrom(
        this.http.delete(`http://localhost:8080/api/mock-data/records/${recordId}`)
      );
      this.successMessage = 'Record deleted successfully!';
      await this.refreshData();
      this.clearSuccessAfterDelay();
    } catch (error: any) {
      this.error = 'Failed to delete record.';
      console.error('Error deleting record:', error);
      this.clearErrorAfterDelay();
    }
  }

  async clearEndpointData() {
    if (!this.selectedEndpointId) return;

    if (!confirm(`Are you sure you want to clear all data for "${this.selectedEndpoint?.name}"?`)) {
      return;
    }

    try {
      await firstValueFrom(
        this.http.delete(`http://localhost:8080/api/mock-data/endpoints/${this.selectedEndpointId}/records`)
      );
      this.successMessage = 'All endpoint data cleared successfully!';
      await this.refreshData();
      this.clearSuccessAfterDelay();
    } catch (error: any) {
      this.error = 'Failed to clear endpoint data.';
      console.error('Error clearing endpoint data:', error);
      this.clearErrorAfterDelay();
    }
  }

  toggleRecentView() {
    this.showRecentOnly = !this.showRecentOnly;
    this.loadDataRecords();
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleString();
  }

  formatJson(jsonString: string): string {
    try {
      return JSON.stringify(JSON.parse(jsonString), null, 2);
    } catch (error) {
      return jsonString;
    }
  }

  clearError() {
    this.error = null;
  }

  clearSuccess() {
    this.successMessage = null;
  }

  private clearErrorAfterDelay() {
    setTimeout(() => this.error = null, 5000);
  }

  private clearSuccessAfterDelay() {
    setTimeout(() => this.successMessage = null, 3000);
  }
}
