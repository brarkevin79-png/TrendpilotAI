// Video length choices shared by the new-video dialog and the project settings.
export const DURATION_OPTIONS = [
  { value: "15", label: "15 seconds" },
  { value: "30", label: "30 seconds" },
  { value: "45", label: "45 seconds" },
  { value: "60", label: "60 seconds" },
  { value: "180", label: "3 minutes" },
  { value: "300", label: "5 minutes" },
  { value: "600", label: "10 minutes" },
];

export const isLongForm = (seconds) => Number(seconds) > 90;

export const formatDuration = (seconds) => {
  const value = Number(seconds) || 0;
  if (value >= 120) return `${Math.round(value / 60)} min`;
  return `${value}s`;
};