/***********************
 * ENVIRONMENT DETECTION
 ***********************/
const isExtension =
  typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id;

/***********************
 * STATE
 ***********************/
let tasks = [];
let categories = ["no category", "general", "personal"];
let archivedTotal = 0;
let archivedCompleted = 0;

let currentFilter = "all";
let currentGroupFilter = "all";
let currentView = "list";
let taskToDeleteId = null;

/***********************
 * SELECTORS
 ***********************/
const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const todoDate = document.getElementById("todo-date");
const todoPriority = document.getElementById("todo-priority");
const todoGroup = document.getElementById("todo-group");
const todoList = document.getElementById("todo-list");
const filterBtns = document.querySelectorAll(".filter-btn");
const statsText = document.getElementById("stats");
const modalOverlay = document.getElementById("modal-overlay");
const viewToggleBtn = document.getElementById("view-toggle");
const appContainer = document.getElementById("app-container");
const themeToggleBtn = document.getElementById("theme-toggle");

const groupFilterContainer = document.getElementById("group-filter-container");
const newGroupInput = document.getElementById("new-group-input");
const confirmAddGroup = document.getElementById("confirm-add-group");


/***********************
 * DATE DEFAULT
 ***********************/
const today = new Date().toISOString().split("T")[0];
todoDate.value = today;

/***********************
 * HELPERS
 ***********************/
function formatToDMY(isoString) {
  const date = new Date(isoString);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/***********************
 * THEME LOGIC
 ***********************/
themeToggleBtn.addEventListener("click", () => {
  const isDark = document.documentElement.classList.toggle("dark");
  localStorage.setItem("theme", isDark ? "dark" : "light");
  document.getElementById("theme-icon").className = isDark
    ? "fas fa-sun"
    : "fas fa-moon";
});

/***********************
 * VIEW TOGGLE
 ***********************/
viewToggleBtn.addEventListener("click", () => {
  if (isExtension) {
    chrome.tabs.create({
      url: chrome.runtime.getURL("index.html"),
    });
    return;
  }

  currentView = currentView === "list" ? "dashboard" : "list";

  if (currentView === "dashboard") {
    appContainer.classList.replace("max-w-xl", "max-w-6xl");
    document.getElementById("list-view").classList.add("hidden");
    document.getElementById("dashboard-view").classList.remove("hidden");
    document.getElementById("view-text").innerText = "Tasks";
    renderDashboard();
  } else {
    appContainer.classList.replace("max-w-6xl", "max-w-xl");
    document.getElementById("dashboard-view").classList.add("hidden");
    document.getElementById("list-view").classList.remove("hidden");
    document.getElementById("view-text").innerText = "Dashboard";
    render();
  }
});

/***********************
 * STORAGE
 ***********************/
function saveState() {
  localStorage.setItem("baraka_tasks", JSON.stringify(tasks));
  localStorage.setItem("baraka_categories", JSON.stringify(categories));
  localStorage.setItem("baraka_archived_total", archivedTotal);
  localStorage.setItem("baraka_archived_completed", archivedCompleted);
}

function initApp() {
  tasks = JSON.parse(localStorage.getItem("baraka_tasks")) || [];
  categories =
    JSON.parse(localStorage.getItem("baraka_categories")) || categories;

  archivedTotal = parseInt(localStorage.getItem("baraka_archived_total")) || 0;
  archivedCompleted =
    parseInt(localStorage.getItem("baraka_archived_completed")) || 0;

  refreshCategoryUI();
  render();
}

/***********************
 * RESET DASHBOARD FIX
 ***********************/
document.getElementById("confirm-reset-stats").onclick = () => {
  archivedTotal = 0;
  archivedCompleted = 0;

  saveState();
  closeModals();
  renderDashboard();
};

/***********************
 * CATEGORY UI
 ***********************/
function refreshCategoryUI() {
  todoGroup.innerHTML =
    `<option value="" disabled selected>Category</option>` +
    categories
      .map(
        (cat) =>
          `<option value="${cat}">${
            cat === "no category"
              ? "No Category"
              : cat.charAt(0).toUpperCase() + cat.slice(1)
          }</option>`,
      )
      .join("") +
    `<option value="add_new_trigger">+ Add New Category</option>`;

  groupFilterContainer.innerHTML =
    `<button data-group="all" class="group-pill ${
      currentGroupFilter === "all" ? "active" : ""
    }">All Groups</button>` +
    categories
      .map(
        (cat) =>
          `<button data-group="${cat}" class="group-pill ${
            currentGroupFilter === cat ? "active" : ""
          }">${cat}</button>`,
      )
      .join("");

  document.querySelectorAll(".group-pill").forEach((pill) => {
    pill.onclick = () => {
      const group = pill.dataset.group;

      // If clicking active group → show options
      if (currentGroupFilter === group && group !== "all") {
        handleCategoryClick(group);
        return;
      }

      currentGroupFilter = group;
      refreshCategoryUI();
      render();
    };
  });
}

/***********************
 * CATEGORY CLICK ACTIONS (RENAME / DELETE)
 ***********************/
function handleCategoryClick(category) {
  if (category === "all") return;

  const action = prompt(
    `Category: "${category}"\n\nType:\n- rename  → to rename\n- delete  → to delete`,
    "rename",
  );

  if (!action) return;

  if (action.toLowerCase() === "rename") {
    renameCategory(category);
  } else if (action.toLowerCase() === "delete") {
    deleteCategory(category);
  }
}

function renameCategory(oldName) {
  const newName = prompt("Enter new category name:", oldName);

  if (!newName) return;

  const cleanName = newName.trim().toLowerCase();

  if (categories.includes(cleanName)) {
    alert("Category already exists");
    return;
  }

  // Update category list
  categories = categories.map((c) => (c === oldName ? cleanName : c));

  // Update tasks
  tasks = tasks.map((t) =>
    t.group === oldName ? { ...t, group: cleanName } : t,
  );

  saveState();
  refreshCategoryUI();
  render();
}

function deleteCategory(category) {
  const hasTasks = tasks.some((t) => t.group === category);

  if (hasTasks) {
    const move = confirm(
      `This category has tasks.\n\nOK → Move tasks to "general"\nCancel → Abort`,
    );

    if (!move) return;

    tasks = tasks.map((t) =>
      t.group === category ? { ...t, group: "general" } : t,
    );
  }

  categories = categories.filter((c) => c !== category);

  saveState();
  refreshCategoryUI();
  render();
}

/***********************
 * ADD NEW CATEGORY HANDLER (FIX)
 ***********************/
todoGroup.addEventListener("change", () => {
  if (todoGroup.value === "add_new_trigger") {
    // Reset select so it doesn't stay selected
    todoGroup.value = "";

    // Clear previous input
    newGroupInput.value = "";

    // Open modal
    showModal("add-group-content");
  }
});

/***********************
 * TASK ACTIONS
 ***********************/
todoForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!todoInput.value.trim()) return;

  tasks.unshift({
    id: Date.now(),
    title: todoInput.value.trim(),
    completed: false,
    createdAt: new Date(todoDate.value).toISOString(),
    priority: parseInt(todoPriority.value || "1"),
    group: todoGroup.value || "general",
  });

  todoForm.reset();
  todoDate.value = today;
  saveState();
  render();
});

window.toggleStatus = (id) => {
  tasks = tasks.map((t) =>
    t.id === id ? { ...t, completed: !t.completed } : t,
  );
  saveState();
  currentView === "dashboard" ? renderDashboard() : render();
};

/***********************
 * MODALS
 ***********************/

window.closeModals = () => {
  modalOverlay.classList.add("hidden");
};

window.showModal = (contentId) => {
  // Prevent dashboard modals when not in dashboard view
  if (
    contentId === "reset-stats-content" &&
    currentView !== "dashboard"
  ) {
    return;
  }

  modalOverlay.classList.remove("hidden");

  document
    .querySelectorAll(".modal-content")
    .forEach((c) => c.classList.add("hidden"));

  const modal = document.getElementById(contentId);
  if (modal) modal.classList.remove("hidden");
};


window.openDeleteModal = (id) => {
  taskToDeleteId = id;
  showModal("delete-content");
};

document.getElementById("confirm-delete").onclick = () => {
  const task = tasks.find((t) => t.id === taskToDeleteId);
  if (task) {
    archivedTotal++;
    if (task.completed) archivedCompleted++;
    tasks = tasks.filter((t) => t.id !== taskToDeleteId);
    saveState();
  }
  closeModals();
  render();
};

/***********************
 * CONFIRM ADD CATEGORY BUTTON (MISSING FIX)
 ***********************/
confirmAddGroup.onclick = () => {
  const newCategory = newGroupInput.value.trim().toLowerCase();

  if (!newCategory) return;

  if (categories.includes(newCategory)) {
    alert("Category already exists");
    return;
  }

  categories.push(newCategory);
  saveState();
  refreshCategoryUI();
  closeModals();
};

/***********************
 * RENDER LIST
 ***********************/
function render() {
  todoList.innerHTML = "";

  const filtered = tasks.filter((t) => {
    const statusMatch =
      currentFilter === "all" ||
      (currentFilter === "pending" && !t.completed) ||
      (currentFilter === "completed" && t.completed);
    const groupMatch =
      currentGroupFilter === "all" || t.group === currentGroupFilter;
    return statusMatch && groupMatch;
  });

  if (filtered.length === 0) {
    todoList.innerHTML = `
      <div class="text-center py-16 text-slate-400 italic text-sm">
        No tasks found.
      </div>`;
  }

  filtered.forEach((task) => {
    const card = document.createElement("div");
    card.className = `task-card priority-${task.priority} bg-white dark:bg-slate-800 p-5 rounded-2xl border flex items-center justify-between shadow-sm ${
      task.completed ? "opacity-50" : ""
    }`;

    card.innerHTML = `
      <div class="flex items-center gap-4 min-w-0">
        <button onclick="toggleStatus(${task.id})"
          class="w-7 h-7 rounded-full border-2 ${
            task.completed
              ? "bg-green-500 border-green-500 text-white"
              : "border-slate-300 dark:border-slate-600"
          }">
          ${task.completed ? '<i class="fas fa-check text-[10px]"></i>' : ""}
        </button>

        <div class="truncate">
          <span class="font-bold ${
            task.completed ? "strikethrough" : ""
          }">${task.title}</span>
          <div class="text-[9px] text-indigo-500 uppercase">
            ${formatToDMY(task.createdAt)}
          </div>
        </div>
      </div>

      <button onclick="openDeleteModal(${task.id})">
        <i class="fas fa-trash-alt text-xs text-slate-400"></i>
      </button>
    `;

    todoList.appendChild(card);
  });

  updateStats();
}

/***********************
 * ACTIVITY LOG (FIXED)
 ***********************/
function renderActivityLog() {
  const container = document.getElementById("calendar-view");
  if (!container) return;

  container.innerHTML = "";

  const sorted = [...tasks].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  );

  sorted.forEach((task) => {
    const item = document.createElement("div");

    item.className = `p-4 mb-3 rounded-2xl bg-slate-50 dark:bg-slate-900/50
      border-l-4 priority-${task.priority} shadow-sm`;

    item.innerHTML = `
      <div class="flex justify-between mb-1">
        <span class="text-xs font-bold ${
          task.completed ? "line-through text-slate-400" : "dark:text-white"
        }">
          ${task.title}
        </span>
        <span class="text-[8px] text-slate-400">
          ${formatToDMY(task.createdAt)}
        </span>
      </div>

      <div class="flex gap-2 items-center">
        <span class="text-[8px] uppercase font-black text-indigo-400">
          ${task.group}
        </span>
        <span class="text-[8px] font-bold ${
          task.completed ? "text-green-500" : "text-amber-500"
        }">
          ${task.completed ? "Completed" : "Pending"}
        </span>
      </div>
    `;

    container.appendChild(item);
  });
}

/******************
 * FOCUS BREAKDOWN
 *******************/

/******************
 * FOCUS BREAKDOWN
 * (MATCHES ACTIVITY LOG EXACTLY)
 ******************/
function renderFocusBreakdown() {
  const container = document.getElementById("focus-breakdown");
  if (!container) return;

  container.innerHTML = "";

  // Group tasks by category
  const grouped = {};
  tasks.forEach((task) => {
    const group = task.group || "general";
    if (!grouped[group]) grouped[group] = [];
    grouped[group].push(task);
  });

  Object.keys(grouped).forEach((group) => {
    const section = document.createElement("div");
    section.className = "mb-8";

    // Group title
    section.innerHTML = `
      <h4 class="text-xs uppercase tracking-widest font-black text-indigo-400 mb-4">
        ${group}
      </h4>
    `;

    grouped[group]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .forEach((task) => {
        const item = document.createElement("div");

        // 🔥 EXACT SAME CARD AS ACTIVITY LOG
        item.className = `
          p-4 mb-3 rounded-2xl
          bg-slate-50 dark:bg-slate-900/50
          border-l-4 priority-${task.priority}
          shadow-sm
        `;

        item.innerHTML = `
          <div class="flex justify-between mb-1">
            <span class="text-xs font-bold ${
              task.completed ? "line-through text-slate-400" : "dark:text-white"
            }">
              ${task.title}
            </span>
            <span class="text-[8px] text-slate-400">
              ${formatToDMY(task.createdAt)}
            </span>
          </div>

          <div class="flex gap-2 items-center">
            <span class="text-[8px] uppercase font-black text-indigo-400">
              ${task.group}
            </span>
            <span class="text-[8px] font-bold ${
              task.completed ? "text-green-500" : "text-amber-500"
            }">
              ${task.completed ? "Completed" : "Pending"}
            </span>
          </div>
        `;

        section.appendChild(item);
      });

    container.appendChild(section);
  });
}

/***********************
 * DASHBOARD
 ***********************/
function renderDashboard() {
  const total = tasks.length + archivedTotal;
  const completed = tasks.filter((t) => t.completed).length + archivedCompleted;

  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  document.getElementById("overall-percentage").innerText = `${percentage}%`;
  document.getElementById("overall-fraction").innerText =
    `${completed}/${total} Done`;

  document.getElementById("progress-circle").style.strokeDashoffset =
    351.8 - (percentage / 100) * 351.8;

  renderActivityLog();
  renderFocusBreakdown();
}

function updateStats() {
  statsText.innerText = `${
    tasks.filter((t) => !t.completed).length
  } Tasks Left`;
}

/***********************
 * FILTER BUTTONS
 ***********************/
filterBtns.forEach((btn) => {
  btn.onclick = () => {
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    render();
  };
});

/***********************
 * EXTENSION POPUP FIX
 ***********************/
if (isExtension) {
  appContainer.classList.remove("max-w-xl");
  appContainer.classList.add("w-[340px]", "mx-auto", "py-6");
  document.body.classList.add("overflow-hidden");
}

/***********************
 * INIT
 ***********************/
initApp();
