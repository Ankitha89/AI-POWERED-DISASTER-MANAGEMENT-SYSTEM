# Citizen Frontend Integration Guide

Prepared by: Member 4
For: Member 2
Date: 22 December 2026

## 1. Required frontend workflow

Citizen login
-> Select active disaster
-> Select associated village
-> Enter ground report information
-> Submit report
-> View report status

Only approved citizen accounts can access
the citizen reporting APIs.

## 2. Backend configuration

Base URL:
http://localhost:5001/api

All requests require:
Authorization: Bearer <Supabase access token>
Content-Type: application/json

Reuse requestLiveApi from:
frontend/src/services/liveApi.ts

Do not hardcode access tokens or credentials.

## 3. Retrieve active disasters and villages

GET /api/citizen/report-options

Response structure:

{
  "status": "success",
  "data": {
    "disasters": [
      {
        "id": "disaster-uuid",
        "name": "Disaster name",
        "disaster_type": "flood",
        "location": "Location",
        "status": "active"
      }
    ],
    "villages": [
      {
        "id": "village-uuid",
        "disaster_id": "disaster-uuid",
        "village_name": "Village name",
        "district": "District",
        "population": 1000
      }
    ]
  }
}

Filter villages using the selected disaster ID.

Reset the selected village whenever the
selected disaster changes.

Handle empty disaster and village lists.

## 4. Submit ground report

POST /api/disasters/{disasterId}/ground-reports

Request body:

{
  "village_id": "selected-village-uuid",
  "affected_population": 300,
  "injured_people": 20,
  "infrastructure_damage": 5,
  "hazard_intensity": 6,
  "description": "Ground situation description"
}

Validation:
- Affected population must be a non-negative integer.
- Affected population cannot exceed village population
  when the population is known.
- Injured people must be a non-negative integer.
- Injured people cannot exceed affected population.
- Infrastructure damage must be between 0 and 10.
- Hazard intensity must be between 0 and 10.
- Description is optional, maximum 2000 characters.

Successful response: HTTP 201

Response includes:
- status
- message
- verification_status
- data containing the submitted report

The initial report status is pending.

Do not send submitted_by, status, verified_by
or other server-controlled fields.

## 5. Retrieve citizen reports

GET /api/disasters/{disasterId}/ground-reports

Optional filters:
?status=pending
?status=approved
?status=rejected

Response structure:

{
  "status": "success",
  "disaster_id": "disaster-uuid",
  "total_reports": 1,
  "ground_reports": []
}

The ground_reports array contains the citizen's
own matching report records.

Display:
- Report ID
- Village
- Submitted date and time
- Affected population
- Injured people
- Report status
- Verification notes, when available

Status display:
- Pending: Amber
- Approved: Green
- Rejected: Red

Refresh report history after successful submission.
Provide a refresh option for verification updates.

## 6. Existing reusable frontend files

frontend/src/services/liveApi.ts
frontend/src/services/groundReportService.ts
frontend/src/types/groundReports.ts
frontend/src/components/groundReports/GroundReportForm.tsx

Reuse existing functions where suitable.

Do not duplicate report validation or
authentication logic unnecessarily.

## 7. Error handling

HTTP 400: Invalid report input
HTTP 401: Authentication required or expired session
HTTP 403: Access denied
HTTP 500: Backend service failure

Display appropriate user-friendly messages.

Disable the submit button while submitting.
Prevent duplicate submissions.
Preserve entered values when submission fails.

## 8. Authorization restrictions

Citizens cannot:
- Approve or reject reports
- Access government AI endpoints
- Retrieve another citizen's ground reports
- Directly modify verified village assessments

Government approval automatically updates
village data and recalculates severity.

Government rejection preserves village data.

## 9. Frontend scope

Enable the citizen reporting page for approved citizens.

Preserve government pages and existing role checks.
Do not globally disable deferred page previews.

Do not implement unrelated NGO, QR, volunteer,
donation or analytics features for this demonstration.

## 10. Backend testing status

58/58 live integration checks passed.
4/4 simulated error handling checks passed.

Frontend integration and browser-based testing
are still pending.

Coordinate shared frontend service changes
with Member 4 before merging.
