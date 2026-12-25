import type { Config } from "tailwindcss";
export default { content:["./app/**/*.{ts,tsx}"], theme:{extend:{colors:{ink:"#13263e",emerald:"#067a63",cream:"#f7f7f2",coral:"#c6494b",amber:"#c68a18"},boxShadow:{soft:"0 8px 30px rgba(19,38,62,.08)"}}}, plugins:[] } satisfies Config;
