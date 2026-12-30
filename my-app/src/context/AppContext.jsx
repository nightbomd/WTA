import { createContext, useContext } from "react";

// Shared application state lives here so feature screens do not need to receive
// the same values through several layers of parent components.
const AppContext = createContext(null);

export function AppProvider({ value, children }) {
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("useAppContext must be used inside an AppProvider");
  }

  return context;
}
