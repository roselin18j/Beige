
import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import App from "./App.jsx";
const Login = lazy(() => import("./pages/Login.jsx"));
const Register = lazy(() => import("./pages/Register.jsx"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword.jsx"));
const ResetPassword = lazy(() => import("./pages/Resetpassword.jsx"));
const VerifyOTP = lazy(() => import("./pages/VerifyOTP"));
const MarketingRewards = lazy(() => import("./pages/MarketingRewards.jsx"));
const CmsContentPage = lazy(() => import("./pages/CmsContentPage.jsx"));
const CmsBlogsPage = lazy(() => import("./pages/CmsBlogsPage.jsx"));

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="min-h-screen bg-cream" role="status" aria-label="Loading page" />}>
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
      </Suspense>
    </BrowserRouter>
  );
}
