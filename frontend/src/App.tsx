import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AuthProvider, useAuth } from "./auth/AuthContext";
import { Layout } from "./components/Layout";
import { Loading } from "./components/ui";
import { ActivityPage } from "./pages/ActivityPage";
import { BranchesPage } from "./pages/BranchesPage";
import { CustomersPage } from "./pages/CustomersPage";
import { DashboardPage } from "./pages/DashboardPage";
import { HomePage } from "./pages/HomePage";
import { LabelsPage } from "./pages/LabelsPage";
import { LoginPage } from "./pages/LoginPage";
import { MorePage } from "./pages/MorePage";
import { PosPage } from "./pages/PosPage";
import { ProductEditPage } from "./pages/ProductEditPage";
import { ProductFormPage } from "./pages/ProductFormPage";
import { ProductsPage } from "./pages/ProductsPage";
import { PublicReceiptPage } from "./pages/PublicReceiptPage";
import { PromotionsPage } from "./pages/PromotionsPage";
import { ReceiptsPage } from "./pages/ReceiptsPage";
import { RecommendationsPage } from "./pages/RecommendationsPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ReturnsPage } from "./pages/ReturnsPage";
import { SalesPage } from "./pages/SalesPage";
import { OfertaPage, PrivacyPage } from "./pages/LegalPages";
import { StaffPage } from "./pages/StaffPage";
import { StockPage } from "./pages/StockPage";
import { TransfersPage } from "./pages/TransfersPage";

function RequireManager({ children }: { children: ReactNode }) {
  const { isManager } = useAuth();
  return isManager ? <>{children}</> : <Navigate to="/" replace />;
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { me, loading } = useAuth();
  if (loading) return <Loading />;
  return me ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/oferta" element={<OfertaPage />} />
          <Route path="/maxfiylik" element={<PrivacyPage />} />
          <Route path="/chek/:token" element={<PublicReceiptPage />} />
          <Route element={<RequireAuth><Layout /></RequireAuth>}>
            <Route index element={<HomePage />} />
            <Route path="pos" element={<PosPage />} />
            <Route path="labels" element={<LabelsPage />} />
            <Route path="activity" element={<RequireManager><ActivityPage /></RequireManager>} />
            <Route path="dashboard" element={<RequireManager><DashboardPage /></RequireManager>} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="products/new" element={<RequireManager><ProductFormPage /></RequireManager>} />
            <Route path="products/:id/edit" element={<RequireManager><ProductEditPage /></RequireManager>} />
            <Route path="receipts" element={<RequireManager><ReceiptsPage /></RequireManager>} />
            <Route path="transfers" element={<RequireManager><TransfersPage /></RequireManager>} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="insights" element={<RequireManager><RecommendationsPage /></RequireManager>} />
            <Route path="promotions" element={<RequireManager><PromotionsPage /></RequireManager>} />
            <Route path="staff" element={<RequireManager><StaffPage /></RequireManager>} />
            <Route path="branches" element={<RequireManager><BranchesPage /></RequireManager>} />
            <Route path="more" element={<MorePage />} />
            <Route path="stock" element={<StockPage />} />
            <Route path="sales" element={<SalesPage />} />
            <Route path="returns" element={<ReturnsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
