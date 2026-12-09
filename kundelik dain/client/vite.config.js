import tailwind from "@tailwindcss/vite";
export default {
  plugins: [tailwind()],
  server: {
    fs: {
      allow: [
        new URL(".", import.meta.url).pathname,
        new URL("../node_modules", import.meta.url).pathname,
      ],
    },
    proxy: Object.fromEntries(
      ["/api", "/uploads", "/demo.mp4", "/massage.mp4"].map((k) => [
        k,
        "http://127.0.0.1:3000",
      ]),
    ),
  },
};
