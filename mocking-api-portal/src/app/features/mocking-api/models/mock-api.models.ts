export interface MockApiEndpoint {
  id: string;
  name: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  description: string;
  responseBody: any;
  statusCode: number;
  delay: number;
  isActive: boolean;
  headers: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateMockApiRequest {
  name: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  description: string;
  responseBody: any;
  statusCode: number;
  delay: number;
  headers: Record<string, string>;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
  code: string;
  details?: any;
}
