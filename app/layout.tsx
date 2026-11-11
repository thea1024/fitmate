import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'FitMate · 兔兔小屋', description: '和糯米一起，把健康习惯过成喜欢的日常。' };
export default function Layout({children}: Readonly<{children:React.ReactNode}>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
