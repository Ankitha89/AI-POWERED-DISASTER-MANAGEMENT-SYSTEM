import assert from 'node:assert/strict';

import {
  mapSeverity,
  mapRoadStatus,
  mapCoordinates,
  mapDisasterData,
} from '../src/services/dataMapper';

import type {
  SupabaseDisasterData,
} from '../src/types/supabase';

// Test 1: Severity mapping
assert.equal(mapSeverity('critical'), 'Critical');
assert.equal(mapSeverity('high'), 'High');
assert.equal(mapSeverity('medium'), 'Moderate');
assert.equal(mapSeverity('low'), 'Low');
assert.equal(mapSeverity(null), null);

console.log('PASS: Severity mapping');

// Test 2: Road status mapping
assert.equal(mapRoadStatus('open'), 'Open');
assert.equal(mapRoadStatus('blocked'), 'Blocked');
assert.equal(mapRoadStatus('restricted'), 'Restricted');
assert.equal(mapRoadStatus(null), null);

console.log('PASS: Road status mapping');

// Test 3: Coordinate validation
assert.deepEqual(
  mapCoordinates(15.1394, 76.9214),
  { lat: 15.1394, lng: 76.9214 }
);

assert.equal(mapCoordinates(null, null), null);
assert.equal(mapCoordinates(100, 76), null);
assert.equal(mapCoordinates(15, 200), null);
assert.equal(mapCoordinates(NaN, 76), null);

console.log('PASS: Coordinate validation');

// Test 4: Sample database records
const sampleData: SupabaseDisasterData = {
  disasters: [
    {
      id: 'disaster-1',
      name: 'TEST Flood',
      disaster_type: 'Flood',
      description: 'Mapper test',
      severity: 'critical',
      location: 'Ballari',
      status: 'active',
      created_by: null,
      created_at: null,
    },
  ],

  affected_villages: [
    {
      id: 'village-1',
      disaster_id: 'disaster-1',
      village_name: 'TEST Village A',
      district: 'Ballari',
      population: 1000,
      affected_population: 850,
      injured_people: 70,
      infrastructure_damage: 8.5,
      hazard_intensity: 9,
      severity: 'critical',
      approved_report_id: 'report-1',
      row_version: 1,
      latitude: 15.1394,
      longitude: 76.9214,
      created_at: null,
    },
  ],

  relief_centres: [
    {
      id: 'centre-1',
      centre_name: 'TEST Relief Centre A',
      location: 'Ballari',
      capacity: 1000,
      current_occupancy: 300,
      contact_number: null,
      status: 'active',
      latitude: 15.15,
      longitude: 76.93,
      created_at: null,
    },
  ],

  roads: [
    {
      id: 'road-1',
      road_name: 'TEST Road',
      village_id: 'village-1',
      relief_centre_id: 'centre-1',
      accessibility: 'open',
      distance_km: 5,
      alternative_route: null,
      created_at: null,
    },
  ],

  inventory: [
    {
      id: 'inventory-1',
      relief_centre_id: 'centre-1',
      resource_name: 'Food',
      quantity: 1500,
      unit: 'meals',
      updated_at: null,
    },
  ],
};

const result = mapDisasterData(sampleData);

// Test 5: Disaster mapping
assert.equal(result.disasters[0].title, 'TEST Flood');
assert.equal(result.disasters[0].affectedPopulation, 850);
assert.equal(result.disasters[0].villagesImpacted, 1);
assert.equal(result.disasters[0].coordinates, null);

console.log('PASS: Disaster mapping');

// Test 6: Village mapping
assert.equal(result.villages[0].name, 'TEST Village A');
assert.equal(result.villages[0].severity, 'Critical');
assert.equal(result.villages[0].injuredPeople, 70);
assert.equal(result.villages[0].infrastructureDamage, 8.5);
assert.equal(
  result.villages[0].hasApprovedReportReference,
  true
);

console.log('PASS: Village mapping');

// Test 7: Relief centre mapping
assert.equal(result.reliefCentres[0].availableCapacity, 700);

console.log('PASS: Relief centre mapping');

// Test 8: Road connections
assert.equal(result.roads[0].fromLocation, 'TEST Village A');
assert.equal(result.roads[0].toLocation, 'TEST Relief Centre A');
assert.equal(result.roads[0].status, 'Open');

assert.deepEqual(
  result.roads[0].fromCoords,
  result.villages[0].coordinates
);

assert.deepEqual(
  result.roads[0].toCoords,
  result.reliefCentres[0].coordinates
);

console.log('PASS: Road mapping and connections');

// Test 9: Inventory mapping
assert.equal(result.resources[0].availableQty, 1500);
assert.equal(result.resources[0].unit, 'meals');
assert.equal(result.resources[0].warehouse, 'TEST Relief Centre A');

console.log('PASS: Inventory mapping');

// Test 10: Missing ground report data
const incompleteData = structuredClone(sampleData);

incompleteData.affected_villages[0].affected_population = null;
incompleteData.affected_villages[0].injured_people = null;
incompleteData.affected_villages[0].severity = null;
incompleteData.affected_villages[0].approved_report_id = null;
incompleteData.affected_villages[0].latitude = null;

const incompleteResult = mapDisasterData(incompleteData);

assert.equal(incompleteResult.villages[0].affectedCount, null);
assert.equal(incompleteResult.villages[0].injuredPeople, null);
assert.equal(incompleteResult.villages[0].severity, null);
assert.equal(incompleteResult.villages[0].coordinates, null);
assert.equal(incompleteResult.disasters[0].affectedPopulation, null);
assert.equal(incompleteResult.roads[0].fromCoords, null);
assert.equal(
  incompleteResult.villages[0].hasApprovedReportReference,
  false
);

console.log('PASS: Missing data handling');

// Test 11: Empty database
const emptyResult = mapDisasterData({
  disasters: [],
  affected_villages: [],
  relief_centres: [],
  roads: [],
  inventory: [],
});

assert.deepEqual(emptyResult, {
  disasters: [],
  villages: [],
  reliefCentres: [],
  roads: [],
  resources: [],
});

console.log('PASS: Empty database handling');

console.log('\nALL DATA MAPPER TESTS PASSED.');