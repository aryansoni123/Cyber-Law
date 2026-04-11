import { useQuery, useMutation } from '@tanstack/react-query'
import { apiClient } from './client'
import type {
  QueryRequest,
  QueryResponse,
  HealthResponse,
  PingResponse,
  StatsResponse,
  HistoryResponse,
} from './types'

// ── Query Keys ───────────────────────────────────────────────
export const QUERY_KEYS = {
  health:  ['health'] as const,
  ping:    ['ping']   as const,
  stats:   ['stats']  as const,
  history: (sessionId: string) => ['history', sessionId] as const,
}

// ── POST /api/v1/query ───────────────────────────────────────
export function useCyberQuery() {
  return useMutation<QueryResponse, Error, QueryRequest>({
    mutationFn: async (body) => {
      const { data } = await apiClient.post<QueryResponse>('/api/v1/query', body)
      return data
    },
  })
}

// ── GET /health ──────────────────────────────────────────────
export function useHealth() {
  return useQuery<HealthResponse, Error>({
    queryKey: QUERY_KEYS.health,
    queryFn:  async () => {
      const { data } = await apiClient.get<HealthResponse>('/health')
      return data
    },
    staleTime:      30_000,
    refetchInterval: 60_000,
    retry: false,
  })
}

// ── GET /health/ping  (poll every 30s) ──────────────────────
export function usePing() {
  return useQuery<PingResponse, Error>({
    queryKey: QUERY_KEYS.ping,
    queryFn:  async () => {
      const { data } = await apiClient.get<PingResponse>('/health/ping')
      return data
    },
    staleTime:       0,
    refetchInterval: 30_000,
    retry: false,
  })
}

// ── GET /health/stats ────────────────────────────────────────
export function useStats() {
  return useQuery<StatsResponse, Error>({
    queryKey: QUERY_KEYS.stats,
    queryFn:  async () => {
      const { data } = await apiClient.get<StatsResponse>('/health/stats')
      return data
    },
    staleTime: 60_000,
    retry: false,
  })
}

// ── GET /api/v1/query/history ────────────────────────────────
export function useHistory(sessionId: string, limit = 20, offset = 0) {
  return useQuery<HistoryResponse, Error>({
    queryKey: QUERY_KEYS.history(sessionId),
    queryFn:  async () => {
      const { data } = await apiClient.get<HistoryResponse>('/api/v1/query/history', {
        params: { session_id: sessionId, limit, offset },
      })
      return data
    },
    enabled:   !!sessionId,
    staleTime: 10_000,
    retry: false,
  })
}
