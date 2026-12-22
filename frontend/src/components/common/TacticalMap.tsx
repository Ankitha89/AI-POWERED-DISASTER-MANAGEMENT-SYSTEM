  import React, { useEffect, useMemo, useState } from 'react';
  import {
    MapContainer,
    TileLayer,
    Circle,
    CircleMarker,
    Marker,
    Popup,
    Tooltip,
    Polyline,
    Polygon,
    useMap,
  } from 'react-leaflet';

  import L from 'leaflet';

  import { Layers, MapPin } from 'lucide-react';

  import {
    DisasterEvent,
    ReliefCentre,
    RoadRoute,
    Village,
  } from '../../types/disaster';

  import { StatusText } from './StatusText';

  interface TacticalMapProps {
    disasters: DisasterEvent[];
    villages: Village[];
    reliefCentres: ReliefCentre[];
    roads: RoadRoute[];
    initialLayer?: 'all' | 'disasters' | 'villages' | 'centres' | 'roads';
    heightClass?: string;
  }

  type MapLayer = 'all' | 'disasters' | 'villages' | 'centres' | 'roads';

  type SelectedItem =
    | { type: 'disaster'; data: DisasterEvent }
    | { type: 'village'; data: Village }
    | { type: 'centre'; data: ReliefCentre }
    | { type: 'road'; data: RoadRoute };

  type LatLng = [number, number];
  const calculateDistanceKm = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const earthRadiusKm = 6371;

  const toRadians = (degrees: number) =>
    (degrees * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2;

  return earthRadiusKm * 2 *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};
  const generateImpactZone = (
  lat: number,
  lng: number,
  radiusMeters: number,
  points = 48
): LatLng[] => {
  const earthRadius = 6371000;
  const coordinates: LatLng[] = [];

  const angularDistance = radiusMeters / earthRadius;
  const latitude = (lat * Math.PI) / 180;
  const longitude = (lng * Math.PI) / 180;

  for (let i = 0; i < points; i++) {
    const bearing = (2 * Math.PI * i) / points;

    const newLatitude = Math.asin(
      Math.sin(latitude) * Math.cos(angularDistance) +
        Math.cos(latitude) *
          Math.sin(angularDistance) *
          Math.cos(bearing)
    );

    const newLongitude =
      longitude +
      Math.atan2(
        Math.sin(bearing) *
          Math.sin(angularDistance) *
          Math.cos(latitude),
        Math.cos(angularDistance) -
          Math.sin(latitude) * Math.sin(newLatitude)
      );

    coordinates.push([
      (newLatitude * 180) / Math.PI,
      (newLongitude * 180) / Math.PI,
    ]);
  }

  return coordinates;
};

  const severityStyle = (severity: string) => {
    switch (severity) {
      case 'Critical':
        return { color: '#DC2626', radius: 35000 };
      case 'High':
        return { color: '#EA580C', radius: 25000 };
      case 'Moderate':
        return { color: '#EAB308', radius: 15000 };
      default:
        return { color: '#16A34A', radius: 8000 };
    }
  };

  const isValidCoordinates = (
    lat?: number,
    lng?: number
  ): lat is number =>
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;

  const roadColor = (status: string) => {
    const roadColor = (status: string) => {
  switch (status) {
    case 'Open':
      return '#16A34A';

    case 'Restricted':
      return '#EAB308';

    case 'Blocked':
      return '#DC2626';

    default:
      return '#64748B';
  }
};
    // Village map icon
  const villageIcon = L.divIcon({
    className: 'custom-map-icon',
    html: `<div style="
      width: 30px;
      height: 30px;
      background: #F59E0B;
      border: 3px solid white;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 15px;
      box-shadow: 0 2px 8px #0006;
    ">V</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

  // Relief centre map icon
  const centreIcon = L.divIcon({
    className: 'custom-map-icon',
    html: `<div style="
      width: 32px;
      height: 32px;
      background: #2563EB;
      border: 3px solid white;
      border-radius: 7px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 16px;
      font-weight: bold;
      box-shadow: 0 2px 8px #0006;
    ">+</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
    switch (status) {
      case 'Open':
        return '#16A34A';
      case 'Restricted':
        return '#EAB308';
      case 'Blocked':
        return '#DC2626';
      default:
        return '#64748B';
    }
  };

  const FitMapToData: React.FC<{
    disasters: DisasterEvent[];
    villages: Village[];
    reliefCentres: ReliefCentre[];
  }> = ({ disasters, villages, reliefCentres }) => {
    const map = useMap();

    useEffect(() => {
      const points: LatLng[] = [
        ...disasters
          .filter(d => isValidCoordinates(d.coordinates.lat, d.coordinates.lng))
          .map(d => [d.coordinates.lat, d.coordinates.lng] as LatLng),

        ...villages
          .filter(v => isValidCoordinates(v.coordinates.lat, v.coordinates.lng))
          .map(v => [v.coordinates.lat!, v.coordinates.lng!] as LatLng),

        ...reliefCentres
          .filter(c => isValidCoordinates(c.coordinates.lat, c.coordinates.lng))
          .map(c => [c.coordinates.lat!, c.coordinates.lng!] as LatLng),
      ];

      if (points.length > 1) {
        map.fitBounds(points, {
          padding: [45, 45],
          maxZoom: 9,
        });
      } else if (points.length === 1) {
        map.setView(points[0], 9);
      }
    }, [disasters, villages, reliefCentres, map]);

    return null;
  };

  export const TacticalMap: React.FC<TacticalMapProps> = ({
    disasters,
    villages,
    reliefCentres,
    roads,
    initialLayer = 'all',
    heightClass = 'h-[420px]',
  }) => {
const [layer, setLayer] = useState<MapLayer>(initialLayer);

const [mapStyle, setMapStyle] = useState<
  'satellite' | 'street' | 'terrain'
>('satellite');
const [roadRoute, setRoadRoute] = useState<[number, number][]>([]);
const [routeDistanceKm, setRouteDistanceKm] = useState<number | null>(null);
const [routeDurationMin, setRouteDurationMin] = useState<number | null>(null);
    const [selected, setSelected] = useState<SelectedItem | null>(
      disasters[0]
        ? { type: 'disaster', data: disasters[0] }
        : null
    );

    const locations = useMemo(
      () =>
        disasters.filter(d =>
          isValidCoordinates(d.coordinates.lat, d.coordinates.lng)
        ),
      [disasters]
    );

    const validVillages = villages.filter(v =>
      isValidCoordinates(v.coordinates.lat, v.coordinates.lng)
    );

    const validCentres = reliefCentres.filter(c =>
      isValidCoordinates(c.coordinates.lat, c.coordinates.lng)
    );
    const nearestCentreForVillage = (village: Village) => {
  const availableCentres = validCentres.filter(
    centre => String(centre.status).toLowerCase() === 'open' && centre.capacity > centre.occupied
  );

  if (availableCentres.length === 0) return null;

 const villageLat = village.coordinates.lat;
const villageLng = village.coordinates.lng;

if (villageLat == null || villageLng == null) {
  return null;
}

const candidates = availableCentres
  .map(centre => {
    const centreLat = centre.coordinates.lat;
    const centreLng = centre.coordinates.lng;

    if (centreLat == null || centreLng == null) {
      return null;
    }

    return {
      centre,
      distance: calculateDistanceKm(
        villageLat,
        villageLng,
        centreLat,
        centreLng
      ),
    };
  })
  .filter(item => item !== null);

if (candidates.length === 0) return null;

return candidates.sort((a, b) => a.distance - b.distance)[0];
};

    const validRoads = roads.filter(r =>
      isValidCoordinates(r.fromCoords.lat, r.fromCoords.lng) &&
      isValidCoordinates(r.toCoords.lat, r.toCoords.lng)
    );

    const showDisasters = layer === 'all' || layer === 'disasters';
    const showVillages = layer === 'all' || layer === 'villages';
    const showCentres = layer === 'all' || layer === 'centres';
    const showRoads = layer === 'all' || layer === 'roads';

    const layerCounts = {
      disasters: locations.length,
      villages: validVillages.length,
      centres: validCentres.length,
      roads: validRoads.length,
    };

    const selectItem = (item: SelectedItem) => {
      setSelected(item);
    };
    const selectedVillageNearest =
  selected?.type === 'village'
    ? nearestCentreForVillage(selected.data as Village)
    : null;
    useEffect(() => {
  if (
    selected?.type !== 'village' ||
    !selectedVillageNearest
  ) {
    setRoadRoute([]);
    setRouteDistanceKm(null);
    setRouteDurationMin(null);
    return;
  }

  const villageLat = selected.data.coordinates.lat;
  const villageLng = selected.data.coordinates.lng;
  const centreLat = selectedVillageNearest.centre.coordinates.lat;
  const centreLng = selectedVillageNearest.centre.coordinates.lng;

  if (
    villageLat == null ||
    villageLng == null ||
    centreLat == null ||
    centreLng == null
  ) {
    setRoadRoute([]);
    return;
  }

  const controller = new AbortController();

  const fetchRoute = async () => {
    try {
      const url =
        `https://router.project-osrm.org/route/v1/driving/` +
        `${villageLng},${villageLat};${centreLng},${centreLat}` +
        `?overview=full&geometries=geojson`;

      const response = await fetch(url, {
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error('Routing service request failed');
      }

      const data = await response.json();

      if (!data.routes || data.routes.length === 0) {
        setRoadRoute([]);
        setRouteDistanceKm(null);
        setRouteDurationMin(null);
        return;
      }

      const route = data.routes[0];

      const coordinates: [number, number][] =
        route.geometry.coordinates.map(
          (point: [number, number]) => [point[1], point[0]]
        );

      setRoadRoute(coordinates);
      setRouteDistanceKm(route.distance / 1000);
      setRouteDurationMin(route.duration / 60);
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error('Route fetch failed:', error);
        setRoadRoute([]);
        setRouteDistanceKm(null);
        setRouteDurationMin(null);
      }
    }
  };

  fetchRoute();

  return () => controller.abort();
}, [selected, selectedVillageNearest]);

    return (
      <div className="bg-white border border-[#DCE6F2] rounded-xl overflow-hidden shadow-sm">

        {/* MAP HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#E6EEF8]">

          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#1D4ED8]" />

            <div>
              <h3 className="text-sm font-semibold text-[#0B1F3A]">
                GIS Disaster Impact & Response Map
              </h3>

              <p className="text-[11px] text-[#71839B]">
                Satellite-based emergency monitoring
              </p>
            </div>
          </div>

          {/* LAYER BUTTONS */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg">
            {(
              [
                ['all', 'All Layers'],
                ['disasters', `Disasters (${layerCounts.disasters})`],
                ['villages', `Villages (${layerCounts.villages})`],
                ['centres', `Centres (${layerCounts.centres})`],
                ['roads', `Routes (${layerCounts.roads})`],
              ] as [MapLayer, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setLayer(id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  layer === id
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-[#4A6282] hover:text-[#0B1F3A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-2 px-4 py-3 bg-slate-50 border-b">
  <span className="text-xs font-semibold text-slate-500 self-center">
    MAP STYLE
  </span>

  {(['satellite', 'street', 'terrain'] as const).map((style) => (
    <button
      key={style}
      type="button"
      onClick={() => setMapStyle(style)}
      className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize ${
        mapStyle === style
          ? 'bg-blue-700 text-white'
          : 'bg-white border text-slate-600 hover:bg-slate-100'
      }`}
    >
      {style}
    </button>
  ))}
</div>

        {/* MAP BODY */}
        <div className="grid grid-cols-1 lg:grid-cols-12">

          {/* SATELLITE MAP */}
          <div className={`lg:col-span-8 relative ${heightClass} min-h-[420px]`}>

            <MapContainer
              center={[17.2, 81.5]}
              zoom={7}
              minZoom={5}
              maxZoom={18}
              scrollWheelZoom={true}
              className="w-full h-full"
              style={{
                height: '100%',
                width: '100%',
                minHeight: '420px',
                background: '#172B3A',
              }}
            >
            <TileLayer
  key={mapStyle}
  attribution={
    mapStyle === 'satellite'
      ? 'Imagery © Esri, Maxar, Earthstar Geographics'
      : mapStyle === 'street'
      ? '&copy; OpenStreetMap contributors'
      : 'Map data © OpenStreetMap contributors, SRTM | Map style © OpenTopoMap'
  }
  url={
    mapStyle === 'satellite'
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
      : mapStyle === 'street'
      ? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
      : 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
  }
  maxZoom={mapStyle === 'satellite' ? 19 : 17}
/>
              <FitMapToData
                disasters={disasters}
                villages={villages}
                reliefCentres={reliefCentres}
              />

              {/* DISASTER IMPACT ZONES AND MARKERS */}
              {showDisasters &&
                locations.map(disaster => {
                  const style = severityStyle(disaster.severity);

                  return (
                    <React.Fragment key={disaster.id}>
                      <Polygon
  positions={generateImpactZone(
    disaster.coordinates.lat,
    disaster.coordinates.lng,
    style.radius
  )}
  pathOptions={{
    color: style.color,
    weight: 2,
    opacity: 0.9,
    fillColor: style.color,
    fillOpacity: 0.22,
    dashArray: '6 4',
  }}
/>

                      <Circle
                        center={[
                          disaster.coordinates.lat,
                          disaster.coordinates.lng,
                        ]}
                        radius={style.radius * 0.4}
                        pathOptions={{
                          color: style.color,
                          weight: 1,
                          fillColor: style.color,
                          fillOpacity: 0.45,
                        }}
                      />

                      <CircleMarker
                        center={[
                          disaster.coordinates.lat,
                          disaster.coordinates.lng,
                        ]}
                        radius={10}
                        pathOptions={{
                          color: '#FFFFFF',
                          weight: 3,
                          fillColor: style.color,
                          fillOpacity: 1,
                        }}
                        eventHandlers={{
                          click: () =>
                            selectItem({ type: 'disaster', data: disaster }),
                        }}
                      >
                        <Tooltip>
                          {disaster.title} - {disaster.severity}
                        </Tooltip>

                        <Popup>
                          <strong>{disaster.title}</strong>
                          <p>Severity: {disaster.severity}</p>
                          <p>District: {disaster.district}</p>
                          <p>
                            Affected: {disaster.affectedPopulation.toLocaleString()}
                          </p>
                          <button
                            className="text-blue-700 font-semibold text-xs"
                            onClick={() =>
                              selectItem({ type: 'disaster', data: disaster })
                            }
                          >
                            View details
                          </button>
                        </Popup>
                      </CircleMarker>
                    </React.Fragment>
                  );
                })}

              {/* VILLAGE MARKERS */}
              
  {/* VILLAGE MARKERS */}
  {showVillages &&
    validVillages.map(village => (
      <Marker
        key={village.id}
        position={[
          village.coordinates.lat!,
          village.coordinates.lng!,
        ]}
        icon={L.divIcon({
  className: '',
  html: '<div style="background:#F59E0B;border:3px solid white;border-radius:50%;width:30px;height:30px;color:white;text-align:center;line-height:24px;font-weight:bold">V</div>',
  iconSize: [30, 30],
  iconAnchor: [15, 15],
})}
        eventHandlers={{
          click: () =>
            selectItem({ type: 'village', data: village }),
        }}
      >
        <Tooltip>{village.name}</Tooltip>
        <Popup>
          <strong>{village.name}</strong>
          <p>District: {village.district}</p>
          <p>Severity: {village.severity}</p>
          <p>Affected: {village.affectedCount.toLocaleString()}</p>
          <p>Access: {village.accessStatus}</p>
        </Popup>
      </Marker>
    ))}

              
  {/* RELIEF CENTRE MARKERS */}
  {showCentres &&
    validCentres.map(centre => (
      <Marker
        key={centre.id}
        position={[
          centre.coordinates.lat!,
          centre.coordinates.lng!,
        ]}
       icon={L.divIcon({
  className: '',
  html: '<div style="background:#2563EB;border:3px solid white;border-radius:7px;width:32px;height:32px;color:white;text-align:center;line-height:26px;font-weight:bold">+</div>',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
})}
        eventHandlers={{
          click: () =>
            selectItem({ type: 'centre', data: centre }),
        }}
      >
        <Tooltip>{centre.name}</Tooltip>
        <Popup>
          <strong>{centre.name}</strong>
          <p>District: {centre.district}</p>
          <p>Status: {centre.status}</p>
          <p>Occupancy: {centre.occupied} / {centre.capacity}</p>
        </Popup>
      </Marker>
    ))}


              {/* ROAD ROUTES */}
              {/* SELECTED VILLAGE TO NEAREST RELIEF CENTRE */}
{selected?.type === 'village' && selectedVillageNearest && (
  <>
    <Polyline
      positions={[
        [
          selected.data.coordinates.lat!,
          selected.data.coordinates.lng!,
        ],
        [
          selectedVillageNearest.centre.coordinates.lat!,
          selectedVillageNearest.centre.coordinates.lng!,
        ],
      ]}
      pathOptions={{
        color: '#9333EA',
        weight: 5,
        opacity: 0.95,
        dashArray: '10 8',
      }}
    >
      <Tooltip permanent>
        Nearest Relief Centre: {selectedVillageNearest.distance.toFixed(2)} km
      </Tooltip>
    </Polyline>

    <CircleMarker
      center={[
        selectedVillageNearest.centre.coordinates.lat!,
        selectedVillageNearest.centre.coordinates.lng!,
      ]}
      radius={12}
      pathOptions={{
        color: '#FFFFFF',
        weight: 3,
        fillColor: '#9333EA',
        fillOpacity: 1,
      }}
    >
      <Tooltip>
        {selectedVillageNearest.centre.name}
      </Tooltip>
    </CircleMarker>
  </>
)}
              {showRoads &&
                validRoads.map(road => (
                  <Polyline
                    key={road.id}
                    positions={[
                      [
                        road.fromCoords.lat!,
                        road.fromCoords.lng!,
                      ],
                      [
                        road.toCoords.lat!,
                        road.toCoords.lng!,
                      ],
                    ]}
                    pathOptions={{
                      color: roadColor(road.status),
                      weight: 5,
                      opacity: 0.9,
                      dashArray:
                        road.status === 'Restricted' ? '8 8' : undefined,
                    }}
                    eventHandlers={{
                      click: () =>
                        selectItem({ type: 'road', data: road }),
                    }}
                  >
                    <Tooltip>{road.corridorName} - {road.status}</Tooltip>
                    <Popup>
                      <strong>{road.corridorName}</strong>
                      <p>Status: {road.status}</p>
                      <p>{road.fromLocation} → {road.toLocation}</p>
                      <p>Distance: {road.distanceKm} km</p>
                      <button
                        className="text-blue-700 font-semibold text-xs"
                        onClick={() =>
                          selectItem({ type: 'road', data: road })
                        }
                      >
                        View details
                      </button>
                    </Popup>
                  </Polyline>
                ))}

            </MapContainer>

            {/* MAP LEGEND */}
            <div className="absolute bottom-3 left-3 right-3 z-[1000] bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl px-3 py-3 shadow-lg">

              <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">
                Map Legend
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] font-semibold text-slate-700">
                {showDisasters && (
                  <>
                    {[
                      ['#DC2626', 'Critical'],
                      ['#EA580C', 'High'],
                      ['#EAB308', 'Moderate'],
                      ['#16A34A', 'Low'],
                    ].map(([color, label]) => (
                      <span key={label} className="flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-full border border-white shadow-sm"
                          style={{ backgroundColor: color }}
                        />
                        {label}
                      </span>
                    ))}
                  </>
                )}

                {showVillages && <span>● Villages</span>}
                {showCentres && <span className="text-blue-700">● Relief Centres</span>}
                {showRoads && (
                  <>
                    <span className="text-green-700">━ Open</span>
                    <span className="text-yellow-600">┅ Restricted</span>
                    <span className="text-red-600">━ Blocked</span>
                  </>
                )}
              </div>
            </div>

          </div>

          {/* INFORMATION PANEL */}
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#E6EEF8] p-5 bg-white flex flex-col justify-between">

            {selected?.type === 'disaster' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                  <MapPin className="w-3.5 h-3.5" />
                  Disaster Telemetry
                </div>

                <div>
                  <p className="font-mono text-xs text-[#5B7290]">
                    {selected.data.code}
                  </p>
                  <h4 className="mt-1 text-base font-semibold text-[#0B1F3A]">
                    {selected.data.title}
                  </h4>
                  <p className="mt-1 text-xs text-[#4A6282]">
                    {selected.data.district} · {selected.data.region}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E6EEF8] space-y-3 text-xs">
                  <p>Type: {selected.data.type}</p>
                  <p>Severity: <StatusText status={selected.data.severity} /></p>
                  <p>Status: <StatusText status={selected.data.status} /></p>
                  <p>Affected Population: {selected.data.affectedPopulation.toLocaleString()}</p>
                  <p>Villages Impacted: {selected.data.villagesImpacted}</p>
                  <p>Reading: {selected.data.windOrWaterMetric}</p>
                  <p>
                    Coordinates: {selected.data.coordinates.lat.toFixed(4)},
                    {' '}{selected.data.coordinates.lng.toFixed(4)}
                  </p>
                  <p>
                    Illustrative Impact Radius: {severityStyle(selected.data.severity).radius / 1000} km
                  </p>
                </div>
              </div>
            )}

            {selected?.type === 'village' && (
              <div className="space-y-4">
                <h4 className="font-semibold text-base text-[#0B1F3A]">
                  Village Information
                </h4>
                <p className="text-sm font-semibold">{selected.data.name}</p>
                <div className="space-y-3 text-xs">
                  <p>District: {selected.data.district}</p>
                  <p>Population: {selected.data.population.toLocaleString()}</p>
                  <p>Affected Population: {selected.data.affectedCount.toLocaleString()}</p>
                  <p>Severity: <StatusText status={selected.data.severity} /></p>
                  <p>Damage Score: {selected.data.damageScore}/100</p>
                  <p>Access: {selected.data.accessStatus}</p>
                  <p>Evacuation Progress: {selected.data.evacuationProgress}%</p>
                  <p>Priority Needs: {selected.data.priorityNeeds.join(', ')}</p>
                </div>
              </div>
            )}

            {selected?.type === 'centre' && (
              <div className="space-y-4">
                <h4 className="font-semibold text-base text-[#0B1F3A]">
                  Relief Centre Information
                </h4>
                <p className="text-sm font-semibold">{selected.data.name}</p>
                <div className="space-y-3 text-xs">
                  <p>District: {selected.data.district}</p>
                  <p>Category: {selected.data.category}</p>
                  <p>Facility: {selected.data.facilityType}</p>
                  <p>Status: <StatusText status={selected.data.status} /></p>
                  <p>Capacity: {selected.data.capacity.toLocaleString()}</p>
                  <p>Occupied: {selected.data.occupied.toLocaleString()}</p>
                  <p>Food Remaining: {selected.data.foodDaysRemaining} days</p>
                  <p>Water: {selected.data.waterLitres.toLocaleString()} litres</p>
                  <p>Facilities: {selected.data.facilities.join(', ')}</p>
                  <p>Coordinator: {selected.data.coordinatorName}</p>
                </div>
              </div>
            )}

            {selected?.type === 'road' && (
              <div className="space-y-4">
                <h4 className="font-semibold text-base text-[#0B1F3A]">
                  Road Route Information
                </h4>
                <p className="text-sm font-semibold">{selected.data.corridorName}</p>
                <div className="space-y-3 text-xs">
                  <p>From: {selected.data.fromLocation}</p>
                  <p>To: {selected.data.toLocation}</p>
                  <p>District: {selected.data.district}</p>
                  <p>Distance: {selected.data.distanceKm} km</p>
                  <p>Status: <StatusText status={selected.data.status} /></p>
                  <p>Vehicle Class: {selected.data.vehicleClass}</p>
                  <p>Hazard: {selected.data.hazardNote}</p>
                  <p>
                    Estimated Clearance: {
                      selected.data.estimatedClearanceHours === null
                        ? 'Not required'
                        : `${selected.data.estimatedClearanceHours} hours`
                    }
                  </p>
                </div>
              </div>
            )}

            {!selected && (
              <p className="text-xs text-[#5B7290]">
                Select a marker or route on the map to view its details.
              </p>
            )}

            <div className="mt-5 pt-3 border-t border-[#E6EEF8] flex items-center justify-between text-[11px] text-[#5B7290]">
              <span>Satellite GIS View</span>
              <span className="font-mono">Demo Data</span>
            </div>

          </div>
        </div>
      </div>
    );
  };
