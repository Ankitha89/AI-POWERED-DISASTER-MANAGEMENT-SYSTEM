import React, {
    useEffect,
    useMemo,
    useState,
  } from 'react';
  
  import {
    MapContainer,
    TileLayer,
    CircleMarker,
    Popup,
    LayersControl,
    ScaleControl,
    useMap,
  } from 'react-leaflet';
  
  import type { LatLngTuple } from 'leaflet';
  
  import 'leaflet/dist/leaflet.css';
  
  import type {
    LiveDisasterData,
  } from '../../services/dataMapper';
  
  import type {
    VillageVerificationEntry,
  } from '../../hooks/useVillageVerification';
  
  
  type LiveVillage =
    LiveDisasterData['villages'][number];
  
  
  interface VerifiedVillageMapProps {
  
    villages: LiveVillage[];
  
    disasters: LiveDisasterData['disasters'];
  
    entries: Map<string, VillageVerificationEntry>;
  
    verificationLoading: boolean;
  
  }
  
  
  const { BaseLayer } = LayersControl;
  
  
  const SEVERITY_COLORS: Record<string, string> = {
  
    Critical: '#DC2626',
  
    High: '#EA580C',
  
    Moderate: '#EAB308',
  
    Low: '#16A34A',
  
    Unverified: '#64748B',
  
  };
  
  
  function formatNumber(value: number | null) {
  
    return value === null
      ? 'Unavailable'
      : value.toLocaleString();
  
  }
  
  
  function hasValidCoordinates(village: LiveVillage) {
  
    const coordinates = village.coordinates;
  
    if (!coordinates) return false;
  
    return (
      Number.isFinite(coordinates.lat) &&
      Number.isFinite(coordinates.lng) &&
      coordinates.lat >= -90 &&
      coordinates.lat <= 90 &&
      coordinates.lng >= -180 &&
      coordinates.lng <= 180
    );
  
  }
  
  
  function FitVillageMap({
    positions,
  }: {
    positions: LatLngTuple[];
  }) {
  
    const map = useMap();
  
    useEffect(() => {
  
      map.invalidateSize();
  
      if (positions.length === 1) {
  
        map.setView(positions[0], 13);
  
      } else if (positions.length > 1) {
  
        map.fitBounds(positions, {
          padding: [45, 45],
          maxZoom: 14,
        });
  
      }
  
    }, [map, positions]);
  
    return null;
  
  }
  
  
  export const VerifiedVillageMap: React.FC<
    VerifiedVillageMapProps
  > = ({
    villages,
    disasters,
    entries,
    verificationLoading,
  }) => {
  
    const [tileError, setTileError] =
      useState(false);
  
  
    const mappedVillages = useMemo(
      () => villages.filter(hasValidCoordinates),
      [villages]
    );
  
  
    const positions = useMemo<LatLngTuple[]>(
      () =>
        mappedVillages.flatMap(village =>
          village.coordinates
            ? [[
                village.coordinates.lat,
                village.coordinates.lng,
              ] as LatLngTuple]
            : []
        ),
      [mappedVillages]
    );
  
  
    const missingCoordinates =
      villages.length - mappedVillages.length;
  
  
    function getVerifiedAssessment(
      village: LiveVillage
    ) {
  
      if (verificationLoading) return null;
  
      const entry = entries.get(village.id);
  
      if (entry?.status !== 'verified') {
        return null;
      }
  
      const verified = entry.verified;
  
      if (!verified) return null;
  
      if (
        verified.approved_report_id !==
          village.approvedReportId ||
        verified.severity !== village.severity
      ) {
        return null;
      }
  
      return verified;
  
    }
  
  
    const verifiedMappedCount =
      mappedVillages.filter(
        village => getVerifiedAssessment(village) !== null
      ).length;
  
  
    const unverifiedMappedCount =
      mappedVillages.length - verifiedMappedCount;
  
  
    return (
  
      <section className="bg-white border border-[#DCE6F2] rounded-xl p-5 space-y-4">
  
        {/* Map heading */}
  
        <div>
  
          <h2 className="text-base font-semibold text-[#0B1F3A]">
  
            Affected Villages — GIS Map
  
          </h2>
  
          <p className="text-xs text-[#5B7290] mt-1">
  
            Geographic visualization of affected villages
            using backend-verified severity assessments.
  
          </p>
  
        </div>
  
  
        {/* Map statistics */}
  
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
  
          <div className="bg-blue-50 rounded-lg p-3">
  
            <p className="text-xs text-blue-700">
              Mapped Villages
            </p>
  
            <p className="text-xl font-semibold text-blue-800">
              {mappedVillages.length}
            </p>
  
          </div>
  
  
          <div className="bg-green-50 rounded-lg p-3">
  
            <p className="text-xs text-green-700">
              Verified Mapped Villages
            </p>
  
            <p className="text-xl font-semibold text-green-800">
              {verificationLoading
                ? 'Checking...'
                : verifiedMappedCount}
            </p>
  
          </div>
  
  
          <div className="bg-slate-100 rounded-lg p-3">
  
            <p className="text-xs text-slate-600">
              Unverified / Unavailable
            </p>
  
            <p className="text-xl font-semibold text-slate-700">
              {verificationLoading
                ? 'Checking...'
                : unverifiedMappedCount}
            </p>
  
          </div>
  
  
          <div className="bg-amber-50 rounded-lg p-3">
  
            <p className="text-xs text-amber-700">
              Missing / Invalid Coordinates
            </p>
  
            <p className="text-xl font-semibold text-amber-800">
              {missingCoordinates}
            </p>
  
          </div>
  
        </div>
  
  
        {/* Verification loading */}
  
        {verificationLoading && (
  
          <div className="bg-blue-50 text-blue-800 rounded-lg p-3 text-xs">
  
            Checking approved ground reports.
            Severity colours remain unavailable
            until verification completes.
  
          </div>
  
        )}
  
  
        {/* Missing coordinates */}
  
        {missingCoordinates > 0 && (
  
          <div className="bg-amber-50 text-amber-800 rounded-lg p-3 text-xs">
  
            {missingCoordinates} village(s) have missing
            or invalid coordinates and cannot be plotted.
  
          </div>
  
        )}
  
  
        {/* Map tile error */}
  
        {tileError && (
  
          <div className="bg-amber-50 text-amber-800 rounded-lg p-3 text-xs">
  
            Some map tiles could not be loaded.
            Check your internet connection or
            switch the map layer.
  
          </div>
  
        )}
  
  
        {/* Empty map handling */}
  
        {mappedVillages.length === 0 ? (
  
          <div className="bg-slate-50 rounded-xl border border-dashed border-slate-300 p-10 text-center">
  
            <p className="text-sm font-medium text-[#0B1F3A]">
  
              No villages available to display
  
            </p>
  
            <p className="text-xs text-[#5B7290] mt-2">
  
              No matching villages have valid
              geographical coordinates.
  
            </p>
  
          </div>
  
        ) : (
  
          <div className="rounded-xl overflow-hidden border border-[#DCE6F2] relative z-0">
  
            <MapContainer
  
              center={positions[0]}
  
              zoom={10}
  
              scrollWheelZoom={true}
            touchZoom={true}
            doubleClickZoom={true}
            dragging={true}
  
              style={{
                height: '450px',
                width: '100%',
              }}
  
            >
  
              <FitVillageMap positions={positions} />
  
              <ScaleControl position="bottomleft" />
  
  
              {/* Map layers */}
  
              <LayersControl position="topright">
  
                <BaseLayer checked name="Street Map">
  
                  <TileLayer
  
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  
                    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
  
                    maxZoom={19}
  
                    eventHandlers={{
                      tileerror: () => setTileError(true),
                      add: () => setTileError(false),
                    }}
  
                  />
  
                </BaseLayer>
  
  
                <BaseLayer name="Satellite Map">
  
                  <TileLayer
  
                    attribution="Tiles &copy; Esri and imagery providers"
  
                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
  
                    maxZoom={19}
  
                    eventHandlers={{
                      tileerror: () => setTileError(true),
                      add: () => setTileError(false),
                    }}
  
                  />
  
                </BaseLayer>
  
              </LayersControl>
  
  
              {/* Village markers */}
  
              {mappedVillages.map(village => {
  
                if (!village.coordinates) return null;
  
  
                const verified =
                  getVerifiedAssessment(village);
  
  
                const entry =
                  entries.get(village.id);
  
  
                const severity =
                  verified?.severity ?? 'Unverified';
  
  
                const color =
                  SEVERITY_COLORS[severity] ??
                  SEVERITY_COLORS.Unverified;
  
  
                const disaster = disasters.find(
                  item => item.id === village.disasterId
                );
  
  
                const verificationStatus =
                  verificationLoading
                    ? 'Checking verification'
                    : verified
                      ? verified.pending_update
                        ? 'Verified — Update Pending'
                        : 'Verified'
                      : entry?.status === 'blocked'
                        ? 'Verification Required'
                        : 'Verification Unavailable';
  
  
                return (
  
                  <CircleMarker
  
                    key={village.id}
  
                    center={[
                      village.coordinates.lat,
                      village.coordinates.lng,
                    ]}
  
                    radius={10}
  
                    pathOptions={{
                      color,
                      fillColor: color,
                      fillOpacity: 0.85,
                      weight: 3,
                    }}
  
                  >
  
                    <Popup>
  
                      <div className="space-y-2 min-w-[210px]">
  
                        <strong className="text-sm">
  
                          {village.name}
  
                        </strong>
  
  
                        <div>
  
                          District: {village.district ?? 'Unavailable'}
  
                        </div>
  
  
                        <div>
  
                          Disaster: {disaster?.title ?? 'Unavailable'}
  
                        </div>
  
  
                        <div>
  
                          Population: {formatNumber(village.population)}
  
                        </div>
  
  
                        <div>
  
                          Verification: {verificationStatus}
  
                        </div>
  
  
                        {verified ? (
  
                          <>
  
                            <div style={{
                              color,
                              fontWeight: 600,
                            }}>
  
                              Severity: {verified.severity}
  
                            </div>
  
  
                            <div>
  
                              Severity Score: {verified.severity_score.toFixed(2)} / 10
  
                            </div>
  
  
                            <div>
  
                              Affected Population: {formatNumber(village.affectedCount)}
  
                            </div>
  
  
                            <div>
  
                              Injured People: {formatNumber(village.injuredPeople)}
  
                            </div>
  
  
                            <div>
  
                              Infrastructure Damage: {village.infrastructureDamage ?? 'Unavailable'} / 10
  
                            </div>
  
  
                            <div>
  
                              Hazard Intensity: {village.hazardIntensity ?? 'Unavailable'} / 10
  
                            </div>
  
  
                            {verified.pending_update && (
  
                              <div className="text-amber-700 text-xs">
  
                                A newer ground report is awaiting
                                verification. Showing the last
                                approved assessment.
  
                              </div>
  
                            )}
  
                          </>
  
                        ) : (
  
                          <>
  
                            <div className="text-slate-600">
  
                              Severity: Not verified
  
                            </div>
  
                            <div className="text-xs text-slate-600">
  
                              {verificationLoading
                                ? 'Checking approved ground reports.'
                                : entry?.message ??
                                  'Approved assessment unavailable.'}
  
                            </div>
  
                          </>
  
                        )}
  
  
                        <div className="text-xs text-slate-500">
  
                          Coordinates:
                          {' '}{village.coordinates.lat.toFixed(4)},
                          {' '}{village.coordinates.lng.toFixed(4)}
  
                        </div>
  
                      </div>
  
                    </Popup>
  
                  </CircleMarker>
  
                );
  
              })}
  
            </MapContainer>
  
          </div>
  
        )}
  
  
        {/* Severity legend */}
  
        <div className="flex flex-wrap gap-4 text-xs">
  
          {Object.entries(SEVERITY_COLORS).map(
            ([label, color]) => (
  
              <div
                key={label}
                className="flex items-center gap-2"
              >
  
                <span
  
                  className="w-3 h-3 rounded-full"
  
                  style={{ backgroundColor: color }}
  
                />
  
                {label === 'Unverified'
                  ? 'Unverified / Unavailable'
                  : label}
  
              </div>
  
            )
          )}
  
        </div>
  
  
        {/* Map disclaimer */}
  
        <div className="text-xs text-[#5B7290]">
  
          Marker colours represent backend-verified
          ground assessments, not predicted hazard zones.
          Coordinates come from registered village records.
          TEST records are development data.
          This map does not independently verify
          geographical accuracy.
  
        </div>
  
      </section>
  
    );
  
  };