const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

let globalToken: string | null = null;

export const setAuthToken = (token: string | null) => {
  globalToken = token;
};

export const fetchApi = async <T,>(endpoint: string, options: RequestInit = {}): Promise<T> => {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    const effectiveToken = globalToken || localStorage.getItem('gridwise_token');
    if (effectiveToken) {
      headers['Authorization'] = `Bearer ${effectiveToken}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (response.status === 401) {
      localStorage.removeItem('gridwise_token');
      globalToken = null;
    }

    if (!response.ok || !data.success) {
      throw new Error(data.message || `API Error: ${response.status}`);
    }

    const unwrapped = data.data !== undefined ? data.data : data;

    if (unwrapped !== null && typeof unwrapped === 'object') {
      if (Array.isArray(unwrapped)) {
        (unwrapped as any).data = unwrapped;
      } else if (!('data' in unwrapped)) {
        Object.defineProperty(unwrapped, 'data', {
          value: unwrapped,
          enumerable: false,
          configurable: true,
        });
      }
    }

    return unwrapped;
  } catch (error) {
    console.error(`API Fetch Error [${endpoint}]:`, error);
    throw error;
  }
};

export const getApi = <T,>(endpoint: string) => {
  return fetchApi<T>(endpoint, { method: 'GET' });
};

export const postApi = <T,>(endpoint: string, body: any) => {
  return fetchApi<T>(endpoint, {
    method: 'POST',
    body: JSON.stringify(body),
  });
};

export const putApi = <T,>(endpoint: string, body: any) => {
  return fetchApi<T>(endpoint, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
};

export const patchApi = <T,>(endpoint: string, body: any) => {
  return fetchApi<T>(endpoint, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
};

export const deleteApi = <T,>(endpoint: string) => {
  return fetchApi<T>(endpoint, { method: 'DELETE' });
};
