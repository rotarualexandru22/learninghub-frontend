/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../apiUrl"; 

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // 1. Core authentication state. Loads user profile straight from localStorage on boot if session exists.
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("learninghub_user") || localStorage.getItem("auth-user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  // Structural modal state controlling visibility
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  
  // View toggle state determining active form view: "login" or "register"
  const [authMode, setAuthMode] = useState("login");

  // Global trigger actions to smoothly manipulate auth views across any component node
  const openLogin = () => {
    setAuthMode("login");
    setIsAuthOpen(true);
  };

  const openRegister = () => {
    setAuthMode("register");
    setIsAuthOpen(true);
  };

  const closeAuth = () => {
    setIsAuthOpen(false);
  };

  // 2. State wrapper executing token storage and state synchronization on HTTP success
  const loginUser = (userData, token) => {
    if (token) {
      localStorage.setItem("auth-token", token); 
    }
    localStorage.setItem("learninghub_user", JSON.stringify(userData));
    setUser(userData);
  };

  // 3. Destructor function wiping active storage variables to reset app state (Sign Out)
  const logoutUser = () => {
    localStorage.removeItem("auth-token"); 
    localStorage.removeItem("auth-login-time"); 
    localStorage.removeItem("learninghub_user");
    setUser(null);
  };

  // (REAL-TIME SYNC)
  // Interrogates the data base and re-injects badges and saved courses
  const refreshUserData = async () => {
    try {
      const token = localStorage.getItem("auth-token") || localStorage.getItem("learninghub_token") || "";
      if (!token) return;

      const headers = { 
        "Authorization": `Bearer ${token}`,
        "auth-token": token 
      };

      // Fetching fresh dynamic data directly from the server
      const response = await axios.get(`${API_BASE_URL}/api/user/profile`, { headers });

      if (response.data) {
        const freshUserData = {
          ...response.data,
          id: response.data._id || response.data.id,
          // The profile returns full course objects; the app works with their ids
          enrolledCourses: (response.data.enrolledCourses || []).map(course => course?._id || course)
        };
        delete freshUserData.password;

        localStorage.setItem("learninghub_user", JSON.stringify(freshUserData));
        setUser(freshUserData);
      }
    } catch (err) {
      console.error("Failed to execute real-time context synchronization:", err);
    }
  };

  const updateUserGlobal = (updatedUserData) => {
    if (!updatedUserData) return;
    const freshUser = { ...user, ...updatedUserData };
    localStorage.setItem("learninghub_user", JSON.stringify(freshUser));
    setUser(freshUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loginUser,
        logoutUser,
        updateUserGlobal,
        refreshUserData, // Exposed globally to be called immediately after according a badge
        isAuthOpen,
        authMode,
        setAuthMode,
        openLogin,
        openRegister,
        closeAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};