import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  metadataBase: new URL("https://tabibigo.com"),
  title: {
    template: "%s | Tabibi Go",
    default: "Tabibi Go — Licensed Home-Visit Healthcare in Egypt"
  }
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
