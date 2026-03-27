export const CURATED_TIMEZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Asia/Bangkok",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Madrid",
  "Europe/Rome",
  "Australia/Sydney",
  "Australia/Melbourne",
  "Pacific/Auckland",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Toronto",
  "America/Vancouver",
  "America/Sao_Paulo",
  "Africa/Johannesburg",
  "Africa/Lagos",
];

export function getTimezoneOptions() {
  const browserZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";

  return Array.from(new Set([browserZone, ...CURATED_TIMEZONES])).sort((a, b) =>
    a.localeCompare(b),
  );
}
