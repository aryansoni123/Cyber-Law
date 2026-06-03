import axios from 'axios'
import { API_BASE_URL } from '@/config/api'

// Retrieve session ID from localStorage for every request
function getSessionId(): string {
  return localStorage.getItem('cyberlex_session_id') ?? ''
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 90_000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor — attach session & optional bearer token
apiClient.interceptors.request.use((config) => {
  const sessionId = getSessionId()
  if (sessionId) {
    config.headers['X-Session-Id'] = sessionId
  }
  // Firebase: plug in Bearer token here when auth is enabled
  const token = localStorage.getItem('cyberlex_auth_token')
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`
  }
  return config
})

// Response interceptor — normalise errors
apiClient.interceptors.response.use(
  (res) => res,
  (error) => {
    const message =
      error.response?.data?.detail ??
      error.response?.data?.message ??
      error.message ??
      'Unknown error'
    return Promise.reject(new Error(message))
  }
)
