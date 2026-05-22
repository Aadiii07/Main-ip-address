import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

export const fetchIpIntelligence = async (ip = '') => {
  try {
    const response = await axios.get(`${API_BASE_URL}/ip/${ip}`);
    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data.message || 'Failed to fetch IP data', { cause: error });
    }
    throw new Error('Network error. Is the backend running?', { cause: error });
  }
};

export const resolveDomain = async (domain) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/domain/${domain}`);
    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data.message || 'Failed to resolve domain', { cause: error });
    }
    throw new Error('Network error. Is the backend running?', { cause: error });
  }
};

export const sendChatMessage = async (message, history, contextData) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/chat`, {
      message,
      history,
      contextData
    });
    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(error.response.data.message || 'Failed to communicate with AI Assistant', { cause: error });
    }
    throw new Error('Network error. Is the backend running?', { cause: error });
  }
};
