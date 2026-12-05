# RENALIS — Sprint 1 Database Requirements Analysis

> [!IMPORTANT]
> **Status Notice (Phase 3.5C):** This Phase 3.5A requirements analysis has been consolidated—together with all 22 approved Phase 3.5B decisions and the three foundational project documents—into the authoritative Sprint 1 database specification at [sprint-1-database-specification.md](file:///e:/renalis/docs/database/sprint-1-database-specification.md). The original analysis and historical findings below are preserved for traceability.

**Phase:** 3.5A (Database Requirements Analysis — Pre-Implementation)  
**Primary Reference:** [Renalis_Sprint1_System_Design.pdf](file:///e:/renalis/project_documents/Renalis_Sprint1_System_Design.pdf) (Version 1.0, 28 November 2026)  
**Repository Rules & Config Inspected:**
- [AGENTS.md](file:///e:/renalis/AGENTS.md)
- [.agents/rules/database.md](file:///e:/renalis/.agents/rules/database.md)
- [.agents/rules/backend.md](file:///e:/renalis/.agents/rules/backend.md)
- [compose.yaml](file:///e:/renalis/compose.yaml)
- [.env.example](file:///e:/renalis/.env.example)
- [backend/pyproject.toml](file:///e:/renalis/backend/pyproject.toml)
- [backend/alembic.ini](file:///e:/renalis/backend/alembic.ini)
- [backend/alembic/env.py](file:///e:/renalis/backend/alembic/env.py)

> [!NOTE]
> **Classification Legend Used Throughout This Document:**
> - **Source Requirement:** Explicitly specified in `Renalis_Sprint1_System_Design.pdf` or repository rules.
> - **Technical Observation:** Architectural, concurrency, security, or schema behavior identified by inspecting the SQL skeletons and repository configuration.
> - **Proposed Recommendation:** Engineering approach proposed to satisfy source requirements safely without inventing clinical rules.
> - **Supervisor Approval Required:** Unresolved ambiguity, missing specification, or Day-1 assumption requiring explicit sign-off before implementation.

---

## 1. Scope Summary

**Source Requirement:** Sprint 1 (*"Patient & Dialysis Session Management"*, Days 1–14) establishes PostgreSQL 16 as the **authoritative clinical and operational rule engine** (Architecture Option A — DB-authoritative modular monolith). FastAPI (`psycopg` 3) acts as a thin transport layer calling database procedures, functions, and views, while React renders read-only computed outputs and translates `SQLSTATE` error codes (`RN001`–`RN009`) into user-facing messages.

### MoSCoW Classification (Database Scope)

| Priority | Database Deliverables (Source Requirement) |
|---|---|
| **MUST** | Extensions (`pg_trgm`); 7 ENUM types; 6 core tables (`patient`, `patient_comorbidity`, `medical_staff`, `dialysis_machine`, `dialysis_session`, `clinical_audit_log`); all column/table `CHECK`, `UNIQUE`, `FK`, and partial unique indexes; `trg_enforce_session_safety_rules`; `trg_touch_updated_at`; procedures (`schedule_session`, `initiate_dialysis_session`, `finalize_and_close_session` v1, `cancel_session`, `complete_sterilization`, `set_machine_maintenance`); functions (`get_optimal_available_machine`, `get_recommended_duration_min`); roles and grants (`renalis_owner`, `renalis_app`, `renalis_readonly`); numbered Alembic migrations and seed data. |
| **SHOULD** | `pre_session_assessment` table (optional 1:0..1 with `dialysis_session`, marked `*` in ERD); generic row-level audit trigger `trg_audit_row` on `patient`, `patient_comorbidity`, and `dialysis_session` writing to `clinical_audit_log`; reporting views (`vw_machine_board`, `vw_patient_summary`, `vw_live_ward_monitor` v1). |
| **COULD** | `pg_notify('renalis_events', ...)` emissions on session start and close (no consumer in Sprint 1; Sprint 2 prerequisite). |
| **WON'T** | Sprint 2–7 objects: `telemetry_reading`, `symptom_catalog`, `session_symptom_log`, `detection_rule`, `complication_alert`, `clinical_intervention`, CEP scoring/deviation functions, `record_clinical_intervention`, `trg_evaluate_telemetry_stream`, statement-level audit triggers, analytics queries, and 100k-row performance benchmarks. |

> [!IMPORTANT]
> Per Section 2.2 and Section 4 of the reference design, proposed additive columns (marked `*` in Figure 3) and the optional `pre_session_assessment` table require Day-1 supervisor sign-off and are explicitly flagged rather than silently promoted to mandatory requirements.

---

## 2. Entity Catalogue

**Source Requirement:** All table and column names use `lower snake_case` and singular table names. Surrogate primary keys use `BIGINT GENERATED ALWAYS AS IDENTITY`. Section 4.1 states that every table has `created_at` and mutable tables also have `updated_at` (maintained by `trg_touch_updated_at`).

### 2.1 `patient` (MUST)

Stores core patient demographics, clinical baselines, and Sprint 1 screening/access metadata. Clinical records are never hard-deleted (`is_active` soft delete).

| Column | Type | Nullability (Source) | Default | Constraints / Notes | Proposed `*` |
|---|---|---|---|---|---|
| `patient_id` | `BIGINT` | `NOT NULL` | `GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | No |
| `full_name` | `VARCHAR(120)` | `NOT NULL` | — | Must not be blank (e.g., `length(btrim(full_name)) > 0`) | No |
| `date_of_birth` | `DATE` | `NOT NULL` | — | `CHECK (date_of_birth BETWEEN DATE '1900-01-01' AND CURRENT_DATE)` | No |
| `blood_group` | `blood_group_t` | `NOT NULL` | — | ENUM (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`) | No |
| `dry_weight_kg` | `NUMERIC(5,2)` | `NOT NULL` | — | `CHECK (dry_weight_kg BETWEEN 20 AND 250)` | No |
| `rolling_baseline_sbp` | `SMALLINT` | `NULL` | `NULL` | `CHECK (rolling_baseline_sbp BETWEEN 60 AND 250)` | No |
| `rolling_baseline_dbp` | `SMALLINT` | `NULL` | `NULL` | `CHECK (rolling_baseline_dbp BETWEEN 30 AND 150)`; table `CHECK` ensures `sbp > dbp` when both present | No |
| `hcv_status` | `hcv_status_t` | `NOT NULL` | `'UNKNOWN'` | ENUM (`NEGATIVE`, `POSITIVE`, `UNKNOWN`) | **Yes (`*`)** |
| `fistula_created_date` | `DATE` | `NULL` | `NULL` | Used for non-blocking 60-day readiness warning | **Yes (`*`)** |
| `is_active` | `BOOLEAN` | `NOT NULL` | `TRUE` | Soft-delete flag | **Yes (`*`)** |
| `created_at` | `TIMESTAMPTZ` | Unspecified in table summary | `now()` | General Section 4.1 rule | — |
| `updated_at` | `TIMESTAMPTZ` | Unspecified in table summary | `now()` | General Section 4.1 rule; maintained by `trg_touch_updated_at` | — |

### 2.2 `patient_comorbidity` (MUST)

Stores ICD-10 coded comorbidities per patient.

| Column | Type | Nullability (Source) | Default | Constraints / Notes | Proposed `*` |
|---|---|---|---|---|---|
| `patient_id` | `BIGINT` | `NOT NULL` (PK) | — | Composite `PK` part 1; `FK -> patient(patient_id) ON DELETE CASCADE` | No |
| `icd10_code` | `VARCHAR(8)` | `NOT NULL` (PK) | — | Composite `PK` part 2; `CHECK (icd10_code ~ '^[A-Z][0-9]{2}(\.[0-9A-Z]{1,4})?$')` | No |
| `condition_name` | Unspecified (`TEXT`/`VARCHAR`) | `NOT NULL` | — | Exact string type/length not specified in Section 4.1 | No |
| `diagnosed_date` | `DATE` | **Unspecified** | — | `CHECK (diagnosed_date <= CURRENT_DATE)` | No |
| `severity_class` | `severity_t` | **Unspecified** | — | ENUM (`MILD`, `MODERATE`, `SEVERE`) | No |
| `created_at` | `TIMESTAMPTZ` | Unspecified in table summary | `now()` | General Section 4.1 rule | — |
| `updated_at` | `TIMESTAMPTZ` | Unspecified in table summary | `now()` | General Section 4.1 rule | — |

### 2.3 `medical_staff` (MUST)

Stores clinical and administrative staff identities and roles.

| Column | Type | Nullability (Source) | Default | Constraints / Notes | Proposed `*` |
|---|---|---|---|---|---|
| `staff_id` | `BIGINT` | `NOT NULL` | `GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | No |
| `full_name` | Unspecified (`TEXT`/`VARCHAR`) | `NOT NULL` | — | Exact string type/length not specified in Section 4.1 | No |
| `clinical_role` | `staff_role_t` | `NOT NULL` | — | ENUM (`NURSE`, `NEPHROLOGIST`, `ADMIN`) | No |
| `license_no` | `VARCHAR(40)` | `NOT NULL` | — | `UNIQUE` | No |
| `shift_group` | `shift_t` | `NOT NULL` | — | ENUM (`MORNING`, `EVENING`, `NIGHT`) | No |
| `is_active` | `BOOLEAN` | **Unspecified** | `TRUE` | Active staff flag | No |
| `created_at` | `TIMESTAMPTZ` | Unspecified in table summary | `now()` | General Section 4.1 rule | — |
| `updated_at` | `TIMESTAMPTZ` | Unspecified in table summary | `now()` | General Section 4.1 rule | — |

### 2.4 `dialysis_machine` (MUST)

Stores dialysis machine inventory, bay assignment, lifecycle status, and service hours.

| Column | Type | Nullability (Source) | Default | Constraints / Notes | Proposed `*` |
|---|---|---|---|---|---|
| `machine_id` | `BIGINT` | `NOT NULL` | `GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | No |
| `serial_number` | `VARCHAR(60)` | `NOT NULL` | — | `UNIQUE` | No |
| `model_name` | Unspecified (`TEXT`/`VARCHAR`) | `NOT NULL` | — | Exact string type/length not specified in Section 4.1 | No |
| `bay_number` | `SMALLINT` | `NOT NULL` | — | `UNIQUE` (Assumption A3: one machine per bay) | No |
| `operational_status` | `machine_status_t` | `NOT NULL` | `'AVAILABLE'` | ENUM (`AVAILABLE`, `IN_USE`, `STERILIZING`, `MAINTENANCE`) | No |
| `total_operating_hours` | `NUMERIC(8,2)` | `NOT NULL` | `0` | `CHECK (total_operating_hours >= 0)` | No |
| `is_isolation_unit` | `BOOLEAN` | `NOT NULL` | `FALSE` | Dedicated HCV+ isolation unit flag | **Yes (`*`)** |
| `status_changed_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Drives sterilization cooldown in recommender | **Yes (`*`)** |
| `maintenance_limit_hours` | `NUMERIC(8,2)` | `NOT NULL` | `2000` | Service interval threshold | **Yes (`*`)** |
| `created_at` | `TIMESTAMPTZ` | Unspecified in table summary | `now()` | General Section 4.1 rule | — |
| `updated_at` | `TIMESTAMPTZ` | Unspecified in table summary | `now()` | General Section 4.1 rule | — |

### 2.5 `dialysis_session` (MUST)

Central workflow entity for scheduled, active, and closed dialysis sessions. Serves as parent table for Sprint 2–6 child tables.

| Column | Type | Nullability (Source) | Default | Constraints / Notes | Proposed `*` |
|---|---|---|---|---|---|
| `session_id` | `BIGINT` | `NOT NULL` | `GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | No |
| `patient_id` | `BIGINT` | `NOT NULL` | — | `FK -> patient(patient_id) ON DELETE RESTRICT` | No |
| `machine_id` | `BIGINT` | `NULL` | `NULL` | `FK -> dialysis_machine(machine_id) ON DELETE RESTRICT`; nullable while `SCHEDULED`, required when `ACTIVE` | No |
| `attending_nurse_id` | `BIGINT` | `NOT NULL` | — | `FK -> medical_staff(staff_id)` (role must be `NURSE`) | No |
| `supervising_doctor_id` | `BIGINT` | `NOT NULL` | — | `FK -> medical_staff(staff_id)` (role must be `NEPHROLOGIST`) | No |
| `scheduled_start` | `TIMESTAMPTZ` | `NOT NULL` | — | UTC timestamp | No |
| `planned_duration_min` | `SMALLINT` | `NOT NULL` | `240` | `CHECK (planned_duration_min BETWEEN 60 AND 480)` | **Yes (`*`)** |
| `actual_start` | `TIMESTAMPTZ` | `NULL` | `NULL` | Required when `ACTIVE` | No |
| `actual_end` | `TIMESTAMPTZ` | `NULL` | `NULL` | Required when `COMPLETED` or `ABORTED`; `actual_end > actual_start` | No |
| `session_status` | `session_status_t` | `NOT NULL` | `'SCHEDULED'` | ENUM (`SCHEDULED`, `ACTIVE`, `COMPLETED`, `ABORTED`, `CANCELLED`) | No |
| `pre_weight_kg` | `NUMERIC(5,2)` | `NULL` | `NULL` | `CHECK (pre_weight_kg BETWEEN 20 AND 250)`; required when `ACTIVE` | No |
| `post_weight_kg` | `NUMERIC(5,2)` | `NULL` | `NULL` | `CHECK (post_weight_kg BETWEEN 20 AND 250)`; required when `COMPLETED` | No |
| `target_uf_volume_ml` | `INTEGER` | `NULL` | `NULL` | `CHECK (target_uf_volume_ml >= 0)` | No |
| `active_alert_count` | `INTEGER` | `NOT NULL` | `0` | `CHECK (active_alert_count >= 0)` (Sprint 4 hook) | No |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Explicit in Section 6.3 | No |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Explicit in Section 6.3 | No |

### 2.6 `clinical_audit_log` (MUST)

Append-only audit trail capturing row-level changes as JSONB payloads.

| Column | Type | Nullability (Source) | Default | Constraints / Notes | Proposed `*` |
|---|---|---|---|---|---|
| `audit_id` | `BIGINT` | `NOT NULL` | `GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` | No |
| `table_name` | `TEXT` | **Unspecified** | — | Target table name | No |
| `operation_type` | `TEXT` | **Unspecified** | — | `CHECK (operation_type IN ('INSERT', 'UPDATE', 'DELETE'))` | No |
| `record_key` | `TEXT` | **Unspecified** | — | Primary key representation of changed row | No |
| `old_payload` | `JSONB` | `NULL` (implicit for `INSERT`) | `NULL` | Row state before `UPDATE`/`DELETE` | No |
| `new_payload` | `JSONB` | `NULL` (implicit for `DELETE`) | `NULL` | Row state after `INSERT`/`UPDATE` | No |
| `changed_by_role` | `TEXT` | **Unspecified** | — | Captured from `current_setting('renalis.role')` | No |
| `changed_at` | `TIMESTAMPTZ` | **Unspecified** | `now()` | Audit event timestamp | No |

*Privilege restriction (Source Requirement):* `UPDATE` and `DELETE` are revoked from every role.

### 2.7 `pre_session_assessment` (SHOULD — Proposed Optional Table `*`)

Captures the pre-dialysis checklist at session start (`1:0..1` with `dialysis_session`), providing baseline context for Sprint 3 CEP risk scoring.

| Column | Type | Nullability (Source) | Default | Constraints / Notes | Proposed `*` |
|---|---|---|---|---|---|
| `session_id` | `BIGINT` | `NOT NULL` (PK) | — | `PRIMARY KEY` and `FK -> dialysis_session(session_id)` | **Yes (`*`)** |
| `creatinine_mg_dl` | `NUMERIC(4,1)` | **Unspecified** | — | `CHECK (creatinine_mg_dl BETWEEN 0 AND 40)` | **Yes (`*`)** |
| `can_walk` | `BOOLEAN` | `NOT NULL` | — | Functional mobility | **Yes (`*`)** |
| `leg_edema` | `BOOLEAN` | `NOT NULL` | — | Fluid swelling in legs (see Section 8 on `Mild` vs `BOOLEAN`) | **Yes (`*`)** |
| `can_eat` | `BOOLEAN` | `NOT NULL` | — | Oral intake status | **Yes (`*`)** |
| `breathing_difficulty` | `BOOLEAN` | `NOT NULL` | — | Dyspnea check | **Yes (`*`)** |
| `jaundice_reported` | `BOOLEAN` | `NOT NULL` | — | Screening checklist answer | **Yes (`*`)** |
| `assessed_by_staff_id` | `BIGINT` | **Unspecified** | — | `FK -> medical_staff(staff_id)` (from `renalis.staff_id`) | **Yes (`*`)** |
| `assessed_at` | `TIMESTAMPTZ` | **Unspecified** | `now()` | Assessment timestamp | **Yes (`*`)** |

### 2.8 Incomplete Column Specifications (Technical Observation)

The reference document omits explicit nullability or string length bounds for several columns. These are **not** inferred as `NOT NULL` here and require confirmation before migration authoring:

- **`patient_comorbidity`:** `condition_name` lacks a `VARCHAR(n)`/`TEXT` type declaration (only `NOT NULL` is stated); `diagnosed_date` and `severity_class` have no nullability specified in Section 4.1.
- **`medical_staff`:** `full_name` lacks a `VARCHAR(n)`/`TEXT` type declaration (only `NOT NULL` is stated); `is_active` specifies `BOOLEAN DEFAULT TRUE` without explicit `NOT NULL`.
- **`dialysis_machine`:** `model_name` lacks a `VARCHAR(n)`/`TEXT` type declaration (only `NOT NULL` is stated).
- **`clinical_audit_log`:** `table_name`, `operation_type`, `record_key`, `changed_by_role`, and `changed_at` do not explicitly state `NOT NULL` in Section 4.1 (though `NOT NULL` is standard for non-payload audit metadata if approved).
- **`pre_session_assessment`:** `creatinine_mg_dl`, `assessed_by_staff_id`, and `assessed_at` do not explicitly state `NOT NULL` in Section 4.1.
- **`created_at` / `updated_at`:** Section 4.1 prose states every table has `created_at` and mutable tables have `updated_at`, but omits them from the summary table for all tables except `dialysis_session` (Section 6.3).

---

## 3. Relationship Analysis

| Parent Entity | Child Entity | Relationship / Cardinality | Keys & Mapping | Optionality | Delete / Update Behavior |
|---|---|---|---|---|---|
| `patient` | `patient_comorbidity` | `1 : N` | `patient_comorbidity.patient_id -> patient.patient_id`; composite PK `(patient_id, icd10_code)` | Child requires parent; patient may have 0..N comorbidities | `ON DELETE CASCADE` (Section 4.1) |
| `patient` | `dialysis_session` | `1 : N` | `dialysis_session.patient_id -> patient.patient_id` | Child requires parent (`NOT NULL`); patient may have 0..N sessions | `ON DELETE RESTRICT` (Section 4.1, 6.3) |
| `dialysis_machine` | `dialysis_session` | `1 : N` | `dialysis_session.machine_id -> dialysis_machine.machine_id` | Optional on `SCHEDULED` (`NULL` allowed); mandatory on `ACTIVE` (`ck_active_cols`) | `ON DELETE RESTRICT` (Section 4.1, 6.3) |
| `medical_staff` | `dialysis_session` (attending nurse) | `1 : N` | `dialysis_session.attending_nurse_id -> medical_staff.staff_id` | Mandatory (`NOT NULL`); role must be `NURSE` via trigger | Default (`NO ACTION` / `RESTRICT` — not explicitly stated) |
| `medical_staff` | `dialysis_session` (supervising doctor) | `1 : N` | `dialysis_session.supervising_doctor_id -> medical_staff.staff_id` | Mandatory (`NOT NULL`); role must be `NEPHROLOGIST` via trigger | Default (`NO ACTION` / `RESTRICT` — not explicitly stated) |
| `dialysis_session` | `pre_session_assessment` `*` | `1 : 0..1` | `pre_session_assessment.session_id` is both `PK` and `FK -> dialysis_session.session_id` | Session may have 0 (while `SCHEDULED`/`CANCELLED`) or 1 assessment (created at start) | Not specified in Section 4.1 |
| `medical_staff` | `pre_session_assessment` `*` | `1 : N` | `pre_session_assessment.assessed_by_staff_id -> medical_staff.staff_id` | Populated from `renalis.staff_id` in `initiate_dialysis_session` | Not specified in Section 4.1 |
| `patient`, `patient_comorbidity`, `dialysis_session` | `clinical_audit_log` | Logical `1 : N` (polymorphic via `table_name`, `record_key`) | No FK (retains audit history independently) | Triggered `AFTER INSERT OR UPDATE OR DELETE` | Append-only; `UPDATE`/`DELETE` revoked |

---

## 4. Constraint and Index Catalogue

### 4.1 Extensions & PostgreSQL ENUM Types (`V001` Source Requirement)

- **Extension:** `pg_trgm` (`CREATE EXTENSION IF NOT EXISTS pg_trgm;`)
- **ENUMs:**
  1. `blood_group_t`: `('A+','A-','B+','B-','AB+','AB-','O+','O-')`
  2. `staff_role_t`: `('NURSE','NEPHROLOGIST','ADMIN')`
  3. `shift_t`: `('MORNING','EVENING','NIGHT')`
  4. `severity_t`: `('MILD','MODERATE','SEVERE')`
  5. `hcv_status_t`: `('NEGATIVE','POSITIVE','UNKNOWN')`
  6. `machine_status_t`: `('AVAILABLE','IN_USE','STERILIZING','MAINTENANCE')`
  7. `session_status_t`: `('SCHEDULED','ACTIVE','COMPLETED','ABORTED','CANCELLED')`

### 4.2 Table & Column Constraints (Source Requirement)

| Table | Constraint Type | Definition / Rule |
|---|---|---|
| `patient` | `CHECK` | `full_name` not blank |
| `patient` | `CHECK` | `date_of_birth` between `'1900-01-01'` and `CURRENT_DATE` |
| `patient` | `CHECK` | `dry_weight_kg BETWEEN 20 AND 250` |
| `patient` | `CHECK` | `rolling_baseline_sbp BETWEEN 60 AND 250` |
| `patient` | `CHECK` | `rolling_baseline_dbp BETWEEN 30 AND 150` |
| `patient` | `CHECK` | `rolling_baseline_sbp > rolling_baseline_dbp` when both are non-null |
| `patient_comorbidity` | `PRIMARY KEY` | `(patient_id, icd10_code)` |
| `patient_comorbidity` | `FOREIGN KEY` | `patient_id REFERENCES patient(patient_id) ON DELETE CASCADE` |
| `patient_comorbidity` | `CHECK` | `icd10_code ~ '^[A-Z][0-9]{2}(\.[0-9A-Z]{1,4})?$'` |
| `patient_comorbidity` | `CHECK` | `diagnosed_date <= CURRENT_DATE` |
| `medical_staff` | `UNIQUE` | `license_no` |
| `dialysis_machine` | `UNIQUE` | `serial_number` |
| `dialysis_machine` | `UNIQUE` | `bay_number` (Assumption A3) |
| `dialysis_machine` | `CHECK` | `total_operating_hours >= 0` |
| `dialysis_session` | `FOREIGN KEY` | `patient_id REFERENCES patient(patient_id) ON DELETE RESTRICT` |
| `dialysis_session` | `FOREIGN KEY` | `machine_id REFERENCES dialysis_machine(machine_id) ON DELETE RESTRICT` |
| `dialysis_session` | `FOREIGN KEY` | `attending_nurse_id REFERENCES medical_staff(staff_id)` |
| `dialysis_session` | `FOREIGN KEY` | `supervising_doctor_id REFERENCES medical_staff(staff_id)` |
| `dialysis_session` | `CHECK` | `planned_duration_min BETWEEN 60 AND 480` |
| `dialysis_session` | `CHECK` | `pre_weight_kg BETWEEN 20 AND 250` |
| `dialysis_session` | `CHECK` | `post_weight_kg BETWEEN 20 AND 250` |
| `dialysis_session` | `CHECK` | `target_uf_volume_ml >= 0` |
| `dialysis_session` | `CHECK` | `active_alert_count >= 0` |
| `dialysis_session` | `CHECK` (`ck_time_order`) | `actual_end IS NULL OR (actual_start IS NOT NULL AND actual_end > actual_start)` |
| `dialysis_session` | `CHECK` (`ck_active_cols`) | `session_status <> 'ACTIVE' OR (machine_id IS NOT NULL AND actual_start IS NOT NULL AND pre_weight_kg IS NOT NULL)` |
| `dialysis_session` | `CHECK` (`ck_completed`) | `session_status <> 'COMPLETED' OR (actual_end IS NOT NULL AND post_weight_kg IS NOT NULL)` |
| `dialysis_session` | `CHECK` (`ck_aborted`) | `session_status <> 'ABORTED' OR actual_end IS NOT NULL` |
| `pre_session_assessment` `*` | `PRIMARY KEY` / `FK` | `session_id REFERENCES dialysis_session(session_id)` |
| `pre_session_assessment` `*` | `CHECK` | `creatinine_mg_dl BETWEEN 0 AND 40` |
| `pre_session_assessment` `*` | `FOREIGN KEY` | `assessed_by_staff_id REFERENCES medical_staff(staff_id)` |
| `clinical_audit_log` | `CHECK` | `operation_type IN ('INSERT', 'UPDATE', 'DELETE')` |

### 4.3 Indexes (Source Requirement)

| Index Name / Definition | Table | Type | Purpose |
|---|---|---|---|
| `ux_one_active_per_patient` | `dialysis_session (patient_id) WHERE session_status = 'ACTIVE'` | Partial Unique | Race-proof guarantee of at most one `ACTIVE` session per patient |
| `ux_one_active_per_machine` | `dialysis_session (machine_id) WHERE session_status = 'ACTIVE'` | Partial Unique | Race-proof guarantee of at most one `ACTIVE` session per machine |
| `patient USING gin (full_name gin_trgm_ops)` | `patient` | GIN (trigram) | Fast fuzzy search on Patients screen |
| `dialysis_session (patient_id, scheduled_start DESC)` | `dialysis_session` | B-Tree | Patient history, last-5-sessions, recommended duration count |
| `dialysis_session (scheduled_start) WHERE session_status = 'SCHEDULED'` | `dialysis_session` | Partial B-Tree | Today's schedule on dashboard (note: Section 4.3 writes `status`, see Section 9) |
| `dialysis_session (machine_id, session_status)` | `dialysis_session` | B-Tree | Machine board join and FK lookup |
| `patient_comorbidity (icd10_code)` | `patient_comorbidity` | B-Tree | Sprint 5 cohort analytics |
| `clinical_audit_log (table_name, record_key, changed_at DESC)` | `clinical_audit_log` | B-Tree | Per-record audit trail lookup |

---

## 5. Clinical and Operational Rule Enforcement Matrix

| Clinical / Operational Rule | Enforcement Mechanism | Exact Object(s) | Error Code / Behavior |
|---|---|---|---|
| **HCV screening & isolation-machine matching** | Trigger + Function | `trg_enforce_session_safety_rules` (`fn_enforce_session_safety`), `get_optimal_available_machine` | `RN008` if `hcv_status = 'UNKNOWN'` on `ACTIVE` start; `RN004` if `(hcv_status = 'POSITIVE') <> is_isolation_unit` when `machine_id IS NOT NULL`; recommender filters by `is_isolation_unit = p_isolation` |
| **Patient & machine session overlap prevention** | Parent Row Locks + Trigger + Partial Unique Indexes (ACTIVE only) | `schedule_session`, `initiate_dialysis_session`, `trg_enforce_session_safety_rules`, `ux_one_active_per_patient`, `ux_one_active_per_machine` | `RN003` on overlapping `tstzrange` among `SCHEDULED`/`ACTIVE` rows; `NOWAIT` lock raises `RN002` (see Section 5.1 & 5.2) |
| **Machine availability & lifecycle** | Trigger + Procedures | `trg_enforce_session_safety_rules`, `initiate_dialysis_session`, `finalize_and_close_session`, `complete_sterilization`, `set_machine_maintenance` | `RN001` if machine is `MAINTENANCE`/`STERILIZING` on assignment or not `AVAILABLE` on `ACTIVE`; `IN_USE` only via start/finalize; maintenance refused while `IN_USE` |
| **Staff role validation** | Trigger | `trg_enforce_session_safety_rules` | `RN007` if `attending_nurse_id` role `<> 'NURSE'` or `supervising_doctor_id` role `<> 'NEPHROLOGIST'` |
| **Session state transitions** | Trigger + Procedures | `trg_enforce_session_safety_rules`, workflow procedures | Only `SCHEDULED -> ACTIVE`, `SCHEDULED -> CANCELLED`, `ACTIVE -> COMPLETED`, `ACTIVE -> ABORTED` allowed; else `RN006` |
| **Session immutability after closure** | Trigger | `trg_enforce_session_safety_rules` | `RN006` on any `UPDATE` where `OLD.session_status IN ('COMPLETED', 'ABORTED', 'CANCELLED')` |
| **Weight bounds & UF calculation** | `CHECK` + Trigger + Procedure | Table `CHECK` (`20..250`), `trg_enforce_session_safety_rules`, `initiate_dialysis_session` | `23514` outside `20..250`; `RN005` if `> 15%` dry weight; non-blocking warning in `o_warnings` if `> 5%`; `target_uf_volume_ml = GREATEST(0, round((pre - dry) * 1000))` |
| **Recommended session duration** | SQL Function (`STABLE`) + `CHECK` | `get_recommended_duration_min(p_patient_id)`, `CHECK (planned_duration_min BETWEEN 60 AND 480)` | `0` completed `-> 120` min, `1 -> 180` min, `2+ -> 240` min; nurse may override |
| **Fistula readiness warning** | UI + `patient.fistula_created_date` | `patient.fistula_created_date` | Non-blocking UI warning if first session scheduled `< 60` days after creation (not blocked in DB due to catheter access) |
| **Pre-session assessment requirement** | Procedure + Table `*` | `initiate_dialysis_session`, `pre_session_assessment` | `RN009` if `p_assessment IS NULL`; inserts 6 clinical fields + `assessed_by_staff_id` |
| **Machine sterilization cooldown** | Column + SQL Function (`STABLE`) | `dialysis_machine.status_changed_at`, `get_optimal_available_machine` | Excludes `AVAILABLE` machines where `status_changed_at` is within cooldown window (default 10 min) or remaining hours below buffer (10 h) |
| **Audit logging** | Table + Trigger (`SHOULD`) + `SET LOCAL` | `clinical_audit_log`, `trg_audit_row` | Records `INSERT`/`UPDATE`/`DELETE` JSONB payloads and `current_setting('renalis.role')` on `patient`, `patient_comorbidity`, `dialysis_session` |

### 5.1 Concurrency Analysis: Scheduling Overlaps vs. Simultaneous Session Initiation (Technical Observation)

1. **Why Partial Unique Indexes Are Insufficient for `SCHEDULED` Overlaps:**
   - `ux_one_active_per_patient` and `ux_one_active_per_machine` only index `WHERE session_status = 'ACTIVE'`. They **do not** prevent two overlapping `SCHEDULED` sessions for the same patient or the same tentative machine.
   - As noted in Section 4.2 of the design, a PostgreSQL `EXCLUDE USING gist` constraint on `tstzrange(scheduled_start, scheduled_start + make_interval(mins => planned_duration_min))` is disallowed because `timestamptz + interval` is not `IMMUTABLE`.
2. **Race Condition in Concurrent Scheduling (`READ COMMITTED`):**
   - Under PostgreSQL's default `READ COMMITTED` isolation level, if two concurrent `schedule_session()` transactions attempt to schedule overlapping windows for the same `patient_id` (or tentative `machine_id`) without locking a shared parent row first, both transactions take snapshots before either commits. Neither `BEFORE INSERT` trigger sees the other's uncommitted `SCHEDULED` row, so both pass the `tstzrange` overlap check and both commit overlapping `SCHEDULED` sessions.
3. **Required Serialization Strategy (Proposed Recommendation):**
   - **Initial Scheduling (`schedule_session`):** Must acquire row-level locks on the parent rows *before* inserting into `dialysis_session`:
     - If a tentative `machine_id` is provided, lock `dialysis_machine` (`FOR UPDATE` or `FOR UPDATE NOWAIT`) **first**, then lock `patient` (`SELECT 1 FROM patient WHERE patient_id = p_patient_id FOR UPDATE`).
     - If `machine_id IS NULL`, lock `patient` (`FOR UPDATE`).
     - This preserves the fixed lock order from Section 10.2A (`machine -> session -> patient`) to prevent deadlocks, and forces concurrent `schedule_session` calls for the same patient/machine to serialize so the second transaction sees the first's committed `SCHEDULED` row in `trg_enforce_session_safety_rules` (`RN003`).
   - **Later Machine Assignment (`machine_id = NULL` -> Assigned Machine):**
     - **Source Requirement:** Section 4.1 allows a `SCHEDULED` session to be created with `machine_id IS NULL` (`NULL` until start).
     - **Technical Observation:** If a machine is assigned to an already-scheduled session later (either via a pre-start assignment/update or during `initiate_dialysis_session`), that assignment must participate in the **same concurrency-control and overlap-validation strategy** as initial scheduling; otherwise two concurrent transactions could assign the same machine to two overlapping `SCHEDULED` sessions.
     - **Locking Order:** Any procedure or update assigning `machine_id` to a `SCHEDULED` session must lock `dialysis_machine` (`FOR UPDATE` or `FOR UPDATE NOWAIT`) **first**, then `dialysis_session` (`FOR UPDATE`), then `patient` (`FOR UPDATE`), matching Section 10.2A (`machine -> session -> patient`) so it cannot deadlock with `schedule_session()`, another assignment, or `initiate_dialysis_session()`. Because `trg_enforce_session_safety_rules` fires `BEFORE INSERT OR UPDATE`, updating `machine_id` re-validates machine availability (`RN001`), HCV/isolation matching (`RN004`), and `tstzrange` overlap (`RN003`) under those locks.
     - **Unresolved Details:** The design does not specify a standalone pre-start machine-assignment procedure in Section 6.1/7 (only `schedule_session` and `initiate_dialysis_session` are listed), nor whether scheduling/assignment should block (`FOR UPDATE`) or fail fast (`FOR UPDATE NOWAIT` -> `RN002`).
   - **Simultaneous Session Initiation (`initiate_dialysis_session`):** Distinct from scheduling and assignment conflicts, two nurses racing to start on the same machine or same patient are serialized by:
     1. `SELECT 1 FROM dialysis_machine WHERE machine_id = p_machine_id FOR UPDATE NOWAIT` (`lock_not_available` -> `RN002`),
     2. `SELECT * FROM dialysis_session WHERE session_id = p_session_id FOR UPDATE`,
     3. `SELECT * FROM patient WHERE patient_id = s.patient_id FOR UPDATE`,
     4. Backed at the storage layer by `ux_one_active_per_machine` and `ux_one_active_per_patient`.

### 5.2 Session Overlap Window Calculation for `ACTIVE` Sessions (Unresolved)

- **Technical Observation:** Section 6.3 (`fn_enforce_session_safety`) comments:
  `-- uses tstzrange(scheduled_start, scheduled_start + make_interval(mins => planned_duration_min)) && ...`
- **Unresolved Start-Time and End-Time Questions:** When an existing session is `ACTIVE`, its `actual_start` may differ from `scheduled_start` (e.g., started early or delayed), creating both an unresolved **start-time anchor** and an unresolved **end-time calculation**:
  - *Start-time anchor:* `scheduled_start` vs. `actual_start` (i.e., `COALESCE(actual_start, scheduled_start)`).
  - *End-time calculation:*
    1. `actual_start + make_interval(mins => planned_duration_min)` (if the session runs for its full planned duration from when it actually started);
    2. The scheduled end time (`scheduled_start + make_interval(mins => planned_duration_min)`);
    3. An explicitly recorded `actual_end`, where available (note: `actual_end` is `NULL` while `ACTIVE` per `ck_time_order`, and non-null once `COMPLETED`/`ABORTED`).
- **Impact:** These interpretations can produce different overlap results. For example, if a 4-hour session scheduled for `08:00` starts late at `09:00`, the scheduled end is `12:00` whereas `actual_start + planned_duration_min` is `13:00`—changing whether a `12:30` session conflicts. Approval is required before implementing `fn_enforce_session_safety`.

---

## 6. Database Roles, `SECURITY DEFINER`, and Audit-Log Security

### 6.1 Role Separation & Existing Repository Conflict (Technical Observation)

The reference design (Section 4.4) specifies three database roles, while PostgreSQL cluster initialization also requires a bootstrap administrator:

| Role | Responsibility | Intended Privileges |
|---|---|---|
| **Bootstrap Administrator** (e.g., `postgres`) | Cluster initialization only | Superuser used to provision roles and install `pg_trgm`; **never** used by FastAPI or routine runtime queries. |
| **`renalis_owner`** (Migration Owner) | Migrations & object ownership | Non-superuser role that owns all tables, types, views, functions, and `SECURITY DEFINER` procedures. |
| **`renalis_app`** (Application Role) | FastAPI `psycopg` 3 pool | Non-superuser role: `SELECT` on tables/views; `INSERT`/`UPDATE` on master data (`patient`, `patient_comorbidity`, `medical_staff`, `dialysis_machine`); **no direct `INSERT`/`UPDATE`/`DELETE` on `dialysis_session`**; `EXECUTE` on workflow procedures. |
| **`renalis_readonly`** (Read-Only Role) | Analysts, Sprint 5 reports | Non-superuser role: `SELECT` on views only. |

**Conflict Identified in Current Repository Configuration:**
- [compose.yaml](file:///e:/renalis/compose.yaml) initializes the PostgreSQL 16 container using `POSTGRES_USER: ${POSTGRES_USER:?POSTGRES_USER is required}`.
- [.env.example](file:///e:/renalis/.env.example) sets `POSTGRES_USER=renalis_app`.
- [backend/alembic/env.py](file:///e:/renalis/backend/alembic/env.py) connects using `DATABASE_URL` or `POSTGRES_USER` from `.env`.
- **Impact:** In the official `postgres:16` Docker image, `POSTGRES_USER` is created as the **cluster superuser**. If `POSTGRES_USER=renalis_app`, then `renalis_app` becomes a superuser, which **bypasses all `REVOKE` statements and RLS/privilege boundaries** (including `REVOKE INSERT/UPDATE/DELETE ON dialysis_session` and `REVOKE UPDATE/DELETE ON clinical_audit_log`). Additionally, Alembic and the FastAPI app would share the same superuser identity.

**Proposed Role-Provisioning & Remediation Approach (Without Modifying Current Environment):**
1. **Fresh Cluster Initialization vs. Existing `renalis_pgdata` Volume:** Changing `POSTGRES_USER` in `.env` **does not** modify existing PostgreSQL roles or reinitialize an already-initialized Docker volume. Because RENALIS PostgreSQL 16 has already been initialized, its `renalis_pgdata` volume must be preserved.
2. **Non-Destructive Remediation for the Existing Database:** For the already-initialized `renalis_pgdata` volume, a safe, non-destructive role-provisioning and privilege-correction procedure (executed manually or via a controlled admin script by the existing superuser, never by dropping/recreating the volume) is required:
   - Ensure a separate bootstrap/admin superuser role exists before altering `renalis_app`;
   - Create `renalis_owner` and `renalis_readonly` as non-superuser roles if absent;
   - Transfer database/schema/object ownership to `renalis_owner` and downgrade `renalis_app` (`NOSUPERUSER`) with only least-privilege `GRANT`s;
   - Update migration vs. runtime connection credentials separately so Alembic connects as `renalis_owner` and FastAPI connects as `renalis_app`.
   - For future fresh environments, provision `renalis_owner`, `renalis_app`, and `renalis_readonly` before object-creation migrations (e.g., via `/docker-entrypoint-initdb.d/` or an idempotent bootstrap step).
3. **`pg_trgm` Installation Privileges:** PostgreSQL classifies `pg_trgm` as a **trusted extension** (`trusted = true`). A non-superuser role with `CREATE` privilege on the target database (such as `renalis_owner`, if granted `CREATE` on the database) can install `pg_trgm` (`CREATE EXTENSION IF NOT EXISTS pg_trgm`) without being a superuser. Installing `pg_trgm` during cluster/database bootstrap remains a valid recommendation, but superuser access is not an absolute requirement.

### 6.2 `SECURITY DEFINER` Requirements (Technical Observation & Recommendation)

Section 4.4 and 6.3 specify `SECURITY DEFINER` procedures so `renalis_app` can execute controlled session/machine workflows without holding direct `INSERT`/`UPDATE`/`DELETE` privileges on `dialysis_session`. Safe implementation requires all of the following controls:

1. **Ownership by `renalis_owner`:** Each `SECURITY DEFINER` procedure must be owned by `renalis_owner` (a non-superuser role that owns the target tables), **not** by a superuser. When `renalis_app` calls `initiate_dialysis_session(...)`, PostgreSQL temporarily elevates effective privileges (`current_user`) to `renalis_owner` only for that procedure's body.
2. **Fixed `search_path`:** Every `SECURITY DEFINER` function/procedure must declare `SET search_path = public, pg_temp` (as shown in Section 6.3) to prevent search-path hijacking.
3. **Schema `CREATE` & `public` Schema Protection:** Untrusted application roles (`renalis_app`, `renalis_readonly`, `PUBLIC`) must **not** have `CREATE` privileges on any schema searched by `SECURITY DEFINER` routines. In particular, the `public` schema must not permit untrusted roles to create objects (explicitly verify/enforce `REVOKE CREATE ON SCHEMA public FROM PUBLIC, renalis_app, renalis_readonly`), preventing object-shadowing attacks even with `SET search_path = public, pg_temp`.
4. **Schema-Qualified Object References:** Sensitive table, view, function, and type references inside `SECURITY DEFINER` routines should be schema-qualified (e.g., `public.dialysis_session`, `public.dialysis_machine`) where practical.
5. **Restricted `EXECUTE` Privileges:** Explicitly `REVOKE ALL ON PROCEDURE ... FROM PUBLIC;` and `GRANT EXECUTE ON PROCEDURE ... TO renalis_app;` so `renalis_readonly` or `PUBLIC` cannot invoke mutating workflows.
6. **Controlled Dynamic SQL & Audit Context:** Inside `SECURITY DEFINER`, `current_user` is `renalis_owner` while `session_user` is `renalis_app`. Procedures must not execute dynamic SQL with unvalidated identifiers and must read `current_setting('renalis.staff_id', true)` and `current_setting('renalis.role', true)` set via `SET LOCAL` at transaction start.

### 6.3 Audit-Log Security (`clinical_audit_log` & `trg_audit_row`)

- **Append-Only Enforcement (Source Requirement):** `UPDATE` and `DELETE` on `clinical_audit_log` are revoked from every role.
- **Trigger Privilege Boundary (Proposed Recommendation):** If `trg_audit_row` runs as `SECURITY INVOKER`, then `renalis_app` would require direct `INSERT` privilege on `clinical_audit_log` (allowing `renalis_app` to forge arbitrary audit rows outside triggers). Making `fn_audit_row()` `SECURITY DEFINER` (owned by `renalis_owner`, `SET search_path = public, pg_temp`) allows `clinical_audit_log` to have `INSERT`, `UPDATE`, and `DELETE` revoked from `renalis_app` while still recording row-level audits from `patient`, `patient_comorbidity`, and `dialysis_session`.
- **Unresolved `changed_by_staff_id` Decision:** Section 4.1 defines `changed_by_role TEXT` on `clinical_audit_log`, but omits `changed_by_staff_id` even though Section 4.4 & 7.1 run `SET LOCAL renalis.staff_id = ...` per transaction. Whether to add `changed_by_staff_id` (or store it inside `new_payload`/metadata) is an unresolved design decision.

---

## 7. Database Object Catalogue

### MUST Objects
- **Extension:** `pg_trgm`
- **ENUM Types:** `blood_group_t`, `staff_role_t`, `shift_t`, `severity_t`, `hcv_status_t`, `machine_status_t`, `session_status_t`
- **Tables:** `patient`, `patient_comorbidity`, `medical_staff`, `dialysis_machine`, `dialysis_session`, `clinical_audit_log`
- **Indexes:** `ux_one_active_per_patient`, `ux_one_active_per_machine`, `patient` GIN trigram index, `dialysis_session` history/schedule/machine indexes, `patient_comorbidity(icd10_code)`, `clinical_audit_log` trail index
- **Trigger & Function:** `trg_enforce_session_safety_rules` (`fn_enforce_session_safety`), `trg_touch_updated_at`
- **Stored Procedures:** `schedule_session`, `initiate_dialysis_session`, `finalize_and_close_session` (v1 with Sprint 4/5 comment hooks), `cancel_session`, `complete_sterilization`, `set_machine_maintenance`
- **SQL Functions (`STABLE`):** `get_optimal_available_machine(p_bay_pref, p_isolation)`, `get_recommended_duration_min(p_patient_id)`
- **Roles & Grants:** `renalis_owner`, `renalis_app`, `renalis_readonly` (plus bootstrap administrator for cluster init)

### SHOULD Objects
- **Table:** `pre_session_assessment` `*`
- **Trigger & Function:** `trg_audit_row` (`AFTER INSERT OR UPDATE OR DELETE` on `patient`, `patient_comorbidity`, `dialysis_session`)
- **Views:** `vw_machine_board`, `vw_patient_summary`, `vw_live_ward_monitor` (v1 — no vitals/alerts yet)

### COULD Objects
- **Eventing:** `pg_notify('renalis_events', ...)` calls inside `initiate_dialysis_session` (`SESSION_STARTED`) and `finalize_and_close_session` (`SESSION_CLOSED`)

### WON'T Objects (Sprint 2–7)
- `telemetry_reading`, `symptom_catalog`, `session_symptom_log`, `detection_rule`, `complication_alert`, `clinical_intervention`, CEP scoring/deviation functions, `record_clinical_intervention`, `trg_evaluate_telemetry_stream`, statement-level audit triggers, 100k-row performance test.

---

## 8. Proposed Migration Sequence

**Repository Tooling:** Migrations use **Alembic** ([backend/alembic.ini](file:///e:/renalis/backend/alembic.ini), [backend/alembic/env.py](file:///e:/renalis/backend/alembic/env.py)) with `postgresql+psycopg` (Psycopg 3) and raw SQL via `op.execute(...)` (with explicit `upgrade()` and `downgrade()` paths). Actual migration files are out of scope for Phase 3.5A.

Because PostgreSQL roles and extensions have cluster/superuser dependencies, the dependency order is:

| Phase / Step | Scope | Objects & Dependency Rationale |
|---|---|---|
| **Pre-Migration (Bootstrap / Remediation)** | Roles & Extension | Provision `renalis_owner`, `renalis_app`, `renalis_readonly` (non-superusers)—or remediate existing `renalis_pgdata` roles non-destructively—and ensure `pg_trgm` (a trusted extension) is installed by a role with database `CREATE` or bootstrap privileges. Must precede schema migrations so `OWNER TO renalis_owner` and `GRANT ... TO renalis_app` / `renalis_readonly` succeed. |
| **V001** | Types (and `pg_trgm` check) | Create the 7 ENUM types (`blood_group_t`, `staff_role_t`, `shift_t`, `severity_t`, `hcv_status_t`, `machine_status_t`, `session_status_t`) owned by `renalis_owner`. |
| **V002** | Core master tables | Create `patient`, `patient_comorbidity`, `medical_staff`, plus shared `trg_touch_updated_at` function/triggers. |
| **V003** | Machine, session & assessment tables | Create `dialysis_machine`, `dialysis_session` (with `ck_*` constraints), and (if approved) `pre_session_assessment`. Depends on `patient`, `medical_staff`, and ENUMs. |
| **V004** | Indexes | Create partial unique indexes (`ux_one_active_per_patient`, `ux_one_active_per_machine`), `patient` GIN trigram index (depends on `pg_trgm`), and B-Tree/partial indexes. |
| **V005** | Audit table & trigger | Create `clinical_audit_log` and `trg_audit_row` (`AFTER INSERT OR UPDATE OR DELETE` on `patient`, `patient_comorbidity`, `dialysis_session`). |
| **V006** | Session safety trigger | Create `fn_enforce_session_safety()` and `trg_enforce_session_safety_rules` on `dialysis_session`. Depends on `patient`, `medical_staff`, `dialysis_machine`, `dialysis_session`. |
| **V007** | Calculation functions | Create `get_optimal_available_machine(p_bay_pref, p_isolation)` and `get_recommended_duration_min(p_patient_id)`. |
| **V008** | Workflow procedures | Create `schedule_session`, `initiate_dialysis_session`, `finalize_and_close_session` (v1), `cancel_session`, `complete_sterilization`, `set_machine_maintenance` owned by `renalis_owner` (`SECURITY DEFINER`, `SET search_path = public, pg_temp`, fixed lock order: machine -> session -> patient). Depends on all tables, triggers, and `pre_session_assessment` (if approved). |
| **V009** | Reporting views | Create `vw_machine_board`, `vw_patient_summary`, `vw_live_ward_monitor` (v1). Depends on tables and `get_optimal_available_machine` / session state. |
| **V010** | Grants & privilege hardening | `REVOKE ALL ON PROCEDURE ... FROM PUBLIC`; grant `SELECT`/`INSERT`/`UPDATE` on master tables and `EXECUTE` on procedures to `renalis_app`; grant `SELECT` on views to `renalis_readonly`; revoke `UPDATE`/`DELETE` (and `INSERT` if trigger is `SECURITY DEFINER`) on `clinical_audit_log`. |

---

## 9. Ambiguities, Inconsistencies, and Approval Checklist

The following items require explicit confirmation or supervisor sign-off before schema migrations are written. Items 1–14 preserve the original Sprint 1 review checklist; items 15–22 capture additional technical gaps identified during review.

1. **Supervisor Sign-off on Proposed Additive Columns & Table (Section 2.2 & 4.1):**
   - `patient.hcv_status`, `patient.fistula_created_date`, `patient.is_active`
   - `dialysis_machine.is_isolation_unit`, `dialysis_machine.status_changed_at`, `dialysis_machine.maintenance_limit_hours`
   - `dialysis_session.planned_duration_min`
   - Optional table `pre_session_assessment`
2. **`pre_session_assessment` Optionality vs `RN009` Hard Requirement:**
   - Section 1.1 & 2.2 classify `pre_session_assessment` as `SHOULD` / optional (and Section 12.3 suggests cutting `SHOULD` items if behind schedule), yet `initiate_dialysis_session` (Section 6.3) and `RN009` (Section 6.2) unconditionally require `p_assessment` and insert into `pre_session_assessment`. Clarify whether `pre_session_assessment` is mandatory for Sprint 1 or how `initiate_dialysis_session` behaves if it is deferred.
3. **`pre_session_assessment.leg_edema` Type (`BOOLEAN` vs severity):**
   - Section 4.1 & 6.3 define `leg_edema` as `BOOLEAN NOT NULL`, whereas Wireframe W5 (Page 18) displays `"Swelling (fluid) in legs? Mild"`. Confirm whether `leg_edema` is `BOOLEAN` or `severity_t`/`TEXT`.
4. **7 Assessment Questions vs 6 Table Columns:**
   - Section 1.1 & Wireframe W5 list 7 pre-dialysis questions, including *"Recent test results reviewed (HCV, HBV)?"*, which has no corresponding column in `pre_session_assessment` (Section 4.1 & 6.3 list only 6 clinical columns). Confirm whether a 7th boolean column is needed or if it is UI-only.
5. **Index Column Name Typo (`status` vs `session_status`):**
   - Section 4.3 specifies `dialysis_session (scheduled_start) WHERE status='SCHEDULED'`, while the actual column in Section 4.1 & 6.3 is `session_status`. Confirm `WHERE session_status = 'SCHEDULED'`.
6. **`created_at` / `updated_at` Consistency Across Tables:**
   - Section 4.1 states *"Every table has `created_at`; mutable tables also have `updated_at`"*, but omits them from the summary table for `patient`, `patient_comorbidity`, `medical_staff`, `dialysis_machine`, `pre_session_assessment`, and `clinical_audit_log`. Confirm which tables carry `created_at`/`updated_at` (e.g., `clinical_audit_log` uses `changed_at`; `pre_session_assessment` uses `assessed_at`).
7. **Weight Bound Check Symmetry (`|pre - dry|` vs `pre - dry`):**
   - Section 6.3 comment states `|pre - dry| > 0.15 * dry -> RN005`, whereas Section 11 (`T09`, `T10`) and Wireframe W5 describe `Pre-weight > 15% above dry weight` and test `pre below dry weight -> Target UF = 0 ml`. Confirm whether `RN005` is two-sided (`abs(pre - dry) > 0.15 * dry`) or one-sided (`pre - dry > 0.15 * dry`).
8. **HCV `UNKNOWN` During Scheduling vs Start:**
   - `fn_enforce_session_safety` (Section 6.3) checks `p.hcv_status = 'UNKNOWN' AND NEW.session_status = 'ACTIVE'`, allowing an `UNKNOWN` patient to be `SCHEDULED` (even on a non-isolation machine) and blocking only at start. Confirm if this is intentional.
9. **Configuration Storage (`app_setting` vs SQL Constants):**
   - Section 5.2 defers whether sterilization cooldown (10 min) — and similarly 5%/15% weight thresholds, 60-day fistula threshold, and 10 h maintenance buffer — live in a one-row `app_setting` table or as named constants in SQL functions/triggers.
10. **Audit Trigger Details (`record_key`, `changed_by_staff_id`, & `renalis.staff_id`):**
    - `clinical_audit_log` only has `changed_by_role` (not `changed_by_staff_id`), despite `SET LOCAL renalis.staff_id` being executed per request. Confirm whether `changed_by_staff_id` should be added, and confirm `record_key` format for composite-PK `patient_comorbidity` (e.g., `patient_id || ':' || icd10_code`).
11. **Role & `SECURITY DEFINER` Strategy (Section 4.4):**
    - Confirm whether to use `renalis_app` with `SECURITY DEFINER` procedures (blocking direct DML on `dialysis_session`) or plain `GRANT`s if supervisor prefers simpler role management.
12. **Missing SQL Specifications:**
    - Exact SQL signatures/logic for `schedule_session`, `finalize_and_close_session` (including elapsed-hour calculation and outcome handling), `cancel_session`, `complete_sterilization`, `set_machine_maintenance`, `get_optimal_available_machine`, `get_recommended_duration_min`, `trg_audit_row`, and the 3 views are only summarized in Section 6.1 and must be finalized before migration authoring.
13. **Alembic Migration Directory Location:**
    - PDF Section 9 lists `db/migrations/V001_...py`, whereas the repository already configures `backend/alembic.ini` (`script_location = %(here)s/alembic`, i.e., `backend/alembic/versions/`). Confirm using `backend/alembic/versions/`.
14. **Day-1 Assumptions (Section 12.2 A1–A7):**
    - Confirm A1 (3 roles only), A2 (units: kg, ml, mmHg, mg/dL, min), A3 (`bay_number UNIQUE`), A4 (5%/15% weight thresholds), A5 (HCV only in Sprint 1), A6 (single dialysis unit), and A7 (passwordless demo login).
15. **Overlap Window Start & End Calculation for `ACTIVE` Sessions (Section 5.2):**
    - Confirm both the start-time anchor (`scheduled_start` vs. `COALESCE(actual_start, scheduled_start)`) and the end-time calculation (`actual_start + planned_duration_min` vs. scheduled end `scheduled_start + planned_duration_min` vs. explicitly recorded `actual_end` where available) for `tstzrange` overlap checks against existing `ACTIVE` sessions.
16. **Incomplete Column Nullability & String Lengths (Section 2.8):**
    - Confirm nullability for `patient_comorbidity.diagnosed_date`, `patient_comorbidity.severity_class`, `medical_staff.is_active`, `clinical_audit_log.*` metadata columns, and `pre_session_assessment.creatinine_mg_dl` / `assessed_by_staff_id` / `assessed_at`, plus string lengths for `patient_comorbidity.condition_name`, `medical_staff.full_name`, and `dialysis_machine.model_name`.
17. **Role Provisioning & `POSTGRES_USER=renalis_app` Conflict (Section 6.1):**
    - Confirm separating the bootstrap superuser (`POSTGRES_USER`) from `renalis_owner` (migrations) and `renalis_app` (FastAPI runtime) so `renalis_app` is not a PostgreSQL superuser.
18. **`trg_audit_row` Privilege Mode (`SECURITY DEFINER` vs `SECURITY INVOKER`):**
    - Confirm making `fn_audit_row()` `SECURITY DEFINER` (owned by `renalis_owner`) so `renalis_app` does not require direct `INSERT` privilege on `clinical_audit_log`.
19. **Later Machine Assignment Workflow & Lock Behavior (Section 5.1):**
    - Confirm whether a pre-start machine assignment procedure/endpoint is required for `SCHEDULED` sessions created with `machine_id = NULL` (or if assignment only occurs in `initiate_dialysis_session`), and whether scheduling/assignment uses blocking `FOR UPDATE` or fail-fast `FOR UPDATE NOWAIT` (`RN002`).
20. **Non-Destructive Role Remediation on Existing `renalis_pgdata` Volume (Section 6.1):**
    - Approve the non-destructive role-provisioning and privilege-correction procedure for the already-initialized `renalis_pgdata` PostgreSQL 16 volume (preserving existing data while downgrading `renalis_app` from superuser).
21. **`pg_trgm` Trusted Extension Installation Ownership (Section 6.1):**
    - Confirm whether `pg_trgm` is installed during bootstrap/remediation or by `renalis_owner` (holding database `CREATE` privilege, since `pg_trgm` is a trusted extension).
22. **`SECURITY DEFINER` Schema `CREATE` Hardening & Qualification (Section 6.2):**
    - Confirm revoking `CREATE` on `public` from `PUBLIC`, `renalis_app`, and `renalis_readonly`, and schema-qualifying sensitive object references inside `SECURITY DEFINER` routines.

---

## 10. Traceability to Reference Document

| Analysis Section | Reference Document (`Renalis_Sprint1_System_Design.pdf`) & Repo Files |
|---|---|
| Scope & MoSCoW | Section 1 (p. 3) |
| Real-world Q&A & Proposed Additions (`*`) | Section 2.1–2.2 (p. 4) |
| DB-Authoritative Architecture & Boundaries | Section 3, 3.1–3.2 (pp. 5–6) |
| Entities, Columns, Cross-Row Integrity, Indexes, Roles | Section 4, 4.1–4.4, Figure 3 (pp. 7–9); `compose.yaml`, `.env.example`, `backend/alembic/env.py` |
| Session & Machine State Machines, Cooldown | Section 5, 5.1–5.2, Figures 4–5 (p. 10) |
| DB Object Catalogue, `RN001`–`RN009` Error Catalogue, SQL Skeletons | Section 6, 6.1–6.3, Figure 6 (pp. 11–13) |
| API & UI Implications for DB (`SET LOCAL`, read-only computed fields, W1–W6) | Section 7–8 (pp. 14–18) |
| Migration Sequence & DB Pair Recipes | Section 9–10 (pp. 19–21); `backend/alembic.ini`, `backend/alembic/env.py` |
| Acceptance Tests (`T01`–`T20`) | Section 11 (p. 22) |
| Risks, Day-1 Assumptions (`A1`–`A7`), Sprint 2–7 Hooks | Section 12, 12.1–12.3 (p. 23) |
