'use client';

import { MapPin, Loader2, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { LocationSearchState } from '@/hooks/use-location-search';

export default function LocationSearch({ isSearching, progress, stats, error }: LocationSearchState) {
  return (
    <div className="w-full space-y-4">
      <div className="p-3 rounded-lg animate-fadeIn" style={{
        backgroundColor: 'var(--color-warning-light)',
        border: '1px solid var(--color-warning)',
        color: 'var(--color-warning-dark)'
      }}>
        <div className="flex items-start gap-2">
          <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="font-semibold text-sm mb-1">Experimental Feature</p>
            <p className="text-xs leading-relaxed">
              Location search has limited accuracy due to Apple&apos;s tile system only providing data at ~5km resolution. 
              Access points shown may be 1-2km away from your click location.
            </p>
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-2 p-4 rounded-lg glass-primary">
        <MapPin className="h-5 w-5" style={{ color: 'var(--color-primary-500)' }} />
        <div className="flex-1">
          <p className="font-medium" style={{ color: 'var(--text-primary)' }}>
            Click anywhere on the map
          </p>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Discover access points in the general area
          </p>
        </div>
      </div>
      
      {isSearching && (
        <div className="flex items-center gap-2 p-3 rounded-lg glass-card animate-pulse">
          <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--color-primary-500)' }} />
          <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {progress || 'Searching for nearby access points...'}
          </span>
        </div>
      )}
      
      {stats && !isSearching && (
        <div className="p-3 rounded-lg gradient-card-2 animate-slideIn">
          {stats.count > 0 ? (
            <>
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                Found {stats.count} access points within {(stats.maxDistance / 1000).toFixed(1)}km
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                Near {stats.center.latitude.toFixed(4)}, {stats.center.longitude.toFixed(4)}
              </p>
              {stats.totalFound > stats.count && (
                <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
                  ({stats.totalFound} total found, filtered by distance)
                </p>
              )}
            </>
          ) : (
            <>
              <p className="text-sm font-medium" style={{ color: 'var(--color-warning)' }}>
                No access points within {(stats.maxDistance / 1000).toFixed(1)}km
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {stats.totalFound > 0 
                  ? `Found ${stats.totalFound} APs but all are further than ${(stats.maxDistance / 1000).toFixed(1)}km away`
                  : 'No access points found in this area'}
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
                Try increasing the search radius or clicking in a different location
              </p>
            </>
          )}
        </div>
      )}
      
      {error && !isSearching && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}