const FALLBACK_API_BASE = 'http://localhost:8000'

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '')
}

export const API_BASE_URL = stripTrailingSlash(
  import.meta.env.VITE_API_BASE_URL || FALLBACK_API_BASE
)
