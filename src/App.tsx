import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Provider } from "react-redux";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { store } from "@/store/store";
import { LanguageProvider } from "@/contexts/LanguageContext";
import LoginPage from "./pages/LoginPage";
import AdminPanel from "./pages/AdminPanel";
import EmployeePage from "./pages/EmployeePage";
import HRAdminPage from "./pages/HRAdminPage";
import UnitAdminPage from "./pages/UnitAdminPage";
import NotFound from "./pages/NotFound";
import OnlineDetector from "@/components/OnlineDetector";

const queryClient = new QueryClient();

const App = () => (
  <Provider store={store}>
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <OnlineDetector />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LoginPage />} />
              <Route path="/admin" element={<AdminPanel />} />
              <Route path="/employee" element={<EmployeePage />} />
              <Route path="/hr-admin" element={<HRAdminPage />} />
              <Route path="/unit-admin" element={<UnitAdminPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  </Provider>
);

export default App;
