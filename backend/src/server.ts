// Local / container entry. On Vercel, src/index.ts is used directly.
import app from "./index";

const port = Number(process.env.PORT ?? 3001);
app.listen(port);
console.log(`AAROHA API listening on http://localhost:${port}`);
