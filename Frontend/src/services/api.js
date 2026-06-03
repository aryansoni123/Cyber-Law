import axios from 'axios';
import { API_BASE_URL } from '../config/api';

const API_BASE = `${API_BASE_URL}/api/v1`;

export const checkHealth = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/health`);
    return response.data;
  } catch (error) {
    console.error("Health check failed:", error);
    return null;
  }
};

export const getHealthStats = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/health/stats`);
      return response.data;
    } catch (error) {
      console.error("Health stats failed:", error);
      return null;
    }
  };

export const streamQuery = async (queryText, onChunk, onDone, onError) => {
  try {
    const response = await fetch(`${API_BASE}/query/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: queryText })
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let accumulatedContent = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n\n');
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6); // remove 'data: '
          if (data === '[DONE]') {
            onDone(accumulatedContent);
            return;
          } else if (data.startsWith('[ERROR]')) {
            onError(data);
            return;
          } else {
            accumulatedContent += data;
            onChunk(accumulatedContent);
          }
        }
      }
    }
    onDone(accumulatedContent);
  } catch (err) {
    onError(err.message);
  }
};
