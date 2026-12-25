import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title:"Refund Radar — Find what you're owed", description:"Evidence-first transaction investigations" };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html> }
