import React, { useEffect, useState } from 'react';

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  Polyline,
  LayersControl,
  LayerGroup,
  Pane,
  ScaleControl,
  useMap,
} from 'react-leaflet';

import type { LatLngTuple } from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { useApp } from '../../context/AppContext';
import { useVillageVerification } from '../../hooks/useVillageVerification';

const { BaseLayer, Overlay } = LayersControl;

type Coordinates = {
  lat: number;
  lng: number;
};

const formatNumber = (value: number | null) =>
  value === null
    ? 'Unavailable'
    : value.toLocaleString();

function severityColor(severity: string | null) {
  switch (severity) {
    case 'Critical':
      return '#DC2626';
    case 'High':
      return '#EA580C';
    case 'Moderate':
      return '#EAB308';
    case 'Low':
      return '#16A34A';
    default:
      return '#64748B';
  }
}

function roadColor(status: string | null) {
  switch (status) {
    case 'Open':
      return '#16A34A';
    case 'Restricted':
      return '#EA580C';
    case 'Blocked':
      return '#DC2626';
    default:
      return '#64748B';
  }
}

function toPosition(coords: Coordinates): LatLngTuple {
  return [coords.lat, coords.lng];
}

const FitMap: React.FC<{
  positions: LatLngTuple[];
}> = ({ positions }) => {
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
};

interface LiveTacticalMapProps {
  disasterIds?: string[];
}

export const LiveTacticalMap: React.FC<
  LiveTacticalMapProps
> = ({ disasterIds }) => {

  const {
    liveDashboardData: allDashboardData,
    liveDashboardLoading,
  } = useApp();

  const {
    entries,
    loading: verificationLoading,
    errors: verificationErrors,
  } = useVillageVerification(
    allDashboardData,
    liveDashboardLoading
  );

  const liveDashboardData = React.useMemo(() => {

    if (!allDashboardData) return null;

    // Preserve the existing Government Dashboard behaviour
    if (disasterIds === undefined) {
      return allDashboardData;
    }

    // Select villages belonging to matching disasters
    const selectedIds = new Set(disasterIds);

    const villages = allDashboardData.villages.filter(
      village =>
        village.disasterId !== null &&
        selectedIds.has(village.disasterId)
    );

    const villageIds = new Set(
      villages.map(village => village.id)
    );

    // Select road connections belonging to these villages
    const roads = allDashboardData.roads.filter(
      road =>
        road.villageId !== null &&
        villageIds.has(road.villageId)
    );

    // Select relief centres connected through recorded roads
    const centreIds = new Set(
      roads.map(road => road.reliefCentreId)
    );

    const reliefCentres =
      allDashboardData.reliefCentres.filter(
        centre => centreIds.has(centre.id)
      );

    return {
      ...allDashboardData,
      villages,
      roads,
      reliefCentres,
    };

  }, [allDashboardData, disasterIds]);

  const [tileError, setTileError] = useState(false);

  const positions = React.useMemo<LatLngTuple[]>(() => {
    if (!liveDashboardData) return [];

    return [
      ...liveDashboardData.villages,
      ...liveDashboardData.reliefCentres,
    ].flatMap(item =>
      item.coordinates
        ? [toPosition(item.coordinates)]
        : []
    );
  }, [liveDashboardData]);

  if (!liveDashboardData) {
    return (
      <div className="p-4 text-sm text-[#5B7290]">
        Geographic data unavailable.
      </div>
    );
  }

  const {
    villages,
    reliefCentres,
    roads,
  } = liveDashboardData;

  const mappedVillages = villages.filter(
    village => village.coordinates !== null
  );

  const mappedCentres = reliefCentres.filter(
    centre => centre.coordinates !== null
  );

  const mappedRoads = roads.filter(
    road =>
      road.fromCoords !== null &&
      road.toCoords !== null
  );

  const missingVillages =
    villages.length - mappedVillages.length;

  const missingCentres =
    reliefCentres.length - mappedCentres.length;

  const missingRoads =
    roads.length - mappedRoads.length;

  return (
    <div className="space-y-4">

      {/* Map Header */}
      <div>
        <h2 className="text-base font-semibold
          text-[#0B1F3A]">
          Disaster Monitoring GIS Map
        </h2>

        <p className="text-xs text-[#5B7290] mt-1">
          Geographic visualization of database records
          and backend-verified village severity assessments.
        </p>
      </div>

      {/* Map Summary */}
      <div className="flex flex-wrap gap-3 text-xs">

        <span className="bg-red-50 text-red-700
          px-3 py-2 rounded-lg">
          {mappedVillages.length} mapped villages
        </span>

        <span className="bg-blue-50 text-blue-700
          px-3 py-2 rounded-lg">
          {mappedCentres.length} mapped relief centres
        </span>

        <span className="bg-green-50 text-green-700
          px-3 py-2 rounded-lg">
          {mappedRoads.length} mapped road connections
        </span>

      </div>

      {/* Backend verification status */}
      {verificationLoading && (
        <div className="bg-blue-50 text-blue-800 rounded-lg p-3 text-xs">
          Checking approved ground reports.
          Severity colours remain unavailable until verification completes.
        </div>
      )}

      {verificationErrors.length > 0 && (
        <div className="bg-amber-50 text-amber-800 rounded-lg p-3 text-xs">
          Some village assessments could not be verified.
          Refresh dashboard data to retry.
        </div>
      )}

      {/* Missing Coordinates */}
      {(missingVillages > 0 ||
        missingCentres > 0 ||
        missingRoads > 0) && (
        <div className="bg-amber-50 text-amber-800
          rounded-lg p-3 text-xs">

          Missing coordinates:
          {' '}{missingVillages} villages,
          {' '}{missingCentres} centres,
          {' '}{missingRoads} road connections.

          These records are not plotted.
        </div>
      )}

      {tileError && (
        <div className="bg-amber-50 text-amber-800
          rounded-lg p-3 text-xs">
          Some map tiles could not be loaded.
          Check network connectivity or switch map layers.
        </div>
      )}

      {/* Interactive Map */}
      <div className="rounded-xl overflow-hidden
        border border-[#DCE6F2] relative z-0">

        <MapContainer
          center={[15.1394, 76.9214]}
          zoom={10}
          scrollWheelZoom={true}
          style={{
            height: '450px',
            width: '100%',
          }}
        >

          <FitMap positions={positions} />

          <Pane name="disaster-roads" style={{ zIndex: 410 }} />
          <Pane name="disaster-centres" style={{ zIndex: 420 }} />
          <Pane name="disaster-villages" style={{ zIndex: 430 }} />

          <ScaleControl position="bottomleft" />

          <LayersControl position="topright">

            {/* Street Map */}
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

            {/* Satellite Map */}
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

            {/* Affected Villages */}
            <Overlay checked name="Affected Villages">

              <LayerGroup>
                {mappedVillages.map(village => {

                  if (!village.coordinates) return null;

                  const entry = entries.get(village.id);

                  const verified =
                    !verificationLoading &&
                    entry?.status === 'verified' &&
                    entry.verified &&
                    entry.verified.approved_report_id === village.approvedReportId &&
                    entry.verified.severity === village.severity
                      ? entry.verified
                      : null;

                  const color = severityColor(
                    verified?.severity ?? null
                  );

                  const verificationStatus =
                    verificationLoading
                      ? 'Checking verification'
                      : verified
                        ? verified.pending_update
                          ? 'Verified - Update Pending'
                          : 'Verified'
                        : entry?.status === 'blocked'
                          ? 'Verification Required'
                          : 'Verification Unavailable';

                  return (
                    <CircleMarker
                      key={village.id}
                      pane="disaster-villages"
                      center={toPosition(
                        village.coordinates
                      )}
                      radius={10}
                      pathOptions={{
                        color,
                        fillColor: color,
                        fillOpacity: 0.85,
                        weight: 3,
                      }}
                    >

                      <Popup>
                        <div className="space-y-1">

                          <strong>{village.name}</strong>

                          <div>
                            District:
                            {' '}{village.district ??
                              'Unavailable'}
                          </div>

                          <div>
                            Verification: {verificationStatus}
                          </div>

                          <div>
                            Population: {formatNumber(village.population)}
                          </div>

                          {verified ? (
                            <>
                              <div style={{ color, fontWeight: 600 }}>
                                Severity: {verified.severity}
                              </div>

                              <div>
                                Severity Score: {verified.severity_score.toFixed(2)} / 10
                              </div>

                              <div>
                                Affected: {formatNumber(village.affectedCount)}
                              </div>

                              <div>
                                Injured: {formatNumber(village.injuredPeople)}
                              </div>

                              {verified.pending_update && (
                                <div className="text-xs text-amber-700">
                                  Newer ground report awaiting approval.
                                  Showing last approved assessment.
                                </div>
                              )}
                            </>
                          ) : (
                            <>
                              <div>Severity: Not verified</div>
                              <div className="text-xs text-slate-600">
                                {verificationLoading
                                  ? 'Checking approved ground reports.'
                                  : entry?.message ??
                                    'Approved assessment unavailable.'}
                              </div>
                            </>
                          )}

                        </div>
                      </Popup>

                    </CircleMarker>
                  );
                })}
              </LayerGroup>

            </Overlay>

            {/* Relief Centres */}
            <Overlay checked name="Relief Centres">

              <LayerGroup>
                {mappedCentres.map(centre => {

                  if (!centre.coordinates) return null;

                  return (
                    <CircleMarker
                      key={centre.id}
                      pane="disaster-centres"
                      center={toPosition(
                        centre.coordinates
                      )}
                      radius={9}
                      pathOptions={{
                        color: '#1D4ED8',
                        fillColor: '#3B82F6',
                        fillOpacity: 0.9,
                        weight: 3,
                      }}
                    >

                      <Popup>
                        <div className="space-y-1">

                          <strong>{centre.name}</strong>

                          <div>
                            Location: {centre.location}
                          </div>

                          <div>
                            Status:
                            {' '}{centre.status ??
                              'Unavailable'}
                          </div>

                          <div>
                            Capacity:
                            {' '}{formatNumber(
                              centre.capacity
                            )}
                          </div>

                          <div>
                            Occupied:
                            {' '}{formatNumber(
                              centre.occupied
                            )}
                          </div>

                          <div>
                            Available capacity:
                            {' '}{formatNumber(
                              centre.availableCapacity
                            )}
                          </div>

                          <div>
                            Contact:
                            {' '}{centre.contactPhone ??
                              'Unavailable'}
                          </div>

                        </div>
                      </Popup>

                    </CircleMarker>
                  );
                })}
              </LayerGroup>

            </Overlay>

            {/* Road Connections */}
            <Overlay checked name="Road Accessibility">

              <LayerGroup>
                {mappedRoads.map(road => {

                  if (!road.fromCoords ||
                      !road.toCoords) {
                    return null;
                  }

                  return (
                    <Polyline
                      key={road.id}
                      pane="disaster-roads"
                      positions={[
                        toPosition(road.fromCoords),
                        toPosition(road.toCoords),
                      ]}
                      pathOptions={{
                        color: roadColor(road.status),
                        weight: 4,
                        opacity: 0.8,
                        dashArray: '8 6',
                      }}
                    >

                      <Popup>
                        <div className="space-y-1">

                          <strong>
                            {road.corridorName}
                          </strong>

                          <div>
                            From:
                            {' '}{road.fromLocation ??
                              'Unavailable'}
                          </div>

                          <div>
                            To:
                            {' '}{road.toLocation ??
                              'Unavailable'}
                          </div>

                          <div>
                            Accessibility:
                            {' '}{road.status ??
                              'Unavailable'}
                          </div>

                          <div>
                            Recorded distance:
                            {' '}
                            {road.distanceKm === null
                              ? 'Unavailable'
                              : `${road.distanceKm} km`}
                          </div>

                          <div>
                            Alternative route:
                            {' '}{road.alternativeRoute ??
                              'Not recorded'}
                          </div>

                          <div className="text-xs">
                            Schematic connection,
                            not a navigation route.
                          </div>

                        </div>
                      </Popup>

                    </Polyline>
                  );
                })}
              </LayerGroup>

            </Overlay>

          </LayersControl>

        </MapContainer>

      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs">

        {[
          ['Critical', '#DC2626'],
          ['High', '#EA580C'],
          ['Moderate', '#EAB308'],
          ['Low', '#16A34A'],
          ['Relief Centre', '#3B82F6'],
          ['Unverified / Unavailable', '#64748B'],
        ].map(([label, color]) => (
          <div
            key={label}
            className="flex items-center gap-2"
          >
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: color }}
            />

            {label}
          </div>
        ))}

      </div>

      <div className="flex flex-wrap gap-4 text-xs">

        {[
          ['Open Road', '#16A34A'],
          ['Restricted Road', '#EA580C'],
          ['Blocked Road', '#DC2626'],
          ['Unknown Road Status', '#64748B'],
        ].map(([label, color]) => (
          <div
            key={label}
            className="flex items-center gap-2"
          >
            <span
              className="w-6 border-t-2 border-dashed"
              style={{ borderColor: color }}
            />

            {label}
          </div>
        ))}

      </div>

      {/* Map Disclaimer */}
      <div className="text-xs text-[#5B7290]">
        Operational data: Supabase via Flask.
        Village severity colours represent verified ground assessments,
        not predicted hazard zones.
        Road lines represent recorded connections,
        not verified travelling routes.
        TEST records are development data.
      </div>

    </div>
  );
};