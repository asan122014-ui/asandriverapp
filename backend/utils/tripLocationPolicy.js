// A GPS sample from registration or a previous trip is not a live sample.
export function currentTripLocation(location, trip) {
  const sampledAt = new Date(location?.updatedAt ?? NaN).getTime();
  const startedAt = new Date(trip?.startTime ?? NaN).getTime();
  if (!Number.isFinite(sampledAt) || !Number.isFinite(startedAt) ||
      sampledAt < startedAt || Date.now() - sampledAt > 60_000) return null;
  return location;
}
