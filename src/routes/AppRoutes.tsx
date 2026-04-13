import React, { lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

const Signup = lazy(() => import("../auth/Signup"));
const Login = lazy(() => import("../auth/Login"));
const AppLayout = lazy(() => import("../layout/AppLayout"));
const ItemList = lazy(() => import("../items/ItemMaster"));
const InvoiceList = lazy(() => import("../invoices/Invoice"));
const InvoiceEditor = lazy(() => import("../invoices/InvoiceEditor"));

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/signup" replace />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />

      <Route element={<AppLayout />}>
        <Route path="/items" element={<ItemList />} />
        <Route path="/invoices" element={<InvoiceList />} />
        <Route path="/invoice/editor" element={<InvoiceEditor />} />
      </Route>

    </Routes>
  );
};

export default AppRoutes;
