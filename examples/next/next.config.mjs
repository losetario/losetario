// Sin transpilePackages: losetario ya viene compilado (ESM con sus .d.ts).
//
// turbopack.root fijo en esta carpeta. Sin él, Next busca un lockfile hacia
// arriba, encuentra el del repo y toma todo el repo como raíz del proyecto.
/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: import.meta.dirname,
  },
};

export default nextConfig;
