import { createHashRouter, Navigate } from "react-router-dom";
import { ROUTES } from "./path";
import Dashboard from "@renderer/pages/dashboard/Dashboard";

export const router = createHashRouter([
    {
        path: ROUTES.DASHBOARD,
        element: <Dashboard />
    },

    {
        path: "*",
        element: <Navigate to={ROUTES.DASHBOARD} replace />
    }
])