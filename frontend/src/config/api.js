const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()
const localApiUrl = import.meta.env.DEV
  ? 'http://localhost:5001'
  : ''

const apiOrigin = (configuredApiUrl || localApiUrl).replace(/\/+$/, '')

if (!apiOrigin) {
  throw new Error('VITE_API_URL must be set to the backend URL.')
}

export const API_URL = apiOrigin.endsWith('/api')
  ? apiOrigin
  : `${apiOrigin}/api`
