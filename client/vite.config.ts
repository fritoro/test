import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  console.log("Loaded ENV:", {
    VITE_SERVER_URL: env.VITE_SERVER_URL,
    VITE_SOCKET_URL: env.VITE_SOCKET_URL,
    VITE_HOST: env.VITE_HOST,
  });

  return {
    server: {
      host: "0.0.0.0",
      port: 8080,
      allowedHosts: [env.VITE_HOST],
      proxy: {
        "/api": {
          target: env.VITE_SERVER_URL,
          changeOrigin: true,
        },
        "/socket.io": {
          target: env.VITE_SOCKET_URL,
          ws: true,
        },
      },
    },

    build: {
      outDir: "../dist/spa",
    },

    plugins: [react()],

    resolve: {
      alias: {
        "@": path.resolve(__dirname, "../client"),
        "@shared": path.resolve(__dirname, "../shared"),
      },
    },
  };
});
