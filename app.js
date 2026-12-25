
/* =====================================================
   PORT.CASA — APPLICATION CONTROLLER v3.0
   GUI + ENGINE INTEGRATION
   Existing engines preserved
===================================================== */

(function () {
    "use strict";

    const PORT_APP = {
        version: "3.0",
        initialized: false,
        activeProject: null,
        activePage: "dashboard",

        engines: {},

        // =========================================
        // ENGINE DISCOVERY
        // =========================================

        discoverEngines() {
            this.engines = {
                storage: !!window.PORT_STORAGE,
                projects: !!window.PORT_PROJECTS,
                dashboard: !!window.PORT_DASHBOARD,
                workspace: !!window.PORT_WORKSPACE,
                designer: !!window.PORT_DESIGNER,
                assets: !!window.PORT_ASSETS,
                threeD: !!window.PORT_3D,
                assistant: !!window.PORT_ASSISTANT,
                backup: !!window.PORT_BACKUP,
                sync: !!window.PORT_SYNC
            };

            return this.engines;
        },

        // =========================================
        // UTILITIES
        // =========================================

        element(id) {
            return document.getElementById(id);
        },

        notify(message, type = "info") {
            let notification = this.element("port-notification");

            if (!notification) {
                notification = document.createElement("div");
                notification.id = "port-notification";

                Object.assign(notification.style, {
                    position: "fixed",
                    bottom: "20px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    zIndex: "99999",
                    padding: "13px 20px",
                    borderRadius: "10px",
                    background: "#10243a",
                    color: "#ffffff",
                    border: "1px solid #00c8ff",
                    fontSize: "14px",
                    maxWidth: "90%",
                    textAlign: "center"
                });

                document.body.appendChild(notification);
            }

            notification.textContent = message;
            notification.style.display = "block";

            notification.style.borderColor =
                type === "error" ? "#ff5555" : "#00c8ff";

            clearTimeout(this.notificationTimer);

            this.notificationTimer = setTimeout(() => {
                notification.style.display = "none";
            }, 3000);
        },

        // =========================================
        // NAVIGATION
        // =========================================

        navigate(page) {
            const pages = document.querySelectorAll("[id^='page-']");

            pages.forEach(section => {
                section.hidden = true;
            });

            const target = this.element("page-" + page);

            if (!target) {
                this.notify("Page not found: " + page, "error");
                return;
            }

            target.hidden = false;
            this.activePage = page;

            document.querySelectorAll("[data-page]").forEach(button => {
                button.classList.toggle(
                    "active",
                    button.dataset.page === page
                );
            });

            const heading = this.element("page-heading");

            if (heading) {
                const headings = {
                    dashboard: "Command Center",
                    projects: "Project Hub",
                    workspace: "Project Workspace",
                    notebook: "Notebook",
                    designer: "Design Studio",
                    lab: "3D Laboratory",
                    assistant: "Offline Assistant",
                    system: "System Core"
                };

                heading.textContent =
                    headings[page] || "PORT.CASA";
            }

            this.closeMobileMenu();
        },

        initializeNavigation() {
            document.querySelectorAll("[data-page]").forEach(button => {
                button.addEventListener("click", () => {
                    this.navigate(button.dataset.page);
                });
            });
        },

        // =========================================
        // MOBILE MENU
        // =========================================

        initializeMobileMenu() {
            const toggle = this.element("menu-toggle");
            const sidebar = this.element("sidebar");

            if (!toggle || !sidebar) return;

            toggle.addEventListener("click", () => {
                sidebar.classList.toggle("open");
            });

            document.addEventListener("click", event => {
                if (
                    window.innerWidth <= 900 &&
                    sidebar.classList.contains("open") &&
                    !sidebar.contains(event.target) &&
                    !toggle.contains(event.target)
                ) {
                    sidebar.classList.remove("open");
                }
            });
        },

        closeMobileMenu() {
            const sidebar = this.element("sidebar");

            if (sidebar) {
                sidebar.classList.remove("open");
            }
        },

        // =========================================
        // PROJECT MANAGER
        // =========================================

        getProjects() {
            if (!window.PORT_PROJECTS) return [];

            return window.PORT_PROJECTS.getAll();
        },

        createProject(name, description) {
            if (!window.PORT_PROJECTS) {
                this.notify("Project engine unavailable.", "error");
                return;
            }

            const result = window.PORT_PROJECTS.create(
                name,
                description
            );

            if (!result.success) {
                this.notify(result.message || "Could not create project.", "error");
                return;
            }

            this.closeModal();
            this.renderProjects();
            this.updateDashboard();

            this.notify("Project created successfully.");
        },

        openProject(id) {
            const result = window.PORT_PROJECTS.open(id);

            if (!result.success) {
                this.notify(result.message, "error");
                return;
            }

            this.activeProject = result.project;

            const title = this.element("workspace-title");

            if (title) {
                title.textContent = result.project.name;
            }

            this.renderWorkspaceOverview();
            this.navigate("workspace");

            this.notify("Workspace opened.");
        },

        deleteProject(id) {
            const project = window.PORT_PROJECTS.getById(id);

            if (!project) {
                this.notify("Project not found.", "error");
                return;
            }

            if (!window.confirm(
                'Delete "' + project.name + '" permanently?'
            )) return;

            const result = window.PORT_PROJECTS.remove(id);

            if (!result.success) {
                this.notify(result.message, "error");
                return;
            }

            if (this.activeProject && this.activeProject.id === id) {
                this.activeProject = null;
                this.navigate("projects");
            }

            this.renderProjects();
            this.updateDashboard();

            this.notify("Project deleted.");
        },

        // =========================================
        // PROJECT DISPLAY
        // =========================================

        makeProjectCard(project) {
            const card = document.createElement("article");
            card.className = "project-card";

            const name = document.createElement("h3");
            name.textContent = project.name;

            const description = document.createElement("p");
            description.textContent =
                project.description || "No description added.";

            const status = document.createElement("small");
            status.textContent = project.status || "ACTIVE";

            const open = document.createElement("button");
            open.type = "button";
            open.textContent = "Open Project";
            open.addEventListener("click", () => {
                this.openProject(project.id);
            });

            const remove = document.createElement("button");
            remove.type = "button";
            remove.textContent = "Delete";
            remove.className = "delete-project";
            remove.addEventListener("click", () => {
                this.deleteProject(project.id);
            });

            card.append(name, description, status, open, remove);

            return card;
        },

        renderProjects() {
            const projects = this.getProjects();

            const containers = [
                this.element("all-projects"),
                this.element("project-list")
            ];

            containers.forEach(container => {
                if (!container) return;

                container.replaceChildren();

                if (projects.length === 0) {
                    const empty = document.createElement("p");
                    empty.textContent = "No projects yet. Create your first project.";
                    container.appendChild(empty);
                    return;
                }

                projects.forEach(project => {
                    container.appendChild(
                        this.makeProjectCard(project)
                    );
                });
            });
        },

        // =========================================
        // DASHBOARD
        // =========================================

        updateDashboard() {
            const projects = this.getProjects();

            const total = this.element("total-projects");

            if (total) {
                total.textContent = projects.length;
            }

            const active = this.element("active-project");

            if (active) {
                active.textContent = this.activeProject
                    ? this.activeProject.name
                    : "None";
            }

            const moduleStatus = this.element("module-status");

            if (moduleStatus) {
                const available = Object.values(
                    this.discoverEngines()
                ).filter(Boolean).length;

                moduleStatus.textContent =
                    available + " / " +
                    Object.keys(this.engines).length +
                    " ENGINES AVAILABLE";
            }

            const systemStatus = this.element("system-status");

            if (systemStatus) {
                systemStatus.textContent =
                    navigator.onLine ? "ONLINE" : "OFFLINE";
            }
        },

        // =========================================
        // PROJECT MODAL
        // =========================================

        openModal() {
            const modal = this.element("project-modal");

            if (!modal) {
                this.notify("Project form unavailable.", "error");
                return;
            }

            modal.hidden = false;

            const input = this.element("project-name");

            if (input) input.focus();
        },

        closeModal() {
            const modal = this.element("project-modal");

            if (modal) modal.hidden = true;

            const form = this.element("project-name");

            if (form) form.value = "";

            const description = this.element("project-description");

            if (description) description.value = "";
        },

        initializeProjectModal() {
            document.querySelectorAll('[data-action="create"]').forEach(button => {
                button.addEventListener("click", () => {
                    this.openModal();
                });
            });

            const close = this.element("close-modal");
            const cancel = this.element("cancel-project");
            const save = this.element("save-project");

            if (close) {
                close.addEventListener("click", () => this.closeModal());
            }

            if (cancel) {
                cancel.addEventListener("click", () => this.closeModal());
            }

            if (save) {
                save.addEventListener("click", () => {
                    const name = this.element("project-name");
                    const description = this.element("project-description");

                    this.createProject(
                        name ? name.value : "",
                        description ? description.value : ""
                    );
                });
            }
        },

        // =========================================
        // WORKSPACE
        // =========================================

        renderWorkspaceOverview() {
            const container = this.element("workspace-tool-content");

            if (!container) return;

            container.replaceChildren();

            if (!this.activeProject) {
                container.textContent = "No project selected.";
                return;
            }

            const heading = document.createElement("h2");
            heading.textContent = this.activeProject.name;

            const description = document.createElement("p");
            description.textContent =
                this.activeProject.description || "Your project workspace.";

            const created = document.createElement("small");
            created.textContent =
                "Created: " +
                new Date(this.activeProject.createdAt).toLocaleDateString();

            container.append(heading, description, created);
        },

        initializeWorkspaceTabs() {
            document.querySelectorAll("[data-tool]").forEach(button => {
                button.addEventListener("click", () => {
                    const tool = button.dataset.tool;

                    document.querySelectorAll("[data-tool]").forEach(tab => {
                        tab.classList.toggle(
                            "active",
                            tab === button
                        );
                    });

                    if (tool === "overview") {
                        this.renderWorkspaceOverview();
                        return;
                    }

                    const pages = {
                        notebook: "notebook",
                        designer: "designer",
                        lab: "lab",
                        assistant: "assistant"
                    };

                    if (pages[tool]) {
                        this.navigate(pages[tool]);
                    }
                });
            });
        },

        // =========================================
        // GLOBAL NOTEBOOK
        // =========================================

        initializeNotebook() {
            const notes = this.element("global-notes");
            const save = this.element("save-global-notes");

            if (!notes || !save || !window.PORT_STORAGE) return;

            const stored = window.PORT_STORAGE.load("global_notes");

            notes.value = typeof stored === "string" ? stored : "";

            save.addEventListener("click", () => {
                const result = window.PORT_STORAGE.save(
                    "global_notes",
                    notes.value
                );

                if (result && result.success) {
                    this.notify("Notes saved.");
                } else {
                    this.notify("Could not save notes.", "error");
                }
            });
        },

        // =========================================
        // ASSISTANT INPUT
        // =========================================

        initializeAssistant() {
            const input = this.element("assistant-input");
            const send = this.element("assistant-send");
            const messages = this.element("assistant-messages");

            if (!input || !send || !messages) return;

            const submit = () => {
                const message = input.value.trim();

                if (!message) return;

                const bubble = document.createElement("p");
                bubble.textContent = "You: " + message;
                messages.appendChild(bubble);

                input.value = "";

                if (
                    window.PORT_ASSISTANT &&
                    typeof window.PORT_ASSISTANT.send === "function"
                ) {
                    try {
                        window.PORT_ASSISTANT.send(message);
                    } catch (error) {
                        console.error(error);
                        this.notify("Assistant engine error.", "error");
                    }
                } else {
                    const reply = document.createElement("p");
                    reply.textContent =
                        "Assistant engine is not connected yet.";
                    messages.appendChild(reply);
                }
            };

            send.addEventListener("click", submit);

            input.addEventListener("keydown", event => {
                if (event.key === "Enter") submit();
            });
        },

        // =========================================
        // NETWORK MONITOR
        // =========================================

        initializeNetworkMonitor() {
            window.addEventListener("online", () => {
                this.updateDashboard();
                this.notify("Connection restored.");
            });

            window.addEventListener("offline", () => {
                this.updateDashboard();
                this.notify("Offline mode active.");
            });
        },

        // =========================================
        // SYSTEM BOOT
        // =========================================

        start() {
            if (this.initialized) return;

            this.discoverEngines();

            this.initializeNavigation();
            this.initializeMobileMenu();
            this.initializeProjectModal();
            this.initializeWorkspaceTabs();
            this.initializeNotebook();
            this.initializeAssistant();
            this.initializeNetworkMonitor();

            this.renderProjects();
            this.updateDashboard();

            this.navigate("dashboard");

            this.initialized = true;

            console.log(
                "[PORT.CASA] Application Controller v3.0 ONLINE."
            );

            console.log("[PORT.CASA] Engines:", this.engines);
        }
    };

    // =========================================
    // GLOBAL ACCESS
    // =========================================

    window.PORT_APP = PORT_APP;

    // =========================================
    // BOOT
    // =========================================

    function boot() {
        if (!window.PORT_CASA) {
            console.error(
                "[PORT.CASA] Foundation engine unavailable."
            );
            return;
        }

        PORT_APP.start();

        // Sync intentionally remains disabled until
        // the user is ready to configure it.
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot, {
            once: true
        });
    } else {
        boot();
    }

})();
