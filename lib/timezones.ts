export const TIMEZONES = [
  { value: "Asia/Dubai", label: "Asia/Dubai (UTC+4)", region: "Middle East" },
  { value: "Asia/Riyadh", label: "Asia/Riyadh (UTC+3)", region: "Middle East" },
  { value: "Asia/Kuwait", label: "Asia/Kuwait (UTC+3)", region: "Middle East" },
  { value: "Asia/Qatar", label: "Asia/Qatar (UTC+3)", region: "Middle East" },
  { value: "Asia/Bahrain", label: "Asia/Bahrain (UTC+3)", region: "Middle East" },
  { value: "Asia/Muscat", label: "Asia/Muscat (UTC+4)", region: "Middle East" },
  { value: "Asia/Karachi", label: "Asia/Karachi (UTC+5)", region: "Asia" },
  { value: "Asia/Kolkata", label: "Asia/Kolkata (UTC+5:30)", region: "Asia" },
  { value: "Asia/Dhaka", label: "Asia/Dhaka (UTC+6)", region: "Asia" },
  { value: "Asia/Manila", label: "Asia/Manila (UTC+8)", region: "Asia" },
  { value: "Asia/Singapore", label: "Asia/Singapore (UTC+8)", region: "Asia" },
  { value: "Europe/London", label: "Europe/London (UTC+0/+1)", region: "Europe" },
  { value: "Europe/Paris", label: "Europe/Paris (UTC+1/+2)", region: "Europe" },
  { value: "America/New_York", label: "America/New_York (UTC-5/-4)", region: "Americas" },
  { value: "America/Chicago", label: "America/Chicago (UTC-6/-5)", region: "Americas" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles (UTC-8/-7)", region: "Americas" },
  { value: "UTC", label: "UTC (UTC+0)", region: "UTC" },
];

// Country → default timezone
export const COUNTRY_TIMEZONE: Record<string, string> = {
  "United Arab Emirates": "Asia/Dubai",
  "Saudi Arabia": "Asia/Riyadh",
  "Kuwait": "Asia/Kuwait",
  "Qatar": "Asia/Qatar",
  "Bahrain": "Asia/Bahrain",
  "Oman": "Asia/Muscat",
  "Pakistan": "Asia/Karachi",
  "India": "Asia/Kolkata",
  "United Kingdom": "Europe/London",
  "United States": "America/New_York",
};
