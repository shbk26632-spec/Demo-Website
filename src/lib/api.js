export async function api(url, options = {}) {
  const response = await fetch(url, { credentials: 'include', ...options })
  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const error = new Error(data.error || 'Request failed.')
    error.status = response.status
    throw error
  }

  return data
}
