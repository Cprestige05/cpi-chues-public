import pb from '@/lib/pocketbaseClient.js';

const API_SERVER_URL = "/hcgi/api";

const apiServerClient = {
  fetch: async (url, options = {}) => {
    const token = pb.authStore.token;
    const headers = {
      ...(options.headers || {}),
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    };
    return await window.fetch(API_SERVER_URL + url, { ...options, headers });
  },
};

export default apiServerClient;
export { apiServerClient };
