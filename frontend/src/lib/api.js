const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

function normalizeErrorDetail(detail) {
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === 'string') return item
        const path = Array.isArray(item?.loc) ? item.loc.join('.') : 'request'
        const message = item?.msg || JSON.stringify(item)
        return `${path}: ${message}`
      })
      .join(' | ')
  }

  if (typeof detail === 'string') return detail
  if (detail && typeof detail === 'object') return JSON.stringify(detail)
  return 'Request failed'
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json') ? await response.json() : null

  if (!response.ok) {
    const message = normalizeErrorDetail(payload?.detail)
    throw new Error(message)
  }

  return payload
}

export async function registerUser(formData) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(formData),
  })
}

export async function loginUser(formData) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(formData),
  })
}

export async function createBalePost(formData, token) {
  return request('/bales', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(formData),
  })
}

export async function getMyBalePosts(token) {
  return request('/bales/my', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}

export async function getGinnerSummary(token) {
  return request('/ginner/summary', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}

export async function getGinnerRecent(token) {
  return request('/ginner/recent', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}

export async function markBalePickedUp(id, pickedUpBales, token) {
  return request(`/ginner/bales/${id}/pickup`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ picked_up_bales: pickedUpBales }),
  })
}
