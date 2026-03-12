import { AxiosError } from 'axios';

export function parseApiError(error: unknown): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data;
    if (!data) return 'Network error. Please try again.';

    // class-validator array
    if (Array.isArray(data.message)) return data.message.join(', ');

    // single string message
    if (typeof data.message === 'string') return data.message;
  }
  return 'Something went wrong.';
}
