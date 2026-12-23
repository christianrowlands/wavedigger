import { normalizeBSSIDForComparison } from '@/lib/bssid-utils';
import type { BSSIDSearchResult, MapMarker } from '@/types';

/** Append a marker for each result whose BSSID is not on the map yet. */
export function appendNewMarkers(markers: MapMarker[], results: BSSIDSearchResult[]): MapMarker[] {
  const known = new Set(markers.map(marker => normalizeBSSIDForComparison(marker.bssid)));
  const added: MapMarker[] = [];

  for (const result of results) {
    const key = normalizeBSSIDForComparison(result.bssid);
    if (known.has(key)) continue;
    known.add(key);
    added.push({
      id: `${result.bssid}-${Date.now()}-${added.length}`,
      bssid: result.bssid,
      position: [result.location.longitude, result.location.latitude],
      location: result.location,
      source: result.source,
      accuracy: result.accuracy
    });
  }

  return [...markers, ...added];
}
