import { chromium } from "playwright-core";
const b = await chromium.launch({ channel: "chrome", headless: true });
const p = await b.newPage({ viewport: { width: 375, height: 846 } });
for (const [r, f] of [["/profesional/login","chatbot-login-375.png"],["/register/cliente","chatbot-register-375.png"],["/","chatbot-home-375.png"]]) {
  await p.goto("http://localhost:3102"+r); await p.waitForLoadState("networkidle").catch(()=>{}); await p.waitForTimeout(1500);
  console.log(r, await p.getByRole("button",{name:/Abrir asistente|Mostrar asistente/}).count());
  await p.screenshot({ path: "scripts/qa/"+f });
}
await b.close();
