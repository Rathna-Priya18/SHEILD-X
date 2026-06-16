import axios from "axios";

const getBaseURL = () => {
  if (window.location.hostname.includes("serveousercontent.com")) {
    return "https://c7793ffeb151a596-27-62-18-1.serveousercontent.com/api";
  }
  if (window.location.hostname.includes("loca.lt")) {
    return "https://deep-jeans-think.loca.lt/api";
  }
  return import.meta.env.VITE_API_URL || "http://localhost:5000/api";
};

const API = axios.create({
  baseURL: getBaseURL(),
  timeout: 10000,
  headers: {
    "serveo-skip-browser-warning": "true",
    "bypass-tunnel-reminder": "true"
  }
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default API;
