import axios from 'axios';
import type {
  CalculationOptions,
  CalculationResult,
  IntakeExtractionResponse,
  ModelSpec,
  ProviderName,
  WorkloadLineInput,
} from '@tokentrim/shared';

const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api`
  : '/api';

export const apiClient = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface ModelsApiResponse {
  providers: ProviderName[];
  taskTypes: Record<string, string>;
  qualityRequirements: Record<string, string>;
  models: ModelSpec[];
}

export interface CreateReportPayload {
  email: string;
  companyName?: string;
  jobRole?: string;
  monthlySpendBand?: string;
  wantsMeterlineCall?: boolean;
  wantsPriceAlerts?: boolean;
  lines: WorkloadLineInput[];
  options?: CalculationOptions;
}

export interface CreateReportResponse {
  publicId: string;
  reportUrl: string;
  shareMetaUrl: string;
  ogImageUrl: string;
  emailDelivery: {
    status: 'sent' | 'skipped_no_api_key' | 'failed';
    messageId?: string;
    error?: string;
  };
  result: CalculationResult;
}

export interface PublicReportResponse {
  publicId: string;
  createdAt: string;
  result: CalculationResult;
  ogImageUrl: string;
  shareMetaUrl: string;
}

export async function fetchModels(): Promise<ModelsApiResponse> {
  const { data } = await apiClient.get<ModelsApiResponse>('/models');
  return data;
}

export async function extractIntake(description: string): Promise<IntakeExtractionResponse> {
  const { data } = await apiClient.post<IntakeExtractionResponse>('/intake', { description });
  return data;
}

export async function calculateCosts(
  lines: WorkloadLineInput[],
  options?: CalculationOptions,
): Promise<CalculationResult> {
  const { data } = await apiClient.post<CalculationResult>('/calculate', { lines, options });
  return data;
}

export async function saveAndShareReport(
  payload: CreateReportPayload,
): Promise<CreateReportResponse> {
  const { data } = await apiClient.post<CreateReportResponse>('/reports', payload);
  return data;
}

export async function fetchPublicReport(publicId: string): Promise<PublicReportResponse> {
  const { data } = await apiClient.get<PublicReportResponse>(`/reports/${publicId}`);
  return data;
}
