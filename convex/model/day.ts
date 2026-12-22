// The calendar day in India, used for daily counts.
const IST_MS = 5.5 * 60 * 60_000;

export const indianDay = (at = Date.now()) => new Date(at + IST_MS).toISOString().slice(0, 10);
