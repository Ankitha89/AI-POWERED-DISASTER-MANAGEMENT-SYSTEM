# Citizen Ground Reporting - Database Handoff

Prepared by: Member 4
Date: 22 December 2026
For: Member 3 - Core Backend and Database

## Database changes already applied

### 1. Ground report INSERT policy

Policy: Authorized users can submit ground reports

Allowed approved roles:
- government
- volunteer
- citizen

Required conditions:
- submitted_by = auth.uid()
- status = pending
- verified_by IS NULL
- verified_at IS NULL
- verification_notes IS NULL

### 2. Ground report SELECT policy

Policy: Citizens and volunteers can view own ground reports

Approved citizens and volunteers can retrieve only
reports where submitted_by = auth.uid().

Existing government report visibility is preserved.

### 3. Database validation trigger

Function: public.validate_ground_report()
Trigger: validate_ground_report_before_insert

Added citizen to the existing permitted actor roles:
- government
- volunteer
- citizen

Existing validations preserved:
- Authenticated report ownership
- Pending initial status
- Active disaster requirement
- Correct village-disaster relationship
- Population validation
- Description validation

### 4. Government verification

Existing verify_ground_report RPC preserved.

Approval:
- Updates ground report status
- Updates affected village data
- Recalculates severity
- Records approved report reference

Rejection:
- Updates ground report status
- Records verifier and rejection notes
- Preserves the existing village record
- Preserves severity and approved report reference

### 5. Database structure

No new tables or columns were required.
No new database grants were required.
Existing government permissions were preserved.

### 6. Backend authorization

Flask citizen reporting APIs allow approved
government and citizen accounts.

Existing volunteer database permissions remain intact.

### 7. Testing completed

- Authorization: 8/8
- Citizen submission: 11/11
- Government approval: 13/13
- Disaster and village options: 12/12
- Government rejection: 14/14
- Simulated API error handling: 4/4

Total: 62 successful checks, including repeated
authentication checks.

### 8. Integration precautions

These changes are already applied to shared Supabase.

Do not recreate or overwrite the policies and trigger
without coordinating with Member 4.

Existing broader disaster and village SELECT policies
were not modified.

This document records applied changes.
It is not an executable database migration.
