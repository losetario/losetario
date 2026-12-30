// El layout raíz que App Router exige: <html> y <body>, nada más.
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "losetario con Next",
  description: "Losetas dibujadas en el servidor, sin JavaScript en el navegador.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f4efe4", color: "#2b2013" }}>{children}</body>
    </html>
  );
}
