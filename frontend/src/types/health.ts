export type BackendConnectionState = 'loading' | 'connected' | 'unavailable';

export interface HealthResponse {
  status: string;
  service: string;
}

export interface BackendHealthStatus {
  state: BackendConnectionState;
  serviceName: string | null;
  errorMessage: string | null;
}
