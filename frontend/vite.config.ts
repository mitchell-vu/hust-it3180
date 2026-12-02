import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import { defineConfig } from "vite";

export default defineConfig({
    plugins: [react(), tailwindcss()],
    server: {
        // Gọi API qua cùng origin khi dev: /api/* → backend NestJS (không cần CORS).
        proxy: { "/api": process.env.VITE_API_PROXY_TARGET ?? "http://localhost:3000" },
    },
    resolve: {
        alias: {
            "@": resolve(import.meta.dirname, "./src"),
        },
    },
});
