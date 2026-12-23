import { parseBSSIDFromURL } from '@/lib/bssid-utils';

interface SharedCellParams {
  mcc: string;
  mnc: string;
  tac: string;
  returnAll: boolean;
}

/** A search described by the query string of a shared link. */
export type SharedSearch =
  | ({ type: 'nr'; nci: string } & SharedCellParams)
  | ({ type: 'lte'; cellId: string } & SharedCellParams)
  | { type: 'bssid'; bssid: string; lat: string | null; lng: string | null };

export function parseSharedSearch(params: Pick<URLSearchParams, 'get'>): SharedSearch | null {
  const mcc = params.get('mcc');
  const mnc = params.get('mnc');
  const tac = params.get('tac');

  if (mcc && mnc && tac) {
    const cell = { mcc, mnc, tac, returnAll: params.get('returnAll') === 'true' };

    // NR (radio=nr + nci) takes precedence over LTE
    const nci = params.get('nci');
    if (params.get('radio') === 'nr' && nci) return { type: 'nr', nci, ...cell };

    const cellId = params.get('cellId');
    if (cellId) return { type: 'lte', cellId, ...cell };
  }

  const bssid = params.get('bssid');
  if (bssid) {
    // Accepts both colon and hyphen formats
    return { type: 'bssid', bssid: parseBSSIDFromURL(bssid), lat: params.get('lat'), lng: params.get('lng') };
  }

  return null;
}
