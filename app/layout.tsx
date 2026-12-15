import type { Metadata } from "next";
import "./globals.css";
import "./loaders.css";
import "./topic.css";
import "./reply.css";
import "./workbench/workbench.css";
import ArrivalLoader from "@/components/ArrivalLoader";
import NavHop from "@/components/NavHop";
import PageReady from "@/components/PageReady";

export const metadata: Metadata = {
  title: { default: "AI 社团", template: "%s · AI 社团" },
  description: "一群高中生做的 AI 教程、软件和小工具",
};

// 首屏前先决定深浅色：用户选过就用选的，否则跟随系统
const themeScript = `try{var d=document.documentElement,c=document.cookie.indexOf('ac_arrive=1')>-1;if(c){document.cookie='ac_arrive=; Max-Age=0; Path=/'}if(c||!sessionStorage.getItem('ac-visited')){d.dataset.arrive='1';sessionStorage.setItem('ac-visited','1')}}catch(e){}try{var t=localStorage.getItem('ac-theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ArrivalLoader />
        <NavHop />
        <PageReady />
        {children}
      </body>
    </html>
  );
}
