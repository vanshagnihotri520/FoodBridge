import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
  // Authentication state
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('fb_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('fb_token') || null;
  });

  // Elderly Mode state
  const [elderlyMode, setElderlyMode] = useState(() => {
    return localStorage.getItem('fb_elderly') === 'true';
  });

  // Configure global Axios headers when token changes
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('fb_token', token);
    } else {
      delete axios.defaults.headers.common['Authorization'];
      localStorage.removeItem('fb_token');
    }
  }, [token]);

  // Handle user save/clear
  useEffect(() => {
    if (user) {
      localStorage.setItem('fb_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('fb_user');
    }
  }, [user]);

  // Handle elderly mode toggle persistence
  useEffect(() => {
    localStorage.setItem('fb_elderly', elderlyMode);
    
    // Toggle body classes for high contrast or global scale
    const bodyClass = document.body.classList;
    if (elderlyMode) {
      bodyClass.add('elderly-theme');
      speak('Simple mode activated. Text size is enlarged. Click any button to hear details.');
    } else {
      bodyClass.remove('elderly-theme');
      speak('Standard mode restored.');
    }
  }, [elderlyMode]);

  // Text to speech helper
  const speak = (text) => {
    if (!('speechSynthesis' in window)) return;
    
    // Cancel any speaking that is currently occurring
    window.speechSynthesis.cancel();
    
    if (text) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.85; // Speak slightly slower for clarity
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const login = (userData, userToken) => {
    setUser(userData);
    setToken(userToken);
    speak(`Welcome back, ${userData.name}. You are logged in as a ${userData.role}.`);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    speak('You have been logged out.');
  };

  const toggleElderlyMode = () => {
    setElderlyMode((prev) => !prev);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        token,
        login,
        logout,
        elderlyMode,
        toggleElderlyMode,
        speak,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
