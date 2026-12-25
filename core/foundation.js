
/* ==========================================
   PORT.CASA FOUNDATION ENGINE
   VERSION 1.0
========================================== */

(function () {
    "use strict";

    const state = {
        initialized: false,
        online: navigator.onLine,
        device: /Android|iPhone|iPad|Mobile/i.test(
            navigator.userAgent
        ) ? "MOBILE" : "DESKTOP",
        modules: {}
    };

    function updateStatus(id, value) {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }
    }

    function updateConnection() {
        state.online = navigator.onLine;

        updateStatus(
            "connection-status",
            state.online ? "NETWORK AVAILABLE" : "OFFLINE MODE"
        );
    }

    function registerModule(name, module) {
        if (!name || !module || typeof module !== "object") {
            throw new Error("Invalid module");
        }

        if (state.modules[name]) {
            throw new Error("Module already registered");
        }

        state.modules[name] = module;

        if (typeof module.start === "function") {
            module.start();
        }

        console.log("[PORT.CASA] Module registered:", name);
    }

    function initialize() {
        if (state.initialized) return;

        state.initialized = true;

        updateStatus("system-status", "SYSTEM ONLINE");
        updateStatus("engine-status", "FOUNDATION ONLINE");
        updateStatus("device-status", state.device);

        updateConnection();

        window.addEventListener("online", updateConnection);
        window.addEventListener("offline", updateConnection);

        console.log("[PORT.CASA] Foundation Engine initialized");

        window.dispatchEvent(
            new CustomEvent("port:casa:ready")
        );
    }

    window.PORT_CASA = {
        initialize,
        registerModule,

        getStatus() {
            return {
                initialized: state.initialized,
                online: state.online,
                device: state.device,
                modules: Object.keys(state.modules)
            };
        }
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialize);
    } else {
        initialize();
    }

})();
