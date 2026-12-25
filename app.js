
/* ==========================================
   PORT.CASA — APPLICATION CONTROLLER v2.1
   Central Engine Integration + Sync
========================================== */

(function () {
    "use strict";

    const PORT_APP = {

        version: "2.1",

        engines: {
            dashboard: null,
            workspace: null,
            designer: null,
            assets: null,
            threeD: null,
            assistant: null,
            backup: null,
            sync: null
        },

        initialized: false,

        // ====================================
        // ENGINE DISCOVERY
        // ====================================

        discoverEngines() {

            this.engines.dashboard =
                !!window.PORT_STORAGE &&
                !!window.PORT_PROJECTS;

            this.engines.workspace =
                !!window.PORT_WORKSPACE;

            this.engines.designer =
                !!window.PORT_DESIGNER;

            this.engines.assets =
                !!window.PORT_ASSETS;

            this.engines.threeD =
                !!window.PORT_3D;

            this.engines.assistant =
                !!window.PORT_ASSISTANT;

            this.engines.backup =
                !!window.PORT_BACKUP;

            this.engines.sync =
                !!window.PORT_SYNC;

            return this.engines;
        },

        // ====================================
        // SYSTEM STATUS
        // ====================================

        getStatus() {

            const engines = this.discoverEngines();

            const total = Object.keys(engines).length;

            const available = Object.values(engines)
                .filter(Boolean).length;

            return {
                application: "PORT.CASA",
                version: this.version,
                initialized: this.initialized,

                network: navigator.onLine
                    ? "ONLINE"
                    : "OFFLINE",

                device: this.getDevice(),

                engines,

                totalEngines: total,
                availableEngines: available,

                integration:
                    available === total
                        ? "ALL ENGINES AVAILABLE"
                        : "SOME ENGINES UNAVAILABLE"
            };
        },

        // ====================================
        // DEVICE DETECTION
        // ====================================

        getDevice() {

            const width = window.innerWidth;

            if (width <= 600) return "MOBILE";

            if (width <= 1024) return "TABLET";

            return "DESKTOP";
        },

        // ====================================
        // ENGINE INITIALIZATION
        // ====================================

        initializeEngines() {

            const engines = [
                ["assets", window.PORT_ASSETS],
                ["backup", window.PORT_BACKUP]
            ];

            engines.forEach(([name, engine]) => {

                if (
                    engine &&
                    typeof engine.initialize === "function"
                ) {
                    try {

                        const result = engine.initialize();

                        if (
                            result &&
                            typeof result.catch === "function"
                        ) {
                            result.catch(error => {
                                console.error(
                                    "[PORT.CASA] Engine error:",
                                    name,
                                    error
                                );
                            });
                        }

                        console.log(
                            "[PORT.CASA] Initialized:",
                            name
                        );

                    } catch (error) {

                        console.error(
                            "[PORT.CASA] Engine error:",
                            name,
                            error
                        );
                    }
                }
            });
        },

        // ====================================
        // SYNC INITIALIZATION
        // ====================================

        initializeSync() {

            const sync = window.PORT_SYNC;

            if (!sync) {
                console.warn(
                    "[PORT.CASA] Sync engine unavailable."
                );
                return;
            }

            if (
                typeof sync.setKey !== "function" ||
                typeof sync.initialize !== "function"
            ) {
                console.warn(
                    "[PORT.CASA] Sync engine methods unavailable."
                );
                return;
            }

            let syncKey = localStorage.getItem(
                "PORT_SYNC_KEY"
            );

            if (!syncKey) {

                syncKey = prompt(
                    "Enter your PORT.CASA sync key:"
                );

                if (!syncKey) {
                    console.warn(
                        "[PORT.CASA] Sync setup skipped."
                    );
                    return;
                }
            }

            sync.setKey(syncKey);

            sync.initialize();

            console.log(
                "[PORT.CASA] Sync engine initialized."
            );
        },

        // ====================================
        // DASHBOARD
        // ====================================

        updateDashboard() {

            const status = this.getStatus();

            const moduleStatus =
                document.getElementById("module-status");

            if (moduleStatus) {
                moduleStatus.textContent =
                    status.integration;
            }

            const systemStatus =
                document.getElementById("system-status");

            if (systemStatus) {
                systemStatus.textContent =
                    status.network;
            }

            console.log("--------------------------------");
            console.log("PORT.CASA INTEGRATION STATUS");
            console.log("--------------------------------");
            console.log(status);
        },

        // ====================================
        // NETWORK MONITOR
        // ====================================

        initializeNetworkMonitor() {

            window.addEventListener("online", () => {

                console.log(
                    "[PORT.CASA] Connection restored."
                );

                this.updateDashboard();

                window.dispatchEvent(
                    new CustomEvent(
                        "port:network:online"
                    )
                );
            });

            window.addEventListener("offline", () => {

                console.log(
                    "[PORT.CASA] Offline mode active."
                );

                this.updateDashboard();

                window.dispatchEvent(
                    new CustomEvent(
                        "port:network:offline"
                    )
                );
            });
        },

        // ====================================
        // APPLICATION BOOT
        // ====================================

        start() {

            if (this.initialized) return;

            this.discoverEngines();

            this.initializeEngines();

            this.initializeNetworkMonitor();

            this.initialized = true;

            this.updateDashboard();

            window.dispatchEvent(
                new CustomEvent(
                    "port:app:initialized",
                    {
                        detail: this.getStatus()
                    }
                )
            );

            console.log(
                "PORT.CASA Application Controller v2.1 ONLINE."
            );
        }
    };

    // ========================================
    // GLOBAL ACCESS
    // ========================================

    window.PORT_APP = PORT_APP;

    // ========================================
    // APPLICATION BOOT
    // ========================================

    function boot() {

        if (!window.PORT_CASA) {

            console.error(
                "[PORT.CASA] Foundation engine unavailable."
            );

            return;
        }

        PORT_APP.start();

        PORT_APP.initializeSync();
    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            boot,
            { once: true }
        );

    } else {

        boot();
    }

})();
