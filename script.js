const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskDate = document.getElementById("taskDate");
const taskPriority = document.getElementById("taskPriority");
const searchInput = document.getElementById("searchInput");
const taskList = document.getElementById("taskList");
const formMessage = document.getElementById("formMessage");
const emptyState = document.getElementById("emptyState");
const filterButtons = document.querySelectorAll(".filter-btn");
const clearCompletedBtn = document.getElementById("clearCompleted");
const themeToggle = document.getElementById("themeToggle");
const totalTasks = document.getElementById("totalTasks");
const activeTasks = document.getElementById("activeTasks");
const completedTasks = document.getElementById("completedTasks");
const currentDay = document.getElementById("currentDay");
const currentDate = document.getElementById("currentDate");

const STORAGE_KEY = "taskflow-tasks";
const THEME_KEY = "taskflow-theme";
const PRIORITY_LABELS = {
    high: "High",
    medium: "Medium",
    low: "Low"
};

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let currentFilter = "all";
let searchTerm = "";

function getDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getTomorrowString() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    return getDateString(tomorrow);
}

function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function getTaskPriority(task) {
    return task.priority && PRIORITY_LABELS[task.priority] ? task.priority : "medium";
}

function getTaskDate(task) {
    return task.dueDate || getDateString();
}

function formatTaskDate(dateString) {
    const today = getDateString();
    const tomorrow = getTomorrowString();
    const date = new Date(`${dateString}T00:00:00`);
    const formattedDate = date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

    if (dateString === today) {
        return `Today, ${formattedDate}`;
    }

    if (dateString === tomorrow) {
        return `Tomorrow, ${formattedDate}`;
    }

    return formattedDate;
}

function getDateStatus(dateString) {
    const today = getDateString();

    if (dateString < today) {
        return "overdue";
    }

    if (dateString === today) {
        return "today";
    }

    return "";
}

function setDate() {
    const today = new Date();

    currentDay.textContent = today.toLocaleDateString("en-IN", { weekday: "long" });
    currentDate.textContent = today.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function showMessage(message) {
    formMessage.textContent = message;

    if (message) {
        setTimeout(() => {
            formMessage.textContent = "";
        }, 2200);
    }
}

function getFilteredTasks() {
    const today = getDateString();
    const tomorrow = getTomorrowString();

    if (currentFilter === "today") {
        return tasks.filter((task) => getTaskDate(task) === today);
    }

    if (currentFilter === "tomorrow") {
        return tasks.filter((task) => getTaskDate(task) === tomorrow);
    }

    if (currentFilter === "upcoming") {
        return tasks.filter((task) => getTaskDate(task) > today);
    }

    if (currentFilter === "active") {
        return tasks.filter((task) => !task.completed);
    }

    if (currentFilter === "completed") {
        return tasks.filter((task) => task.completed);
    }

    return tasks;
}

function getVisibleTasks() {
    const filteredTasks = getFilteredTasks();

    if (!searchTerm) {
        return filteredTasks;
    }

    return filteredTasks.filter((task) => {
        const priorityLabel = PRIORITY_LABELS[getTaskPriority(task)].toLowerCase();

        return task.text.toLowerCase().includes(searchTerm) || priorityLabel.includes(searchTerm);
    });
}

function updateStats() {
    const completedCount = tasks.filter((task) => task.completed).length;
    const activeCount = tasks.length - completedCount;

    totalTasks.textContent = tasks.length;
    activeTasks.textContent = activeCount;
    completedTasks.textContent = completedCount;
}

function createTaskItem(task) {
    const li = document.createElement("li");
    li.className = `task-item ${task.completed ? "completed" : ""}`;
    li.dataset.id = task.id;

    const checkbox = document.createElement("input");
    checkbox.className = "task-check";
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark ${task.text} as done`);

    const taskContent = document.createElement("div");
    taskContent.className = "task-content";

    const taskText = document.createElement("span");
    taskText.className = "task-text";
    taskText.textContent = task.text;

    const dueDate = getTaskDate(task);
    const taskDateText = document.createElement("span");
    taskDateText.className = `task-date ${getDateStatus(dueDate)}`;
    taskDateText.textContent = formatTaskDate(dueDate);

    const priority = getTaskPriority(task);
    const priorityBadge = document.createElement("span");
    priorityBadge.className = `priority-badge ${priority}`;
    priorityBadge.textContent = `${PRIORITY_LABELS[priority]} priority`;

    const taskMeta = document.createElement("div");
    taskMeta.className = "task-meta";
    taskMeta.append(taskDateText, priorityBadge);

    taskContent.append(taskText, taskMeta);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "task-action edit";
    editBtn.type = "button";
    editBtn.textContent = "Edit";

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "task-action delete";
    deleteBtn.type = "button";
    deleteBtn.textContent = "Delete";

    actions.append(editBtn, deleteBtn);
    li.append(checkbox, taskContent, actions);

    return li;
}

function renderTasks() {
    taskList.innerHTML = "";

    const visibleTasks = getVisibleTasks();
    visibleTasks.forEach((task) => taskList.appendChild(createTaskItem(task)));

    emptyState.classList.toggle("show", visibleTasks.length === 0);
    clearCompletedBtn.disabled = !tasks.some((task) => task.completed);
    updateStats();
    saveTasks();
}

function addTask(text, dueDate, priority) {
    tasks.unshift({
        id: createId(),
        text,
        dueDate,
        priority,
        completed: false
    });

    renderTasks();
}

function toggleTask(id) {
    tasks = tasks.map((task) => {
        if (task.id === id) {
            return { ...task, completed: !task.completed };
        }

        return task;
    });

    renderTasks();
}

function editTask(id) {
    const task = tasks.find((item) => item.id === id);

    if (!task) {
        return;
    }

    const newText = prompt("Edit your task:", task.text);

    if (newText === null) {
        return;
    }

    const trimmedText = newText.trim();

    if (!trimmedText) {
        showMessage("Task cannot be empty.");
        return;
    }

    const newDate = prompt("Edit task date (YYYY-MM-DD):", getTaskDate(task));
    const trimmedDate = newDate === null ? getTaskDate(task) : newDate.trim();

    if (!trimmedDate) {
        showMessage("Task date cannot be empty.");
        return;
    }

    const currentPriority = getTaskPriority(task);
    const newPriority = prompt("Edit priority (high, medium, low):", currentPriority);
    const trimmedPriority = newPriority === null ? currentPriority : newPriority.trim().toLowerCase();

    if (!PRIORITY_LABELS[trimmedPriority]) {
        showMessage("Priority must be high, medium, or low.");
        return;
    }

    tasks = tasks.map((item) => {
        if (item.id === id) {
            return { ...item, text: trimmedText, dueDate: trimmedDate, priority: trimmedPriority };
        }

        return item;
    });

    renderTasks();
}

function deleteTask(id) {
    tasks = tasks.filter((task) => task.id !== id);
    renderTasks();
}

function setTheme(theme) {
    const isDark = theme === "dark";

    document.documentElement.dataset.theme = theme;
    themeToggle.textContent = isDark ? "Light" : "Dark";
    themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    localStorage.setItem(THEME_KEY, theme);
}

taskForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const taskText = taskInput.value.trim();
    const dueDate = taskDate.value;
    const priority = taskPriority.value;

    if (!taskText) {
        showMessage("Please enter a task first.");
        taskInput.focus();
        return;
    }

    if (!dueDate) {
        showMessage("Please select a task date.");
        taskDate.focus();
        return;
    }

    addTask(taskText, dueDate, priority);
    taskInput.value = "";
    taskDate.value = getDateString();
    taskPriority.value = "medium";
    taskInput.focus();
});

taskList.addEventListener("click", (event) => {
    const taskItem = event.target.closest(".task-item");

    if (!taskItem) {
        return;
    }

    const taskId = taskItem.dataset.id;

    if (event.target.classList.contains("task-check")) {
        toggleTask(taskId);
    }

    if (event.target.classList.contains("edit")) {
        editTask(taskId);
    }

    if (event.target.classList.contains("delete")) {
        deleteTask(taskId);
    }
});

filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
        filterButtons.forEach((item) => item.classList.remove("active"));
        button.classList.add("active");
        currentFilter = button.dataset.filter;
        renderTasks();
    });
});

clearCompletedBtn.addEventListener("click", () => {
    tasks = tasks.filter((task) => !task.completed);
    renderTasks();
});

searchInput.addEventListener("input", () => {
    searchTerm = searchInput.value.trim().toLowerCase();
    renderTasks();
});

themeToggle.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
});

setTheme(localStorage.getItem(THEME_KEY) || "light");
setDate();
taskDate.value = getDateString();
renderTasks();
