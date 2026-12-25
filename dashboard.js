
/* ==========================================================
   PORT.CASA — DASHBOARD CONTROLLER v3.0
   Compatible with current PORT.CASA index.html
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

            return [];
        },

        showMessage(message) {
            console.log("[PORT.CASA]", message);
        },

        renderProjects() {
            const projects = this.getProjects();

            const containers = [
                this.get("project-list"),
                this.get("dashboard-all-projects")
            ].filter(Boolean);

            containers.forEach(container => {
                container.innerHTML = "";

                if (!projects.length) {
                    container.innerHTML = `
                        <div class="empty-state">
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

                    const name = this.escapeHTML(project.name);
                    const description = this.escapeHTML(
                        project.description || "No description provided."
                    );

                    card.innerHTML = `
                        <h3>${name}</h3>
                        <p>${description}</p>

                        <div class="project-actions">
                            <button data-action="open-project"
                                data-id="${this.escapeHTML(project.id)}">
                                OPEN PROJECT
                            </button>

                            <button data-action="delete-project"
                                data-id="${this.escapeHTML(project.id)}">
                                DELETE
                            </button>
                        </div>
                    `;

                    container.appendChild(card);
                });
            });

            const total = this.get("total-projects");
            if (total) total.textContent = projects.length;
        },

        escapeHTML(value) {
            return String(value || "").replace(/[&<>"']/g, char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            })[char]);
        },

        openCreateModal() {
            const modal = this.get("project-modal");

            if (!modal) {
                this.createProjectPrompt();
                return;
            }

            modal.hidden = false;
            modal.classList.remove("hidden");

            const input = this.get("project-name");
            if (input) input.focus();
        },

        closeCreateModal() {
            const modal = this.get("project-modal");

            if (modal) {
                modal.hidden = true;
                modal.classList.add("hidden");
            }

            if (this.get("project-name")) {
                this.get("project-name").value = "";
            }

            if (this.get("project-description")) {
                this.get("project-description").value = "";
            }
        },

        createProjectPrompt() {
            const name = prompt("Enter project name:");
            if (!name || !name.trim()) return;

            this.createProject(name.trim(), "");
        },

        createProject(name, description) {
            if (!name) {
                alert("Enter a project name.");
                return;
            }

            if (!window.PORT_PROJECTS ||
                typeof window.PORT_PROJECTS.create !== "function") {
                alert("Project engine unavailable. Check projectManager.js.");
                return;
            }

            const result = window.PORT_PROJECTS.create(name, description);

            if (!result || !result.success) {
                alert(result?.message || "Project creation failed.");
                return;
            }

            this.closeCreateModal();
            this.renderProjects();

            this.showMessage("Project created.");

            if (result.project && window.PORT_WORKSPACE) {
                window.PORT_WORKSPACE.openProject(result.project);
            }
        },

        openProject(id) {
            if (!window.PORT_PROJECTS) {
                alert("Project engine unavailable.");
                return;
            }

            const result = window.PORT_PROJECTS.open(id);

            if (!result || !result.success) {
                alert("Unable to open project.");
                return;
            }

            if (window.PORT_WORKSPACE) {
                window.PORT_WORKSPACE.openProject(result.project);
            } else {
                alert("Workspace engine unavailable.");
            }
        },

        deleteProject(id) {
            const project = this.getProjects().find(item => item.id === id);

            if (!project) return;

            if (!confirm("Delete " + project.name + "?")) return;

            const result = window.PORT_PROJECTS.remove(id);

            if (!result || !result.success) {
                alert("Could not delete project.");
                return;
            }

            this.renderProjects();
        },

        showDashboardTab(tab) {
            const dashboard = this.get("dashboard-view");
            const projects = this.get("projects-view");
            const workspace = this.get("workspace-view");

            if (dashboard) dashboard.hidden = tab !== "overview";
            if (projects) projects.hidden = tab !== "projects";
            if (workspace) workspace.hidden = true;

            document.querySelectorAll("[data-dashboard-tab]").forEach(button => {
                button.classList.toggle(
                    "active",
                    button.dataset.dashboardTab === tab
                );
            });

            const title = this.get("page-title");
            if (title) {
                title.textContent = tab === "projects" ? "Projects" : "Dashboard";
            }
        },

        bindEvents() {

            document.addEventListener("click", event => {

                const button = event.target.closest("button");
                if (!button) return;

                const action = button.dataset.action;

                if (action === "add-project" ||
                    button.id === "create-project-btn" ||
                    button.id === "new-project-sidebar" ||
                    button.id === "projects-add-btn") {

                    this.openCreateModal();
                    return;
                }

                if (action === "open-project") {
                    this.openProject(button.dataset.id);
                    return;
                }

                if (action === "delete-project") {
                    this.deleteProject(button.dataset.id);
                    return;
                }

                if (button.id === "save-project") {
                    const name = this.get("project-name")?.value.trim();
                    const description =
                        this.get("project-description")?.value.trim() || "";

                    this.createProject(name, description);
                    return;
                }

                if (button.id === "close-project-modal" ||
                    button.id === "cancel-project") {

                    this.closeCreateModal();
                    return;
                }

                if (button.id === "back-to-dashboard") {
                    this.showDashboardTab("overview");
                    return;
                }

                if (button.dataset.dashboardTab) {
                    this.showDashboardTab(button.dataset.dashboardTab);
                }

            });
        },

        initialize() {
            if (this.initialized) return;

            this.initialized = true;

            this.bindEvents();
            this.renderProjects();

            console.log("PORT.CASA Dashboard v3.0 initialized.");
        }
    };

    window.PORT_DASHBOARD = Dashboard;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => Dashboard.initialize());
    } else {
        Dashboard.initialize();
    }

})();
