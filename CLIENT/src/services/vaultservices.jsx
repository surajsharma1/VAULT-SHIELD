const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

const authHeader = (token) => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token}`,
});

export const fetchPasswords = async (token) => {
  const res = await fetch(`${API}/api/vault`, { headers: authHeader(token) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to fetch passwords');
  return data;
};

export const addPasswordApi = async (token, entry) => {
  const res = await fetch(`${API}/api/vault`, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(entry),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to add password');
  return data;
};

export const updatePasswordApi = async (token, id, entry) => {
  const res = await fetch(`${API}/api/vault/${id}`, {
    method: 'PUT',
    headers: authHeader(token),
    body: JSON.stringify(entry),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to update password');
  return data;
};

export const deletePasswordApi = async (token, id) => {
  const res = await fetch(`${API}/api/vault/${id}`, {
    method: 'DELETE',
    headers: authHeader(token),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to delete password');
  return data;
};

export const checkBreachApi = async (token, password) => {
  const res = await fetch(`${API}/api/vault/breach-check`, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify({ password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Breach check failed');
  return data;
};
