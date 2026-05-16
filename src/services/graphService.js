const GRAPH_BASE = 'https://graph.microsoft.com/v1.0';

const graphFetch = async (url, accessToken, options = {}) => {
  const response = await fetch(`${GRAPH_BASE}${url}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error?.error?.message || `HTTP ${response.status}`);
  }
  if (response.status === 204) return null;
  return response.json();
};

const toGraphDateTimeFilter = (date) =>
  date.toISOString().replace('Z', '').split('.')[0];

export const fetchEvents = async (accessToken) => {
  const now    = new Date();
  const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const data = await graphFetch(
    `/me/calendar/events` +
      `?$filter=start/dateTime ge '${toGraphDateTimeFilter(now)}' and start/dateTime le '${toGraphDateTimeFilter(future)}'` +
      `&$orderby=start/dateTime&$top=100` +
      `&$select=id,subject,start,end,location,bodyPreview,organizer`,
    accessToken
  );
  return data?.value || [];
};

export const createEvent = async (accessToken, eventData) => {
  return graphFetch('/me/calendar/events', accessToken, {
    method: 'POST',
    body: JSON.stringify(eventData),
  });
};

export const updateEvent = async (accessToken, eventId, eventData) => {
  return graphFetch(`/me/calendar/events/${eventId}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(eventData),
  });
};

export const deleteEvent = async (accessToken, eventId) => {
  return graphFetch(`/me/calendar/events/${eventId}`, accessToken, {
    method: 'DELETE',
  });
};

const FIXED_WINDOWS_TIMEZONE = 'India Standard Time';
const FIXED_IANA_TIMEZONE     = 'Asia/Kolkata';

export const buildEventPayload = ({
  title, startDate, startTime, endDate, endTime, location, description,
}) => {
  // Send wall-clock time exactly as user selected + IST timezone name.
  // Graph stores it as IST — Outlook displays correctly.
  const startDateTime = `${startDate}T${startTime}:00`;
  const endDateTime   = `${endDate}T${endTime}:00`;

  return {
    subject: title,
    body:    { contentType: 'text', content: description || '' },
    start:   { dateTime: startDateTime, timeZone: FIXED_WINDOWS_TIMEZONE },
    end:     { dateTime: endDateTime,   timeZone: FIXED_WINDOWS_TIMEZONE },
    location:{ displayName: location || '' },
  };
};

// Export for use in display components
export { FIXED_IANA_TIMEZONE };
