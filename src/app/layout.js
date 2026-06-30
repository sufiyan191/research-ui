import { Inter, Nunito_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

const nunitoSans = Nunito_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-nunito",
});

export const metadata = {
  title: "Research Pipeline",
  description: "Multi-agent research, on demand.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${nunitoSans.variable}`}>
      <body className="text-[#2c2470] antialiased">{children}</body>
    </html>
  );
}