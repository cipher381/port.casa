
/* ==========================================
   PORT.CASA — SERVER v2.0
   Website Hosting + Local Sync API
   Native Node.js — No Extra Packages
========================================== */

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = __dirname;
const PORT = 3000;

const STORAGE = path.join(ROOT, "storage");
const SYNC_FILE = path.join(STORAGE, "sync-store.json");
const KEY_FILE = path.join(STORAGE, "sync-key.txt");

const MAX_BODY = 15 * 1024 * 1024;

if (!fs.existsSync(STORAGE)) {
    fs.mkdirSync(STORAGE, { recursive: true });
}

if (!fs.existsSync(KEY_FILE)) {
    fs.writeFileSync(
        KEY_FILE,
        crypto.randomBytes(32).toString("hex"),
        "utf8"
    );
}

const SYNC_KEY = fs.readFileSync(KEY_FILE, "utf8").trim();

const MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon"
};

function sendJSON(res, status, data) {
    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });

    res.end(JSON.stringify(data));
}

function authorized(req) {
    const supplied = req.headers["x-port-sync-key"];

    if (typeof supplied !== "string") return false;

    const a = Buffer.from(supplied);
    const b = Buffer.from(SYNC_KEY);

    return a.length === b.length &&
        crypto.timingSafeEqual(a, b);
}

function readSyncStore() {
    try {
        if (!fs.existsSync(SYNC_FILE)) {
            return {
                updatedAt: null,
                data: null
            };
        }

        return JSON.parse(
            fs.readFileSync(SYNC_FILE, "utf8")
        );
    } catch (error) {
        console.error("Sync storage read error:", error.message);

        return {
            updatedAt: null,
            data: null
        };
    }
}

function handleSync(req, res) {
    if (!authorized(req)) {
        return sendJSON(res, 401, {
            success: false,
            error: "Invalid sync key."
        });
    }

    if (req.method === "GET") {
        return sendJSON(res, 200, {
            success: true,
            ...readSyncStore()
        });
    }

    if (req.method !== "POST") {
        return sendJSON(res, 405, {
            success: false,
            error: "Method not allowed."
        });
    }

    let body = "";
    let finished = false;

    req.on("data", chunk => {
        if (finished) return;

        body += chunk.toString("utf8");

        if (Buffer.byteLength(body, "utf8") > MAX_BODY) {
            finished = true;

            sendJSON(res, 413, {
                success: false,
                error: "Sync data exceeds the 15 MB limit."
            });

            req.destroy();
        }
    });

    req.on("end", () => {
        if (finished) return;

        let payload;

        try {
            payload = JSON.parse(body);
        } catch {
            return sendJSON(res, 400, {
                success: false,
                error: "Invalid JSON."
            });
        }

        if (
            !payload ||
            typeof payload !== "object" ||
            !Object.prototype.hasOwnProperty.call(payload, "data")
        ) {
            return sendJSON(res, 400, {
                success: false,
                error: "Missing sync data."
            });
        }

        const record = {
            updatedAt: new Date().toISOString(),
            data: payload.data
        };

        const temporaryFile = SYNC_FILE + ".tmp";

        fs.writeFile(
            temporaryFile,
            JSON.stringify(record),
            "utf8",
            error => {
                if (error) {
                    console.error("Sync write error:", error.message);

                    return sendJSON(res, 500, {
                        success: false,
                        error: "Could not save sync data."
                    });
                }

                fs.rename(temporaryFile, SYNC_FILE, renameError => {
                    if (renameError) {
                        console.error(renameError.message);

                        return sendJSON(res, 500, {
                            success: false,
                            error: "Could not complete sync."
                        });
                    }

                    sendJSON(res, 200, {
                        success: true,
                        updatedAt: record.updatedAt
                    });

                    console.log("Sync data received:", record.updatedAt);
                });
            }
        );
    });
}

const server = http.createServer((req, res) => {

    let pathname;

    try {
        pathname = decodeURIComponent(
            new URL(req.url, "http://localhost").pathname
        );
    } catch {
        res.writeHead(400);
        return res.end("Bad Request");
    }

    // SYNC API
    if (pathname === "/api/sync") {
        return handleSync(req, res);
    }

    if (pathname === "/api/status") {
        return sendJSON(res, 200, {
            success: true,
            server: "PORT.CASA",
            sync: "ONLINE"
        });
    }

    // WEBSITE SERVER
    if (req.method !== "GET" && req.method !== "HEAD") {
        res.writeHead(405);
        return res.end("Method Not Allowed");
    }

    const routes = [
        { prefix: "/core/", folder: "core" },
        { prefix: "/engines/", folder: "engines" },
        { prefix: "/modules/", folder: "modules" },
        { prefix: "/assets/", folder: "assets" }
    ];

    let base = path.join(ROOT, "frontend");
    let relative = pathname === "/"
        ? "index.html"
        : pathname.slice(1);

    const route = routes.find(r =>
        pathname.startsWith(r.prefix)
    );

    if (route) {
        base = path.join(ROOT, route.folder);
        relative = pathname.slice(route.prefix.length);
    }

    const target = path.resolve(base, relative);
    const safeRelative = path.relative(base, target);

    if (
        safeRelative.startsWith("..") ||
        path.isAbsolute(safeRelative)
    ) {
        res.writeHead(403);
        return res.end("Access Denied");
    }

    fs.readFile(target, (error, data) => {
        if (error) {
            console.log("404:", pathname);

            res.writeHead(404, {
                "Content-Type": "text/plain"
            });

            return res.end("Resource Not Found");
        }

        res.writeHead(200, {
            "Content-Type":
                MIME[path.extname(target)] ||
                "application/octet-stream",
            "X-Content-Type-Options": "nosniff"
        });

        res.end(req.method === "HEAD" ? undefined : data);
    });
});

server.listen(PORT, "0.0.0.0", () => {
    console.log("================================");
    console.log("PORT.CASA SERVER v2.0");
    console.log("Website: http://localhost:" + PORT);
    console.log("Sync API: http://localhost:" + PORT + "/api/sync");
    console.log("Status: ONLINE");
    console.log("================================");
    console.log("SYNC KEY:");
    console.log(SYNC_KEY);
    console.log("================================");
    console.log("Keep this key private.");
});
