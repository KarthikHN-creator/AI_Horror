import axios from 'axios';
const http = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api', withCredentials: true });
http.interceptors.response.use(r => r.data.data, e => Promise.reject(new Error(e.response?.data?.error?.message || 'The case file could not be reached.')));
export const api = {
  create: body => http.post('/cases', body), status: id => http.get(`/cases/${id}/status`), warning: id => http.get(`/cases/${id}/warning`), acknowledge: id => http.post(`/cases/${id}/acknowledge`),
  getCase: id => http.get(`/cases/${id}`), evidence: (id,eid) => http.get(`/cases/${id}/evidence/${eid}`), hint: id => http.post(`/cases/${id}/hint`), accuse: (id,body) => http.post(`/cases/${id}/accuse`,body), surrender: id => http.post(`/cases/${id}/surrender`), result: id => http.get(`/cases/${id}/result`)
};
