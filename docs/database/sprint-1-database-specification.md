# RENALIS — Sprint 1 Consolidated Database Specification

**Phase:** 3.5C (Consolidated Pre-Implementation Database Specification)  
**Status:** Specification Ready for Implementation Review (No DDL/Migrations Executed)  
**Target DBMS:** PostgreSQL 16 (`pg_trgm` enabled)  
**Migration Tooling:** Alembic (`backend/alembic/versions/`) with raw SQL via `op.execute(...)`  
**Runtime Driver:** Psycopg 3 (`psycopg[binary,pool]`)  

> [!IMPORTANT]
> This document consolidates the accepted Phase 3.5A analysis ([sprint-1-database-analysis.md](file:///e:/renalis/docs/database/sprint-1-database-analysis.md)), all 22 approved Phase 3.5B decisions, and the three foundational project documents in `project_documents/`. Where an approved Phase 3.5B decision supersedes a proposed design detail, the change is explicitly documented. Unresolved clinical or schema items are marked `[SUPERVISOR APPROVAL REQUIRED]`.

---

## 1. Scope and Assumptions

### 1.1 Sprint 1 Scope (MoSCoW)

Sprint 1 (*"Patient & Dialysis Session Management"*, Days 1–14 of the 98-day, 7-sprint roadmap) establishes PostgreSQL 16 as the **authoritative clinical and operational rule engine** (Architecture Option A — DB-authoritative modular monolith). FastAPI (`psycopg` 3) acts as a thin transport layer calling database procedures, functions, and views, while React renders read-only computed outputs and translates `SQLSTATE` error codes (`RN001`–`RN009`) into user-facing messages.

| Priority | Database Deliverables | Notes / Decision Alignment |
|---|---|---|
| **MUST** | Extension `pg_trgm`; 7 ENUM types; 6 core tables (`patient`, `patient_comorbidity`, `medical_staff`, `dialysis_machine`, `dialysis_session`, `clinical_audit_log`); configuration table `app_setting` (seeded via Alembic); all `CHECK`, `UNIQUE`, `FK`, and partial unique indexes; `trg_enforce_session_safety_rules`; `trg_touch_updated_at`; `trg_audit_row` (6 tables); `trg_protect_clinical_audit_log`; workflow procedures (`schedule_session`, `assign_machine_to_session`, `initiate_dialysis_session`, `finalize_and_close_session` v1, `cancel_session`, `complete_sterilization`, `set_machine_maintenance`, `update_app_setting`); calculation functions (`get_optimal_available_machine`, `get_recommended_duration_min`); roles & grants (`renalis_owner`, `renalis_app`, `renalis_readonly`); numbered Alembic migrations and synthetic seed data. | `app_setting` and 6-table audit coverage promoted to **MUST** per Decisions D08, D20, D21. |
| **SHOULD** | Reporting views (`vw_machine_board`, `vw_patient_summary`, `vw_live_ward_monitor` v1 — no vitals/alerts yet). | API contract preserved across Sprint 2/4 view replacements. |
| **COULD** | `pg_notify('renalis_events', ...)` emissions on session start and close (no consumer in Sprint 1; Sprint 2 prerequisite). | Included in `initiate_dialysis_session` and `finalize_and_close_session`. |
| **DEFERRED** | `pre_session_assessment` table and mandatory `RN009` initiation check. | **Deferred** per Decision D01 (not mandatory for Sprint 1 initiation). |
| **WON'T** | Sprint 2–7 objects: `telemetry_reading`, `symptom_catalog`, `session_symptom_log`, `detection_rule`, `complication_alert`, `clinical_intervention`, CEP scoring/deviation functions, `record_clinical_intervention`, `trg_evaluate_telemetry_stream`, statement-level audit triggers, analytics queries, and 100k-row performance benchmarks. | Excluded to prevent scope creep; Sprint 1 leaves extension hooks (`dialysis_session.active_alert_count`, `finalize_and_close_session` comments, `pg_notify`). |

### 1.2 Confirmed Operational & Technical Assumptions

| ID | Assumption | Status / Phase 3.5B Refinement |
|---|---|---|
| **A1** | System login roles are `NURSE`, `NEPHROLOGIST`, and `ADMIN`. Patients and caregivers do not log in. | Confirmed (Sprint 1 System Design §12.2 A1; supersedes `TECH` role in `renalis_database_proposal.pdf`). |
| **A2** | Clinical units: weight in `kg`, ultrafiltration volume in `mL`, blood pressure in `mmHg`, creatinine in `mg/dL`, duration/cooldown in `minutes`, machine service counters in `hours`. | Confirmed. |
| **A3** | Each bay has at most one dialysis machine (`bay_number UNIQUE`). | Confirmed. |
| **A4** | Weight gain is calculated only **above** dry weight: `> 5%` to `<= 15%` triggers a soft warning; `> 15%` triggers `RN005`. | **Refined** by Decisions D03, D04 (one-sided `pre - dry > 0.15 * dry`, replacing `|pre - dry|` from PDF §6.3). |
| **A5** | Only HCV screening (`hcv_status`) is modeled in Sprint 1 (`UNKNOWN` allowed on `SCHEDULED`, blocks `ACTIVE` initiation via `RN008`). HBV/HIV are deferred. | Confirmed by Decision D05. |
| **A6** | Single dialysis unit (no multi-hospital tenancy in Sprint 1). | Confirmed. |
| **A7** | Passwordless demo login (selecting staff identity to issue an 8-hour JWT with `staff_id` and `role`) is acceptable for the Sprint 1 university prototype. | Confirmed. Trust boundary documented in Section 11. |
| **A8** | All database timestamps use `TIMESTAMPTZ` stored in UTC; the React UI formats display timestamps in `Asia/Dhaka`. | Confirmed. |

---

## 2. Source Document Hierarchy and Traceability

### 2.1 Source Priority Order

1. **[Renalis_Sprint1_System_Design.pdf](file:///e:/renalis/project_documents/Renalis_Sprint1_System_Design.pdf)** (v1.0, 28 Nov 2026) — **Primary reference** for Sprint 1 architecture, schema, state machines, procedures, and error contract.
2. **[renalis_database_proposal.pdf](file:///e:/renalis/project_documents/renalis_database_proposal.pdf)** — Database-specific design, full 7-sprint ER model, and analytical/CEP roadmap.
3. **[renalis_project_proposal.pdf](file:///e:/renalis/project_documents/renalis_project_proposal.pdf)** — Overall project objectives, 7-sprint Gantt roadmap, stakeholders, and stack direction.
4. **[sprint-1-database-analysis.md](file:///e:/renalis/docs/database/sprint-1-database-analysis.md)** — Phase 3.5A baseline analysis and technical findings.
5. **Approved Phase 3.5B Decisions (D01–D22)** — Explicitly supersede conflicting proposed details where applicable.

### 2.2 Documented Conflicts Between Foundational Sources

| Conflict Area | `renalis_database_proposal.pdf` / `renalis_project_proposal.pdf` | `Renalis_Sprint1_System_Design.pdf` | Resolution in This Specification |
|---|---|---|---|
| **Entity Scope** | Database proposal (p. 9) shows all 11 entities (including telemetry, symptoms, rules, alerts, interventions). | Limits Sprint 1 to 6 core tables (+ optional `pre_session_assessment`) and defers 5 telemetry/CEP tables to Sprints 2–7 (§1.1, §4). | Sprint 1 creates only Sprint 1 tables; `dialysis_session` retains `active_alert_count` and FK readiness for Sprints 2–6. |
| **Staff Roles (`staff_role_t`)** | Database proposal (p. 10) lists `NURSE, NEPHROLOGIST, TECH, ADMIN`. Project proposal (p. 16) lists Patients & Caregivers as stakeholders. | Restricts `staff_role_t` to `('NURSE', 'NEPHROLOGIST', 'ADMIN')` (§4.1, §12.2 A1). | Use `('NURSE', 'NEPHROLOGIST', 'ADMIN')` for Sprint 1. |
| **Session Statuses (`session_status_t`)** | Database proposal (p. 10) lists `SCHEDULED, ACTIVE, COMPLETED, ABORTED`. | Adds `'CANCELLED'` (§4.1, §5.1, §6.3). | Include `'CANCELLED'` in `session_status_t`. |
| **`initiate_dialysis_session` vs `schedule_session`** | Database proposal (p. 12) states `initiate_dialysis_session` *"creates a session"*. | Separates `schedule_session` (creates `SCHEDULED`) from `initiate_dialysis_session` (transitions `SCHEDULED -> ACTIVE`) (§6.1, §6.3). | Follow Sprint 1 System Design separation; also add `assign_machine_to_session` per Decision D14. |
| **`finalize_and_close_session`** | Database proposal (p. 12) states it *"checks unresolved critical alerts"*. | Implements v1 without `complication_alert`, leaving Sprint 4/5 hooks as comments (§6.1, §8.3 W6). | Implement v1 in Sprint 1 with marked Sprint 4/5 comment hooks. |
| **Audit Trigger Scope** | Database proposal (p. 14) names `trg_audit_rule_and_alert_changes`. | Names `trg_audit_row` on `patient`, `patient_comorbidity`, `dialysis_session` (§4, §6.1). | **Superseded by D20:** `trg_audit_row` covers 6 Sprint 1 tables (`patient`, `patient_comorbidity`, `medical_staff`, `dialysis_machine`, `dialysis_session`, `app_setting`). |
| **Migration Directory** | Sprint 1 System Design (§9, p. 19) shows `db/migrations/V001_...py`. | Repo already configures `backend/alembic.ini` (`script_location = %(here)s/alembic`, i.e., `backend/alembic/versions/`). | Use `backend/alembic/versions/` per repo configuration. |
| **Pre-Session Assessment** | Sprint 1 System Design §1.1 marks `pre_session_assessment` as `SHOULD`, but §6.3 skeleton enforces `RN009`. | Conflict resolved by Phase 3.5B Decision D01. | **Superseded by D01:** Pre-session assessment is deferred and not mandatory for initiation. |
| **HCV Machine Matching** | Sprint 1 System Design §6.3 uses strict equivalence `(hcv_status = 'POSITIVE') <> is_isolation_unit`. | — | **Superseded by D02:** One-way rule (`POSITIVE` requires isolation; `NEGATIVE` may use either). |
| **Weight Threshold Symmetry** | Sprint 1 System Design §6.3 comment writes `\|pre - dry\| > 0.15 * dry`. | §11 (`T09`, `T10`) and W5 check only gain *above* dry weight. | **Superseded by D03/D04:** One-sided gain above dry weight only (`> 5%` warn, `> 15%` hard threshold). |
| **Sterilization Cooldown Anchor** | Sprint 1 System Design §5.2 starts cooldown after `complete_sterilization()` sets `AVAILABLE`. | — | **Superseded by D09:** Cooldown starts when machine enters `STERILIZING`; `status_changed_at` records that transition. |

---

## 3. Approved Decision Register (Phase 3.5B)

| ID | Approved Decision | Spec Impact / Enforcement Location |
|---|---|---|
| **D01** | Pre-session assessment checklist is deferred. Not mandatory for Sprint 1 dialysis initiation. Do not enforce `RN009` as a mandatory initiation requirement. | `p_assessment` optional (`DEFAULT NULL`) in `initiate_dialysis_session`; `pre_session_assessment` table deferred. |
| **D02** | HCV-positive patients require isolation machines (`is_isolation_unit = TRUE`). HCV-negative patients may use either machine type. | `fn_enforce_session_safety`, `get_optimal_available_machine`. |
| **D03** | Weight gain is calculated only above dry weight (`pre_weight_kg - dry_weight_kg`). | `fn_enforce_session_safety`, `initiate_dialysis_session`. |
| **D04** | Weight gain `<= 5%` produces no warning; `> 5%` and `<= 15%` produces a soft warning; `> 15%` triggers the hard safety threshold (`RN005`). | `fn_enforce_session_safety`, `initiate_dialysis_session`, `app_setting`. |
| **D05** | HCV status `UNKNOWN` is allowed during scheduling (`SCHEDULED`) but blocks dialysis initiation (`ACTIVE`, `RN008`). | `fn_enforce_session_safety`. |
| **D06** | Fistula maturity under 60 days produces a warning, not an automatic block. | `schedule_session` / `initiate_dialysis_session` `o_warnings`, `app_setting`. |
| **D07** | Missing `fistula_created_date` produces a warning, not an automatic block. | `schedule_session` / `initiate_dialysis_session` `o_warnings`. |
| **D08** | Configurable thresholds stored in `app_setting`, initially seeded via Alembic: fistula maturity `60` days, soft weight gain `5%`, hard weight gain `15%`, sterilization cooldown `10` min, maintenance warning buffer `10` operating hours. | `app_setting` table + Alembic seed migration. |
| **D09** | Sterilization cooldown starts when the machine enters `STERILIZING`. `status_changed_at` records that transition. | `finalize_and_close_session`, `complete_sterilization`. |
| **D10** | Default maintenance limit is `2,000` operating hours. Warn at `1,990` hours (`limit - buffer`) and block dialysis initiation at `2,000` hours or above. Reaching the limit does not automatically change machine status to `MAINTENANCE`. | `dialysis_machine.maintenance_limit_hours`, `fn_enforce_session_safety`, `initiate_dialysis_session`, `get_optimal_available_machine`. |
| **D11** | Maintain lifetime `total_operating_hours` and a separate `hours_since_last_maintenance`. The latter resets to zero only after successful maintenance completion. | `dialysis_machine`, `finalize_and_close_session`, `set_machine_maintenance`. |
| **D12** | Hybrid overlap handling: scheduled sessions reserve their planned time window; active sessions occupy the patient and machine until actual completion or abortion. | `fn_enforce_session_safety`, `ux_one_active_per_patient`, `ux_one_active_per_machine`. |
| **D13** | Use half-open intervals `[start, end)` so sessions touching exactly at the boundary do not overlap. | `tstzrange(..., ..., '[)')` in `fn_enforce_session_safety`. |
| **D14** | Support both machine assignment during scheduling (`schedule_session`) and machine assignment later / at initiation (`assign_machine_to_session`, `initiate_dialysis_session`). | `schedule_session`, `assign_machine_to_session`, `initiate_dialysis_session`. |
| **D15** | Machine allocation uses non-blocking locking (`FOR UPDATE NOWAIT`). Lock contention returns `RN002`. | `schedule_session`, `assign_machine_to_session`, `initiate_dialysis_session`. |
| **D16** | Concurrent scheduling uses non-blocking locks (`FOR UPDATE NOWAIT`); distinguish lock contention (`RN002`) from actual scheduling conflicts (`RN003`). | `schedule_session`, `assign_machine_to_session`. |
| **D17** | `patient_id` is immutable after session creation. Incorrect sessions must be cancelled and recreated. | `fn_enforce_session_safety` raises `RN006` on `patient_id` change. |
| **D18** | Audit identity is hybrid: record application-asserted `changed_by_staff_id` and `changed_by_role` plus PostgreSQL `database_user` (`session_user`). Document that a shared DB login does not independently authenticate human staff. | `clinical_audit_log`, `fn_audit_row`. |
| **D19** | Audit log protection uses both privilege restrictions (`REVOKE INSERT/UPDATE/DELETE`) and a defensive trigger against `UPDATE`/`DELETE`. Database owners and superusers retain administrative power. | `trg_protect_clinical_audit_log`, role grants. |
| **D20** | Audit coverage includes `patient`, `patient_comorbidity`, `medical_staff`, `dialysis_machine`, `dialysis_session`, and `app_setting`. | `trg_audit_row` attached to all 6 tables. |
| **D21** | Only `ADMIN` may modify `app_setting`. `NURSE` and `NEPHROLOGIST` may read it. Configuration changes must be audited. | `update_app_setting` / API RBAC + `trg_audit_row` on `app_setting`. |
| **D22** | Separate bootstrap administrator, `renalis_owner`, `renalis_app`, and `renalis_readonly` identities. Alembic uses `renalis_owner`; FastAPI uses non-superuser `renalis_app`. Preserve the existing `renalis_pgdata` volume during role remediation. | Role architecture & remediation runbook (§12). |

---

## 4. Entity and Column Definitions

**Global Conventions:**
- All table and column names use `lower snake_case`; table names are singular.
- Surrogate primary keys use `BIGINT GENERATED ALWAYS AS IDENTITY`.
- Every mutable entity carries `created_at TIMESTAMPTZ NOT NULL DEFAULT now()` and `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()` (maintained by `trg_touch_updated_at`).

### 4.1 `patient` (MUST)

Core patient demographics, clinical baselines, and Sprint 1 screening/access metadata. Clinical records are soft-deleted (`is_active = FALSE`).

| Column | Type | Nullability | Default | Constraints / Notes |
|---|---|---|---|---|
| `patient_id` | `BIGINT` | `NOT NULL` | `GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` |
| `full_name` | `VARCHAR(120)` | `NOT NULL` | — | `CHECK (length(btrim(full_name)) > 0)` |
| `date_of_birth` | `DATE` | `NOT NULL` | — | `CHECK (date_of_birth BETWEEN DATE '1900-01-01' AND CURRENT_DATE)` |
| `blood_group` | `blood_group_t` | `NOT NULL` | — | ENUM |
| `dry_weight_kg` | `NUMERIC(5,2)` | `NOT NULL` | — | `CHECK (dry_weight_kg BETWEEN 20 AND 250)` |
| `rolling_baseline_sbp` | `SMALLINT` | `NULL` | `NULL` | `CHECK (rolling_baseline_sbp BETWEEN 60 AND 250)` |
| `rolling_baseline_dbp` | `SMALLINT` | `NULL` | `NULL` | `CHECK (rolling_baseline_dbp BETWEEN 30 AND 150)`; table `CHECK` ensures `sbp > dbp` when both non-null |
| `hcv_status` | `hcv_status_t` | `NOT NULL` | `'UNKNOWN'` | ENUM (`NEGATIVE`, `POSITIVE`, `UNKNOWN`) |
| `fistula_created_date` | `DATE` | `NULL` | `NULL` | `CHECK (fistula_created_date IS NULL OR fistula_created_date <= CURRENT_DATE)` |
| `is_active` | `BOOLEAN` | `NOT NULL` | `TRUE` | Soft-delete flag |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Creation timestamp (UTC) |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Updated by `trg_touch_updated_at` |

### 4.2 `patient_comorbidity` (MUST)

ICD-10 coded comorbidities per patient.

| Column | Type | Nullability | Default | Constraints / Notes |
|---|---|---|---|---|
| `patient_id` | `BIGINT` | `NOT NULL` | — | Composite `PK` (1); `FK -> patient(patient_id) ON DELETE CASCADE` |
| `icd10_code` | `VARCHAR(8)` | `NOT NULL` | — | Composite `PK` (2); `CHECK (icd10_code ~ '^[A-Z][0-9]{2}(\.[0-9A-Z]{1,4})?$')` |
| `condition_name` | `VARCHAR(200)` `[SUPERVISOR APPROVAL REQUIRED]` | `NOT NULL` | — | Source specifies `NOT NULL` without length; `VARCHAR(200)` proposed |
| `diagnosed_date` | `DATE` | `NULL` `[SUPERVISOR APPROVAL REQUIRED]` | `NULL` | `CHECK (diagnosed_date IS NULL OR diagnosed_date <= CURRENT_DATE)`; nullability unspecified in PDF §4.1 |
| `severity_class` | `severity_t` | `NULL` `[SUPERVISOR APPROVAL REQUIRED]` | `NULL` | ENUM (`MILD`, `MODERATE`, `SEVERE`); nullability unspecified in PDF §4.1 |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Creation timestamp (UTC) |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Updated by `trg_touch_updated_at` |

### 4.3 `medical_staff` (MUST)

Clinical and administrative staff directory.

| Column | Type | Nullability | Default | Constraints / Notes |
|---|---|---|---|---|
| `staff_id` | `BIGINT` | `NOT NULL` | `GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` |
| `full_name` | `VARCHAR(120)` `[SUPERVISOR APPROVAL REQUIRED]` | `NOT NULL` | — | Source specifies `NOT NULL` without length; `VARCHAR(120)` proposed to match `patient.full_name` |
| `clinical_role` | `staff_role_t` | `NOT NULL` | — | ENUM (`NURSE`, `NEPHROLOGIST`, `ADMIN`) |
| `license_no` | `VARCHAR(40)` | `NOT NULL` | — | `UNIQUE`, `CHECK (length(btrim(license_no)) > 0)` |
| `shift_group` | `shift_t` | `NOT NULL` | — | ENUM (`MORNING`, `EVENING`, `NIGHT`) |
| `is_active` | `BOOLEAN` | `NOT NULL` `[SUPERVISOR APPROVAL REQUIRED]` | `TRUE` | PDF §4.1 specifies `DEFAULT TRUE` without explicit `NOT NULL`; `NOT NULL` proposed |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Creation timestamp (UTC) |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Updated by `trg_touch_updated_at` |

### 4.4 `dialysis_machine` (MUST)

Dialysis machine inventory, bay assignment, lifecycle status, and maintenance counters.

| Column | Type | Nullability | Default | Constraints / Notes |
|---|---|---|---|---|
| `machine_id` | `BIGINT` | `NOT NULL` | `GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` |
| `serial_number` | `VARCHAR(60)` | `NOT NULL` | — | `UNIQUE`, `CHECK (length(btrim(serial_number)) > 0)` |
| `model_name` | `VARCHAR(100)` `[SUPERVISOR APPROVAL REQUIRED]` | `NOT NULL` | — | Source specifies `NOT NULL` without length; `VARCHAR(100)` proposed |
| `bay_number` | `SMALLINT` | `NOT NULL` | — | `UNIQUE`, `CHECK (bay_number > 0)` (Assumption A3) |
| `operational_status` | `machine_status_t` | `NOT NULL` | `'AVAILABLE'` | ENUM (`AVAILABLE`, `IN_USE`, `STERILIZING`, `MAINTENANCE`) |
| `total_operating_hours` | `NUMERIC(8,2)` | `NOT NULL` | `0` | `CHECK (total_operating_hours >= 0)` (cumulative lifetime counter, D11) |
| `hours_since_last_maintenance` | `NUMERIC(8,2)` | `NOT NULL` | `0` | `CHECK (hours_since_last_maintenance >= 0)` (resets to 0 only on completed maintenance, D11) |
| `maintenance_limit_hours` | `NUMERIC(8,2)` | `NOT NULL` | `2000` | `CHECK (maintenance_limit_hours > 0)` (service interval limit, D10) |
| `is_isolation_unit` | `BOOLEAN` | `NOT NULL` | `FALSE` | Dedicated HCV+ isolation unit flag (D02) |
| `status_changed_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Records transition timestamp (sterilization cooldown starts on `STERILIZING`, D09) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Creation timestamp (UTC) |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Updated by `trg_touch_updated_at` |

### 4.5 `dialysis_session` (MUST)

Central workflow entity for scheduled, active, and closed dialysis sessions. Parent table for Sprint 2–6 child tables.

| Column | Type | Nullability | Default | Constraints / Notes |
|---|---|---|---|---|
| `session_id` | `BIGINT` | `NOT NULL` | `GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` |
| `patient_id` | `BIGINT` | `NOT NULL` | — | `FK -> patient(patient_id) ON DELETE RESTRICT`; **immutable after insert (D17)** |
| `machine_id` | `BIGINT` | `NULL` | `NULL` | `FK -> dialysis_machine(machine_id) ON DELETE RESTRICT`; nullable while `SCHEDULED`, required when `ACTIVE` |
| `attending_nurse_id` | `BIGINT` | `NOT NULL` | — | `FK -> medical_staff(staff_id) ON DELETE RESTRICT` (role `'NURSE'`) |
| `supervising_doctor_id` | `BIGINT` | `NOT NULL` | — | `FK -> medical_staff(staff_id) ON DELETE RESTRICT` (role `'NEPHROLOGIST'`) |
| `scheduled_start` | `TIMESTAMPTZ` | `NOT NULL` | — | Planned start (UTC) |
| `planned_duration_min` | `SMALLINT` | `NOT NULL` | `240` | `CHECK (planned_duration_min BETWEEN 60 AND 480)` |
| `actual_start` | `TIMESTAMPTZ` | `NULL` | `NULL` | Required when `ACTIVE` (`ck_active_cols`) |
| `actual_end` | `TIMESTAMPTZ` | `NULL` | `NULL` | Required when `COMPLETED` or `ABORTED`; `actual_end > actual_start` (`ck_time_order`) |
| `session_status` | `session_status_t` | `NOT NULL` | `'SCHEDULED'` | ENUM (`SCHEDULED`, `ACTIVE`, `COMPLETED`, `ABORTED`, `CANCELLED`) |
| `pre_weight_kg` | `NUMERIC(5,2)` | `NULL` | `NULL` | `CHECK (pre_weight_kg BETWEEN 20 AND 250)`; required when `ACTIVE` |
| `post_weight_kg` | `NUMERIC(5,2)` | `NULL` | `NULL` | `CHECK (post_weight_kg BETWEEN 20 AND 250)`; required when `COMPLETED` |
| `target_uf_volume_ml` | `INTEGER` | `NULL` | `NULL` | `CHECK (target_uf_volume_ml >= 0)` |
| `active_alert_count` | `INTEGER` | `NOT NULL` | `0` | `CHECK (active_alert_count >= 0)` (Sprint 4 hook) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Creation timestamp (UTC) |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Updated by `trg_touch_updated_at` |

### 4.6 `clinical_audit_log` (MUST)

Append-only audit trail capturing row-level changes across all six audited tables (D18, D19, D20).

| Column | Type | Nullability | Default | Constraints / Notes |
|---|---|---|---|---|
| `audit_id` | `BIGINT` | `NOT NULL` | `GENERATED ALWAYS AS IDENTITY` | `PRIMARY KEY` |
| `table_name` | `TEXT` | `NOT NULL` | — | Audited table name |
| `operation_type` | `TEXT` | `NOT NULL` | — | `CHECK (operation_type IN ('INSERT', 'UPDATE', 'DELETE'))` |
| `record_key` | `TEXT` | `NOT NULL` | — | PK string (e.g. `123` or `123:E11.9` for composite PKs) |
| `old_payload` | `JSONB` | `NULL` | `NULL` | Row state before `UPDATE`/`DELETE` |
| `new_payload` | `JSONB` | `NULL` | `NULL` | Row state after `INSERT`/`UPDATE` |
| `changed_by_staff_id` | `BIGINT` | `NULL` | `NULL` | Application-asserted staff ID from `renalis.staff_id` (D18); `NULL` for direct DB/migration ops |
| `changed_by_role` | `TEXT` | `NULL` | `NULL` | Application-asserted role from `renalis.role` (D18); `NULL` for direct DB/migration ops |
| `database_user` | `TEXT` | `NOT NULL` | `session_user` | PostgreSQL login executing the statement (`session_user`, D18) |
| `changed_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Audit event timestamp (UTC) |

### 4.7 `app_setting` (MUST — Decision D08 & D21)

Single-row configuration table storing clinical and operational thresholds, initially seeded via Alembic.

| Column | Type | Nullability | Default | Constraints / Notes |
|---|---|---|---|---|
| `setting_id` | `SMALLINT` | `NOT NULL` | `1` | `PRIMARY KEY`, `CHECK (setting_id = 1)` (enforces singleton row) |
| `fistula_maturity_days` | `SMALLINT` | `NOT NULL` | `60` | `CHECK (fistula_maturity_days > 0)` |
| `weight_gain_warn_pct` | `NUMERIC(5,2)` | `NOT NULL` | `5.00` | `CHECK (weight_gain_warn_pct > 0)` |
| `weight_gain_hard_pct` | `NUMERIC(5,2)` | `NOT NULL` | `15.00` | `CHECK (weight_gain_hard_pct > weight_gain_warn_pct)` |
| `sterilization_cooldown_min` | `SMALLINT` | `NOT NULL` | `10` | `CHECK (sterilization_cooldown_min >= 0)` |
| `maintenance_warn_buffer_hours` | `NUMERIC(6,2)` | `NOT NULL` | `10.00` | `CHECK (maintenance_warn_buffer_hours >= 0)` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Creation timestamp (UTC) |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Updated by `trg_touch_updated_at` |

### 4.8 `pre_session_assessment` (DEFERRED — Decision D01)

Per Decision D01, the pre-session assessment checklist is **deferred** and is **not** required for Sprint 1 dialysis initiation. If created in a later sprint (or optionally in Sprint 1 if later enabled), its schema is preserved here for reference without enforcing `RN009` on initiation:

- `session_id BIGINT PRIMARY KEY REFERENCES dialysis_session(session_id) ON DELETE CASCADE`
- `creatinine_mg_dl NUMERIC(4,1) NULL CHECK (creatinine_mg_dl IS NULL OR creatinine_mg_dl BETWEEN 0 AND 40)`
- `can_walk BOOLEAN NOT NULL`, `leg_edema BOOLEAN NOT NULL` *(Note: Wireframe W5 displays `"Mild"`; confirm `BOOLEAN` vs `severity_t` before enabling)*, `can_eat BOOLEAN NOT NULL`, `breathing_difficulty BOOLEAN NOT NULL`, `jaundice_reported BOOLEAN NOT NULL`
- `assessed_by_staff_id BIGINT NULL REFERENCES medical_staff(staff_id)`
- `assessed_at TIMESTAMPTZ NOT NULL DEFAULT now()`

---

## 5. Data Types, Extensions, and Constraints

### 5.1 Extensions & ENUM Types

```sql
-- Installed in schema public (pg_trgm is a PostgreSQL trusted extension)
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;

CREATE TYPE public.blood_group_t AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');
CREATE TYPE public.staff_role_t AS ENUM ('NURSE', 'NEPHROLOGIST', 'ADMIN');
CREATE TYPE public.shift_t AS ENUM ('MORNING', 'EVENING', 'NIGHT');
CREATE TYPE public.severity_t AS ENUM ('MILD', 'MODERATE', 'SEVERE');
CREATE TYPE public.hcv_status_t AS ENUM ('NEGATIVE', 'POSITIVE', 'UNKNOWN');
CREATE TYPE public.machine_status_t AS ENUM ('AVAILABLE', 'IN_USE', 'STERILIZING', 'MAINTENANCE');
CREATE TYPE public.session_status_t AS ENUM ('SCHEDULED', 'ACTIVE', 'COMPLETED', 'ABORTED', 'CANCELLED');
```

### 5.2 Table-Level & Cross-Column `CHECK` Constraints

- **`patient`:**
  - `ck_patient_full_name_nonblank`: `CHECK (length(btrim(full_name)) > 0)`
  - `ck_patient_dob_range`: `CHECK (date_of_birth BETWEEN DATE '1900-01-01' AND CURRENT_DATE)`
  - `ck_patient_dry_weight`: `CHECK (dry_weight_kg BETWEEN 20 AND 250)`
  - `ck_patient_sbp_range`: `CHECK (rolling_baseline_sbp IS NULL OR rolling_baseline_sbp BETWEEN 60 AND 250)`
  - `ck_patient_dbp_range`: `CHECK (rolling_baseline_dbp IS NULL OR rolling_baseline_dbp BETWEEN 30 AND 150)`
  - `ck_patient_bp_order`: `CHECK (rolling_baseline_sbp IS NULL OR rolling_baseline_dbp IS NULL OR rolling_baseline_sbp > rolling_baseline_dbp)`
  - `ck_patient_fistula_date`: `CHECK (fistula_created_date IS NULL OR fistula_created_date <= CURRENT_DATE)`
- **`patient_comorbidity`:**
  - `ck_comorbidity_icd10`: `CHECK (icd10_code ~ '^[A-Z][0-9]{2}(\.[0-9A-Z]{1,4})?$')`
  - `ck_comorbidity_name_nonblank`: `CHECK (length(btrim(condition_name)) > 0)`
  - `ck_comorbidity_diagnosed_date`: `CHECK (diagnosed_date IS NULL OR diagnosed_date <= CURRENT_DATE)`
- **`dialysis_machine`:**
  - `ck_machine_hours_nonneg`: `CHECK (total_operating_hours >= 0)`
  - `ck_machine_maint_hours_nonneg`: `CHECK (hours_since_last_maintenance >= 0)`
  - `ck_machine_maint_limit_pos`: `CHECK (maintenance_limit_hours > 0)`
- **`dialysis_session`:**
  - `ck_session_planned_dur`: `CHECK (planned_duration_min BETWEEN 60 AND 480)`
  - `ck_session_pre_weight`: `CHECK (pre_weight_kg IS NULL OR pre_weight_kg BETWEEN 20 AND 250)`
  - `ck_session_post_weight`: `CHECK (post_weight_kg IS NULL OR post_weight_kg BETWEEN 20 AND 250)`
  - `ck_session_target_uf`: `CHECK (target_uf_volume_ml IS NULL OR target_uf_volume_ml >= 0)`
  - `ck_session_alert_count`: `CHECK (active_alert_count >= 0)`
  - `ck_time_order`: `CHECK (actual_end IS NULL OR (actual_start IS NOT NULL AND actual_end > actual_start))`
  - `ck_active_cols`: `CHECK (session_status <> 'ACTIVE' OR (machine_id IS NOT NULL AND actual_start IS NOT NULL AND pre_weight_kg IS NOT NULL))`
  - `ck_completed`: `CHECK (session_status <> 'COMPLETED' OR (actual_end IS NOT NULL AND post_weight_kg IS NOT NULL))`
  - `ck_aborted`: `CHECK (session_status <> 'ABORTED' OR actual_end IS NOT NULL)`

---

## 6. Relationships and Referential Actions

| Parent Entity | Child Entity | Cardinality | Foreign Key | `ON DELETE` | `ON UPDATE` |
|---|---|---|---|---|---|
| `patient` | `patient_comorbidity` | `1 : N` | `patient_id -> patient(patient_id)` | `CASCADE` | `NO ACTION` |
| `patient` | `dialysis_session` | `1 : N` | `patient_id -> patient(patient_id)` | `RESTRICT` | `NO ACTION` (immutable via trigger, D17) |
| `dialysis_machine` | `dialysis_session` | `1 : N` | `machine_id -> dialysis_machine(machine_id)` | `RESTRICT` | `NO ACTION` |
| `medical_staff` | `dialysis_session` (nurse) | `1 : N` | `attending_nurse_id -> medical_staff(staff_id)` | `RESTRICT` | `NO ACTION` |
| `medical_staff` | `dialysis_session` (doctor) | `1 : N` | `supervising_doctor_id -> medical_staff(staff_id)` | `RESTRICT` | `NO ACTION` |
| `patient`, `patient_comorbidity`, `medical_staff`, `dialysis_machine`, `dialysis_session`, `app_setting` | `clinical_audit_log` | Logical `1 : N` | Polymorphic (`table_name`, `record_key`) — no FK | Retained independently | — |

---

## 7. Index Catalogue

| Index Name | Table | Definition | Type | Purpose |
|---|---|---|---|---|
| `ux_one_active_per_patient` | `dialysis_session` | `(patient_id) WHERE session_status = 'ACTIVE'` | Partial Unique | Storage-level guarantee of at most one `ACTIVE` session per patient |
| `ux_one_active_per_machine` | `dialysis_session` | `(machine_id) WHERE session_status = 'ACTIVE'` | Partial Unique | Storage-level guarantee of at most one `ACTIVE` session per machine |
| `idx_patient_full_name_trgm` | `patient` | `USING gin (full_name gin_trgm_ops)` | GIN (trigram) | Fast fuzzy search on Patients screen |
| `idx_session_patient_scheduled` | `dialysis_session` | `(patient_id, scheduled_start DESC)` | B-Tree | Patient history, last-5-sessions, `get_recommended_duration_min` |
| `idx_session_scheduled_upcoming` | `dialysis_session` | `(scheduled_start) WHERE session_status = 'SCHEDULED'` | Partial B-Tree | Today's schedule on dashboard *(fixes `status` typo in PDF §4.3)* |
| `idx_session_machine_status` | `dialysis_session` | `(machine_id, session_status)` | B-Tree | Machine board join and FK lookup |
| `idx_comorbidity_icd10` | `patient_comorbidity` | `(icd10_code)` | B-Tree | Sprint 5 cohort analytics |
| `idx_audit_table_record_time` | `clinical_audit_log` | `(table_name, record_key, changed_at DESC)` | B-Tree | Per-record audit trail lookup |

---

## 8. Clinical and Operational Business Rules

### 8.1 HCV Screening and Isolation-Machine Matching (D02, D05)

- **One-Way Compatibility Rule:**
  - `patient.hcv_status = 'POSITIVE'` **requires** `dialysis_machine.is_isolation_unit = TRUE`.
  - `patient.hcv_status = 'NEGATIVE'` **may use either** `is_isolation_unit = FALSE` or `is_isolation_unit = TRUE` (when a standard machine is unavailable or preferred).
  - `patient.hcv_status = 'UNKNOWN'` is **allowed during `SCHEDULED`** (with `machine_id IS NULL` or an assigned machine) and **blocks initiation (`ACTIVE`)** with `RN008`.
- **Validation Order and Error Precedence (`RN008` vs `RN004`):**
  In `fn_enforce_session_safety()`:
  1. First, if `NEW.session_status = 'ACTIVE'` and `p.hcv_status = 'UNKNOWN'`, raise **`RN008`** (*"Patient infection screening UNKNOWN"*).
  2. Next, if `NEW.machine_id IS NOT NULL` and `p.hcv_status = 'POSITIVE'` and `NOT m.is_isolation_unit`, raise **`RN004`** (*"HCV-positive patients require an isolation unit"*).
  - Because `RN008` is evaluated before `RN004`, an `UNKNOWN` patient attempting to start on any machine deterministically receives `RN008`.
- **Recommender (`get_optimal_available_machine`):**
  - When `p_isolation = TRUE` (HCV-positive patient), returns only machines where `is_isolation_unit = TRUE`.
  - When `p_isolation = FALSE` (HCV-negative patient), returns any eligible machine (preferring `is_isolation_unit = FALSE` first so isolation units are preserved for HCV+ patients when standard units are available, then falling back to `is_isolation_unit = TRUE` if needed—or ranking by `is_isolation_unit ASC` after `bay_pref`).

### 8.2 Weight Gain Thresholds and Ultrafiltration Calculation (D03, D04)

- **Numeric Precision:** All weight and percentage calculations use exact `NUMERIC` arithmetic:
  - `v_gain_kg := p_pre_weight_kg - p.dry_weight_kg;`
  - `v_warn_limit := (v_setting.weight_gain_warn_pct / 100.0) * p.dry_weight_kg;` (default `0.05 * dry`)
  - `v_hard_limit := (v_setting.weight_gain_hard_pct / 100.0) * p.dry_weight_kg;` (default `0.15 * dry`)
- **Strict Comparison Rules:**
  - `v_gain_kg <= 0` (at or below dry weight): **no warning**, `target_uf_volume_ml = 0`.
  - `v_gain_kg > 0 AND v_gain_kg <= v_warn_limit` (`<= 5%`): **no warning**.
  - `v_gain_kg > v_warn_limit AND v_gain_kg <= v_hard_limit` (`> 5%` and `<= 15%`, including **exactly 15%**): **soft warning** appended to `o_warnings`; session proceeds.
  - `v_gain_kg > v_hard_limit` (`> 15%`): raises **`RN005`** in `fn_enforce_session_safety()`.
- **Target UF Formula:** `target_uf_volume_ml := GREATEST(0, round((p_pre_weight_kg - p.dry_weight_kg) * 1000))::integer;`
- **Clinical Clarification Note:** Per Phase 3.5B engineering guidance, `RN005` enforces the hard safety threshold defined in the Sprint 1 specification (guarding against data-entry errors or extreme fluid overload), **not** a confirmed clinical prohibition on performing dialysis. `[SUPERVISOR APPROVAL REQUIRED]` if a future sprint requires a nephrologist-authorized override workflow above 15%.

### 8.3 Fistula Maturity Warnings (D06, D07)

- Evaluated in `schedule_session` and `initiate_dialysis_session` (returned in `o_warnings`, **never** blocks):
  - If `p.fistula_created_date IS NULL`: append warning `"Fistula creation date is missing; verify vascular access."`
  - Else if `(CURRENT_DATE - p.fistula_created_date) < v_setting.fistula_maturity_days` (default `60` days): append warning `"Fistula created less than 60 days ago; verify access readiness."`
  - Else (`>= 60` days): no fistula maturity warning.

### 8.4 Machine Maintenance Counters and Lifecycle (D10, D11)

- **Dual Counters on `dialysis_machine`:**
  - `total_operating_hours`: cumulative lifetime operating hours; never resets.
  - `hours_since_last_maintenance`: operating hours accumulated since the last completed maintenance cycle.
- **Session Close Increment (`finalize_and_close_session`):**
  - `v_elapsed_hours := ROUND(EXTRACT(EPOCH FROM (v_actual_end - s.actual_start)) / 3600.0, 2);`
  - Both `total_operating_hours` and `hours_since_last_maintenance` are incremented by `v_elapsed_hours` when a session closes as `COMPLETED` or `ABORTED`.
- **Warning and Block Thresholds (using `hours_since_last_maintenance`):**
  - Default `maintenance_limit_hours = 2000.00`, `app_setting.maintenance_warn_buffer_hours = 10.00`.
  - **Warning (`>= 1990` and `< 2000`):** `initiate_dialysis_session` appends a maintenance-due warning to `o_warnings`; session still starts.
  - **Hard Block (`>= 2000`):** `fn_enforce_session_safety()` blocks `ACTIVE` initiation with **`RN001`** when `m.hours_since_last_maintenance >= m.maintenance_limit_hours`. `get_optimal_available_machine` excludes machines at or above `maintenance_limit_hours`.
  - Reaching `maintenance_limit_hours` does **not** automatically change `operational_status` to `'MAINTENANCE'` (D10).
- **Maintenance Start vs. Completion (`set_machine_maintenance`):**
  - `p_on = TRUE`: allowed only when `operational_status IN ('AVAILABLE', 'STERILIZING')` (refused if `IN_USE` with `RN001`/`RN006`). Sets `operational_status = 'MAINTENANCE'`, `status_changed_at = now()`. Does **not** reset `hours_since_last_maintenance`.
  - `p_on = FALSE` (successful maintenance completion): allowed only when `operational_status = 'MAINTENANCE'`. Sets `operational_status = 'AVAILABLE'`, `status_changed_at = now()`, and **resets `hours_since_last_maintenance = 0`**. If maintenance is started (`p_on = TRUE`) and never completed, the counter remains unreset and the machine remains in `MAINTENANCE`.

### 8.5 Sterilization Cooldown (D08, D09)

- When `finalize_and_close_session` closes a session, the machine transitions to `STERILIZING` and `status_changed_at` is set to `now()`. The cooldown timer (`app_setting.sterilization_cooldown_min`, default `10` minutes) starts at that moment (D09).
- `complete_sterilization(p_machine_id)` verifies `operational_status = 'STERILIZING'` and checks `now() >= status_changed_at + make_interval(mins => v_cooldown_min)`. If the cooldown has not yet elapsed, it raises `RN001` (*"Sterilization cooldown in progress"*). Once the cooldown has elapsed, it sets `operational_status = 'AVAILABLE'` and `status_changed_at = now()`.
- Once `AVAILABLE`, the machine is immediately eligible in `get_optimal_available_machine`.

### 8.6 Session Overlap and Half-Open Intervals `[start, end)` (D12, D13, D14)

- **Half-Open Intervals:** All overlap checks use PostgreSQL `tstzrange(..., ..., '[)')` so sessions touching at an exact boundary (e.g., `[08:00, 12:00)` and `[12:00, 16:00)`) do **not** overlap.
- **Candidate Window (the row being inserted/updated):**
  - If `NEW.session_status = 'SCHEDULED'`: `v_new_range := tstzrange(NEW.scheduled_start, NEW.scheduled_start + make_interval(mins => NEW.planned_duration_min), '[)')`.
  - If `NEW.session_status = 'ACTIVE'`: `v_new_range := tstzrange(NEW.actual_start, GREATEST(now(), NEW.actual_start + make_interval(mins => NEW.planned_duration_min)), '[)')` (plus `ux_one_active_per_patient` and `ux_one_active_per_machine` guaranteeing at most one `ACTIVE` row regardless of timestamps).
- **Existing Rows Compared Against (`session_id <> NEW.session_id`):**
  - `SCHEDULED` rows: `tstzrange(scheduled_start, scheduled_start + make_interval(mins => planned_duration_min), '[)')`.
  - `ACTIVE` rows (`actual_end IS NULL`):
    - Because an `ACTIVE` session has no `actual_end`, it occupies the patient and machine **until actual completion or abortion** (not merely until `scheduled_start + planned_duration_min`).
    - When `NEW.session_status = 'ACTIVE'`: any existing `ACTIVE` row for the same patient or machine conflicts unconditionally (`RN003` / partial unique index).
    - When `NEW.session_status = 'SCHEDULED'`: an existing `ACTIVE` row occupies `[actual_start, GREATEST(now(), actual_start + make_interval(mins => planned_duration_min)))`. This ensures a delayed or overrun `ACTIVE` session blocks overlapping near-term `SCHEDULED` slots without falsely blocking future days (e.g., tomorrow) with an unbounded `[actual_start, infinity)` range.
  - `COMPLETED` and `ABORTED` rows: `tstzrange(actual_start, actual_end, '[)')` — using `actual_end` so early completion frees the slot and overruns are respected.
  - `CANCELLED` rows: excluded from overlap checks.
- **Patient vs. Machine Conflict Distinction:**
  - Patient overlap (`patient_id = NEW.patient_id`) checked separately from machine overlap (`NEW.machine_id IS NOT NULL AND machine_id = NEW.machine_id`), raising `RN003` with a distinct message (`'Patient already has an overlapping session'` vs `'Machine already has an overlapping session'`).

### 8.7 Recommended Duration & `patient_id` Immutability (D17)

- `get_recommended_duration_min(p_patient_id)` counts `COMPLETED` sessions for `p_patient_id`: `0 -> 120`, `1 -> 180`, `2+ -> 240`.
- `patient_id` on `dialysis_session` is immutable after creation: `IF TG_OP = 'UPDATE' AND NEW.patient_id <> OLD.patient_id THEN RAISE EXCEPTION ... USING ERRCODE = 'RN006'; END IF;`

---

## 9. Session and Machine State Machines

### 9.1 `dialysis_session` State Machine

```
[create] ──▶ SCHEDULED ──(initiate_dialysis_session)──▶ ACTIVE ──(finalize: COMPLETED)──▶ COMPLETED [immutable]
                 │                                         │
                 │                                         └──(finalize: ABORTED)────▶ ABORTED   [immutable]
                 └──(cancel_session)──▶ CANCELLED [immutable]
```

- Only these 4 transitions are legal; any other transition or any `UPDATE` on `COMPLETED`, `ABORTED`, or `CANCELLED` raises **`RN006`**.

### 9.2 `dialysis_machine` State Machine

```
AVAILABLE ──(initiate_dialysis_session)──▶ IN_USE ──(finalize_and_close_session)──▶ STERILIZING
    ▲                                                                                   │
    └────────────────────────(complete_sterilization, after cooldown)───────────────────┘
    │                                                                                   │
    ├──(set_machine_maintenance: true)──▶ MAINTENANCE ◀──(set_machine_maintenance: true)┘
    ◀─(set_machine_maintenance: false, resets hours_since_last_maintenance = 0)─────────┘
```

- `IN_USE` transitions **only** via `finalize_and_close_session` to `STERILIZING`.
- `set_machine_maintenance(id, TRUE)` is refused if `operational_status = 'IN_USE'`.

---

## 10. Concurrency and Locking Design (D15, D16)

### 10.1 Fixed Lock Order

Every mutating workflow procedure acquires row locks in the strict global order:
1. **`dialysis_machine`** (when a `machine_id` is involved)
2. **`dialysis_session`** (when an existing `session_id` is involved)
3. **`patient`**

This prevents lock-order inversion deadlocks across `schedule_session`, `assign_machine_to_session`, `initiate_dialysis_session`, `finalize_and_close_session`, `complete_sterilization`, and `set_machine_maintenance`.

### 10.2 Non-Blocking (`NOWAIT`) vs. Blocking Locks and Error Mapping

| Operation | Lock Sequence | Lock Contention (`55P03` / `lock_not_available`) | Revalidation Under Lock |
|---|---|---|---|
| `schedule_session` | 1. `dialysis_machine` (`FOR UPDATE NOWAIT` if `p_machine_id IS NOT NULL`)<br>2. `patient` (`FOR UPDATE NOWAIT`) | Maps `lock_not_available` → **`RN002`** | `patient.is_active`, staff roles (`RN007`), machine status (`RN001`), HCV (`RN004`), overlap (`RN003`). |
| `assign_machine_to_session` | 1. `dialysis_machine` (`FOR UPDATE NOWAIT`)<br>2. `dialysis_session` (`FOR UPDATE NOWAIT`)<br>3. `patient` (`FOR UPDATE`, using immutable `s.patient_id`) | Maps `lock_not_available` → **`RN002`** | `s.session_status = 'SCHEDULED'` (`RN006`), machine `AVAILABLE` (`RN001`), HCV (`RN004`), overlap (`RN003`). |
| `initiate_dialysis_session` | 1. `dialysis_machine` (`FOR UPDATE NOWAIT`)<br>2. `dialysis_session` (`FOR UPDATE NOWAIT`)<br>3. `patient` (`FOR UPDATE`) | Maps `lock_not_available` → **`RN002`** | `s.session_status = 'SCHEDULED'` (`RN006`), machine `AVAILABLE` & maintenance `< limit` (`RN001`), HCV `UNKNOWN` (`RN008`) & isolation (`RN004`), overlap (`RN003`), weight (`RN005`). |
| `finalize_and_close_session` | 1. `dialysis_machine` (`FOR UPDATE`)<br>2. `dialysis_session` (`FOR UPDATE`) | Blocking within short close tx | `s.session_status = 'ACTIVE'` (`RN006`). |

- **Storage Safety Net:** `ux_one_active_per_patient` and `ux_one_active_per_machine` reject concurrent `ACTIVE` inserts/updates with `23505` even if triggers were bypassed.

---

## 11. Audit Architecture (D18, D19, D20)

### 11.1 Hybrid Identity and Trust Boundary

- FastAPI opens one transaction per request and executes:
  - `SET LOCAL renalis.staff_id = '<staff_id>';`
  - `SET LOCAL renalis.role = '<role>';`
- `fn_audit_row()` records:
  - `changed_by_staff_id := NULLIF(current_setting('renalis.staff_id', true), '')::bigint`
  - `changed_by_role := NULLIF(current_setting('renalis.role', true), '')`
  - `database_user := session_user`
- **Trust Boundary (D18):** Because FastAPI connects using a shared `renalis_app` PostgreSQL login, PostgreSQL **cannot independently authenticate** the human staff member behind `renalis.staff_id` / `renalis.role`. Those two fields are application-asserted via JWT validation in FastAPI, while `database_user` (`session_user`) records the authentic PostgreSQL connection identity.

### 11.2 Record Key Format & Coverage

- **Single-column PK tables:** `patient` (`patient_id::text`), `medical_staff` (`staff_id::text`), `dialysis_machine` (`machine_id::text`), `dialysis_session` (`session_id::text`), `app_setting` (`setting_id::text`).
- **Composite-PK table:** `patient_comorbidity` (`patient_id::text || ':' || icd10_code`).
- **Coverage (D20):** `trg_audit_row` (`AFTER INSERT OR UPDATE OR DELETE FOR EACH ROW`) is attached to all 6 tables: `patient`, `patient_comorbidity`, `medical_staff`, `dialysis_machine`, `dialysis_session`, and `app_setting`.

### 11.3 Append-Only Hardening

- `fn_audit_row()` is `SECURITY DEFINER`, owned by `renalis_owner`, with `SET search_path = public, pg_temp`.
- `REVOKE INSERT, UPDATE, DELETE ON public.clinical_audit_log FROM PUBLIC, renalis_app, renalis_readonly;`
- Defensive trigger `trg_protect_clinical_audit_log` (`BEFORE UPDATE OR DELETE ON public.clinical_audit_log FOR EACH ROW`) raises an exception rejecting modification/deletion.
- **Administrative Limitation (D19):** Database owners (`renalis_owner`) and PostgreSQL superusers retain administrative power and can disable triggers or alter privileges; audit immutability applies to runtime application and read-only roles, not to cluster superusers or `renalis_owner`.

---

## 12. Security and Database Role Architecture (D21, D22)

### 12.1 Four-Identity Model

| Identity | Type | Purpose | Privileges |
|---|---|---|---|
| **Bootstrap Admin** (e.g., `postgres`) | Superuser | One-time cluster init / role remediation | Superuser; **never** used by FastAPI or routine Alembic migrations. |
| **`renalis_owner`** | Non-superuser | Alembic migrations & object ownership | Owns database/schema objects, tables, views, functions, `SECURITY DEFINER` procedures. |
| **`renalis_app`** | Non-superuser | FastAPI `psycopg` 3 runtime pool | `SELECT` on tables/views; `INSERT`/`UPDATE` on `patient`, `patient_comorbidity`, `medical_staff`, `dialysis_machine`; `SELECT` on `app_setting`; **no direct `INSERT`/`UPDATE`/`DELETE` on `dialysis_session` or `clinical_audit_log`**; `EXECUTE` on workflow procedures & calculation functions. |
| **`renalis_readonly`** | Non-superuser | Analysts / reporting | `SELECT` on `vw_machine_board`, `vw_patient_summary`, `vw_live_ward_monitor` *(and `clinical_audit_log` `SELECT` only if `[SUPERVISOR APPROVAL REQUIRED]`)*. |

### 12.2 `app_setting` Authorization (D21)

- `NURSE`, `NEPHROLOGIST`, and `ADMIN` may read `app_setting` (`SELECT` granted to `renalis_app`).
- Only `ADMIN` may modify `app_setting`: enforced in `update_app_setting(...)` (checking `current_setting('renalis.role', true) = 'ADMIN'`, raising `RN007`/`42501` otherwise) and by FastAPI RBAC. Direct `INSERT`/`UPDATE`/`DELETE` on `app_setting` is revoked from `renalis_app`. All changes are audited by `trg_audit_row`.

### 12.3 `SECURITY DEFINER` Hardening Checklist

1. Owned by non-superuser `renalis_owner` (never a superuser).
2. `SET search_path = public, pg_temp` on every `SECURITY DEFINER` function/procedure.
3. `REVOKE CREATE ON SCHEMA public FROM PUBLIC, renalis_app, renalis_readonly;`
4. Schema-qualify object references (`public.dialysis_session`, `public.dialysis_machine`, etc.).
5. `REVOKE ALL ON PROCEDURE/FUNCTION ... FROM PUBLIC;` in the same migration that creates it; `GRANT EXECUTE ... TO renalis_app;` only.
6. No unsafe dynamic SQL.
7. `ALTER DEFAULT PRIVILEGES FOR ROLE renalis_owner IN SCHEMA public REVOKE ALL ON TABLES/FUNCTIONS/ROUTINES FROM PUBLIC;`

### 12.4 Existing `renalis_pgdata` Volume Preservation & Remediation

- **Why `.env` Changes Are Insufficient:** In the official `postgres:16` Docker image, `POSTGRES_USER` in `compose.yaml` / `.env.example` is only evaluated when `renalis_pgdata` is empty on first initialization. Changing `POSTGRES_USER` in `.env` later **does not** rename, create, or downgrade roles in an already-initialized `renalis_pgdata` volume.
- **Non-Destructive Remediation Process:**
  1. Keep `renalis_pgdata` intact (do **not** run `docker compose down -v` or delete the volume).
  2. Connect as the existing superuser (`renalis_app` currently, if initialized from `.env.example`) to:
     - Create a dedicated bootstrap superuser (e.g., `postgres` or `renalis_admin` `WITH SUPERUSER LOGIN`) if not present.
     - Create `renalis_owner` (`NOSUPERUSER NOCREATEDB NOCREATEROLE LOGIN`) and `renalis_readonly` (`NOSUPERUSER NOCREATEDB NOCREATEROLE LOGIN`).
     - Grant `CREATE` on database `renalis` and `USAGE, CREATE` on schema `public` to `renalis_owner`; transfer database/schema/existing-object ownership to `renalis_owner`.
     - Ensure `pg_trgm` is installed in `public`.
  3. Reconnect as the new bootstrap superuser and downgrade `renalis_app`: `ALTER ROLE renalis_app NOSUPERUSER NOCREATEDB NOCREATEROLE;` and apply least-privilege grants.
  4. Configure separate environment URLs: `ALEMBIC_DATABASE_URL` (using `renalis_owner`) for Alembic and `DATABASE_URL` (using `renalis_app`) for FastAPI.

---

## 13. Functions, Procedures, Triggers, and Views

### 13.1 Triggers & Trigger Functions

| Object | Timing / Event | Behavior |
|---|---|---|
| `fn_touch_updated_at()` / `trg_touch_updated_at` | `BEFORE UPDATE` on mutable tables | Sets `NEW.updated_at := now();` |
| `fn_protect_audit_log()` / `trg_protect_clinical_audit_log` | `BEFORE UPDATE OR DELETE` on `clinical_audit_log` | Raises exception `42501`: `'clinical_audit_log is append-only'` |
| `fn_audit_row()` / `trg_audit_row` | `AFTER INSERT OR UPDATE OR DELETE` on 6 audited tables | `SECURITY DEFINER`, `SET search_path = public, pg_temp`; computes `record_key`, captures `to_jsonb(OLD)`/`to_jsonb(NEW)`, `changed_by_staff_id`, `changed_by_role`, `session_user`. |
| `fn_enforce_session_safety()` / `trg_enforce_session_safety_rules` | `BEFORE INSERT OR UPDATE` on `dialysis_session` | Enforces: (1) closed-session immutability & legal transitions (`RN006`); (2) `patient_id` immutability (`RN006`); (3) nurse/doctor roles (`RN007`); (4) machine availability & maintenance `< limit` (`RN001`); (5) HCV `UNKNOWN` on `ACTIVE` (`RN008`) before HCV+ isolation check (`RN004`); (6) `[start, end)` `tstzrange` overlap for patient & machine (`RN003`); (7) `> 15%` dry-weight gain (`RN005`). |

### 13.2 Calculation Functions (`STABLE`, `SECURITY INVOKER`)

- **`public.get_optimal_available_machine(p_bay_pref SMALLINT DEFAULT NULL, p_isolation BOOLEAN DEFAULT FALSE) RETURNS BIGINT`**
  - Filters `dialysis_machine` where `operational_status = 'AVAILABLE'` AND `hours_since_last_maintenance < maintenance_limit_hours` AND (`NOT p_isolation OR is_isolation_unit = TRUE`).
  - Orders by: `(bay_number = p_bay_pref) DESC NULLS LAST`, `(is_isolation_unit = p_isolation) DESC` (so HCV-negative prefers standard machines first), `(maintenance_limit_hours - hours_since_last_maintenance) DESC`, `bay_number ASC`. Returns `machine_id` or `NULL`.
- **`public.get_recommended_duration_min(p_patient_id BIGINT) RETURNS SMALLINT`**
  - Counts `COMPLETED` rows in `dialysis_session` for `p_patient_id`: `0 -> 120`, `1 -> 180`, `2+ -> 240`.

### 13.3 Workflow Procedures (`SECURITY DEFINER`, owned by `renalis_owner`, `SET search_path = public, pg_temp`)

| Procedure | Signature & Behavior |
|---|---|
| `schedule_session` | `(IN p_patient_id BIGINT, IN p_machine_id BIGINT, IN p_attending_nurse_id BIGINT, IN p_supervising_doctor_id BIGINT, IN p_scheduled_start TIMESTAMPTZ, IN p_planned_duration_min SMALLINT DEFAULT NULL, INOUT o_session_id BIGINT DEFAULT NULL, INOUT o_warnings JSONB DEFAULT '[]')`<br>Locks `dialysis_machine` (`NOWAIT` if non-null) then `patient` (`NOWAIT` → `RN002`); defaults `planned_duration_min` via `get_recommended_duration_min`; appends fistula/missing-date warnings; inserts `SCHEDULED` row (trigger validates roles, machine, HCV, overlap). |
| `assign_machine_to_session` | `(IN p_session_id BIGINT, IN p_machine_id BIGINT, INOUT o_session_id BIGINT DEFAULT NULL)`<br>Locks `dialysis_machine` (`NOWAIT` → `RN002`), `dialysis_session` (`NOWAIT` → `RN002`), `patient` (`FOR UPDATE`); verifies `s.session_status = 'SCHEDULED'` (`RN006`); updates `machine_id = p_machine_id` (trigger validates `RN001`, `RN004`, `RN003`). |
| `initiate_dialysis_session` | `(IN p_session_id BIGINT, IN p_machine_id BIGINT, IN p_pre_weight_kg NUMERIC, IN p_assessment JSONB DEFAULT NULL, INOUT o_session_id BIGINT DEFAULT NULL, INOUT o_warnings JSONB DEFAULT '[]')`<br>Locks `dialysis_machine` (`NOWAIT` → `RN002`), `dialysis_session` (`NOWAIT` → `RN002`), `patient` (`FOR UPDATE`); verifies `SCHEDULED` (`RN006`); computes `target_uf_volume_ml = GREATEST(0, round((p_pre_weight_kg - p.dry_weight_kg) * 1000))::integer`; appends warnings for weight gain `> 5%` (and `<= 15%`), fistula `< 60` days / missing, and maintenance `>= limit - buffer`; updates session to `ACTIVE` and machine to `IN_USE`; emits `pg_notify('renalis_events', ...)`. (`p_assessment` ignored/optional in Sprint 1 per D01). |
| `finalize_and_close_session` | `(IN p_session_id BIGINT, IN p_post_weight_kg NUMERIC, IN p_outcome session_status_t DEFAULT 'COMPLETED', INOUT o_session_id BIGINT DEFAULT NULL)`<br>Validates `p_outcome IN ('COMPLETED', 'ABORTED')`; locks machine then session; verifies `ACTIVE` (`RN006`); sets `actual_end = now()`, `post_weight_kg`, `session_status = p_outcome`; computes `elapsed_hours` and increments both `total_operating_hours` and `hours_since_last_maintenance`; sets machine `operational_status = 'STERILIZING', status_changed_at = now()`; emits `pg_notify`; includes Sprint 4/5 comment hooks. |
| `cancel_session` | `(IN p_session_id BIGINT, INOUT o_session_id BIGINT DEFAULT NULL)`<br>Locks session (`FOR UPDATE`); verifies `SCHEDULED` (`RN006`); updates `session_status = 'CANCELLED'`. |
| `complete_sterilization` | `(IN p_machine_id BIGINT)`<br>Locks machine (`FOR UPDATE`); verifies `STERILIZING` (`RN006`/`RN001`); verifies `now() >= status_changed_at + make_interval(mins => sterilization_cooldown_min)` (`RN001` if cooldown active); sets `operational_status = 'AVAILABLE', status_changed_at = now()`. |
| `set_machine_maintenance` | `(IN p_machine_id BIGINT, IN p_on BOOLEAN)`<br>Locks machine (`FOR UPDATE`); refuses if `IN_USE` (`RN001`/`RN006`). If `p_on = TRUE`: sets `MAINTENANCE`, `status_changed_at = now()`. If `p_on = FALSE`: requires `MAINTENANCE`, sets `AVAILABLE`, `status_changed_at = now()`, resets `hours_since_last_maintenance = 0`. |
| `update_app_setting` | `(IN p_fistula_maturity_days SMALLINT, IN p_weight_gain_warn_pct NUMERIC, IN p_weight_gain_hard_pct NUMERIC, IN p_sterilization_cooldown_min SMALLINT, IN p_maintenance_warn_buffer_hours NUMERIC)`<br>Verifies `current_setting('renalis.role', true) = 'ADMIN'`; updates singleton row `setting_id = 1` (audited by `trg_audit_row`). |

### 13.4 Reporting Views

- **`vw_machine_board`**: Joins `dialysis_machine` with current `ACTIVE` session (if any) and `patient`, exposing `remaining_hours_to_maintenance = GREATEST(0, maintenance_limit_hours - hours_since_last_maintenance)` and cooldown remaining.
- **`vw_patient_summary`**: Patient profile with completed session count and last session timestamp.
- **`vw_live_ward_monitor` (v1)**: Ward KPIs + active/scheduled session summary for `/ward/overview` (extended in Sprints 2 and 4 via `CREATE OR REPLACE VIEW`).

---

## 14. Error Contract (`RN001`–`RN009`)

| SQLSTATE | HTTP | Meaning & Triggering Condition | UI Message Summary |
|---|---|---|---|
| `RN001` | `409` | Machine unavailable: `MAINTENANCE`/`STERILIZING` on assignment, not `AVAILABLE` on `ACTIVE` start, `hours_since_last_maintenance >= maintenance_limit_hours`, or sterilization cooldown not yet elapsed. | This machine cannot be used right now. |
| `RN002` | `409` | Lock contention (`lock_not_available` / `55P03` on `NOWAIT`) during concurrent `schedule_session`, `assign_machine_to_session`, or `initiate_dialysis_session`. | Someone else is modifying/starting on this machine or patient. Refresh. |
| `RN003` | `409` | Patient or machine already `ACTIVE` or has an overlapping `[start, end)` window among `SCHEDULED`/`ACTIVE`/`COMPLETED`/`ABORTED` rows. | Patient or machine already has an overlapping session at this time. |
| `RN004` | `422` | HCV-positive patient assigned to a non-isolation machine (`hcv_status = 'POSITIVE' AND NOT is_isolation_unit`). | HCV-positive patients require an isolation unit. |
| `RN005` | `422` | Pre-weight gain exceeds hard safety threshold (`pre_weight_kg - dry_weight_kg > 0.15 * dry_weight_kg`). | Check the pre-weight — gain exceeds 15% of dry weight. |
| `RN006` | `409` | Illegal state transition, modifying a closed (`COMPLETED`/`ABORTED`/`CANCELLED`) session, or attempting to change `patient_id`. | This action is not allowed in the current status. |
| `RN007` | `422` | Staff role mismatch (`attending_nurse_id` not `NURSE` or `supervising_doctor_id` not `NEPHROLOGIST`). | Select a NURSE as attending and a NEPHROLOGIST as supervisor. |
| `RN008` | `422` | Patient `hcv_status = 'UNKNOWN'` at `ACTIVE` initiation (evaluated before `RN004`). | A nephrologist must record HCV screening first. |
| `RN009` | `422` | Pre-session assessment missing *(Reserved/Deferred in Sprint 1 per D01; mapped in `errors.py` for contract stability)*. | Complete the pre-dialysis checklist. |
| `23505` / `23503` / `23514` | `409` / `422` / `422` | Unique, FK, or `CHECK` constraint violation. | Duplicate, missing reference, or invalid value. |

---

## 15. Alembic Migration Sequence

Migrations live in `backend/alembic/versions/` and execute raw SQL via `op.execute(...)` with explicit `upgrade()` and `downgrade()` paths using `renalis_owner`.

| Step | Scope |
|---|---|
| **Pre-Migration** | Non-destructive role provisioning/remediation on `renalis_pgdata` (bootstrap admin, `renalis_owner`, `renalis_app` downgraded to `NOSUPERUSER`, `renalis_readonly`, `pg_trgm` extension). |
| **`0001`** | Verify `pg_trgm` and create 7 ENUM types (`blood_group_t`, `staff_role_t`, `shift_t`, `severity_t`, `hcv_status_t`, `machine_status_t`, `session_status_t`). |
| **`0002`** | Create `app_setting` (and seed initial row), `patient`, `patient_comorbidity`, `medical_staff`, and `fn_touch_updated_at()` + `trg_touch_updated_at`. |
| **`0003`** | Create `dialysis_machine` (with `hours_since_last_maintenance`), `dialysis_session` (with `ck_*` constraints). |
| **`0004`** | Create partial unique indexes, GIN trigram index, and B-Tree indexes (§7). |
| **`0005`** | Create `clinical_audit_log`, `fn_protect_audit_log()` / `trg_protect_clinical_audit_log`, and `fn_audit_row()` / `trg_audit_row` on all 6 audited tables. |
| **`0006`** | Create `fn_enforce_session_safety()` and `trg_enforce_session_safety_rules`. |
| **`0007`** | Create `get_optimal_available_machine` and `get_recommended_duration_min`. |
| **`0008`** | Create `SECURITY DEFINER` workflow procedures (`schedule_session`, `assign_machine_to_session`, `initiate_dialysis_session`, `finalize_and_close_session`, `cancel_session`, `complete_sterilization`, `set_machine_maintenance`, `update_app_setting`). |
| **`0009`** | Create reporting views (`vw_machine_board`, `vw_patient_summary`, `vw_live_ward_monitor`). |
| **`0010`** | Apply schema hardening (`REVOKE CREATE ON SCHEMA public`), role `GRANT`/`REVOKE` statements, and `ALTER DEFAULT PRIVILEGES`. |

---

## 16. Initial Seed / Configuration Data

- **`app_setting` (seeded in migration `0002`):** `setting_id = 1`, `fistula_maturity_days = 60`, `weight_gain_warn_pct = 5.00`, `weight_gain_hard_pct = 15.00`, `sterilization_cooldown_min = 10`, `maintenance_warn_buffer_hours = 10.00`.
- **Synthetic Demo Seed (out of schema migrations, loaded by seed script):** 30 synthetic patients (mixed `NEGATIVE`/`POSITIVE`/`UNKNOWN` HCV, varied comorbidities and fistula dates), 8 dialysis machines (including 1 `is_isolation_unit = TRUE`), 12 medical staff (`NURSE`, `NEPHROLOGIST`, `ADMIN`). Never use real patient data.

---

## 17. Testing Requirements

All Sprint 1 acceptance tests (`T01`–`T20` from `Renalis_Sprint1_System_Design.pdf` §11) plus Phase 3.5B verification tests must pass via Pytest + HTTPX against a test PostgreSQL 16 instance:

- **Schema & Constraints (`T01`–`T04`):** Future DOB (`23514`), out-of-range dry weight (`23514`), duplicate `(patient_id, icd10_code)` (`23505`), duplicate `license_no`/`serial_number`/`bay_number` (`23505`).
- **Safety Trigger & HCV (`T05`, `T07`, `T08`, `T13`, `T14`, `T18`):** Unavailable/over-limit machine (`RN001`), second active session (`RN003`), HCV+ on standard unit (`RN004`), HCV- on either unit (allowed), `UNKNOWN` HCV allowed on `SCHEDULED` and blocked on `ACTIVE` (`RN008` taking precedence over `RN004`), closed session & `patient_id` immutability (`RN006`), staff role mismatch (`RN007`). Verify `initiate_dialysis_session` succeeds without `p_assessment` (D01).
- **Weight & UF (`T09`, `T10`):** Below/equal dry weight → `0` mL & no warning; `<= 5%` → no warning; `> 5%` to `<= 15%` (including exact `15%`) → soft warning in `o_warnings`; `> 15%` → `RN005`.
- **Concurrency (`T06`, `T15`):** Concurrent `initiate_dialysis_session` and concurrent `schedule_session` / `assign_machine_to_session` distinguish `RN002` (lock contention) from `RN003` (overlap conflict). Boundary-touching `[start, end)` sessions do not overlap.
- **Maintenance & Cooldown (`T11`, `T12`, `T16`):** Close increments both `total_operating_hours` and `hours_since_last_maintenance`; warning at `1,990`h, block at `2,000`h; `set_machine_maintenance(false)` resets only `hours_since_last_maintenance`; `complete_sterilization` enforces cooldown from `STERILIZING` entry.
- **Audit, Roles & RBAC (`T17`, `T19`, `T20`):** Audit rows capture `changed_by_staff_id`, `changed_by_role`, `database_user` across all 6 tables; `renalis_app` cannot `UPDATE`/`DELETE` `clinical_audit_log` or directly DML `dialysis_session`; non-`ADMIN` cannot update `app_setting`.

---

## 18. Traceability to Foundational Documents

| Spec Section | `Renalis_Sprint1_System_Design.pdf` | `renalis_database_proposal.pdf` | `renalis_project_proposal.pdf` |
|---|---|---|---|
| Scope & MoSCoW (§1) | §1, §1.1, §12.2, §12.3 | Workflow & Sprint roadmap (pp. 7–15) | Workplan 7-sprint Gantt (p. 14), Stakeholders (p. 16) |
| Entities, Types & Indexes (§4–§7) | §4.1–§4.3, Fig. 3, §6.3 | ER Diagram & Enumerated values (pp. 9–10) | Functional Req. #1–2 (p. 10) |
| Business Rules & State Machines (§8–§9) | §2.2, §5.1–§5.2, §6.1, §6.3 | Procedures, Functions, Triggers (pp. 12–14) | Complication & Safety objectives (pp. 7, 10) |
| Roles, Security & Audit (§11–§12) | §3.1, §4.4, §6.1, §7.1 | Audit trigger (p. 14) | System Reliability & Security (p. 20) |
| Error Contract & Tests (§14, §17) | §6.2, §11 | — | Pytest & Postman validation (p. 18) |

---

## 19. Remaining Assumptions / Items Requiring Supervisor Approval

1. **`RN005` (> 15% Weight Gain) Override Policy:** Confirm whether `RN005` remains a strict hard block in Sprint 1 or whether a nephrologist-authorized override is needed in a later sprint.
2. **Unspecified String Lengths & Nullability (§4.2–§4.4):** Confirm proposed types/nullability for `patient_comorbidity.condition_name` (`VARCHAR(200)`), `patient_comorbidity.diagnosed_date` (`NULL`), `patient_comorbidity.severity_class` (`NULL`), `medical_staff.full_name` (`VARCHAR(120)`), `medical_staff.is_active` (`NOT NULL`), and `dialysis_machine.model_name` (`VARCHAR(100)`).
3. **`complete_sterilization` Early-Call Behavior:** Confirm raising `RN001` when `complete_sterilization` is called before `sterilization_cooldown_min` (10 min) has elapsed since entering `STERILIZING`.
4. **`renalis_readonly` Audit Access:** Confirm whether `renalis_readonly` should remain restricted to the 3 reporting views only or also receive `SELECT` on `clinical_audit_log`.
5. **Deferred `pre_session_assessment.leg_edema` Type:** Confirm `BOOLEAN` vs `severity_t` before enabling `pre_session_assessment` in a future sprint.
