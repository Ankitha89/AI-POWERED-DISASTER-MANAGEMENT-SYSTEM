# Member 3 – Core Backend and Database Management

## Project
AI-Powered Multi-Disaster Monitoring and Dynamic Resource Allocation System

## Contribution Overview
Verified backend authentication, role-based authorization, database security, disaster management, ground report validation and API integration using Flask, Python and Supabase.

## 1. Authentication and Authorization

- Government login verified.
- Citizen login verified.
- Approved government authorization verified.
- Approved citizen authorization verified.
- Citizen access to government authorization functions denied.

## 2. Disaster Management

- Government CRUD operations successfully tested.
- Active disaster and affected village registration verified.
- Resolved, closed, missing and nonexistent disaster references rejected.
- Protected assessment fields remain NULL during village registration.
- All seven registration security tests passed.
- Temporary test records successfully removed.

## 3. Ground Report Management

- All eight ground report validator tests passed.
- Approved report validation verified.
- Unapproved and rejected report blocking verified.
- Modified assessment data detection verified.
- Citizen report options API verified.

## 4. Ground Report Verification Security

- Citizen approval requests rejected with HTTP 403.
- Citizen rejection requests rejected with HTTP 403.
- Existing government verification implementation reviewed.

## 5. Database Security

Row Level Security confirmed on:

- profiles
- disasters
- affected_villages
- ground_reports

Citizen report isolation testing returned two owned reports and zero reports belonging to other users.

Government report visibility testing returned 19 reports belonging to two distinct owners.

## 6. API and Database Integration

Disaster data API tests:

| Test | HTTP status | Result |
|---|---|---|
| Missing authentication | 401 | Passed |
| Invalid token | 401 | Passed |
| Valid authentication | 200 | Passed |

Linked database verification:

| Entity | Records |
|---|---:|
| Disasters | 1 |
| Affected villages | 2 |
| Roads | 4 |
| Relief centres | 2 |
| Inventory | 6 |

## 7. Contribution Files

- test_ground_report_validator.py
- test_citizen_authorization.py
- test_citizen_rls.py
- test_government_report_visibility.py
- test_citizen_report_api.py
- test_citizen_verification_security.py

## 8. Remaining Verification

- New citizen registration.
- Account approval workflow.
- Pending account access restrictions.
- Live citizen ground report submission.
- Government report approval and rejection.
- Database approval and validation function inspection.

## Conclusion

Backend authentication, approved-account authorization, disaster management, linked database retrieval and selected database security mechanisms were successfully tested. Remaining verification activities require further testing before the complete backend can be certified.## Additional Backend Verification Results

| Verification | Result |
|---|---|
| Pending account authentication restrictions | Passed |
| Pending account government access prevention | Passed |
| Pending account ground report access prevention | Passed |
| Registration function inspection | Passed |
| Registration trigger existence | Confirmed |
| Ground report database constraints | 12 constraints inspected |
| Ground report village-disaster relationships | 19/19 valid |
| Approved report verification metadata | 12/12 valid |
| Rejected report verification metadata | 3/3 valid |
| Pending report metadata | 4/4 valid |
| Approved village data consistency | 10/10 checks passed |

### Outstanding Verification

- Live citizen registration is blocked by the Supabase email rate limit.
- Account approval workflow requires further testing.
- Live citizen report submission requires isolated test records.
- Live government approval and rejection require further testing.

No existing database functions, constraints or operational records were modified during these additional checks.## Final Integration Status

Member 1 and Member 2 integration has been completed, as confirmed by the team.

### Team-Verified Functionality

The following functionality has already been successfully tested by Member 4 and Member 2:

- Citizen ground report submission.
- Government report approval and rejection.
- Affected village data updates.
- Severity assessment.
- Frontend and backend integration.

These tests do not require repetition unless subsequent changes affect their implementation.

### Remaining Member 3 Verification

| Task | Status |
|---|---|
| Citizen registration | Blocked by Supabase email rate limit |
| Pending account approval | Awaiting verification |
| Secure affected village registration | Authorized registration method needs verification |
| Direct database modification security | Direct village insertion blocked; further checks pending |
| Temporary test record cleanup | Pending |
| Final documentation | Prepared; awaiting final results |
| Final GitHub commit and push | Pending |

### Data Protection

Existing Ballari Flood demonstration records must be preserved. Completed frontend and AI modules must remain unchanged. Database security policies and permissions must not be weakened.

### Temporary Test Record

Disaster: TEST-MEMBER3-36dad303

Disaster ID: 36dad303-ad13-487e-bca7-24ed07185476

Cleanup remains pending. The attempted temporary village insertion failed, and its absence was confirmed.

## Final Team Verification - December 24, 2026

### Account Approval Verification

All seven live tests passed:

- Dedicated pending applicant verification.
- Pending applicant self-approval prevention.
- Unauthorized citizen approval prevention.
- Government privilege escalation prevention.
- Mismatched requested role prevention.
- Authorized volunteer account approval.
- Duplicate account approval prevention.

The temporary applicant was restored to its original
pending government applicant state.

### Secure Village Registration and Database Security

All 16 live tests passed:

- Government disaster creation.
- Authorized village registration.
- Protected assessment fields remain NULL.
- Initial village row version verification.
- Unauthorized citizen insertion prevention.
- Pending applicant insertion prevention.
- Protected assessment field insertion prevention.
- Direct government assessment update prevention.
- Direct citizen village update prevention.
- Direct profile privilege escalation prevention.
- Ground report ownership and pending defaults.
- Direct citizen report approval prevention.
- Direct government report approval prevention.
- Unauthorized ground report deletion prevention.
- Village data integrity verification.
- Ground report verification data integrity.

An additional check confirmed that unauthorized
village insertion attempts created no records.

Citizen and pending applicant insertion attempts
were rejected by the registration trigger with
SQLSTATE 23503. Other tested permission violations
returned SQLSTATE 42501.

### Database Security Hardening

The following unnecessary privileges were revoked
from anon and authenticated on public.disasters:

- TRUNCATE
- TRIGGER
- REFERENCES

Applied SQL:

REVOKE TRUNCATE, TRIGGER, REFERENCES
ON TABLE public.disasters
FROM anon, authenticated;

All six effective privilege checks returned false.
Existing RLS policies and CRUD grants were preserved.
Subsequent government disaster creation and deletion
were successfully verified.

### Temporary Data Cleanup

All isolated test records were removed.

- Remaining temporary disasters: 0
- Remaining temporary villages: 0
- Remaining temporary ground reports: 0

The existing Ballari Flood demonstration records
were not targeted by the cleanup operation.

### Final Verification Summary

- Account approval tests: 7/7 passed.
- Village registration and security tests: 16/16 passed.
- Total additional live tests: 23/23 passed.
- Temporary account restoration: Completed.
- Temporary record cleanup: Completed.
- Database privilege correction: Completed.

Previously verified citizen reporting, government
approval and rejection, and severity assessment
results remain applicable to the unchanged
operational implementation.

New citizen registration remains deferred due to
the Supabase email rate limit.

Member 3 development and planned verification
for the current demonstration scope are complete.
Final combined system regression testing remains
pending.

These results do not constitute comprehensive
database security certification.
