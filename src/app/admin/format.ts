// Shared formatting for the admin panel.
const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Dar_es_Salaam",
});

/** "5 Dec 2026, 14:30" in Tanzania time. */
export const formatWhen = (iso: string) => dateTime.format(new Date(iso));
