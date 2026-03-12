export interface Concert {
  id: string;
  name: string;
  description: string | null;
  totalSeats: number;
  reservedSeats: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
}

export interface Reservation {
  id: string;
  userId: string;
  concertId: string;
  status: 'active' | 'cancelled';
  reservedAt: string;
  cancelledAt: string | null;
  concert?: Concert;
  user?: User;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: 'admin' | 'user';
  iat: number;
  exp: number;
}
