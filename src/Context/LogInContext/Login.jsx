import { createContext, useState, useEffect } from "react";
import { useGoogleLogin } from "@react-oauth/google";
import axios from "axios";

export const LogInContext = createContext(null);

export const LogInContextProvider = (props) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("User");
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [isAuthenticated, setIsAuthenticated] = useState(!!user);
  const [trip, setTrip] = useState(null);

  // save user after login
  const saveUser = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);
    localStorage.setItem("User", JSON.stringify(userData));
  };

  // logout function
  const logoutUser = () => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem("User");
  };

  const loginWithPopup = useGoogleLogin({
    onSuccess: async (tokenInfo) => {
      try {
        const resp = await axios.get(
          `https://www.googleapis.com/oauth2/v1/userinfo?access_token=${tokenInfo.access_token}`,
          {
            headers: {
              Authorization: `Bearer ${tokenInfo.access_token}`,
              Accept: "application/json",
            },
          }
        );
        saveUser(resp.data);
      } catch (err) {
        console.error("Error fetching user info:", err);
      }
    },
    onError: (err) => {
      console.error("Google Login Failed:", err);
    },
  });

  return (
    <LogInContext.Provider value={{
      user,
      isAuthenticated,
      saveUser,
      logoutUser,
      loginWithPopup,
      trip,
      setTrip
    }}>
      {props.children}
    </LogInContext.Provider>
  )
}
