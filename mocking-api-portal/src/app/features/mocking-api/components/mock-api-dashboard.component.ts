import { Component, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { MockApiService } from '../apis/mock-api.service';
import { MockApiEndpoint, CreateMockApiRequest, ApiError } from '../models/mock-api.models';
import { MockDataViewerComponent } from '../mock-data-viewer.component';
import { UserDashboardComponent } from '../user-dashboard.component';

@Component({
  selector: 'app-mock-api-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MockDataViewerComponent, UserDashboardComponent],
  templateUrl: './mock-api-dashboard.component.html',
  styleUrls: ['./mock-api-dashboard.component.css']
})
export class MockApiDashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // Signals for reactive state management
  mockApis = signal<MockApiEndpoint[]>([]);
  isLoading = signal<boolean>(false);
  error = signal<ApiError | null>(null);
  searchTerm = signal<string>('');
  currentPage = signal<number>(1);
  totalPages = signal<number>(1);
  showCreateForm = signal<boolean>(false);
  selectedMockApi = signal<MockApiEndpoint | null>(null);
  activeTab = signal<string>('manage'); // New tab state

  // Form - initialized in constructor after FormBuilder is injected
  mockApiForm!: FormGroup;

  // HTTP Methods for dropdown
  httpMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] as const;

  // Computed values
  filteredMockApis = computed(() => {
    const search = this.searchTerm().toLowerCase();
    return this.mockApis().filter(api =>
      api.name.toLowerCase().includes(search) ||
      api.path.toLowerCase().includes(search)
    );
  });

  constructor(
    private mockApiService: MockApiService,
    private fb: FormBuilder
  ) {
    this.initializeForm();
  }

  ngOnInit(): void {
    this.loadMockApis();
    this.subscribeToLoading();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.mockApiForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      method: ['GET', Validators.required],
      path: ['', [Validators.required, Validators.pattern(/^\/.*$/)]],
      description: ['', Validators.maxLength(500)],
      responseBody: ['{}', Validators.required],
      statusCode: [200, [Validators.required, Validators.min(100), Validators.max(599)]],
      delay: [0, [Validators.min(0), Validators.max(10000)]],
      headers: this.fb.group({})
    });
  }

  private subscribeToLoading(): void {
    this.mockApiService.loading$
      .pipe(takeUntil(this.destroy$))
      .subscribe(loading => this.isLoading.set(loading));
  }

  loadMockApis(page: number = 1): void {
    this.currentPage.set(page);
    this.error.set(null);

    this.mockApiService.getMockApis(page, 10, this.searchTerm())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.mockApis.set(response.data);
          this.totalPages.set(response.totalPages);
        },
        error: (error: ApiError) => {
          this.error.set(error);
          this.mockApis.set([]);
        }
      });
  }

  onSearch(term: string): void {
    this.searchTerm.set(term);
    this.loadMockApis(1);
  }

  openCreateForm(): void {
    this.showCreateForm.set(true);
    this.selectedMockApi.set(null);
    this.mockApiForm.reset({
      method: 'GET',
      statusCode: 200,
      delay: 0,
      responseBody: '{}'
    });
  }

  openEditForm(mockApi: MockApiEndpoint): void {
    this.showCreateForm.set(true);
    this.selectedMockApi.set(mockApi);
    this.mockApiForm.patchValue({
      name: mockApi.name,
      method: mockApi.method,
      path: mockApi.path,
      description: mockApi.description,
      responseBody: JSON.stringify(mockApi.responseBody, null, 2),
      statusCode: mockApi.statusCode,
      delay: mockApi.delay
    });
  }

  closeForm(): void {
    this.showCreateForm.set(false);
    this.selectedMockApi.set(null);
    this.mockApiForm.reset();
  }

  onSubmit(): void {
    if (this.mockApiForm.valid) {
      const formValue = this.mockApiForm.value;

      try {
        const mockApiData: CreateMockApiRequest = {
          ...formValue,
          responseBody: JSON.parse(formValue.responseBody),
          headers: formValue.headers || {}
        };

        const operation = this.selectedMockApi()
          ? this.mockApiService.updateMockApi(this.selectedMockApi()!.id, mockApiData)
          : this.mockApiService.createMockApi(mockApiData);

        operation.pipe(takeUntil(this.destroy$))
          .subscribe({
            next: () => {
              this.closeForm();
              this.loadMockApis(this.currentPage());
            },
            error: (error: ApiError) => {
              this.error.set(error);
            }
          });
      } catch (e) {
        this.error.set({
          message: 'Invalid JSON in response body',
          code: 'INVALID_JSON'
        });
      }
    }
  }

  deleteMockApi(mockApi: MockApiEndpoint): void {
    if (confirm(`Are you sure you want to delete "${mockApi.name}"?`)) {
      this.mockApiService.deleteMockApi(mockApi.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadMockApis(this.currentPage());
          },
          error: (error: ApiError) => {
            this.error.set(error);
          }
        });
    }
  }

  toggleMockApiStatus(mockApi: MockApiEndpoint): void {
    this.mockApiService.toggleMockApiStatus(mockApi.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadMockApis(this.currentPage());
        },
        error: (error: ApiError) => {
          this.error.set(error);
        }
      });
  }

  testMockApi(mockApi: MockApiEndpoint): void {
    this.mockApiService.testMockApi(mockApi.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          alert(`Test successful! Response: ${JSON.stringify(response, null, 2)}`);
        },
        error: (error: ApiError) => {
          this.error.set(error);
        }
      });
  }

  getStatusClass(isActive: boolean): string {
    return isActive ? 'status-active' : 'status-inactive';
  }

  getMethodClass(method: string): string {
    const methodClasses: Record<string, string> = {
      'GET': 'method-get',
      'POST': 'method-post',
      'PUT': 'method-put',
      'DELETE': 'method-delete',
      'PATCH': 'method-patch'
    };
    return methodClasses[method] || 'method-default';
  }

  // Tab management
  setActiveTab(tab: string): void {
    this.activeTab.set(tab);
  }

  isTabActive(tab: string): boolean {
    return this.activeTab() === tab;
  }
}
