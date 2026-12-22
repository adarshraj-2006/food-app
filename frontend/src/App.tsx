import { useLocation } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";

// Context Providers
import { AuthProvider } from "./components/context/AuthContext/AuthContext";
import { ThemeProvider } from "./components/context/ThemeContext/ThemeContext";
import Chatbot from "./components/Chatbot/Chatbot";

const Assistant = () => (useLocation().pathname.startsWith("/seller") ? null : <Chatbot />);

const AppContent = () => {
  return (
    <div className="app min-h-screen bg-neutral-50 dark:bg-neutral-900 transition-colors duration-300">
      <AuthProvider>
        <AppRoutes />
        <Assistant />
      </AuthProvider>
    </div>
  );
};

const App = () => {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
};

export default App;
