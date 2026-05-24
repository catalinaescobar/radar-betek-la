import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import DiagnosticoPage from "./pages/Diagnostico";
import DiagnosticoIndividualPage from "./pages/DiagnosticoIndividual";
import DiagnosticoCiberPage from "./pages/DiagnosticoCiber";
import RegistroPage from "./pages/Registro";
import LoginPage from "./pages/Login";
import DashboardPage from "./pages/Dashboard";
import PerfilPage from "./pages/Perfil";
import ConfiguracionEmpresaPage from "./pages/ConfiguracionEmpresa";
import GestionarEquipoPage from "./pages/GestionarEquipo";
import PlanesPage from "./pages/Planes";
import NosotrosPage from "./pages/Nosotros";
import CursosPage from "./pages/Cursos";
import ContactoPage from "./pages/Contacto";
import NuevaContrasenaPage from "./pages/NuevaContrasena";
import UnsubscribePage from "./pages/Unsubscribe";
import AdminPage from "./pages/Admin";
import AnalyticsPage from "./pages/Analytics";
import EquipoPublicoPage from "./pages/EquipoPublico";
import { ChatBubble } from "./components/ChatBubble";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/nosotros" element={<NosotrosPage />} />
          <Route path="/cursos" element={<CursosPage />} />
          <Route path="/contacto" element={<ContactoPage />} />
          <Route path="/diagnostico" element={<DiagnosticoPage />} />
          <Route path="/diagnostico-individual" element={<DiagnosticoIndividualPage />} />
          <Route path="/diagnostico-ciber" element={<DiagnosticoCiberPage />} />
          <Route path="/i/:companyToken" element={<DiagnosticoIndividualPage />} />
          <Route path="/registro" element={<RegistroPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/perfil" element={<PerfilPage />} />
          <Route path="/empresa/configuracion" element={<ConfiguracionEmpresaPage />} />
          <Route path="/empresa/equipo" element={<GestionarEquipoPage />} />
          <Route path="/planes" element={<PlanesPage />} />
          <Route path="/nueva-contrasena" element={<NuevaContrasenaPage />} />
          <Route path="/unsubscribe" element={<UnsubscribePage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/equipo/:empresaId" element={<EquipoPublicoPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <ChatBubble />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
