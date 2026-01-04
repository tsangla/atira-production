export interface ApiResponse<T> { 
  success: boolean; 
  data: T; 
} 
 
export interface PaginatedResponse<T> { 
  success: boolean; 
  data: T[]; 
  pagination: { 
    total: number; 
    limit: number; 
    offset: number; 
    has_more: boolean; 
  }; 
} 
