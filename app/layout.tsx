import type { Metadata } from "next"; import "./globals.css";
export const metadata:Metadata={title:"Ramadan Heroes",description:"A joyful Ramadan journey for the whole family."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}