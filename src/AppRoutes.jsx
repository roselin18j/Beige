
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";

import App from "./App.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/Resetpassword.jsx";
import VerifyOTP from "./pages/VerifyOTP";
import MarketingRewards from "./pages/MarketingRewards.jsx";
import CmsContentPage from "./pages/CmsContentPage.jsx";
import CmsBlogsPage from "./pages/CmsBlogsPage.jsx";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" richColors />

      <Routes>
        {/* One App instance for the home page and product pages, so it stays mounted between them. */}
        <Route element={<App />}>
          <Route path="/" element={null} />
          <Route path="/products/:slug" element={null} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/verify-otp" element={<VerifyOTP />} />
        <Route path="/rewards" element={<MarketingRewards />} />
        <Route path="/blogs" element={<CmsBlogsPage />} />
        <Route path="/blogs/:slug" element={<CmsBlogsPage />} />
        <Route path="/pages/:slug" element={<CmsContentPage />} />

      </Routes>
    </BrowserRouter>
  );
}
