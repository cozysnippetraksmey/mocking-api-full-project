import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  age?: number;
  status: string;
  createdAt: number;
  lastModified: number;
}

interface UserResponse {
  users: User[];
  totalCount: number;
  retrievedAt: number;
}

interface UserStats {
  totalUsers: number;
  activeUsers: number;
  newestUserId: number;
  oldestUserId: number;
}

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="user-dashboard">
      <div class="dashboard-header">
        <h1>🎯 Mock User Management Dashboard</h1>
        <p>Real-time view of all users created through your mocking API</p>
      </div>

      <!-- Statistics Cards -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">{{ stats?.totalUsers || 0 }}</div>
          <div class="stat-label">Total Users</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ stats?.activeUsers || 0 }}</div>
          <div class="stat-label">Active Users</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">#{{ stats?.newestUserId || 0 }}</div>
          <div class="stat-label">Latest User ID</div>
        </div>
        <div class="stat-card refresh-card" (click)="refreshData()">
          <div class="stat-value">🔄</div>
          <div class="stat-label">Refresh Data</div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="action-buttons">
        <button class="btn btn-primary" (click)="createSampleUser()">
          ➕ Create Sample User
        </button>
        <button class="btn btn-secondary" (click)="refreshData()">
          🔄 Refresh
        </button>
        <button class="btn btn-danger" (click)="clearAllUsers()">
          🗑️ Clear All Users
        </button>
      </div>

      <!-- Create User Form -->
      <div class="create-user-form">
        <h3>Create New User</h3>
        <div class="form-row">
          <input type="text" [(ngModel)]="newUser.name" placeholder="Name" class="form-input">
          <input type="email" [(ngModel)]="newUser.email" placeholder="Email" class="form-input">
          <input type="text" [(ngModel)]="newUser.phone" placeholder="Phone (optional)" class="form-input">
          <input type="number" [(ngModel)]="newUser.age" placeholder="Age (optional)" class="form-input">
          <button class="btn btn-success" (click)="createUser()">Create User</button>
        </div>
      </div>

      <!-- Loading State -->
      @if (loading) {
        <div class="loading">
          <div class="spinner"></div>
          <p>Loading users...</p>
        </div>
      }

      <!-- Users Table -->
      @if (!loading) {
        <div class="users-table">
          <div class="table-header">
            <h3>All Created Users ({{ userResponse?.totalCount || 0 }})</h3>
            @if (userResponse && userResponse.retrievedAt) {
              <p>Last updated: {{ formatDate(userResponse.retrievedAt) }}</p>
            }
          </div>

          <div class="table-container">
            <table class="users-table-content">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Age</th>
                  <th>Status</th>
                  <th>Created At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (user of userResponse?.users; track user.id) {
                  <tr class="user-row">
                    <td>{{ user.id }}</td>
                    <td>{{ user.name }}</td>
                    <td>{{ user.email }}</td>
                    <td>{{ user.phone || '-' }}</td>
                    <td>{{ user.age || '-' }}</td>
                    <td>
                      <span class="status-badge" [class.active]="user.status === 'active'">
                        {{ user.status }}
                      </span>
                    </td>
                    <td>{{ formatDate(user.createdAt) }}</td>
                    <td>
                      <button class="btn btn-sm btn-danger" (click)="deleteUser(user.id)">
                        🗑️ Delete
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (userResponse?.users?.length === 0) {
            <div class="no-users">
              <p>No users found. Create some users using the mocking API!</p>
            </div>
          }
        </div>
      }

      <!-- API Testing Section -->
      <div class="api-testing">
        <h3>🧪 Test Your Mocking API</h3>
        <div class="api-examples">
          <div class="api-example">
            <h4>Create a User (POST)</h4>
            <code>curl -X POST http://localhost:8080/users/create \\<br>
  -H "Content-Type: application/json" \\<br>
  -d '{{ '{"name": "Alice", "email": "alice@test.com", "phone": "+1234567890"}' }}'</code>
          </div>
          <div class="api-example">
            <h4>Get All Users (GET)</h4>
            <code>curl http://localhost:8080/users</code>
          </div>
          <div class="api-example">
            <h4>Get Specific User (GET)</h4>
            <code>curl http://localhost:8080/users/123</code>
          </div>
        </div>
      </div>

      <!-- Error Messages -->
      @if (error) {
        <div class="error-message">
          <p>❌ {{ error }}</p>
          <button class="btn btn-sm btn-secondary" (click)="clearError()">Dismiss</button>
        </div>
      }

      <!-- Success Messages -->
      @if (successMessage) {
        <div class="success-message">
          <p>✅ {{ successMessage }}</p>
          <button class="btn btn-sm btn-secondary" (click)="clearSuccess()">Dismiss</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .user-dashboard {
      max-width: 1400px;
      margin: 0 auto;
      padding: 20px;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }

    .dashboard-header {
      text-align: center;
      margin-bottom: 30px;
    }

    .dashboard-header h1 {
      color: #2c3e50;
      margin-bottom: 10px;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 30px;
    }

    .stat-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 20px;
      border-radius: 10px;
      text-align: center;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }

    .refresh-card {
      cursor: pointer;
      transition: transform 0.2s;
    }

    .refresh-card:hover {
      transform: translateY(-2px);
    }

    .stat-value {
      font-size: 2.5em;
      font-weight: bold;
      margin-bottom: 5px;
    }

    .stat-label {
      font-size: 0.9em;
      opacity: 0.9;
    }

    .action-buttons {
      display: flex;
      gap: 10px;
      margin-bottom: 30px;
      flex-wrap: wrap;
    }

    .btn {
      padding: 10px 20px;
      border: none;
      border-radius: 5px;
      cursor: pointer;
      font-weight: 500;
      transition: all 0.2s;
    }

    .btn-primary {
      background-color: #3498db;
      color: white;
    }

    .btn-secondary {
      background-color: #95a5a6;
      color: white;
    }

    .btn-success {
      background-color: #27ae60;
      color: white;
    }

    .btn-danger {
      background-color: #e74c3c;
      color: white;
    }

    .btn:hover {
      opacity: 0.8;
      transform: translateY(-1px);
    }

    .btn-sm {
      padding: 5px 10px;
      font-size: 0.8em;
    }

    .create-user-form {
      background: #f8f9fa;
      padding: 20px;
      border-radius: 10px;
      margin-bottom: 30px;
    }

    .form-row {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
    }

    .form-input {
      padding: 10px;
      border: 1px solid #ddd;
      border-radius: 5px;
      flex: 1;
      min-width: 150px;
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

    .table-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }

    .table-container {
      overflow-x: auto;
    }

    .users-table-content {
      width: 100%;
      border-collapse: collapse;
      background: white;
      border-radius: 10px;
      overflow: hidden;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }

    .users-table-content th,
    .users-table-content td {
      padding: 12px;
      text-align: left;
      border-bottom: 1px solid #eee;
    }

    .users-table-content th {
      background-color: #34495e;
      color: white;
      font-weight: 600;
    }

    .user-row:hover {
      background-color: #f8f9fa;
    }

    .status-badge {
      padding: 4px 8px;
      border-radius: 20px;
      font-size: 0.8em;
      background-color: #95a5a6;
      color: white;
    }

    .status-badge.active {
      background-color: #27ae60;
    }

    .no-users {
      text-align: center;
      padding: 40px;
      color: #7f8c8d;
    }

    .api-testing {
      background: #2c3e50;
      color: white;
      padding: 20px;
      border-radius: 10px;
      margin-top: 30px;
    }

    .api-examples {
      display: grid;
      gap: 20px;
      margin-top: 20px;
    }

    .api-example {
      background: #34495e;
      padding: 15px;
      border-radius: 5px;
    }

    .api-example h4 {
      margin: 0 0 10px 0;
      color: #3498db;
    }

    .api-example code {
      background: #2c3e50;
      padding: 10px;
      border-radius: 3px;
      display: block;
      overflow-x: auto;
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
      .form-row {
        flex-direction: column;
      }

      .action-buttons {
        flex-direction: column;
      }

      .table-header {
        flex-direction: column;
        align-items: flex-start;
      }
    }
  `]
})
export class UserDashboardComponent implements OnInit {
  userResponse: UserResponse | null = null;
  stats: UserStats | null = null;
  loading = false;
  error: string | null = null;
  successMessage: string | null = null;

  newUser = {
    name: '',
    email: '',
    phone: '',
    age: null as number | null
  };

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.refreshData();
  }

  async refreshData() {
    this.loading = true;
    this.error = null;

    try {
      // Get all users
      const usersResponse = await firstValueFrom(
        this.http.get<any>('http://localhost:8080/api/user-management/users')
      );
      this.userResponse = usersResponse.data;

      // Get user stats
      const statsResponse = await firstValueFrom(
        this.http.get<any>('http://localhost:8080/api/user-management/stats')
      );
      this.stats = statsResponse.data;

    } catch (error: any) {
      this.error = 'Failed to load user data. Make sure the backend is running on port 8080.';
      console.error('Error loading data:', error);
    } finally {
      this.loading = false;
    }
  }

  async createUser() {
    if (!this.newUser.name || !this.newUser.email) {
      this.error = 'Name and email are required!';
      this.clearErrorAfterDelay();
      return;
    }

    try {
      const userData: any = {
        name: this.newUser.name,
        email: this.newUser.email
      };

      if (this.newUser.phone) userData.phone = this.newUser.phone;
      if (this.newUser.age) userData.age = this.newUser.age;

      const response = await firstValueFrom(
        this.http.post<any>('http://localhost:8080/users/create', userData)
      );

      this.successMessage = `User '${response.name}' created successfully with ID ${response.id}!`;
      this.clearForm();
      this.refreshData();

      this.clearSuccessAfterDelay();
    } catch (error: any) {
      this.error = 'Failed to create user. Please try again.';
      console.error('Error creating user:', error);
      this.clearErrorAfterDelay();
    }
  }

  async createSampleUser() {
    const sampleUsers = [
      { name: 'Alice Johnson', email: 'alice@example.com', phone: '+1234567890' },
      { name: 'Bob Smith', email: 'bob@example.com', age: 28 },
      { name: 'Charlie Brown', email: 'charlie@example.com', phone: '+0987654321', age: 35 },
      { name: 'Diana Prince', email: 'diana@example.com', age: 30 },
      { name: 'Ethan Hunt', email: 'ethan@example.com', phone: '+1122334455' }
    ];

    const randomUser = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];

    try {
      const response = await firstValueFrom(
        this.http.post<any>('http://localhost:8080/users/create', randomUser)
      );
      this.successMessage = `Sample user '${response.name}' created with ID ${response.id}!`;
      this.refreshData();
      this.clearSuccessAfterDelay();
    } catch (error: any) {
      this.error = 'Failed to create sample user.';
      console.error('Error creating sample user:', error);
      this.clearErrorAfterDelay();
    }
  }

  async deleteUser(userId: number) {
    if (!confirm('Are you sure you want to delete this user?')) {
      return;
    }

    try {
      await firstValueFrom(
        this.http.delete(`http://localhost:8080/api/user-management/users/${userId}`)
      );
      this.successMessage = `User #${userId} deleted successfully!`;
      this.refreshData();
      this.clearSuccessAfterDelay();
    } catch (error: any) {
      this.error = 'Failed to delete user.';
      console.error('Error deleting user:', error);
      this.clearErrorAfterDelay();
    }
  }

  async clearAllUsers() {
    if (!confirm('Are you sure you want to clear ALL users? This will reset to sample data.')) {
      return;
    }

    try {
      await firstValueFrom(
        this.http.delete('http://localhost:8080/api/user-management/users/clear')
      );
      this.successMessage = 'All users cleared and reset to sample data!';
      this.refreshData();
      this.clearSuccessAfterDelay();
    } catch (error: any) {
      this.error = 'Failed to clear users.';
      console.error('Error clearing users:', error);
      this.clearErrorAfterDelay();
    }
  }

  clearForm() {
    this.newUser = {
      name: '',
      email: '',
      phone: '',
      age: null
    };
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

  formatDate(timestamp: number): string {
    return new Date(timestamp).toLocaleString();
  }
}
