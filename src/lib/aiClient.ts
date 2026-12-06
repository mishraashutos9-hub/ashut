import { auth } from './firebase';

async function postAuthedJson<T>(url: string, body: unknown): Promise<T> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google before using AI features.');
  }
  const token = await user.getIdToken();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`
    );
  }
  return data as T;
}

export interface QuickFillResult {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  source: string;
  interestedModel: string;
  budgetRange: string;
  fuelPreference: string;
  purchaseTimeline: string;
  exchangeVehicle: boolean;
  financeNeeded: boolean;
  notesSummary: string;
}

export interface SalesCoachResult {
  nextBestAction: string;
  winProbabilityNote: string;
  talkingPoints: string[];
  whatsappDraft: string;
  emailSubject: string;
  emailDraft: string;
}

export interface ReportInsightsResult {
  executiveSummary: string;
  keyTrends: string[];
  bottlenecks: string[];
  recommendations: string[];
}

export async function askAiCopilot(payload: {
  question: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  contextSummary: Record<string, unknown>;
}): Promise<string> {
  const res = await postAuthedJson<{ reply: string }>('/api/ai/copilot', payload);
  return res.reply;
}

export async function aiQuickFillLead(payload: {
  notes: string;
  availableModels: string[];
}): Promise<QuickFillResult> {
  const res = await postAuthedJson<{ extracted: QuickFillResult }>(
    '/api/ai/quick-fill',
    payload
  );
  return res.extracted;
}

export async function aiSalesCoach(payload: {
  recordType: 'lead' | 'deal';
  record: Record<string, unknown>;
  recentActivities: Array<Record<string, unknown>>;
  vehicle: Record<string, unknown> | null;
}): Promise<SalesCoachResult> {
  const res = await postAuthedJson<{ coaching: SalesCoachResult }>(
    '/api/ai/sales-coach',
    payload
  );
  return res.coaching;
}

export async function aiReportsInsights(payload: {
  filters: Record<string, unknown>;
  summaryMetrics: Record<string, unknown>;
}): Promise<ReportInsightsResult> {
  const res = await postAuthedJson<{ insights: ReportInsightsResult }>(
    '/api/ai/reports-insights',
    payload
  );
  return res.insights;
}
