"use strict";

/**
 * Bilal Productivity Hub - Version 1.2
 * Handles navigation, Task Management, Study Planner UI, analytics display,
 * and persistence (with Version 1.1 -> 1.2 migration on load).
 */

function loadDependency(globalName, modulePath) {
  if (typeof module !== "undefined" && module.exports) return require(modulePath);
  return window[globalName];
}

const StudyAnalytics = loadDependency("BilalStudyAnalytics", "./study-analytics");
const StudyPlanner = loadDependency("BilalStudyPlanner", "./study-planner");

const VALID_PRIORITIES = ["High", "Medium", "Low"];
const VALID_CATEGORIES = ["MSc AI", "Research", "Portfolio", "General"];

const initialState = {
  schemaVersion: 2,
  tasks: [
    {
      id: 1,
      title: "Review MSc AI Lecture 1 Notes",
      description: "Summarize key supervised learning concepts and notation.",
      priority: "High",
      deadline: "2026-12-16",
      category: "MSc AI",
      completed: true,
    },
    {
      id: 2,
      title: "Outline BAIRA Research Proposal",
      description: "Draft problem statement and agent workflow architecture.",
      priority: "High",
      deadline: "2026-12-20",
      category: "Research",
      completed: false,
    },
    {
      id: 3,
      title: "Plan Green Digital Ethiopia Roadmap",
      description: "Identify initial sustainability metrics and partners.",
      priority: "Medium",
      deadline: "2026-12-24",
      category: "General",
      completed: false,
    },
  ],
  // New profiles start with an empty Study Planner. Real Version 1.1 records are migrated on load.
  studySessions: [],
  projects: [
    {
      id: "uwe-msc-ai",
      name: "UWE Bristol MSc Artificial Intelligence",
      category: "Academic",
      status: "In Progress",
      progress: 25,
    },
    {
      id: "baira",
      name: "BAIRA — Bilal AI Research Assistant",
      category: "Independent Research",
      status: "In Progress",
      progress: 15,
    },
    {
      id: "green-digital-ethiopia",
      name: "Green Digital Ethiopia",
      category: "Impact Initiative",
      status: "Planning",
      progress: 10,
    },
    {
      id: "portfolio",
      name: "Professional Portfolio",
      category: "Career",
      status: "In Progress",
      progress: 30,
    },
  ],
};

const VIEW_TITLES = {
  dashboard: "Dashboard",
  tasks: "Task Management",
  study: "Study Planner",
  projects: "Project Tracker",
};

/* ---------- Pure Validation & Task Logic ---------- */

function isValidDateString(value) {
  if (!value) return true;
  return StudyAnalytics.isValidDateString(value);
}

function validateTaskInput(input) {
  const errors = [];
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const description =
    typeof input.description === "string" ? input.description.trim() : "";
  const priority = input.priority || "Medium";
  const category = input.category || "General";
  const deadline = typeof input.deadline === "string" ? input.deadline.trim() : "";

  if (!title) {
    errors.push("Task title is required.");
  } else if (title.length < 2) {
    errors.push("Task title must be at least 2 characters.");
  } else if (title.length > 120) {
    errors.push("Task title must be 120 characters or fewer.");
  }

  if (description.length > 500) {
    errors.push("Description must be 500 characters or fewer.");
  }

  if (!VALID_PRIORITIES.includes(priority)) {
    errors.push("Priority must be High, Medium, or Low.");
  }

  if (!VALID_CATEGORIES.includes(category)) {
    errors.push("Selected category is not valid.");
  }

  if (!isValidDateString(deadline)) {
    errors.push("Deadline must be a valid date (YYYY-MM-DD).");
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: { title, description, priority, category, deadline },
  };
}

function generateNextTaskId(tasks) {
  if (!tasks.length) return 1;
  return Math.max(...tasks.map((task) => Number(task.id) || 0)) + 1;
}

function createTask(state, rawInput) {
  const validation = validateTaskInput(rawInput);
  if (!validation.valid) {
    return { ok: false, errors: validation.errors, state };
  }

  const newTask = {
    id: generateNextTaskId(state.tasks),
    ...validation.sanitized,
    completed: false,
  };

  return {
    ok: true,
    errors: [],
    task: newTask,
    state: { ...state, tasks: [newTask, ...state.tasks] },
  };
}

function updateTask(state, taskId, rawInput) {
  const targetIndex = state.tasks.findIndex((task) => task.id === taskId);
  if (targetIndex === -1) {
    return { ok: false, errors: ["Task not found."], state };
  }

  const validation = validateTaskInput(rawInput);
  if (!validation.valid) {
    return { ok: false, errors: validation.errors, state };
  }

  const updatedTasks = state.tasks.map((task) =>
    task.id === taskId ? { ...task, ...validation.sanitized } : task
  );

  return { ok: true, errors: [], state: { ...state, tasks: updatedTasks } };
}

function deleteTask(state, taskId) {
  const exists = state.tasks.some((task) => task.id === taskId);
  if (!exists) {
    return { ok: false, errors: ["Task not found."], state };
  }

  return {
    ok: true,
    errors: [],
    state: { ...state, tasks: state.tasks.filter((task) => task.id !== taskId) },
  };
}

function toggleTaskStatus(state, taskId) {
  const exists = state.tasks.some((task) => task.id === taskId);
  if (!exists) {
    return { ok: false, errors: ["Task not found."], state };
  }

  return {
    ok: true,
    errors: [],
    state: {
      ...state,
      tasks: state.tasks.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      ),
    },
  };
}

function filterTasks(tasks, filters) {
  const query = (filters.search || "").trim().toLowerCase();

  return tasks.filter((task) => {
    if (filters.status === "active" && task.completed) return false;
    if (filters.status === "completed" && !task.completed) return false;
    if (filters.priority && filters.priority !== "all" && task.priority !== filters.priority) {
      return false;
    }
    if (filters.category && filters.category !== "all" && task.category !== filters.category) {
      return false;
    }
    if (query) {
      const titleMatch = task.title.toLowerCase().includes(query);
      const descMatch = (task.description || "").toLowerCase().includes(query);
      if (!titleMatch && !descMatch) return false;
    }
    return true;
  });
}

/** Study hours come only from COMPLETED sessions; planned sessions never count. */
function computeDashboardStats(state) {
  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter((task) => task.completed).length;
  const activeProjects = state.projects.length;
  const totalStudyHours = StudyAnalytics.minutesToHours(
    StudyAnalytics.totalCompletedMinutes(state.studySessions)
  );
  return { totalTasks, completedTasks, activeProjects, totalStudyHours };
}

/* ---------- DOM Rendering & Event Wiring ---------- */

let appState = null;
let editingTaskId = null;
let editingSessionId = null;
let completingSessionId = null;

function formatTodayDate() {
  const now = new Date();
  return now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function showBanner(elementId, message) {
  const el = document.getElementById(elementId);
  if (!el) return;
  if (!message) {
    el.textContent = "";
    el.hidden = true;
    return;
  }
  el.textContent = message;
  el.hidden = false;
}

function renderDashboardStats(state) {
  const stats = computeDashboardStats(state);
  document.getElementById("stat-total-tasks").textContent = String(stats.totalTasks);
  document.getElementById("stat-completed-tasks").textContent = String(stats.completedTasks);
  document.getElementById("stat-active-projects").textContent = String(stats.activeProjects);
  document.getElementById("stat-study-hours").textContent = `${stats.totalStudyHours}h`;
}

function createProjectCard(project) {
  const card = document.createElement("article");
  card.className = "project-card";

  const title = document.createElement("h4");
  title.textContent = project.name;

  const meta = document.createElement("p");
  meta.className = "project-meta";
  meta.textContent = `${project.category} · ${project.status} (${project.progress}%)`;

  const track = document.createElement("div");
  track.className = "progress-track";
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-valuenow", String(project.progress));
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", "100");
  track.setAttribute("aria-label", `${project.name} progress`);

  const fill = document.createElement("div");
  fill.className = "progress-fill";
  fill.style.width = `${project.progress}%`;

  track.appendChild(fill);
  card.appendChild(title);
  card.appendChild(meta);
  card.appendChild(track);

  return card;
}

function renderProjects(state, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.replaceChildren();
  state.projects.forEach((project) => {
    container.appendChild(createProjectCard(project));
  });
}

/* ----- Tasks ----- */

function getCurrentFilters() {
  return {
    search: document.getElementById("filter-search").value,
    status: document.getElementById("filter-status").value,
    priority: document.getElementById("filter-priority").value,
    category: document.getElementById("filter-category").value,
  };
}

function createTaskElement(task) {
  const item = document.createElement("article");
  item.className = task.completed ? "task-item completed" : "task-item";

  const main = document.createElement("div");
  main.className = "task-main";

  const title = document.createElement("h4");
  title.className = "task-title";
  title.textContent = task.title;
  main.appendChild(title);

  if (task.description) {
    const desc = document.createElement("p");
    desc.className = "task-description";
    desc.textContent = task.description;
    main.appendChild(desc);
  }

  const badges = document.createElement("div");
  badges.className = "task-badges";

  const priorityBadge = document.createElement("span");
  priorityBadge.className = `badge badge-${task.priority.toLowerCase()}`;
  priorityBadge.textContent = `${task.priority} Priority`;
  badges.appendChild(priorityBadge);

  const categoryBadge = document.createElement("span");
  categoryBadge.className = "badge badge-category";
  categoryBadge.textContent = task.category;
  badges.appendChild(categoryBadge);

  if (task.completed) {
    const statusBadge = document.createElement("span");
    statusBadge.className = "badge badge-status-done";
    statusBadge.textContent = "Completed";
    badges.appendChild(statusBadge);
  }

  if (task.deadline) {
    const deadlineEl = document.createElement("span");
    deadlineEl.className = "task-deadline";
    deadlineEl.textContent = `Due: ${task.deadline}`;
    badges.appendChild(deadlineEl);
  }

  main.appendChild(badges);

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "btn btn-secondary btn-sm";
  toggleBtn.textContent = task.completed ? "Reopen" : "Complete";
  toggleBtn.addEventListener("click", () => handleToggleTask(task.id));

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn btn-secondary btn-sm";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => startEditingTask(task));

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn btn-danger btn-sm";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => handleDeleteTask(task.id));

  actions.appendChild(toggleBtn);
  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  item.appendChild(main);
  item.appendChild(actions);

  return item;
}

function renderTaskList() {
  const container = document.getElementById("task-list");
  const summary = document.getElementById("task-results-summary");
  if (!container || !summary) return;

  const filters = getCurrentFilters();
  const filtered = filterTasks(appState.tasks, filters);

  summary.textContent = `Showing ${filtered.length} of ${appState.tasks.length} tasks`;
  container.replaceChildren();

  if (filtered.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent =
      appState.tasks.length === 0
        ? "No tasks yet. Add your first task above!"
        : "No tasks match your current search or filters.";
    container.appendChild(empty);
    return;
  }

  filtered.forEach((task) => {
    container.appendChild(createTaskElement(task));
  });
}

function persistAndRender() {
  const saveResult = window.BilalStorage.saveState(appState);
  showBanner("storage-error-banner", saveResult.ok ? "" : saveResult.error);
  renderDashboardStats(appState);
  renderTaskList();
  renderStudyAnalytics();
  renderStudyList();
}

function resetTaskForm() {
  editingTaskId = null;
  document.getElementById("task-form").reset();
  document.getElementById("task-priority").value = "Medium";
  document.getElementById("task-category").value = "MSc AI";
  document.getElementById("task-form-heading").textContent = "Add New Task";
  document.getElementById("task-submit-btn").textContent = "Add Task";
  document.getElementById("task-cancel-btn").hidden = true;
  showBanner("task-form-error", "");
}

function startEditingTask(task) {
  editingTaskId = task.id;
  document.getElementById("task-title").value = task.title;
  document.getElementById("task-description").value = task.description || "";
  document.getElementById("task-priority").value = task.priority;
  document.getElementById("task-category").value = task.category;
  document.getElementById("task-deadline").value = task.deadline || "";
  document.getElementById("task-form-heading").textContent = "Edit Task";
  document.getElementById("task-submit-btn").textContent = "Save Changes";
  document.getElementById("task-cancel-btn").hidden = false;
  showBanner("task-form-error", "");
  document.getElementById("task-title").focus();
}

function handleTaskFormSubmit(event) {
  event.preventDefault();

  const rawInput = {
    title: document.getElementById("task-title").value,
    description: document.getElementById("task-description").value,
    priority: document.getElementById("task-priority").value,
    category: document.getElementById("task-category").value,
    deadline: document.getElementById("task-deadline").value,
  };

  const result =
    editingTaskId !== null
      ? updateTask(appState, editingTaskId, rawInput)
      : createTask(appState, rawInput);

  if (!result.ok) {
    showBanner("task-form-error", result.errors.join(" "));
    return;
  }

  appState = result.state;
  resetTaskForm();
  persistAndRender();
}

function handleToggleTask(taskId) {
  const result = toggleTaskStatus(appState, taskId);
  if (result.ok) {
    appState = result.state;
    persistAndRender();
  }
}

function handleDeleteTask(taskId) {
  const result = deleteTask(appState, taskId);
  if (result.ok) {
    if (editingTaskId === taskId) {
      resetTaskForm();
    }
    appState = result.state;
    persistAndRender();
  }
}

function setupTaskModule() {
  document.getElementById("task-form").addEventListener("submit", handleTaskFormSubmit);
  document.getElementById("task-cancel-btn").addEventListener("click", resetTaskForm);

  ["filter-search", "filter-status", "filter-priority", "filter-category"].forEach(
    (id) => {
      document.getElementById(id).addEventListener("input", renderTaskList);
      document.getElementById(id).addEventListener("change", renderTaskList);
    }
  );

  document.getElementById("clear-filters-btn").addEventListener("click", () => {
    document.getElementById("filter-search").value = "";
    document.getElementById("filter-status").value = "all";
    document.getElementById("filter-priority").value = "all";
    document.getElementById("filter-category").value = "all";
    renderTaskList();
  });
}

/* ----- Study Planner ----- */

function getStudyFilters() {
  return {
    search: document.getElementById("study-filter-search").value,
    category: document.getElementById("study-filter-category").value,
    status: document.getElementById("study-filter-status").value,
    dateFrom: document.getElementById("study-filter-from").value,
    dateTo: document.getElementById("study-filter-to").value,
  };
}

function renderStudyAnalytics() {
  const sessions = appState.studySessions;
  const anchorInput = document.getElementById("weekly-anchor");
  const anchor = StudyAnalytics.isValidDateString(anchorInput.value)
    ? anchorInput.value
    : todayISO();
  const range = StudyAnalytics.getWeekRange(anchor);

  const completed = StudyAnalytics.totalCompletedMinutes(sessions);
  const planned = StudyAnalytics.totalPlannedMinutes(sessions);
  const weekMinutes = StudyAnalytics.weeklyCompletedMinutes(sessions, anchor);
  const progress = StudyAnalytics.weeklyProgress(weekMinutes);

  document.getElementById("study-total-completed").textContent = StudyAnalytics.formatMinutes(completed);
  document.getElementById("study-total-planned").textContent = StudyAnalytics.formatMinutes(planned);
  document.getElementById("study-week-completed").textContent = StudyAnalytics.formatMinutes(weekMinutes);
  document.getElementById("weekly-range-label").textContent = `Week: Monday ${range.start} to Sunday ${range.end}`;

  const statusText = {
    "below-minimum": "Below the weekly minimum",
    "within-target": "Within the weekly target",
    "above-upper": "Above the weekly upper target",
  }[progress.status];
  document.getElementById("weekly-progress-text").textContent =
    `${StudyAnalytics.formatMinutes(weekMinutes)} completed. Minimum ${StudyAnalytics.formatMinutes(progress.minTarget)}, upper ${StudyAnalytics.formatMinutes(progress.upperTarget)}. ${statusText}.`;

  const track = document.getElementById("weekly-progress-track");
  track.setAttribute("aria-valuenow", String(progress.percentOfUpper));
  const fill = document.getElementById("weekly-progress-fill");
  fill.style.width = `${progress.percentOfUpper}%`;
  fill.className = `progress-fill progress-${progress.status}`;

  const breakdown = document.getElementById("category-breakdown");
  breakdown.replaceChildren();
  StudyAnalytics.categoryBreakdown(sessions).forEach((row) => {
    const wrap = document.createElement("div");
    wrap.className = "breakdown-row";

    const label = document.createElement("p");
    label.className = "breakdown-label";
    label.textContent = `${row.category}: ${StudyAnalytics.formatMinutes(row.minutes)} (${row.percent}%)`;

    const bar = document.createElement("div");
    bar.className = "progress-track";
    const barFill = document.createElement("div");
    barFill.className = "progress-fill";
    barFill.style.width = `${row.percent}%`;
    bar.appendChild(barFill);

    wrap.appendChild(label);
    wrap.appendChild(bar);
    breakdown.appendChild(wrap);
  });
}

function createInlineCompleteForm(session) {
  const wrap = document.createElement("div");
  wrap.className = "inline-complete";

  const label = document.createElement("label");
  label.setAttribute("for", `complete-minutes-${session.id}`);
  label.textContent = "Actual study minutes";

  const input = document.createElement("input");
  input.type = "number";
  input.id = `complete-minutes-${session.id}`;
  input.min = String(StudyPlanner.MIN_SESSION_MINUTES);
  input.max = String(StudyPlanner.MAX_SESSION_MINUTES);
  input.step = "1";
  input.required = true;
  input.placeholder = "Enter actual minutes";
  input.value = "";

  const save = document.createElement("button");
  save.type = "button";
  save.className = "btn btn-primary btn-sm";
  save.textContent = "Save";
  save.addEventListener("click", () => handleCompleteSession(session.id, input.value));

  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "btn btn-secondary btn-sm";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => {
    completingSessionId = null;
    showBanner("study-list-error", "");
    renderStudyList();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleCompleteSession(session.id, input.value);
    }
  });

  wrap.appendChild(label);
  wrap.appendChild(input);
  wrap.appendChild(save);
  wrap.appendChild(cancel);
  return wrap;
}

function createSessionElement(session) {
  const item = document.createElement("article");
  item.className = "task-item session-item";

  const main = document.createElement("div");
  main.className = "task-main";

  const title = document.createElement("h4");
  title.className = "task-title";
  title.textContent = session.topic;
  main.appendChild(title);

  const details = [];
  details.push(session.date ? `Date: ${session.date}` : "No date (historical record)");
  details.push(`Planned: ${StudyAnalytics.formatMinutes(session.plannedDurationMinutes)}`);
  if (session.status === "completed") {
    details.push(`Actual: ${StudyAnalytics.formatMinutes(session.actualDurationMinutes)}`);
  }
  const meta = document.createElement("p");
  meta.className = "task-description";
  meta.textContent = details.join(" | ");
  main.appendChild(meta);

  if (session.notes) {
    const notes = document.createElement("p");
    notes.className = "task-description";
    notes.textContent = session.notes;
    main.appendChild(notes);
  }

  const badges = document.createElement("div");
  badges.className = "task-badges";

  const categoryBadge = document.createElement("span");
  categoryBadge.className = "badge badge-category";
  categoryBadge.textContent = session.category || "Unclassified (historical)";
  badges.appendChild(categoryBadge);

  const statusBadge = document.createElement("span");
  statusBadge.className =
    session.status === "completed" ? "badge badge-status-done" : "badge badge-planned";
  statusBadge.textContent = session.status === "completed" ? "Completed" : "Planned";
  badges.appendChild(statusBadge);

  if (session.legacyMetadata) {
    const historical = document.createElement("span");
    historical.className = "badge badge-historical";
    historical.textContent = "Historical";
    badges.appendChild(historical);
  }
  main.appendChild(badges);

  if (completingSessionId === session.id) {
    main.appendChild(createInlineCompleteForm(session));
  }

  const actions = document.createElement("div");
  actions.className = "task-actions";

  if (session.status === "planned") {
    const completeBtn = document.createElement("button");
    completeBtn.type = "button";
    completeBtn.className = "btn btn-secondary btn-sm";
    completeBtn.textContent = "Complete";
    completeBtn.addEventListener("click", () => {
      completingSessionId = session.id;
      showBanner("study-list-error", "");
      renderStudyList();
    });
    actions.appendChild(completeBtn);
  }

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn btn-secondary btn-sm";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => startEditingSession(session));

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn btn-danger btn-sm";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => handleDeleteSession(session));

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  item.appendChild(main);
  item.appendChild(actions);
  return item;
}

function renderStudyList() {
  const container = document.getElementById("study-list");
  const summary = document.getElementById("study-results-summary");
  if (!container || !summary) return;

  const filtered = StudyPlanner.sortSessions(
    StudyPlanner.filterSessions(appState.studySessions, getStudyFilters())
  );

  summary.textContent = `Showing ${filtered.length} of ${appState.studySessions.length} sessions`;
  container.replaceChildren();

  if (filtered.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent =
      appState.studySessions.length === 0
        ? "No study sessions yet. Plan your first session above."
        : "No sessions match your current search or filters.";
    container.appendChild(empty);
    return;
  }

  filtered.forEach((session) => container.appendChild(createSessionElement(session)));

  if (completingSessionId !== null) {
    const input = document.getElementById(`complete-minutes-${completingSessionId}`);
    if (input) input.focus();
  }
}

function resetStudyForm() {
  editingSessionId = null;
  document.getElementById("study-form").reset();
  document.getElementById("study-category").value = "MSc AI";
  document.getElementById("study-date").value = todayISO();
  document.getElementById("study-actual-field").hidden = true;
  document.getElementById("study-category").required = true;
  document.getElementById("study-date").required = true;
  document.getElementById("study-planned-minutes").required = true;
  document.getElementById("study-form-heading").textContent = "Plan a Study Session";
  document.getElementById("study-submit-btn").textContent = "Plan Session";
  document.getElementById("study-cancel-btn").hidden = true;
  showBanner("study-form-error", "");
}

function startEditingSession(session) {
  editingSessionId = session.id;
  completingSessionId = null;
  document.getElementById("study-topic").value = session.topic;
  document.getElementById("study-category").value = session.category || "";
  document.getElementById("study-date").value = session.date || "";
  const isHistorical = !!session.legacyMetadata;
  document.getElementById("study-category").required = !isHistorical;
  document.getElementById("study-date").required = !isHistorical;
  document.getElementById("study-planned-minutes").required = !isHistorical;
  document.getElementById("study-planned-minutes").value = session.plannedDurationMinutes == null ? "" : String(session.plannedDurationMinutes);
  document.getElementById("study-notes").value = session.notes || "";
  const actualField = document.getElementById("study-actual-field");
  actualField.hidden = session.status !== "completed";
  document.getElementById("study-actual-minutes").value =
    session.status === "completed" ? String(session.actualDurationMinutes) : "";
  document.getElementById("study-form-heading").textContent = "Edit Study Session";
  document.getElementById("study-submit-btn").textContent = "Save Changes";
  document.getElementById("study-cancel-btn").hidden = false;
  showBanner("study-form-error", "");
  showBanner("study-list-error", "");
  renderStudyList();
  document.getElementById("study-topic").focus();
}

function handleStudyFormSubmit(event) {
  event.preventDefault();

  const rawInput = {
    topic: document.getElementById("study-topic").value,
    category: document.getElementById("study-category").value,
    date: document.getElementById("study-date").value,
    plannedDurationMinutes: document.getElementById("study-planned-minutes").value,
    notes: document.getElementById("study-notes").value,
  };

  let result;
  if (editingSessionId !== null) {
    const existing = appState.studySessions.find((s) => s.id === editingSessionId);
    if (existing && existing.status === "completed") {
      rawInput.actualDurationMinutes = document.getElementById("study-actual-minutes").value;
    }
    result = StudyPlanner.updateSession(appState, editingSessionId, rawInput);
  } else {
    result = StudyPlanner.createSession(appState, rawInput);
  }

  if (!result.ok) {
    showBanner("study-form-error", result.errors.join(" "));
    return;
  }

  appState = result.state;
  resetStudyForm();
  persistAndRender();
}

function handleCompleteSession(sessionId, value) {
  const result = StudyPlanner.completeSession(appState, sessionId, value);
  if (!result.ok) {
    showBanner("study-list-error", result.errors.join(" "));
    return;
  }
  completingSessionId = null;
  showBanner("study-list-error", "");
  appState = result.state;
  persistAndRender();
}

function handleDeleteSession(session) {
  const confirmed = window.confirm(`Delete the study session "${session.topic}"? This cannot be undone.`);
  if (!confirmed) return;

  const result = StudyPlanner.deleteSession(appState, session.id);
  if (!result.ok) {
    showBanner("study-list-error", result.errors.join(" "));
    return;
  }
  if (editingSessionId === session.id) resetStudyForm();
  if (completingSessionId === session.id) completingSessionId = null;
  showBanner("study-list-error", "");
  appState = result.state;
  persistAndRender();
}

function setupStudyModule() {
  document.getElementById("study-form").addEventListener("submit", handleStudyFormSubmit);
  document.getElementById("study-cancel-btn").addEventListener("click", resetStudyForm);

  ["study-filter-search", "study-filter-category", "study-filter-status", "study-filter-from", "study-filter-to"].forEach(
    (id) => {
      document.getElementById(id).addEventListener("input", renderStudyList);
      document.getElementById(id).addEventListener("change", renderStudyList);
    }
  );

  document.getElementById("study-clear-filters-btn").addEventListener("click", () => {
    document.getElementById("study-filter-search").value = "";
    document.getElementById("study-filter-category").value = "all";
    document.getElementById("study-filter-status").value = "all";
    document.getElementById("study-filter-from").value = "";
    document.getElementById("study-filter-to").value = "";
    renderStudyList();
  });

  const anchor = document.getElementById("weekly-anchor");
  anchor.value = todayISO();
  anchor.addEventListener("change", renderStudyAnalytics);
  anchor.addEventListener("input", renderStudyAnalytics);

  resetStudyForm();
}

function setupNavigation() {
  const navButtons = document.querySelectorAll(".nav-item");
  const views = document.querySelectorAll(".module-view");
  const viewTitle = document.getElementById("view-title");

  navButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const targetView = button.dataset.view;
      if (!targetView || !VIEW_TITLES[targetView]) return;

      navButtons.forEach((btn) => {
        const isSelected = btn === button;
        btn.classList.toggle("active", isSelected);
        btn.setAttribute("aria-selected", String(isSelected));
      });

      views.forEach((section) => {
        section.hidden = section.id !== `view-${targetView}`;
      });

      viewTitle.textContent = VIEW_TITLES[targetView];
    });
  });
}

function initApp() {
  const dateEl = document.getElementById("current-date");
  if (dateEl) {
    dateEl.textContent = formatTodayDate();
  }

  const loaded = window.BilalMigration.loadWithMigration(initialState);
  appState = loaded.state;
  showBanner("storage-error-banner", loaded.error || "");

  setupTaskModule();
  setupStudyModule();
  setupNavigation();
  renderDashboardStats(appState);
  renderProjects(appState, "dashboard-projects-list");
  renderProjects(appState, "projects-detail-list");
  renderTaskList();
  renderStudyAnalytics();
  renderStudyList();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initApp);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    initialState,
    validateTaskInput,
    createTask,
    updateTask,
    deleteTask,
    toggleTaskStatus,
    filterTasks,
    computeDashboardStats,
  };
}
