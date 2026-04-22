import type { Metadata } from "next";
import {
  Bungee,
  Bungee_Shade,
  Special_Elite,
  VT323,
} from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const display = Bungee({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400"],
});

const displayShade = Bungee_Shade({
  variable: "--font-display-shade",
  subsets: ["latin"],
  weight: ["400"],
});

const body = Special_Elite({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400"],
});

const terminal = VT323({
  variable: "--font-terminal",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "The Apologist of the Crystal Skull",
  description:
    "A game of rhetorical self-defense. Argue the merits of a picture Jared has already decided to hate.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${displayShade.variable} ${body.variable} ${terminal.variable} h-full antialiased`}
      style={{ colorScheme: "light" }}
    >
      <body className="relative min-h-full flex flex-col">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
