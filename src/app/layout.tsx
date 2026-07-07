import type { Metadata } from "next";
import { Inter, Sora, Space_Grotesk, Manrope } from "next/font/google";
import "./globals.css";

// As 4 famílias ficam disponíveis como CSS vars; cada tenant escolhe a sua
// (ver tenantThemeCss). A landing usa Sora como display + Inter como texto.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora" });
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: {
    default: "Mentora — Sua mentoria com a sua marca",
    template: "%s · Mentora",
  },
  description:
    "Plataforma white-label para mentorias e aceleradoras: aula, agenda e resultado no mesmo lugar, com a sua marca.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      className={`dark ${inter.variable} ${sora.variable} ${spaceGrotesk.variable} ${manrope.variable}`}
    >
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
