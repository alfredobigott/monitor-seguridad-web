import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // El panel corre en el puerto 5173 y la API en el 3000.
    // Vite reenvía todo lo que empieza con /api a la API, así el navegador
    // ve un solo origen y no hace falta abrir CORS en la API.
    proxy: {
      "/api": "http://localhost:3000",
    },
  },
});
