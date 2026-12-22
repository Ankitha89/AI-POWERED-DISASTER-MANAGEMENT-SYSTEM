import type {
    SupabaseDisasterData,
    DatabaseSeverity,
  } from '../types/supabase';
  
  import type {
    SeverityLevel,
    RoadStatus,
  } from '../types/disaster';
  
  export function mapSeverity(
    severity: DatabaseSeverity | null
  ): SeverityLevel | null {
    switch (severity) {
      case 'critical':
        return 'Critical';
  
      case 'high':
        return 'High';
  
      case 'medium':
        return 'Moderate';
  
      case 'low':
        return 'Low';
  
      default:
        return null;
    }
  }
  
  export function mapRoadStatus(
    status: string | null
  ): RoadStatus | null {
    switch (status) {
      case 'open':
        return 'Open';
  
      case 'restricted':
        return 'Restricted';
  
      case 'blocked':
        return 'Blocked';
  
      default:
        return null;
    }
  }
  
  export function mapCoordinates(
    latitude: number | null,
    longitude: number | null
  ) {
    if (
      typeof latitude !== 'number' ||
      typeof longitude !== 'number' ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      return null;
    }
  
    return {
      lat: latitude,
      lng: longitude,
    };
  }
  
  function sumKnownValues(
    values: (number | null)[]
  ): number | null {
    if (values.some(value => value === null)) {
      return null;
    }
  
    return values.reduce<number>(
      (total, value) => total + (value ?? 0),
      0
    );
  }
  
  export function validateRowVersion(
  version: unknown
): number {
  if (
    typeof version !== 'number' ||
    !Number.isSafeInteger(version) ||
    version < 1 ||
    version > 2147483647
  ) {
    throw new Error(
      'Invalid village row version. Refresh the village data.'
    );
  }

  return version;
}

export function mapDisasterData(
    data: SupabaseDisasterData
  ) {
    const villages = data.affected_villages.map(village => ({
      id: village.id,
      disasterId: village.disaster_id,
      name: village.village_name,
      district: village.district,
      population: village.population,
      affectedCount: village.affected_population,
      injuredPeople: village.injured_people,
      infrastructureDamage: village.infrastructure_damage,
      hazardIntensity: village.hazard_intensity,
      severity: mapSeverity(village.severity),
      approvedReportId: village.approved_report_id,
      rowVersion: validateRowVersion(village.row_version),
      hasApprovedReportReference:
        Boolean(village.approved_report_id),
      coordinates: mapCoordinates(
        village.latitude,
        village.longitude
      ),
      createdAt: village.created_at,
    }));
  
    const disasters = data.disasters.map(disaster => {
      const relatedVillages = villages.filter(
        village => village.disasterId === disaster.id
      );
  
      return {
        id: disaster.id,
        title: disaster.name,
        type: disaster.disaster_type,
        description: disaster.description,
        location: disaster.location,
        severity: mapSeverity(disaster.severity),
        status: disaster.status,
        villagesImpacted: relatedVillages.length,
  
        affectedPopulation:
          relatedVillages.length > 0
            ? sumKnownValues(
                relatedVillages.map(
                  village => village.affectedCount
                )
              )
            : null,
  
        coordinates: null,
        createdAt: disaster.created_at,
      };
    });
  
    const reliefCentres = data.relief_centres.map(
      centre => ({
        id: centre.id,
        name: centre.centre_name,
        location: centre.location,
        capacity: centre.capacity,
        occupied: centre.current_occupancy,
        status: centre.status,
        contactPhone: centre.contact_number,
  
        availableCapacity:
          centre.capacity !== null &&
          centre.current_occupancy !== null
            ? Math.max(
                0,
                centre.capacity - centre.current_occupancy
              )
            : null,
  
        coordinates: mapCoordinates(
          centre.latitude,
          centre.longitude
        ),
      })
    );
  
    const roads = data.roads.map(road => {
      const village = villages.find(
        item => item.id === road.village_id
      );
  
      const centre = reliefCentres.find(
        item => item.id === road.relief_centre_id
      );
  
      return {
        id: road.id,
        corridorName: road.road_name,
        villageId: road.village_id,
        reliefCentreId: road.relief_centre_id,
        fromLocation: village?.name ?? null,
        toLocation: centre?.name ?? null,
        distanceKm: road.distance_km,
        status: mapRoadStatus(road.accessibility),
        alternativeRoute: road.alternative_route,
        fromCoords: village?.coordinates ?? null,
        toCoords: centre?.coordinates ?? null,
      };
    });
  
    const resources = data.inventory.map(resource => {
      const centre = reliefCentres.find(
        item => item.id === resource.relief_centre_id
      );
  
      return {
        id: resource.id,
        reliefCentreId: resource.relief_centre_id,
        name: resource.resource_name,
        warehouse: centre?.name ?? null,
        availableQty: resource.quantity,
        unit: resource.unit,
        updatedAt: resource.updated_at,
      };
    });
  
    return {
      disasters,
      villages,
      reliefCentres,
      roads,
      resources,
    };
  }
  
  export type LiveDisasterData = ReturnType<
    typeof mapDisasterData
  >;