'use client';

import React, { useState, useRef, useEffect } from 'react';
import ShareButton from '@/components/share-button';
import CopyButton from '@/components/copy-button';
import DeveloperLinks from '@/components/developer-links';
import { useShareUrl } from '@/hooks/use-share-url';
import { formatBSSIDForDisplay } from '@/lib/bssid-utils';
import { parseCellTowerInfo, isNrCellTowerLabel, parseNrCellTowerInfo } from '@/lib/cell-tower-utils';
import type { MapMarker, BSSIDSearchResult } from '@/types';

interface MobileSheetProps {
  selectedMarker: MapMarker | null;
  searchHistory: BSSIDSearchResult[];
  cellTowerSearchHistory?: BSSIDSearchResult[];
  children: React.ReactNode;
  onMarkerSelect: (marker: MapMarker) => void;
  activeTab?: 'bssid' | 'location' | 'celltower';
  forceClose?: boolean;
  onForceCloseComplete?: () => void;
}

// Sheet states
type SheetState = 'closed' | 'peek' | 'full';

// Sheet positions
const SHEET_CLOSED_HEIGHT = 60;
const SHEET_PEEK_HEIGHT = 350;
const SHEET_MIN_PEEK_HEIGHT = 160;
const SHEET_MIN_HEIGHT = 50;
const SHEET_TOP_OFFSET = 80; // Space to leave for search UI

export default function MobileSheet({ 
  selectedMarker, 
  searchHistory, 
  cellTowerSearchHistory = [],
  children,
  onMarkerSelect,
  activeTab = 'bssid',
  forceClose = false,
  onForceCloseComplete
}: MobileSheetProps) {
  const [sheetState, setSheetState] = useState<SheetState>('closed');
  const [sheetHeight, setSheetHeight] = useState(SHEET_CLOSED_HEIGHT);
  const [isDragging, setIsDragging] = useState(false);
  const [startY, setStartY] = useState(0);
  const [startHeight, setStartHeight] = useState(0);
  const [dragStartX, setDragStartX] = useState(0);
  const [hasMoved, setHasMoved] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const dragHandleRef = useRef<HTMLDivElement>(null);
  const dragStartTimeRef = useRef<number>(0);
  const { generateShareUrl } = useShareUrl();
  
  // Handle force close from parent
  if (forceClose && sheetState !== 'closed') {
    setSheetState('closed');
    setSheetHeight(SHEET_CLOSED_HEIGHT);
  }

  // Notify parent that the close is complete once the animation has run
  useEffect(() => {
    if (!forceClose || !onForceCloseComplete) return;

    const closeTimer = setTimeout(onForceCloseComplete, 300); // Match transition duration
    return () => clearTimeout(closeTimer);
  }, [forceClose, onForceCloseComplete]);
  
  // Calculate max height based on window size
  const getMaxHeight = () => {
    return window.innerHeight - SHEET_TOP_OFFSET;
  };

  // Keep the peek state below the full height on short screens (landscape phones)
  const getPeekHeight = () => {
    return Math.min(SHEET_PEEK_HEIGHT, Math.max(SHEET_MIN_PEEK_HEIGHT, getMaxHeight() - 100));
  };

  // Handle drag start - moved to drag handle element
  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault(); // Prevent browser touch gestures
    setIsDragging(true);
    setStartY(e.clientY);
    setDragStartX(e.clientX);
    setStartHeight(sheetHeight);
    dragStartTimeRef.current = Date.now();
    setHasMoved(false);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    
    e.preventDefault(); // Prevent browser touch gestures
    
    const deltaY = startY - e.clientY;
    const deltaX = Math.abs(e.clientX - dragStartX);
    
    // Mark as moved if the pointer has moved more than 5 pixels
    if (!hasMoved && (Math.abs(deltaY) > 5 || deltaX > 5)) {
      setHasMoved(true);
    }
    
    const maxHeight = getMaxHeight();
    const newHeight = Math.max(SHEET_MIN_HEIGHT, Math.min(maxHeight, startHeight + deltaY));
    setSheetHeight(newHeight);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    
    e.preventDefault(); // Prevent browser touch gestures
    
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
    
    // If didn't move much, treat as click
    if (!hasMoved) {
      toggleExpanded();
      return;
    }
    
    const maxHeight = getMaxHeight();
    const peekHeight = getPeekHeight();
    const currentHeight = sheetHeight;
    const dragDistance = currentHeight - startHeight;
    // eslint-disable-next-line react-hooks/purity -- Date.now() in event handlers is legitimate
    const dragDuration = Date.now() - dragStartTimeRef.current;
    const velocity = dragDuration > 0 ? dragDistance / dragDuration : 0;
    
    // Threshold for triggering state change (20% of the distance between states)
    const threshold = 0.2;
    
    // Determine target state based on current state, drag direction, and velocity
    let targetState = sheetState;
    let targetHeight = sheetHeight;
    
    if (sheetState === 'closed') {
      const peekThreshold = (peekHeight - SHEET_CLOSED_HEIGHT) * threshold;
      if (dragDistance > peekThreshold || velocity > 0.5) {
        targetState = 'peek';
        targetHeight = peekHeight;
      } else {
        targetHeight = SHEET_CLOSED_HEIGHT;
      }
    } else if (sheetState === 'peek') {
      const upThreshold = (maxHeight - peekHeight) * threshold;
      const downThreshold = (peekHeight - SHEET_CLOSED_HEIGHT) * threshold;
      
      if (dragDistance > upThreshold || velocity > 0.5) {
        targetState = 'full';
        targetHeight = maxHeight;
      } else if (dragDistance < -downThreshold || velocity < -0.5) {
        targetState = 'closed';
        targetHeight = SHEET_CLOSED_HEIGHT;
      } else {
        targetHeight = peekHeight;
      }
    } else if (sheetState === 'full') {
      const peekThreshold = (maxHeight - peekHeight) * threshold;
      if (dragDistance < -peekThreshold || velocity < -0.5) {
        // Determine if we should go to peek or closed based on drag distance
        if (dragDistance < -(maxHeight - SHEET_CLOSED_HEIGHT) * 0.5) {
          targetState = 'closed';
          targetHeight = SHEET_CLOSED_HEIGHT;
        } else {
          targetState = 'peek';
          targetHeight = peekHeight;
        }
      } else {
        targetHeight = maxHeight;
      }
    }
    
    setSheetState(targetState);
    setSheetHeight(targetHeight);
  };

  const handlePointerCancel = () => {
    if (!isDragging) return;
    
    // Reset to previous state if drag is cancelled
    setIsDragging(false);
    setSheetHeight(startHeight);
  };

  const toggleExpanded = () => {
    const maxHeight = getMaxHeight();
    
    switch (sheetState) {
      case 'closed':
        setSheetHeight(getPeekHeight());
        setSheetState('peek');
        break;
      case 'peek':
        setSheetHeight(maxHeight);
        setSheetState('full');
        break;
      case 'full':
        setSheetHeight(SHEET_CLOSED_HEIGHT);
        setSheetState('closed');
        break;
    }
  };


  return (
    <div 
      ref={sheetRef}
      className={`fixed bottom-0 left-0 right-0 short:left-[23rem] lg:hidden ${isDragging ? '' : 'transition-all duration-300 ease-out'} ${sheetState === 'full' ? 'z-50' : 'z-40'}`}
      style={{
        height: `${sheetHeight}px`,
        transform: 'translateY(0)',
        willChange: isDragging ? 'height' : 'auto'
      }}
    >
      <div 
        className="glass-card rounded-t-2xl shadow-2xl h-full overflow-hidden"
        style={{ 
          background: 'var(--bg-secondary)',
          borderTop: '1px solid var(--border-primary)'
        }}
      >
        {/* Drag Handle */}
        <div
          ref={dragHandleRef}
          role="button"
          tabIndex={0}
          aria-label={`Bottom sheet, ${sheetState === 'closed' ? 'collapsed' : sheetState === 'peek' ? 'partially expanded' : 'fully expanded'}. Drag or press to toggle.`}
          aria-expanded={sheetState !== 'closed'}
          className="drag-handle relative flex flex-col items-center py-3 cursor-grab active:cursor-grabbing select-none"
          style={{ touchAction: 'none' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggleExpanded();
            }
          }}
        >
          <div className="w-12 h-1.5 rounded-full" style={{ 
            backgroundColor: isDragging ? 'var(--color-primary-500)' : 'var(--text-tertiary)',
            transform: isDragging ? 'scaleX(1.5)' : 'scaleX(1)',
            transition: 'all 0.2s'
          }} />
          {/* State indicator dots */}
          <div className="flex gap-1 mt-1">
            <div
              className="w-2 h-2 rounded-full transition-all"
              style={{ 
                backgroundColor: sheetState === 'closed' ? 'var(--color-primary-500)' : 'var(--text-tertiary)',
                opacity: sheetState === 'closed' ? 1 : 0.3
              }} 
            />
            <div
              className="w-2 h-2 rounded-full transition-all"
              style={{ 
                backgroundColor: sheetState === 'peek' ? 'var(--color-primary-500)' : 'var(--text-tertiary)',
                opacity: sheetState === 'peek' ? 1 : 0.3
              }} 
            />
            <div
              className="w-2 h-2 rounded-full transition-all"
              style={{ 
                backgroundColor: sheetState === 'full' ? 'var(--color-primary-500)' : 'var(--text-tertiary)',
                opacity: sheetState === 'full' ? 1 : 0.3
              }} 
            />
          </div>
        </div>

        {/* Content */}
        <div 
          ref={contentRef}
          className={`px-4 overflow-y-auto ${sheetState === 'closed' ? 'pb-2' : 'pb-4'}`} 
          style={{ 
            height: sheetState === 'closed' ? 'calc(100% - 40px)' : 'calc(100% - 56px)',
            overscrollBehavior: 'contain',
            WebkitOverflowScrolling: 'touch',
            pointerEvents: isDragging ? 'none' : 'auto'
          }}
        >
          {/* Locations found text - always visible */}
          <div className={`text-center ${sheetState === 'closed' ? 'py-0' : 'mb-4'}`}>
            {children}
          </div>

          {/* Selected Marker - Only when expanded */}
          {selectedMarker && sheetState !== 'closed' && (
            <div className="mb-4 p-3 rounded-lg glass-primary">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  {selectedMarker.type === 'cell' ? 'Selected Tower' : 'Selected BSSID'}
                  {selectedMarker.source === 'china' && (
                    <span className="text-xs font-normal px-1.5 py-0.5 rounded" style={{ 
                      backgroundColor: '#EE1C25', 
                      color: 'white' 
                    }}>
                      CN
                    </span>
                  )}
                </h4>
                <ShareButton
                  url={(() => {
                    if (selectedMarker.type === 'cell') {
                      if (isNrCellTowerLabel(selectedMarker.bssid)) {
                        const info = parseNrCellTowerInfo(selectedMarker.bssid);
                        if (info) {
                          return generateShareUrl({
                            radio: 'nr',
                            mcc: info.mcc,
                            mnc: info.mnc,
                            tac: info.tac,
                            nci: info.nci,
                            latitude: selectedMarker.location.latitude,
                            longitude: selectedMarker.location.longitude,
                            tab: 'celltower',
                          });
                        }
                      }
                      const towerInfo = parseCellTowerInfo(selectedMarker.bssid);
                      if (towerInfo) {
                        return generateShareUrl({
                          mcc: towerInfo.mcc,
                          mnc: towerInfo.mnc,
                          tac: towerInfo.tacId,
                          cellId: towerInfo.cellId,
                          latitude: selectedMarker.location.latitude,
                          longitude: selectedMarker.location.longitude,
                          tab: 'celltower',
                        });
                      }
                    }
                    return generateShareUrl({
                      bssid: selectedMarker.bssid,
                      latitude: selectedMarker.location.latitude,
                      longitude: selectedMarker.location.longitude,
                    });
                  })()}
                  variant="icon"
                  className="!p-1"
                  analyticsSource="selected_marker"
                />
              </div>
              <div className="space-y-1 text-xs">
                {selectedMarker.type === 'cell' && isNrCellTowerLabel(selectedMarker.bssid) ? (
                  // NR Cell Tower formatting
                  (() => {
                    const info = parseNrCellTowerInfo(selectedMarker.bssid);
                    if (!info) return null;
                    return (
                      <>
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--text-tertiary)' }}>Carrier</span>
                          <span className="font-medium">{info.carrier} <span className="text-[10px] px-1 rounded" style={{ backgroundColor: 'var(--color-primary-100, var(--bg-tertiary))', color: 'var(--color-primary-600, var(--text-primary))' }}>5G NR</span></span>
                        </div>
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--text-tertiary)' }}>MCC/MNC</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono">{info.mcc}/{info.mnc}</span>
                            <CopyButton
                              text={`${info.mcc}/${info.mnc}`}
                              label="MCC/MNC"
                              size="sm"
                              analyticsType="location"
                              analyticsSource="mobile_sheet"
                            />
                          </div>
                        </div>
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--text-tertiary)' }}>TAC</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono">{info.tac}</span>
                            <CopyButton
                              text={info.tac.toString()}
                              label="TAC"
                              size="sm"
                              analyticsType="location"
                              analyticsSource="mobile_sheet"
                            />
                          </div>
                        </div>
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--text-tertiary)' }}>NCI</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono">{info.nci}</span>
                            <CopyButton
                              text={info.nci}
                              label="NCI"
                              size="sm"
                              analyticsType="location"
                              analyticsSource="mobile_sheet"
                            />
                          </div>
                        </div>
                        {info.nrArfcn !== undefined && (
                          <div className="flex justify-between">
                            <span style={{ color: 'var(--text-tertiary)' }} title="NR Absolute Radio Frequency Channel Number">NR-ARFCN</span>
                            <span className="font-mono">{info.nrArfcn}</span>
                          </div>
                        )}
                      </>
                    );
                  })()
                ) : selectedMarker.type === 'cell' ? (
                  // LTE Cell Tower formatting
                  (() => {
                    const towerInfo = parseCellTowerInfo(selectedMarker.bssid);
                    if (!towerInfo) return null;
                    return (
                      <>
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--text-tertiary)' }}>Carrier</span>
                          <span className="font-medium">{towerInfo.carrier}</span>
                        </div>
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--text-tertiary)' }}>MCC/MNC</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono">{towerInfo.mcc}/{towerInfo.mnc}</span>
                            <CopyButton 
                              text={`${towerInfo.mcc}/${towerInfo.mnc}`} 
                              label="MCC/MNC" 
                              size="sm"
                              analyticsType="location"
                              analyticsSource="mobile_sheet"
                            />
                          </div>
                        </div>
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--text-tertiary)' }}>TAC</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono">{towerInfo.tacId}</span>
                            <CopyButton 
                              text={towerInfo.tacId.toString()} 
                              label="TAC" 
                              size="sm"
                              analyticsType="location"
                              analyticsSource="mobile_sheet"
                            />
                          </div>
                        </div>
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--text-tertiary)' }}>Cell ID</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono">{towerInfo.cellId}</span>
                            <CopyButton 
                              text={towerInfo.cellId.toString()} 
                              label="Cell ID" 
                              size="sm"
                              analyticsType="location"
                              analyticsSource="mobile_sheet"
                            />
                          </div>
                        </div>
                        {towerInfo.uarfcn !== undefined && (
                          <div className="flex justify-between">
                            <span 
                              style={{ color: 'var(--text-tertiary)' }}
                              title="E-UTRA Absolute Radio Frequency Channel Number - identifies the LTE frequency band"
                            >
                              EARFCN
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono">{towerInfo.uarfcn}</span>
                              <CopyButton 
                                text={towerInfo.uarfcn.toString()} 
                                label="EARFCN" 
                                size="sm"
                                analyticsType="location"
                                analyticsSource="mobile_sheet"
                              />
                            </div>
                          </div>
                        )}
                        {towerInfo.pid !== undefined && (
                          <div className="flex justify-between">
                            <span 
                              style={{ color: 'var(--text-tertiary)' }}
                              title="Physical Cell ID - unique identifier for the cell within the local area"
                            >
                              PCI
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono">{towerInfo.pid}</span>
                              <CopyButton 
                                text={towerInfo.pid.toString()} 
                                label="PCI" 
                                size="sm"
                                analyticsType="location"
                                analyticsSource="mobile_sheet"
                              />
                            </div>
                          </div>
                        )}
                        <div className="flex justify-between pt-1 border-t" style={{ borderColor: 'var(--border-primary)' }}>
                          <span style={{ color: 'var(--text-tertiary)' }}>Location</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs">
                              {selectedMarker.location.latitude.toFixed(6)}, {selectedMarker.location.longitude.toFixed(6)}
                            </span>
                            <CopyButton 
                              text={`${selectedMarker.location.latitude.toFixed(6)}, ${selectedMarker.location.longitude.toFixed(6)}`} 
                              label="Location" 
                              size="sm"
                              analyticsType="location"
                              analyticsSource="mobile_sheet"
                            />
                          </div>
                        </div>
                      </>
                    );
                  })()
                ) : (
                  // WiFi BSSID formatting
                  <>
                    <div className="flex justify-between">
                      <span style={{ color: 'var(--text-tertiary)' }}>BSSID</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono">{formatBSSIDForDisplay(selectedMarker.bssid)}</span>
                        <CopyButton 
                          text={formatBSSIDForDisplay(selectedMarker.bssid)} 
                          label="BSSID" 
                          size="sm"
                          analyticsType="bssid"
                          analyticsSource="mobile_sheet"
                        />
                      </div>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ color: 'var(--text-tertiary)' }}>Location</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs">
                          {selectedMarker.location.latitude.toFixed(6)}, {selectedMarker.location.longitude.toFixed(6)}
                        </span>
                        <CopyButton 
                          text={`${selectedMarker.location.latitude.toFixed(6)}, ${selectedMarker.location.longitude.toFixed(6)}`} 
                          label="Location" 
                          size="sm"
                          analyticsType="location"
                          analyticsSource="mobile_sheet"
                        />
                      </div>
                    </div>
                  </>
                )}
                {selectedMarker.source === 'china' && (
                  <div className="flex justify-between pt-1 border-t" style={{ borderColor: 'var(--border-primary)' }}>
                    <span style={{ color: 'var(--text-tertiary)' }}>Source</span>
                    <span>China Database</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Search History - BSSID mode */}
          {sheetState !== 'closed' && searchHistory.length > 0 && activeTab === 'bssid' && (
            <div className="mt-4 space-y-2">
              <h4 className="text-sm font-semibold mb-2">Search History</h4>
              {searchHistory.map((result, index) => (
                <div
                  key={`${result.bssid}-${index}`}
                  className={`p-3 rounded-lg cursor-pointer card-hover glass-card text-xs ${
                    selectedMarker?.bssid === result.bssid ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => {
                    onMarkerSelect({
                      id: `${result.bssid}-${Date.now()}`,
                      bssid: result.bssid,
                      position: [result.location.longitude, result.location.latitude],
                      location: result.location,
                      source: result.source
                    });
                  }}
                >
                  <p className="font-mono font-medium flex items-center gap-2">
                    {formatBSSIDForDisplay(result.bssid)}
                    {result.source === 'china' && (
                      <span className="text-xs font-normal px-1 py-0.5 rounded" style={{ 
                        backgroundColor: '#EE1C25', 
                        color: 'white',
                        fontSize: '0.65rem'
                      }}>
                        CN
                      </span>
                    )}
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
                    {result.location.latitude.toFixed(4)}, {result.location.longitude.toFixed(4)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Cell Tower Search History */}
          {sheetState !== 'closed' && cellTowerSearchHistory.length > 0 && activeTab === 'celltower' && (
            <div className="mt-4 space-y-2">
              <h4 className="text-sm font-semibold mb-2">Tower Search History</h4>
              {cellTowerSearchHistory.map((result, index) => {
                const isNr = isNrCellTowerLabel(result.bssid);
                const nrInfo = isNr ? parseNrCellTowerInfo(result.bssid) : null;
                const lteInfo = !isNr ? parseCellTowerInfo(result.bssid) : null;
                if (!nrInfo && !lteInfo) return null;
                const carrier = nrInfo ? nrInfo.carrier : lteInfo!.carrier;
                return (
                  <div
                    key={`${result.bssid}-${index}`}
                    className={`p-3 rounded-lg cursor-pointer card-hover glass-card text-xs ${
                      selectedMarker?.bssid === result.bssid ? 'ring-2 ring-primary' : ''
                    }`}
                    onClick={() => {
                      onMarkerSelect({
                        id: `${result.bssid}-${Date.now()}`,
                        bssid: result.bssid,
                        position: [result.location.longitude, result.location.latitude],
                        location: result.location,
                        source: result.source,
                        type: 'cell'
                      });
                    }}
                  >
                    <p className="font-medium flex items-center gap-2">
                      {carrier}
                      {result.source === 'china' && (
                        <span className="text-xs font-normal px-1 py-0.5 rounded" style={{
                          backgroundColor: '#EE1C25',
                          color: 'white',
                          fontSize: '0.65rem'
                        }}>
                          CN
                        </span>
                      )}
                      {isNr && (
                        <span className="text-[10px] font-normal px-1 py-0.5 rounded" style={{
                          backgroundColor: 'var(--bg-tertiary)',
                          color: 'var(--text-secondary)',
                          fontSize: '0.6rem'
                        }}>
                          5G NR
                        </span>
                      )}
                    </p>
                    {nrInfo ? (
                      <>
                        <p className="text-xs mt-1 font-mono" style={{ color: 'var(--text-secondary)' }}>
                          MCC:{nrInfo.mcc} MNC:{nrInfo.mnc} TAC:{nrInfo.tac} NCI:{nrInfo.nci}
                        </p>
                        {nrInfo.nrArfcn !== undefined && (
                          <p className="text-xs mt-1 font-mono" style={{ color: 'var(--text-secondary)' }}>
                            NR-ARFCN:{nrInfo.nrArfcn}
                          </p>
                        )}
                      </>
                    ) : (
                      <>
                        <p className="text-xs mt-1 font-mono" style={{ color: 'var(--text-secondary)' }}>
                          MCC:{lteInfo!.mcc} MNC:{lteInfo!.mnc} TAC:{lteInfo!.tacId} Cell:{lteInfo!.cellId}
                        </p>
                        {(lteInfo!.uarfcn !== undefined || lteInfo!.pid !== undefined) && (
                          <p className="text-xs mt-1 font-mono" style={{ color: 'var(--text-secondary)' }}>
                            {lteInfo!.uarfcn !== undefined && `EARFCN:${lteInfo!.uarfcn}`}
                            {lteInfo!.uarfcn !== undefined && lteInfo!.pid !== undefined && ' • '}
                            {lteInfo!.pid !== undefined && `PCI:${lteInfo!.pid}`}
                          </p>
                        )}
                      </>
                    )}
                    <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
                      {result.location.latitude.toFixed(4)}, {result.location.longitude.toFixed(4)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Cross-promotion footer, shown only when the sheet is expanded */}
          {sheetState !== 'closed' && (
            <div className="mt-6 pt-4 border-t" style={{ borderColor: 'var(--border-primary)' }}>
              <DeveloperLinks placement="mobile_sheet" variant="compact" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}