
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";

import App from "./App.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/Resetpassword.jsx";
import VerifyOTP from "./pages/VerifyOTP";
import Delivery from "./components/modals/Delivary.jsx";
import MarketingRewards from "./pages/MarketingRewards.jsx";
import CmsContentPage from "./pages/CmsContentPage.jsx";
import CmsBlogsPage from "./pages/CmsBlogsPage.jsx";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" richColors />

      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-otp" element={<VerifyOTP />} />
        <Route path="/Delivery" element={<Delivery />} />
        <Route path="/rewards" element={<MarketingRewards />} />
        <Route path="/blogs" element={<CmsBlogsPage />} />
        <Route path="/blogs/:slug" element={<CmsBlogsPage />} />
        <Route path="/pages/:slug" element={<CmsContentPage />} />

      </Routes>
    </BrowserRouter>
  );
}
