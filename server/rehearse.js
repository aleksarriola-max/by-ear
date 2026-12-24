// npm run rehearse   the whole app with a free stand-in where Nebius will be. No key, no internet, no credits.
import { pretend } from "./pretend.js"; const { server } = pretend({ ms: +(process.env.PRETEND_MS || 1500) }); await new Promise(ok => server.listen(0, "127.0.0.1", ok));
Object.assign(process.env, { NEBIUS_URL: `http://127.0.0.1:${server.address().port}/v1`, NEBIUS_API_KEY: "pretend", NEBIUS_LIVE: "no", MAX_USD: "5", MAX_USD_DAY: "5" });
const { server: app } = await import("./server.js"), PORT = +(process.env.PORT || 8080); app.listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}   REHEARSAL: a free stand-in answers instead of Nemotron`));
