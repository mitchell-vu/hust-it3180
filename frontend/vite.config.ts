import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import { defineConfig } from "vite";

export default defineConfig({
    plugins: [react(), tailwindcss()],
    server: {
        // Cố định cổng: backend chỉ cho phép CORS từ origin này (CORS_ORIGINS trong backend/.env).
        port: 5173,
        strictPort: true,
    },
    resolve: {
        alias: {
            "@": resolve(import.meta.dirname, "./src"),
        },
    },
});
