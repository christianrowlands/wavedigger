import { useCallback, useRef, useState } from 'react';
import { useAnalytics } from '@/hooks/use-analytics';
import type { BSSIDSearchResult } from '@/types';

const MAX_DISTANCE_METERS = 5000;

export interface LocationSearchState {
  isSearching: boolean;
  progress: string | null;
  error: string | null;
  stats: {
    count: number;
    totalFound: number;
    center: { latitude: number; longitude: number };
    maxDistance: number;
  } | null;
}

const IDLE: LocationSearchState = { isSearching: false, progress: null, error: null, stats: null };

async function postJson(url: string, body: object) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return { ok: response.ok, data: await response.json() };
}

/**
 * Finds access points near a point on the map. Call this once per page: the
 * desktop and mobile layouts are both mounted and only display its state.
 */
export function useLocationSearch(onResults: (results: BSSIDSearchResult[]) => void) {
  const [state, setState] = useState<LocationSearchState>(IDLE);
  const latestSearch = useRef(0);
  const { trackLocationSearch, trackSearchError } = useAnalytics();

  const search = useCallback(async (latitude: number, longitude: number) => {
    // A newer search or a reset makes this one stale
    const id = ++latestSearch.current;
    const isStale = () => id !== latestSearch.current;
    const fail = (error: string) => {
      setState({ ...IDLE, error });
      trackSearchError(error, 'location');
    };

    setState({ ...IDLE, isSearching: true, progress: 'Finding nearby access points...' });

    try {
      // Step 1: spiral through up to 20 tiles to find the closest access point
      const tile = await postJson('/api/tile-search', { latitude, longitude, maxAttempts: 20 });
      if (isStale()) return;
      if (!tile.ok || !tile.data.closestBSSID) {
        fail(tile.data.error?.message || tile.data.message || 'No access points found in this area. Try a different location.');
        return;
      }

      setState({ ...IDLE, isSearching: true, progress: 'Refining search area...' });

      // Step 2: use WLOC to find everything around that access point
      const proximity = await postJson('/api/proximity-search', {
        seedBSSID: tile.data.closestBSSID,
        targetLat: latitude,
        targetLng: longitude,
        maxDistance: MAX_DISTANCE_METERS
      });
      if (isStale()) return;
      if (!proximity.ok || !proximity.data.results?.length) {
        fail(proximity.data.error?.message || 'Unable to find nearby access points. Please try a different location.');
        return;
      }

      const { results, count, totalFound, center, maxDistance } = proximity.data;
      setState({
        ...IDLE,
        stats: { count, totalFound: totalFound || count, center, maxDistance: maxDistance || MAX_DISTANCE_METERS }
      });
      onResults(results);
      trackLocationSearch(count, latitude, longitude);
    } catch (err) {
      if (isStale()) return;
      console.error('Location search error:', err);
      fail('Network error. Please try again.');
    }
  }, [onResults, trackLocationSearch, trackSearchError]);

  const reset = useCallback(() => {
    latestSearch.current++;
    setState(IDLE);
  }, []);

  return { state, search, reset };
}
