import {chromium} from "playwright-core";import {defs,shield} from "./icon-artwork.mjs";
const icon=`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs>${defs}</defs><rect width="1024" height="1024" fill="url(#bg)"/>${shield}</svg>`;
// Splash: the app's dark header colour, the shield and the name.
const splash=`<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732"><defs>${defs}</defs><rect width="2732" height="2732" fill="#14120c"/>
<g transform="translate(1366 1240) scale(.62) translate(-512 -533)">${shield}</g>
<text x="1366" y="1700" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-size="70" letter-spacing="8" fill="#e2b947">GUARDIAN'S EMBRACE</text></svg>`;
const b=await chromium.launch({executablePath:"C:/Program Files/Google/Chrome/Application/chrome.exe"});
for(const [n,svg,s] of [["icon",icon,1024],["splash",splash,2732]]){const p=await b.newPage({viewport:{width:s,height:s}});await p.setContent(`<style>body{margin:0}</style>${svg}`);await p.screenshot({path:n+".png"});}
await b.close();
