import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import Confirmacao from "./pages/Confirmacao.tsx";
import Ranking from "./pages/Ranking.tsx";
import MaintenanceScreen, { isUnderMaintenance } from "./components/MaintenanceScreen";
import { useCampaignTheme } from "./hooks/use-campaign";

const queryClient = new QueryClient();

const App = () => {
  useCampaignTheme();
  if (isUnderMaintenance()) {
    return <MaintenanceScreen />;
  }
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/confirmacao" element={<Confirmacao />} />
            <Route path="/ranking" element={<Ranking />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
