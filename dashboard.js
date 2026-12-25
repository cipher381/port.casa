
/* ==========================================================
   PORT.CASA — DASHBOARD CONTROLLER v2.0
   Add Project | Open Project | Delete Project
   Compatible with PORT_STORAGE and PORT_PROJECTS
========================================================== */

(function () {
    "use strict";

    if (window.PORT_DASHBOARD) return;

    const Dashboard = {
        initialized: false,

        get(id) {
            return document.getElementById(id);
        },

        getProjects() {
            if (window.PORT_PROJECTS &&
                typeof window.PORT_PROJECTS.getAll === "function") {
                return window.PORT_PROJECTS.getAll() || [];
            }

            if (window.PORT_STORAGE) {
                return window.PORT_STORAGE.load("projects") || [];
            }

            return [];
        },

        showMessage(message, type = "info") {
            const element = this.get("dashboard-message");

            if (!element) return;

            element.textContent = message;
            element.className = "dashboard-message " + type;
            element.classList.remove("hidden");
        },

        hideMessage() {
            const element = this.get("dashboard-message");

            if (element) {
                element.classList.add("hidden");
            }
        },

        renderProjects() {
            const projects = this.getProjects();

            const containers = [
                this.get("project-list"),
                this.get("dashboard-projects"),
                this.get("dashboard-all-projects")
            ].filter(Boolean);

            const uniqueContainers = [...new Set(containers)];

            uniqueContainers.forEach(container => {
                container.innerHTML = "";

                if (projects.length === 0) {
                    container.innerHTML = `
                        <div class="empty-state">
                            <div class="empty-state-icon">◇</div>
                            <h3>No Projects Yet</h3>
                            <p>Create your first project to begin.</p>
                            <button class="primary-btn" data-action="add-project">
                                + ADD PROJECT
                            </button>
                        </div>
                    `;
                    return;
                }

                projects.forEach(project => {
                    const card = document.createElement("article");
                    card.className = "project-card";

                    const name = this.escapeHTML(project.name || "Untitled Project");
                    const description = this.escapeHTML(
                        project.description || "No description provided."
                    );

                    card.innerHTML = `
                        <div class="project-card-top">
                            <span class="project-status">● ACTIVE</span>
                            <span class="project-symbol">◇</span>
                        </div>

                        <h3>${name}</h3>

                        <p class="project-description">
                            ${description}
                        </p>

                        <div class="project-card-meta">
                            <span>PORT.CASA PROJECT</span>
                        </div>

                        <div class="project-actions">
                            <button
                                class="project-open"
                                data-action="open-project"
                                data-id="${this.escapeHTML(project.id)}">
                                OPEN PROJECT
                            </button>

                            <button
                                class="project-delete"
                                data-action="delete-project"
                                data-id="${this.escapeHTML(project.id)}">
                                DELETE
                            </button>
                        </div>
                    `;

                    container.appendChild(card);
                });
            });

            const total = this.get("total-projects");

            if (total) {
                total.textContent = projects.length;
            }
        },

        escapeHTML(value) {
            return String(value).replace(/[&<>"']/g, character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            })[character]);
        },

        openCreateModal() {
            const modal = this.get("project-modal");

            if (modal) {
                modal.classList.remove("hidden");
                modal.removeAttribute("hidden");

                const nameInput = this.get("new-project-name");
                if (nameInput) nameInput.focus();
                return;
            }

            this.createProjectPrompt();
        },

        closeCreateModal() {
            const modal = this.get("project-modal");

            if (modal) {
                modal.classList.add("hidden");
            }

            const form = this.get("create-project-form");

            if (form) form.reset();
        },

        createProjectPrompt() {
            const name = prompt("Enter your project name:");

            if (name === null || !name.trim()) return;

            const description = prompt("Enter a project description:") || "";

            this.createProject(name.trim(), description.trim());
        },

        createProject(name, description) {
            if (!name) {
                this.showMessage("Please enter a project name.", "error");
                return;
            }

            if (!window.PORT_PROJECTS ||
                typeof window.PORT_PROJECTS.create !== "function") {
                this.showMessage("Project engine is not available.", "error");
                return;
            }

            const result = window.PORT_PROJECTS.create(name, description);

            if (!result || result.success !== true) {
                this.showMessage(
                    result?.message || "Could not create project.",
                    "error"
                );
                return;
            }

            this.closeCreateModal();
            this.renderProjects();
            this.showMessage("Project created successfully.", "success");

            if (result.project && window.PORT_WORKSPACE) {
                window.PORT_WORKSPACE.openProject(result.project);
            }
        },

        openProject(id) {
            if (!window.PORT_PROJECTS) {
                this.showMessage("Project engine unavailable.", "error");
                return;
            }

            const result = window.PORT_PROJECTS.open(id);

            if (!result || !result.success) {
                this.showMessage("Unable to open this project.", "error");
                return;
            }

            if (window.PORT_WORKSPACE) {
                window.PORT_WORKSPACE.openProject(result.project);
            } else {
                this.showMessage("Workspace engine unavailable.", "error");
            }
        },

        deleteProject(id) {
            const project = this.getProjects().find(item => item.id === id);

            if (!project) {
                this.showMessage("Project could not be found.", "error");
                return;
            }

            const confirmed = confirm(
                `Delete "${project.name}"?\n\nThis cannot be undone.`
            );

            if (!confirmed) return;

            if (!window.PORT_PROJECTS ||
                typeof window.PORT_PROJECTS.remove !== "function") {
                this.showMessage("Project engine unavailable.", "error");
                return;
            }

            const result = window.PORT_PROJECTS.remove(id);

            if (!result || result.success !== true) {
                this.showMessage("Project could not be deleted.", "error");
                return;
            }

            this.renderProjects();
            this.showMessage("Project deleted.", "success");
        },

        showDashboardTab(tabName) {
            const overview = this.get("dashboard-overview");
            const projects = this.get("dashboard-projects-view");

            if (overview) {
                overview.classList.toggle("hidden", tabName !== "overview");
            }

            if (projects) {
                projects.classList.toggle("hidden", tabName !== "projects");
            }

            document.querySelectorAll("[data-dashboard-tab]").forEach(button => {
                button.classList.toggle(
                    "active",
                    button.dataset.dashboardTab === tabName
                );
            });
        },

        bindEvents() {
            document.addEventListener("click", event => {
                const actionButton = event.target.closest("[data-action]");

                if (actionButton) {
                    const action = actionButton.dataset.action;
                    const id = actionButton.dataset.id;

                    if (action === "add-project") {
                        this.openCreateModal();
                    }

                    if (action === "open-project" && id) {
                        this.openProject(id);
                    }

                    if (action === "delete-project" && id) {
                        this.deleteProject(id);
                    }

                    return;
                }

                if (event.target.closest("#create-project-btn") ||
                    event.target.closest("#new-project-sidebar")) {
                    this.openCreateModal();
                    return;
                }

                if (event.target.closest("#close-project-modal") ||
                    event.target.closest("#cancel-project-create")) {
                    this.closeCreateModal();
                    return;
                }

                const tabButton = event.target.closest("[data-dashboard-tab]");

                if (tabButton) {
                    this.showDashboardTab(tabButton.dataset.dashboardTab);
                }
            });

            const form = this.get("create-project-form");

            if (form) {
                form.addEventListener("submit", event => {
                    event.preventDefault();

                    const name = this.get("new-project-name")?.value.trim();
                    const description =
                        this.get("new-project-description")?.value.trim() || "";

                    this.createProject(name, description);
                });
            }

            const modal = this.get("project-modal");

            if (modal) {
                modal.addEventListener("click", event => {
                    if (event.target === modal) {
                        this.closeCreateModal();
                    }
                });
            }
        },

        initialize() {
            if (this.initialized) return;

            this.initialized = true;

            this.bindEvents();
            this.renderProjects();

            console.log("PORT.CASA Dashboard initialized.");
        }
    };

    window.PORT_DASHBOARD = Dashboard;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
            Dashboard.initialize();
        });
    } else {
        Dashboard.initialize();
    }

})();
