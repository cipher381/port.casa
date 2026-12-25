
/* ==========================================
   PORT.CASA PROJECT MANAGER
   VERSION 2.0
========================================== */

(function () {
    "use strict";

    const STORAGE_KEY = "projects";

    function getProjects() {
        const projects = PORT_STORAGE.load(STORAGE_KEY);
        return Array.isArray(projects) ? projects : [];
    }

    function saveProjects(projects) {
        return PORT_STORAGE.save(STORAGE_KEY, projects);
    }

    function create(name, description = "") {
        if (typeof name !== "string" || !name.trim()) {
            return {
                success: false,
                message: "Project name is required"
            };
        }

        const projects = getProjects();
        const cleanName = name.trim();

        const duplicate = projects.some(project =>
            project.name.toLowerCase() === cleanName.toLowerCase()
        );

        if (duplicate) {
            return {
                success: false,
                message: "A project with this name already exists"
            };
        }

        const now = new Date().toISOString();

        const project = {
            id: "PROJECT-" + Date.now(),
            name: cleanName,
            description: String(description || "").trim(),
            createdAt: now,
            updatedAt: now,
            status: "ACTIVE"
        };

        projects.push(project);

        const result = saveProjects(projects);

        return result.success
            ? { success: true, project }
            : result;
    }

    function getAll() {
        return getProjects();
    }

    function getById(id) {
        return getProjects().find(project => project.id === id) || null;
    }

    function open(id) {
        const project = getById(id);

        if (!project) {
            return {
                success: false,
                message: "Project not found"
            };
        }

        const result = PORT_STORAGE.save("active_project", project);

        if (!result.success) return result;

        return {
            success: true,
            project
        };
    }

    function rename(id, newName) {
        if (typeof newName !== "string" || !newName.trim()) {
            return {
                success: false,
                message: "New project name is required"
            };
        }

        const projects = getProjects();
        const project = projects.find(item => item.id === id);

        if (!project) {
            return {
                success: false,
                message: "Project not found"
            };
        }

        const cleanName = newName.trim();

        const duplicate = projects.some(item =>
            item.id !== id &&
            item.name.toLowerCase() === cleanName.toLowerCase()
        );

        if (duplicate) {
            return {
                success: false,
                message: "That project name is already in use"
            };
        }

        project.name = cleanName;
        project.updatedAt = new Date().toISOString();

        const result = saveProjects(projects);

        if (!result.success) return result;

        const active = PORT_STORAGE.load("active_project");

        if (active && active.id === id) {
            PORT_STORAGE.save("active_project", project);
        }

        return {
            success: true,
            project
        };
    }

    function remove(id) {
        const projects = getProjects();
        const updated = projects.filter(item => item.id !== id);

        if (updated.length === projects.length) {
            return {
                success: false,
                message: "Project not found"
            };
        }

        const result = saveProjects(updated);

        if (!result.success) return result;

        const active = PORT_STORAGE.load("active_project");

        if (active && active.id === id) {
            PORT_STORAGE.remove("active_project");
        }

        return {
            success: true,
            message: "Project deleted"
        };
    }

    window.PORT_PROJECTS = {
        create,
        getAll,
        getById,
        open,
        rename,
        remove
    };

    console.log("[PORT.CASA] Project Manager v2.0 loaded");

})();
