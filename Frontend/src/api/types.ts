// ── API Type Definitions ────────────────────────────────────
// All request/response interfaces for the CyberLex backend

export interface QueryRequest {
  query: string;
  session_id?: string;
  top_k?: number;
}

export interface IntentInfo {
  label: string;
  confidence: number;
}

export type DocType = 'law' | 'real_case' | 'scenario';
export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface SourceDocument {
  id: string;
  type: DocType;
  is_real_case: boolean;
  section: string;
  severity: Severity;
  rerank_score: number;
  rank: number;
}

export interface QueryMeta {
  query_log_id: string;
  duration_ms: number;
  model: string;
}

export interface QueryResponse {
  success: boolean;
  answer: string;
  intent: IntentInfo;
  sources: SourceDocument[];
  meta: QueryMeta;
}

export interface HealthComponent {
  status: string;
  [key: string]: unknown;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  version: string;
  components: Record<string, HealthComponent>;
}

export interface PingResponse {
  status: 'ok';
  message: string;
}

export interface StatsResponse {
  success: boolean;
  stats: Record<string, unknown>;
  chromadb: Record<string, unknown>;
}

export interface QueryLogItem {
  id: string;
  session_id: string;
  query: string;
  intent_label: string;
  llm_response: string;
  duration_ms: number;
  created_at: number;
}

export interface HistoryResponse {
  success: boolean;
  session_id: string;
  count: number;
  history: QueryLogItem[];
}

// ── Local KB Types (no backend endpoint, mock/localStorage) ──
export type KBType = 'law' | 'ipc' | 'real_case' | 'scenario';

export interface KBItem {
  id: number;
  type: KBType;
  section: string;
  title: string;
  severity: Severity;
  keywords: string[];
  description: string;
  is_real_case: boolean;
}

// ── Parsed response section ──
export interface AnswerSection {
  number: number;
  label: string;
  content: string;
}

// ── Message in local chat store ──
export interface Message {
  id: string;
  role: 'user' | 'ai';
  content?: string;
  response?: QueryResponse;
  streamContent?: string;
  timestamp: number;
}
