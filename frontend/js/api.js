import { getToken, clearSession } from './helper.js';

const API_BASE = '/api';

/**
 * Centrally managed HTTP Fetch Client wrapper
 * @param {string} endpoint - API path (e.g. '/posts', 'auth/login')
 * @param {Object} [options={}] - Standard Fetch options configuration
 * @returns {Promise<Object>} API JSON response data
 */
export const apiCall = async (endpoint, options = {}) => {
  // Normalize leading slash
  const formattedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE}${formattedEndpoint}`;

  // Default headers setup
  let headers = { ...options.headers };

  // Do not set Content-Type to JSON if body is FormData
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  // Inject JWT Bearer token if session exists
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const fetchOptions = {
    ...options,
    headers
  };

  // Automatically serialize body if it is an object (but not FormData)
  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    fetchOptions.body = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(url, fetchOptions);
    
    // Parse response json
    let result;
    try {
      result = await response.json();
    } catch (e) {
      if (response.status === 304) {
        result = { status: 'success', data: [] };
      } else {
        result = { status: 'error', message: 'Unable to parse server response' };
      }
    }

    if (!response.ok && response.status !== 304) {
      // If server returns 401 Unauthorized (except on direct login page), redirect to login
      if (response.status === 401 && !url.includes('/auth/login')) {
        clearSession();
        // Redirect only if not already on login or register pages
        if (!window.location.pathname.endsWith('login.html') && !window.location.pathname.endsWith('register.html')) {
          window.location.href = '/login.html';
        }
      }

      const apiError = new Error(result.message || 'API request failed');
      apiError.status = response.status;
      apiError.errors = result.errors || null;
      throw apiError;
    }

    return result;
  } catch (error) {
    console.error(`API Client error calling: ${url}`, error);
    throw error;
  }
};
export default apiCall;
