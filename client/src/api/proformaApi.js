import authService from '../modules/auth/services/authService';

// `??` (not `||`) so an empty VITE_API_URL means "same origin" (Docker/nginx serves /api)
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:5001';

const getAuthHeaders = () => {
  const token = authService.getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const handle = async (res) => {
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'API request failed');
  return data;
};

/** Fetch all proforma invoices for authenticated user */
export const fetchProformas = () =>
  fetch(`${BASE}/api/proformas`, {
    headers: getAuthHeaders(),
  }).then(handle);

/** Peek at the number the next proforma will be given (does not reserve it) */
export const fetchNextProformaNumber = () =>
  fetch(`${BASE}/api/proformas/next-number`, {
    headers: getAuthHeaders(),
  }).then(handle);

/** Create a new proforma invoice */
export const createProforma = (proforma) =>
  fetch(`${BASE}/api/proformas`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(proforma),
  }).then(handle);

/** Update an existing proforma invoice by id */
export const updateProformaApi = (id, data) =>
  fetch(`${BASE}/api/proformas/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  }).then(handle);

/** Delete a proforma invoice by id */
export const deleteProformaApi = (id) =>
  fetch(`${BASE}/api/proformas/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  }).then(handle);

/** Send (or resend) the Proforma Invoice email for a given id */
export const sendProformaEmailApi = (id) =>
  fetch(`${BASE}/api/proformas/${id}/send-email`, {
    method: 'POST',
    headers: getAuthHeaders(),
  }).then(handle);
