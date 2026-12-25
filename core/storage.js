
/* ==========================================
   PORT.CASA STORAGE ENGINE
   VERSION 1.0
========================================== */

(function () {
    "use strict";

    const STORAGE_PREFIX = "PORT_CASA_";

    function createKey(name) {
        if (
            typeof name !== "string" ||
            !/^[a-zA-Z0-9_-]+$/.test(name)
        ) {
            throw new Error("Invalid storage key");
        }

        return STORAGE_PREFIX + name;
    }

    function save(name, data) {
        try {
            const key = createKey(name);
            const serialized = JSON.stringify(data);

            localStorage.setItem(key, serialized);

            return {
                success: true,
                message: "Data saved successfully"
            };
        } catch (error) {
            console.error("[PORT.CASA STORAGE]", error);

            return {
                success: false,
                message: "Unable to save data"
            };
        }
    }

    function load(name) {
        try {
            const key = createKey(name);
            const stored = localStorage.getItem(key);

            if (stored === null) {
                return null;
            }

            return JSON.parse(stored);
        } catch (error) {
            console.error("[PORT.CASA STORAGE]", error);
            return null;
        }
    }

    function remove(name) {
        try {
            localStorage.removeItem(createKey(name));

            return {
                success: true,
                message: "Data removed"
            };
        } catch (error) {
            console.error("[PORT.CASA STORAGE]", error);

            return {
                success: false,
                message: "Unable to remove data"
            };
        }
    }

    function list() {
        const keys = [];

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);

            if (key && key.startsWith(STORAGE_PREFIX)) {
                keys.push(key.replace(STORAGE_PREFIX, ""));
            }
        }

        return keys;
    }

    function clear() {
        const keys = list();

        keys.forEach(function (name) {
            localStorage.removeItem(createKey(name));
        });

        return {
            success: true,
            removed: keys.length
        };
    }

    window.PORT_STORAGE = {
        save,
        load,
        remove,
        list,
        clear
    };

    console.log("[PORT.CASA] Storage Engine loaded");

})();
