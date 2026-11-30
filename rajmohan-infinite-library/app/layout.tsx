import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title:'RAJMOHAN — Enter the Dimension',description:'An infinite creative library of moving images, films and visual experiments.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body className="grain">{children}</body></html>}
