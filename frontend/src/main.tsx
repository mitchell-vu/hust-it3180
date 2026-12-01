import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "@/app/App";
import { Toaster } from "@/components/ui/toaster/toaster";
import { AuthSessionProvider } from "@/features/auth";
import { RouteProvider } from "@/providers/route-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import "@/styles/globals.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
        <BrowserRouter>
            <RouteProvider>
                <ThemeProvider>
                    <AuthSessionProvider>
                        <App />
                        <Toaster />
                    </AuthSessionProvider>
                </ThemeProvider>
            </RouteProvider>
        </BrowserRouter>
    </React.StrictMode>,
);
