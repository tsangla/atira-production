export async function getApiClient() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  
  return {
    baseUrl: API_URL,
    async request(endpoint: string, options?: RequestInit) {
      const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options?.headers,
        },
      });
      return response.json();
    },
  };
}
