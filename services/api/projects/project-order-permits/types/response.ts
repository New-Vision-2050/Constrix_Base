export interface ProjectOrderPermitTypeDto {
  id: number;
  project_type_id: number;
  code: string;
  description: string;
  type: string;
  created_at: string;
  updated_at: string;
}

export interface ListProjectOrderPermitTypesResponse {
  code: string;
  message: string | null;
  payload: ProjectOrderPermitTypeDto[];
}

export interface ProjectOrderPermitDepartmentDto {
  id: number;
  project_type_id: number;
  code: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface ListProjectOrderPermitDepartmentsResponse {
  code: string;
  message: string | null;
  payload: ProjectOrderPermitDepartmentDto[];
}

export interface ProjectOrderPermitContractorDto {
  id?: string | number | null;
  name?: string | null;
  contractor_name?: string | null;
}

/** UDS work-order lookup response (`/uds-work-orders`). */
export interface UdsWorkOrderDto {
  assigned_date?: string | null;
  price?: number | string | null;
  consultant_price?: number | string | null;
  contractor?: ProjectOrderPermitContractorDto | null;
  executing_entity?: string | null;
  office?: string | null;
}

export interface UdsWorkOrderResponse {
  code: string;
  message: string | null;
  payload: UdsWorkOrderDto | UdsWorkOrderDto[] | null;
}

export interface ProjectOrderPermitNestedDto {
  id?: number | null;
  type?: string | null;
  description?: string | null;
  department_name?: string | null;
  uds_period?: string | null;
  code?: string | null;
  order_permit_type_name?: string | null;
}

export interface ProjectOrderPermitStateDto {
  id?: string | number | null;
  name?: string | null;
}

export interface ProjectOrderPermitWorkOrderDto {
  id: string | number;
  name?: string | null;
  type?: string | null;
  assigned_date?: string | null;
  order_permit_id?: number | null;
  order_permit_department_id?: number | null;
  contractor_id?: string | null;
  contractor_name?: string | null;
  state_id?: string | number | null;
  state_name?: string | null;
  project_management_id?: number | null;
  project_management_name?: string | null;
  projects_district_id?: number | null;
  projects_district_name?: string | null;
  lat?: number | string | null;
  long?: number | string | null;
  price?: number | string | null;
  contract_code?: string | null;
  client_code?: string | null;
  station_code?: string | null;
  station_name?: string | null;
  governorate?: string | null;
  contracting_party?: string | null;
  indebtedness?: number | string | null;
  representative?: string | null;
  supervisor?: string | null;
  guidance_and_regions?: string | null;
  route?: string | null;
  default_value?: number | string | null;
  available_balance?: number | string | null;
  cash_balance?: number | string | null;
  pos_machines_count?: number | string | null;
  pc_machines_count?: number | string | null;
  total_machines_count?: number | string | null;
  cashier?: string | null;
  sim_lines_count?: number | string | null;
  pc_sim_lines_count?: number | string | null;
  total_lines_count?: number | string | null;
  bank?: string | null;
  bank_account_number?: string | null;
  bank_client_code?: string | null;
  bank_account_name?: string | null;
  collection_party?: string | null;
  payment_type?: string | null;
  payment_method?: string | null;
  value?: number | string | null;
  payment_status?: string | null;
  active?: boolean | number | null;
  is_active?: boolean | number | null;
  block?: string | null;
  updated_at?: string | null;
  updated_by?: string | null;
  updated_by_user?: string | null;
  contractor?: ProjectOrderPermitContractorDto | null;
  order_permit?: ProjectOrderPermitNestedDto | null;
  order_permit_department?: ProjectOrderPermitNestedDto | null;
  state?: ProjectOrderPermitStateDto | null;
  executing_entity?: string | null;
  office?: string | null;
  consultant_current_basket?: string | null;
  consultant_assignment_date?: string | null;
  consultant_last_procedure_code?: string | null;
  consultant_last_procedure_date?: string | null;
  consultant_column_155_entry_date?: string | null;
  contractor_last_procedure_code?: string | null;
  contractor_last_procedure_date?: string | null;
  contractor_column_155_entry_date?: string | null;
  material_balance_elec_contractor?: string | number | null;
  contractor_work_order_status?: string | null;
  contractor_basket?: string | null;
  consultant_price?: number | string | null;
  permit_status_id?: number | null;
  permit_status_name?: string | null;
  start_permit_date?: string | null;
  end_permit_date?: string | null;
  note_from_permit_to_departments?: string | null;
  note_from_departments_to_permit?: string | null;
  is_taked_action?: boolean | number | null;
  count_of_days_from_assigned_date?: number | string | null;
  evaluation_permit_status?: string | null;
  employee_id?: string | number | null;
  employee_name?: string | null;
  target_drilling?: number | null;
  achieved_drilling?: number | null;
  target_extention?: number | null;
  achieved_extention?: number | null;
  description_details?: string | null;
  consultant_statement?: string | null;
  last_date_consultant_statement?: string | null;
  consultnat_statement_status?: string | null;
  official_project_hours?: number | string | null;
  number_of_days_to_achieve_column_155?: number | string | null;
  percentage_time?: number | string | null;
  percentage_achieve_drilling?: number | string | null;
  percentage_achieve_extention?: number | string | null;
  completion_phase_id?: number | null;
  completion_phase_name?: string | null;
  phase_status_id?: number | null;
  phase_status_name?: string | null;
}

export interface CompletionPhaseStatus {
  id: number;
  name: string;
}

export interface CompletionPhase {
  id: number;
  name: string;
  order_permit_department_id: number;
  department_name: string;
  statuses: CompletionPhaseStatus[];
}

export interface CompletionDataDto {
  order_permit: {
    id: number;
    department_id: number;
    department_name: string;
  };
  completion_phases: CompletionPhase[];
}

export interface CompletionDataResponse {
  data: CompletionDataDto;
}

export interface UpdateProjectOrderPermitResponse {
  code: string;
  message: string | null;
  payload?: unknown;
}

export interface ListProjectOrderPermitsResponse {
  code: string;
  message: string | null;
  payload: ProjectOrderPermitWorkOrderDto[];
  pagination?: {
    page: number;
    next_page: number | null;
    last_page: number;
    result_count: number;
  };
}

export interface ProjectOrderPermitFilterOptionsResponse {
  code: string;
  message: string | null;
  payload: {
    work_order_types: string[];
    contractors: string[];
  };
}

export interface CreateProjectOrderPermitsResponse {
  code: string;
  message: string | null;
  payload?: unknown;
}

export interface ImportConstructionRowError {
  row: number;
  reason: string;
  work_order_name?: string | null;
}

export interface ImportConstructionLogDto {
  import_id: string;
  project_id: string;
  company_id?: string | null;
  user_id?: string | null;
  status: string;
  original_filename?: string | null;
  total_rows?: number | null;
  processed_rows?: number | null;
  updated_rows?: number | null;
  skipped_rows?: number | null;
  row_errors?: ImportConstructionRowError[] | null;
  failure_reason?: string | null;
  started_at?: string | null;
  finished_at?: string | null;
  created_at?: string | null;
}

export interface ImportProjectOrderPermitsResponse {
  code?: string;
  message?: string | null;
  payload?: ImportConstructionLogDto | { import_id?: string } | null;
  data?: ImportConstructionLogDto | { import_id?: string } | null;
}

export interface ImportConstructionLogResponse {
  code?: string;
  message?: string | null;
  payload?: ImportConstructionLogDto | null;
  data?: ImportConstructionLogDto | null;
}

export interface NoteLog {
  id: number;
  project_order_permit_id: number;
  user_id: number;
  user_name: string | null;
  created_by_name: string | null;
  note: string | null;
  type: string | null;
  timezone: string | null;
  created_at: string | null;
  created_at_date: string | null;
  created_at_time: string | null;
}

export interface NoteLogsResponse {
  payload?: NoteLog[];
  data?: NoteLog[];
}
