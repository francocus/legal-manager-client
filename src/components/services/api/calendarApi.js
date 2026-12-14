import { apiRequest } from '../http/httpClient';

export const calendarApi = {
  getFeedUrl: () => apiRequest('/calendar/feed-url'),
};
