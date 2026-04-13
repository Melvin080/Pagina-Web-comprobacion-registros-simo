// server.js
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
app.get('/debug-test', (req, res) => {
  console.log('¡Llegó una petición a /debug-test!');
  res.send('Servidor vivo - debug ok');
});
app.use(cors());
app.use(express.json());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let simoSession = "";
let sessionTime = Date.now();

// Sirve los archivos estáticos (index.html y todo lo demás)
app.use(express.static(__dirname));

const SIMO_BASE = "https://simo.cnsc.gov.co";

app.post("/simo", async (req, res) => {
    console.log('Llegó POST a /simo → body:', req.body);

    const { url, jsession } = req.body;

    if (!url) {
        return res.status(400).json({ error: "La propiedad 'url' es requerida" });
    }

    // 🔧 Normalizar URL
    let relativeUrl = url
    .replace(/^https?:\/\/simo\.cnsc\.gov\.co/i, "")
    .replace(/^\/+/, "/");

    if (!relativeUrl.startsWith("/")) {
        relativeUrl = "/" + relativeUrl;
    }

    const fullUrl = `${SIMO_BASE}${relativeUrl}`;

    try {
        const headers = {
            "Accept": "application/json, text/plain, */*",
            "Origin": "https://simo.cnsc.gov.co",
            "Referer": "https://simo.cnsc.gov.co/",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
         "Connection": "keep-alive",
        };

        // 🔥 USAR COOKIE (manual tiene prioridad)
        let cookieToUse = "";

        if (jsession && jsession.includes("JSESSIONID")) {
            cookieToUse = jsession.trim();
        } else if (simoSession) {
            cookieToUse = simoSession;
        }

        if (cookieToUse) {
            headers["Cookie"] = cookieToUse;
            console.log("🍪 Usando cookie:", cookieToUse);
        } else {
            console.warn("⚠️ No hay cookie, petición pública");
        }

        // 🚀 REQUEST A SIMO
        const response = await fetch(fullUrl, {
            method: "GET",
            headers,
            redirect: "follow",
        });

        console.log(`[SIMO] Status: ${response.status} | URL: ${fullUrl}`);

        // 🔥 detectar sesión inválida
        if (response.status === 401 || response.status === 403) {
            console.log("❌ Sesión inválida o expirada");
            simoSession = "";
        }

        // 🔍 debug headers
        console.log(`[SIMO] Headers recibidos:`, [...response.headers.entries()]);

        if (!response.ok) {
            const errorBody = await response.text().catch(() => "No body");

            console.log(`[SIMO] Error body:`, errorBody.substring(0, 400));

            return res.status(response.status).json({
                error: `SIMO respondió con ${response.status}`,
                url: fullUrl,
                detail: errorBody.slice(0, 400) || "Sin detalle",
            });
        }

        // 📦 manejar respuesta
        const contentType = response.headers.get("content-type") || "";
        const text = await response.text();

        try {
            if (contentType.includes("application/json")) {
                return res.json(JSON.parse(text));
            } else {
                return res.type(contentType).send(text);
            }
        } catch (e) {
            console.warn("⚠️ No se pudo parsear JSON:", fullUrl);
            return res.send(text);
        }

    } catch (err) {
        console.error(`❌ Error proxy → ${fullUrl}:`, err.message);

        return res.status(502).json({
            error: "Error al conectar con SIMO",
            detail: err.message,
        });
    }
});

app.listen(3000, () => {
  console.log("Backend + frontend disponibles en → http://localhost:3000");
});
