// Mock data matching the wireframes and seed expectations from the design doc

export const STAFF = [
  { staff_id: 1, full_name: 'A. Rahman', clinical_role: 'NURSE', license_no: 'N-4521', shift_group: 'MORNING', is_active: true },
  { staff_id: 2, full_name: 'T. Roy', clinical_role: 'NURSE', license_no: 'N-4522', shift_group: 'MORNING', is_active: true },
  { staff_id: 3, full_name: 'Dr. S. Chowdhury', clinical_role: 'NEPHROLOGIST', license_no: 'D-1201', shift_group: 'MORNING', is_active: true },
  { staff_id: 4, full_name: 'Dr. F. Ahmed', clinical_role: 'NEPHROLOGIST', license_no: 'D-1202', shift_group: 'EVENING', is_active: true },
  { staff_id: 5, full_name: 'M. Islam', clinical_role: 'ADMIN', license_no: 'A-001', shift_group: 'MORNING', is_active: true },
  { staff_id: 6, full_name: 'S. Begum', clinical_role: 'NURSE', license_no: 'N-4523', shift_group: 'EVENING', is_active: true },
]

export const MACHINES = [
  { machine_id: 1, serial_number: 'MX-01', model_name: 'Fresenius 4008S', bay_number: 1, operational_status: 'IN_USE', total_operating_hours: 1840, is_isolation_unit: false, status_changed_at: '2026-11-28T06:30:00Z', maintenance_limit_hours: 2000, patient_name: 'M. Hasan', elapsed: '1h 42m' },
  { machine_id: 2, serial_number: 'MX-02', model_name: 'Fresenius 4008S', bay_number: 2, operational_status: 'IN_USE', total_operating_hours: 1620, is_isolation_unit: false, status_changed_at: '2026-11-28T07:45:00Z', maintenance_limit_hours: 2000, patient_name: 'R. Akter', elapsed: '0h 25m' },
  { machine_id: 3, serial_number: 'MX-03', model_name: 'Nipro Surdial', bay_number: 3, operational_status: 'AVAILABLE', total_operating_hours: 880, is_isolation_unit: false, status_changed_at: '2026-11-28T05:00:00Z', maintenance_limit_hours: 2000 },
  { machine_id: 4, serial_number: 'MX-04', model_name: 'Fresenius 5008', bay_number: 4, operational_status: 'STERILIZING', total_operating_hours: 1950, is_isolation_unit: false, status_changed_at: '2026-11-28T07:50:00Z', maintenance_limit_hours: 2000, cooldown_min: 12 },
  { machine_id: 5, serial_number: 'MX-05', model_name: 'Fresenius 4008S', bay_number: 5, operational_status: 'IN_USE', total_operating_hours: 1420, is_isolation_unit: false, status_changed_at: '2026-11-28T05:05:00Z', maintenance_limit_hours: 2000, patient_name: 'S. Das', elapsed: '3h 05m' },
  { machine_id: 6, serial_number: 'MX-06', model_name: 'Nipro Surdial', bay_number: 6, operational_status: 'AVAILABLE', total_operating_hours: 1520, is_isolation_unit: false, status_changed_at: '2026-11-28T04:30:00Z', maintenance_limit_hours: 2000 },
  { machine_id: 7, serial_number: 'MX-07', model_name: 'Fresenius 4008S', bay_number: 7, operational_status: 'MAINTENANCE', total_operating_hours: 2010, is_isolation_unit: false, status_changed_at: '2026-11-27T18:00:00Z', maintenance_limit_hours: 2000, note: 'Pump service' },
  { machine_id: 8, serial_number: 'MX-08', model_name: 'Fresenius 5008 Isolation', bay_number: 8, operational_status: 'IN_USE', total_operating_hours: 1380, is_isolation_unit: true, status_changed_at: '2026-11-28T06:00:00Z', maintenance_limit_hours: 2000, patient_name: 'HCV unit', elapsed: '2h 10m' },
]

export const PATIENTS = [
  { patient_id: 101, full_name: 'Md. Hasan', date_of_birth: '1968-03-15', blood_group: 'B+', dry_weight_kg: 64.5, rolling_baseline_sbp: 128, rolling_baseline_dbp: 78, hcv_status: 'NEGATIVE', fistula_created_date: '2023-06-01', is_active: true, session_count: 26, last_session: '2026-11-26' },
  { patient_id: 102, full_name: 'Rokeya Akter', date_of_birth: '1980-07-22', blood_group: 'O+', dry_weight_kg: 52.0, rolling_baseline_sbp: 122, rolling_baseline_dbp: 74, hcv_status: 'NEGATIVE', fistula_created_date: '2024-01-10', is_active: true, session_count: 14, last_session: '2026-11-27' },
  { patient_id: 103, full_name: 'Shuvo Das', date_of_birth: '1963-04-02', blood_group: 'A+', dry_weight_kg: 71.2, rolling_baseline_sbp: 132, rolling_baseline_dbp: 78, hcv_status: 'POSITIVE', fistula_created_date: '2024-02-11', is_active: true, session_count: 40, last_session: '2026-11-28' },
  { patient_id: 104, full_name: 'Nasrin Sultana', date_of_birth: '1987-11-08', blood_group: 'AB+', dry_weight_kg: 55.4, rolling_baseline_sbp: 118, rolling_baseline_dbp: 72, hcv_status: 'UNKNOWN', fistula_created_date: '2026-09-15', is_active: true, session_count: 0, last_session: null },
  { patient_id: 105, full_name: 'Kamal Uddin', date_of_birth: '1955-01-30', blood_group: 'O-', dry_weight_kg: 68.0, rolling_baseline_sbp: 140, rolling_baseline_dbp: 85, hcv_status: 'NEGATIVE', fistula_created_date: '2022-03-20', is_active: true, session_count: 88, last_session: '2026-11-26' },
  { patient_id: 106, full_name: 'Salma Khatun', date_of_birth: '1974-05-18', blood_group: 'A-', dry_weight_kg: 49.8, rolling_baseline_sbp: 115, rolling_baseline_dbp: 70, hcv_status: 'NEGATIVE', fistula_created_date: '2024-08-01', is_active: true, session_count: 9, last_session: '2026-11-25' },
  { patient_id: 107, full_name: 'Abdul Karim', date_of_birth: '1960-09-12', blood_group: 'B-', dry_weight_kg: 72.5, rolling_baseline_sbp: 135, rolling_baseline_dbp: 82, hcv_status: 'NEGATIVE', fistula_created_date: '2023-11-05', is_active: true, session_count: 32, last_session: '2026-11-27' },
  { patient_id: 108, full_name: 'Fatema Begum', date_of_birth: '1978-12-03', blood_group: 'O+', dry_weight_kg: 58.2, rolling_baseline_sbp: 120, rolling_baseline_dbp: 76, hcv_status: 'POSITIVE', fistula_created_date: '2024-04-20', is_active: true, session_count: 18, last_session: '2026-11-26' },
]

export const COMORBIDITIES = {
  103: [
    { icd10_code: 'E11.9', condition_name: 'Type 2 diabetes mellitus', diagnosed_date: '2012-06-01', severity_class: 'MODERATE' },
    { icd10_code: 'I10', condition_name: 'Essential hypertension', diagnosed_date: '2015-09-14', severity_class: 'MILD' },
    { icd10_code: 'N18.6', condition_name: 'End-stage renal disease', diagnosed_date: '2021-03-30', severity_class: 'SEVERE' },
  ],
  101: [
    { icd10_code: 'I10', condition_name: 'Essential hypertension', diagnosed_date: '2018-02-10', severity_class: 'MODERATE' },
    { icd10_code: 'N18.5', condition_name: 'Chronic kidney disease stage 5', diagnosed_date: '2020-08-15', severity_class: 'SEVERE' },
  ],
}

export const SESSIONS = [
  { session_id: 201, patient_id: 101, patient_name: 'M. Hasan', machine_id: 1, bay_number: 1, attending_nurse_id: 1, nurse_name: 'A. Rahman', supervising_doctor_id: 3, scheduled_start: '2026-11-28T06:30:00Z', planned_duration_min: 240, actual_start: '2026-11-28T06:32:00Z', session_status: 'ACTIVE', pre_weight_kg: 67.2, target_uf_volume_ml: 2700 },
  { session_id: 202, patient_id: 102, patient_name: 'R. Akter', machine_id: 2, bay_number: 2, attending_nurse_id: 2, nurse_name: 'T. Roy', supervising_doctor_id: 3, scheduled_start: '2026-11-28T07:45:00Z', planned_duration_min: 180, actual_start: '2026-11-28T07:48:00Z', session_status: 'ACTIVE', pre_weight_kg: 54.1, target_uf_volume_ml: 2100 },
  { session_id: 203, patient_id: 105, patient_name: 'S. Das', machine_id: 5, bay_number: 5, attending_nurse_id: 1, nurse_name: 'A. Rahman', supervising_doctor_id: 3, scheduled_start: '2026-11-28T05:00:00Z', planned_duration_min: 240, actual_start: '2026-11-28T05:05:00Z', session_status: 'ACTIVE', pre_weight_kg: 74.8, target_uf_volume_ml: 3600 },
  { session_id: 204, patient_id: 103, patient_name: 'Shuvo Das', machine_id: 8, bay_number: 8, attending_nurse_id: 1, nurse_name: 'A. Rahman', supervising_doctor_id: 3, scheduled_start: '2026-11-28T06:00:00Z', planned_duration_min: 240, actual_start: '2026-11-28T06:04:00Z', session_status: 'ACTIVE', pre_weight_kg: 74.1, target_uf_volume_ml: 2900, dry_weight_kg: 71.2 },
  { session_id: 205, patient_id: 101, patient_name: 'M. Hasan', machine_id: null, bay_number: null, attending_nurse_id: 1, nurse_name: 'A. Rahman', supervising_doctor_id: 3, scheduled_start: '2026-11-29T08:00:00Z', planned_duration_min: 240, session_status: 'SCHEDULED' },
  { session_id: 206, patient_id: 104, patient_name: 'N. Sultana', machine_id: null, bay_number: null, attending_nurse_id: 2, nurse_name: 'T. Roy', supervising_doctor_id: 3, scheduled_start: '2026-11-29T09:30:00Z', planned_duration_min: 120, session_status: 'SCHEDULED' },
]

export const SESSION_HISTORY = {
  103: [
    { date: '2026-11-26', machine: 'MX-08 / Bay 8', pre: 74.1, post: 71.4, uf: 2900, status: 'COMPLETED' },
    { date: '2026-11-24', machine: 'MX-08 / Bay 8', pre: 73.8, post: 71.3, uf: 2500, status: 'COMPLETED' },
    { date: '2026-11-22', machine: 'MX-08 / Bay 8', pre: 74.5, post: 71.5, uf: 3000, status: 'COMPLETED' },
  ],
}

export function getAge(dob) {
  const today = new Date('2026-11-28')
  const birth = new Date(dob)
  let age = today.getFullYear() - birth.getFullYear()
  const m = today.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--
  return age
}

export function getRecommendedDuration(sessionCount) {
  if (sessionCount === 0) return 120
  if (sessionCount === 1) return 180
  return 240
}
