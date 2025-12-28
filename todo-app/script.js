// ===== LocalStorage Keys =====
const LS_PROFILE = "todoapp_profile_v2";
const LS_TASKS = "todoapp_tasks_v2";

// ===== State =====
let profile = { name: "", role: "" };
let tasks = [];

// create priority
let selectedPriority = "";
// filters
let selectedPrioFilters = new Set();      // todo
let selectedDonePrioFilters = new Set();  // done
let allowFeatured = false; // saat awal load: false
let showTodoList = false; // awal refresh: false (tampilan awal)
let showDoneList = false; // awal refresh: false (Done tampil hint dulu)

// ===== DOM =====
const todayLabel = document.getElementById("todayLabel");
const tzLabel = document.getElementById("tzLabel");
const clockLabel = document.getElementById("clockLabel");

const profileForm = document.getElementById("profileForm");
const profileName = document.getElementById("profileName");
const profileRole = document.getElementById("profileRole");
const btnEditProfile = document.getElementById("btnEditProfile");
const profileView = document.getElementById("profileView");
const profileViewName = document.getElementById("profileViewName");
const profileViewRole = document.getElementById("profileViewRole");

const taskForm = document.getElementById("taskForm");
const taskText = document.getElementById("taskText");
const taskDue = document.getElementById("taskDue");
const taskStart = document.getElementById("taskStart");
const taskEnd = document.getElementById("taskEnd");
const taskEndOpen = document.getElementById("taskEndOpen");
const prioButtons = Array.from(document.querySelectorAll(".prio-btn")).filter(b => !b.classList.contains("edit-prio"));
const formAlert = document.getElementById("formAlert");

const searchTodo = document.getElementById("searchTodo");
const filterDate = document.getElementById("filterDate");
const searchDone = document.getElementById("searchDone");
const filterDoneYear = document.getElementById("filterDoneYear");
const prioFilterBtns = Array.from(document.querySelectorAll(".prio-filter-btn"));
const donePrioFilterBtns = Array.from(document.querySelectorAll(".prio-filter-done-btn"));

const featuredTodo = document.getElementById("featuredTodo");
const todoList = document.getElementById("todoList");
const doneList = document.getElementById("doneList");
const todoHint = document.getElementById("todoHint");
const doneHint = document.getElementById("doneHint");

const btnDeleteAllTodo = document.getElementById("btnDeleteAllTodo");
const btnDeleteAllDone = document.getElementById("btnDeleteAllDone");

// modal
const editModal = document.getElementById("editModal");
const editBackdrop = document.getElementById("editBackdrop");
const btnCloseModal = document.getElementById("btnCloseModal");
const btnCancelModal = document.getElementById("btnCancelModal");
const editForm = document.getElementById("editForm");
const editId = document.getElementById("editId");
const editText = document.getElementById("editText");
const editDue = document.getElementById("editDue");
const editStart = document.getElementById("editStart");
const editEnd = document.getElementById("editEnd");
const editEndOpen = document.getElementById("editEndOpen");
const editPrioBtns = Array.from(document.querySelectorAll(".edit-prio"));

let editSelectedPriority = "";

// ===== Utils =====
function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}
function pad(n) { return String(n).padStart(2, "0"); }
function toISODate(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function toISOTime(d) { return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; }

function formatIndoDate(iso) {
  const [y, m, dd] = iso.split("-").map(Number);
  const d = new Date(y, m - 1, dd);
  return new Intl.DateTimeFormat("id-ID", { weekday: "long", year: "numeric", month: "long", day: "numeric" }).format(d);
}
function formatIndoDateTime(isoDate, isoTime) {
  const t = (isoTime || "00:00:00").split(":").map(Number);
  const [y, m, dd] = isoDate.split("-").map(Number);
  const d = new Date(y, m - 1, dd, t[0] || 0, t[1] || 0, t[2] || 0);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  }).format(d);
}
function showAlert(msg) {
  if (!formAlert) return;
  formAlert.textContent = msg;
  formAlert.classList.remove("hidden");
  clearTimeout(showAlert._t);
  showAlert._t = setTimeout(() => formAlert.classList.add("hidden"), 2600);
}

function prioRank(p) {
  if (p === "high") return 3;
  if (p === "medium") return 2;
  return 1;
}
function isOverdue(task) {
  if (task.status !== "todo") return false;
  return task.dueDate < toISODate(new Date());
}
function isToday(task) {
  if (task.status !== "todo") return false;
  return task.dueDate === toISODate(new Date());
}
function createdStamp(t) {
  return `${t.createdAt || "0000-00-00"}T${t.createdTime || "00:00:00"}`;
}
function doneStamp(t) {
  return `${t.doneAt || "0000-00-00"}T${t.doneTime || "00:00:00"}`;
}
function setEndOpenUI(endInput, endOpenCheckbox) {
  if (!endInput || !endOpenCheckbox) return;
  endInput.disabled = endOpenCheckbox.checked;
  endInput.placeholder = endOpenCheckbox.checked ? "--:--" : "";
  if (endOpenCheckbox.checked) endInput.value = "";
}

// ===== Load / Save =====
function saveProfile() {
  localStorage.setItem(LS_PROFILE, JSON.stringify(profile));
}
function saveTasks() {
  localStorage.setItem(LS_TASKS, JSON.stringify(tasks));
}
function loadData() {
  try {
    const p = JSON.parse(localStorage.getItem(LS_PROFILE) || "null");
    if (p && typeof p === "object") profile = { name: p.name || "", role: p.role || "" };
  } catch { }
  try {
    const t = JSON.parse(localStorage.getItem(LS_TASKS) || "[]");
    if (Array.isArray(t)) tasks = t;
  } catch { }
}

// ===== Profile UI =====
function renderProfile() {
  const has = (profile.name || "").trim() && (profile.role || "").trim();
  profileForm?.classList.toggle("hidden", !!has);
  profileView?.classList.toggle("hidden", !has);
  if (profileViewName) profileViewName.textContent = profile.name || "-";
  if (profileViewRole) profileViewRole.textContent = profile.role || "-";
  if (profileName) profileName.value = profile.name || "";
  if (profileRole) profileRole.value = profile.role || "";
}

// ===== Time UI =====
function renderTime() {
  const now = new Date();
  if (todayLabel) todayLabel.textContent = formatIndoDate(toISODate(now));
  if (clockLabel) clockLabel.textContent = `${pad(now.getHours())}.${pad(now.getMinutes())}.${pad(now.getSeconds())}`;
  if (tzLabel) tzLabel.textContent = `Lokasi: ${Intl.DateTimeFormat().resolvedOptions().timeZone || "-"}`;
}

// ===== Priority select =====
function setCreatePriority(p) {
  selectedPriority = p;
  prioButtons.forEach(b => b.classList.toggle("active", b.dataset.priority === p));
}
function setEditPriority(p) {
  editSelectedPriority = p;
  editPrioBtns.forEach(b => b.classList.toggle("active", b.dataset.priority === p));
}

// ===== Filters =====
function togglePrioFilter(setObj, btns, p) {
  if (setObj.has(p)) setObj.delete(p);
  else setObj.add(p);

  btns.forEach(btn => {
    const key = btn.dataset.filter;
    btn.classList.toggle("active", setObj.has(key));
  });
  renderLists();
}
function resetTodoFilters() {
  selectedPrioFilters.clear();
  prioFilterBtns.forEach(b => b.classList.remove("active"));
  if (filterDate) filterDate.value = "";
  if (searchTodo) searchTodo.value = "";
}
function resetDoneFilters() {
  selectedDonePrioFilters.clear();
  donePrioFilterBtns.forEach(b => b.classList.remove("active"));
}
// ===== Render =====
function getFilteredTodoItems() {
  const q = (searchTodo?.value || "").trim().toLowerCase();
  const fDate = (filterDate?.value || "").trim();

  return tasks
    .filter(t => t.status === "todo")
    .filter(t => !fDate || t.dueDate === fDate)
    .filter(t => selectedPrioFilters.size === 0 || selectedPrioFilters.has(t.priority))
    .filter(t => !q || (t.text || "").toLowerCase().includes(q));
} function renderFeatured(todoItems) {
  if (!featuredTodo) return;

  // ✅ featured TIDAK boleh muncul saat awal refresh
  if (!allowFeatured) {
    featuredTodo.classList.add("hidden");
    featuredTodo.innerHTML = "";
    return;
  }

  if (!todoItems || todoItems.length === 0) {
    featuredTodo.classList.add("hidden");
    featuredTodo.innerHTML = "";
    return;
  }

  const top = [...todoItems].sort((a, b) => {
    const pr = prioRank(b.priority) - prioRank(a.priority);
    if (pr !== 0) return pr;
    return createdStamp(b).localeCompare(createdStamp(a)); // newest
  })[0];

  featuredTodo.classList.remove("hidden");
  featuredTodo.innerHTML = `
    <p class="featured-title">🔥 Paling penting sekarang</p>
    <div class="meta">
      <span class="badge ${top.priority}">${top.priority.toUpperCase()}</span>
      ${isOverdue(top)
      ? `<span class="badge overdue">OVERDUE</span>`
      : isToday(top)
        ? `<span class="badge today">TODAY</span>`
        : ""
    }
      <span class="badge">Target: ${formatIndoDate(top.dueDate)}</span>
      <span class="badge">Jam: ${top.startTime || "--:--"} - ${top.endOpen ? "selesai" : (top.endTime || "--:--")}</span>
      <span class="badge">Created: ${formatIndoDateTime(top.createdAt, top.createdTime)}</span>
    </div>
    <p style="margin:8px 0 0;font-weight:900;">${top.text}</p>
  `;
} function getFilteredDoneItems() {
  const q = (searchDone?.value || "").trim().toLowerCase();
  const y = (filterDoneYear?.value || "").trim();

  return tasks
    .filter(t => t.status === "done")
    .filter(t => selectedDonePrioFilters.size === 0 || selectedDonePrioFilters.has(t.priority))
    .filter(t => !q || (t.text || "").toLowerCase().includes(q))
    .filter(t => {
      if (!y) return true;
      // pakai doneAt kalau ada, fallback ke dueDate
      const base = t.doneAt || t.dueDate || "";
      return base.startsWith(y);
    });
}
// ===== DONE: build year filter =====
function rebuildDoneYearOptions() {
  if (!filterDoneYear) return;

  const years = new Set();

  tasks
    .filter(t => t.status === "done")
    .forEach(t => {
      const base = t.doneAt || t.dueDate;
      if (base) years.add(base.slice(0, 4));
    });

  const current = filterDoneYear.value || "";

  filterDoneYear.innerHTML =
    `<option value="">Semua</option>` +
    [...years]
      .sort()
      .map(y => `<option value="${y}">${y}</option>`)
      .join("");

  // biar pilihan user tidak ke-reset
  filterDoneYear.value = current;
}


function renderLists() {
  if (!todoList || !doneList) return;
  todoList.innerHTML = "";
  doneList.innerHTML = "";

  rebuildDoneYearOptions();

  const todoItems = getFilteredTodoItems()
    .sort((a, b) => createdStamp(a).localeCompare(createdStamp(b))); // newest first

  const doneItems = getFilteredDoneItems()
    .sort((a, b) => doneStamp(b).localeCompare(doneStamp(a)));

  renderFeatured(todoItems);
  // ✅ landing mode: sebelum user interaksi, hide list To Do
  if (!showTodoList) {
    todoList.innerHTML = "";
    todoHint?.classList.remove("hidden");
  } else {
    todoItems.forEach(t => todoList.appendChild(renderTaskItem(t)));
    todoHint?.classList.toggle("hidden", todoItems.length !== 0);
  }

  // ✅ landing mode: sebelum user interaksi, hide list Done
  if (!showDoneList) {
    doneList.innerHTML = "";
    doneHint?.classList.remove("hidden");
  } else {
    doneItems.forEach(t => doneList.appendChild(renderTaskItem(t)));
    doneHint?.classList.toggle("hidden", doneItems.length !== 0);
  }

}
function renderTaskItem(task) {
  const wrap = document.createElement("div");
  wrap.className = "item";

  const cb = document.createElement("input");
  cb.type = "checkbox";
  cb.className = "checkbox";
  cb.checked = task.status === "done";
  cb.addEventListener("change", () => toggleDone(task.id, cb.checked));

  const content = document.createElement("div");

  const title = document.createElement("p");
  title.className = "title";
  title.textContent = task.text;

  const meta = document.createElement("div");
  meta.className = "meta";

  const pr = document.createElement("span");
  pr.className = `badge ${task.priority}`;
  pr.textContent = task.priority.toUpperCase();
  meta.appendChild(pr);

  if (isOverdue(task)) {
    const od = document.createElement("span");
    od.className = "badge overdue";
    od.textContent = "OVERDUE";
    meta.appendChild(od);
  } else if (isToday(task)) {
    const td = document.createElement("span");
    td.className = "badge today";
    td.textContent = "TODAY";
    meta.appendChild(td);
  }

  const due = document.createElement("span");
  due.className = "badge";
  due.textContent = `Target: ${formatIndoDate(task.dueDate)}`;
  meta.appendChild(due);

  const tm = document.createElement("span");
  tm.className = "badge";
  tm.textContent = `Jam: ${task.startTime || "--:--"} - ${task.endOpen ? "selesai" : (task.endTime || "--:--")}`;
  meta.appendChild(tm);

  const cr = document.createElement("span");
  cr.className = "badge";
  cr.textContent = `Created: ${formatIndoDateTime(task.createdAt, task.createdTime)}`;
  meta.appendChild(cr);

  const by = document.createElement("span");
  by.className = "badge";
  const nm = task.createdByName || "-";
  const rl = task.createdByRole || "";
  by.textContent = rl ? `PIC: ${nm} (${rl})` : `PIC: ${nm}`;
  meta.appendChild(by);

  if (task.status === "done" && task.doneAt) {
    const dn = document.createElement("span");
    dn.className = "badge";
    dn.textContent = `Done: ${formatIndoDateTime(task.doneAt, task.doneTime)}`;
    meta.appendChild(dn);
  }

  content.appendChild(title);
  content.appendChild(meta);

  const actions = document.createElement("div");
  actions.className = "item-actions";

  // ✅ Edit hanya untuk To Do
  if (task.status !== "done") {
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "icon-btn";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => openEditModal(task.id));
    actions.appendChild(edit);
  }

  const del = document.createElement("button");
  del.type = "button";
  del.className = "icon-btn delete";
  del.textContent = "Delete";
  del.addEventListener("click", () => deleteOne(task.id));
  actions.appendChild(del);

  wrap.appendChild(cb);
  wrap.appendChild(content);
  wrap.appendChild(actions);

  return wrap;
}

// ===== Actions =====
function addTask() {
  const text = (taskText?.value || "").trim();
  const due = (taskDue?.value || "").trim();
  if (!text) return showAlert("Tugas wajib diisi.");
  if (!due) return showAlert("Target tanggal wajib diisi.");
  if (!selectedPriority) return showAlert("Pilih Level Prioritas.");

  const start = (taskStart?.value || "").trim();
  if (!start) return showAlert("Jam mulai wajib diisi.");

  const endOpen = !!taskEndOpen?.checked;
  const end = (taskEnd?.value || "").trim();
  if (!endOpen && end && end < start) return showAlert("Jam selesai tidak boleh lebih kecil dari jam mulai.");

  const now = new Date();
  const task = {
    id: uid(),
    text,
    priority: selectedPriority,
    dueDate: due,
    startTime: start,
    endTime: endOpen ? "" : end,
    endOpen,
    createdAt: toISODate(now),
    createdTime: toISOTime(now),
    createdByName: (profile.name || "").trim(),
    createdByRole: (profile.role || "").trim(),
    status: "todo",
    doneAt: "",
    doneTime: "",
  };

  tasks.push(task);
  saveTasks();
  renderLists();

  // reset form (tetepin default yg enak)
  if (taskText) taskText.value = "";
  if (taskDue) taskDue.value = toISODate(new Date());
  if (taskStart) taskStart.value = "09:00";
  if (taskEnd) taskEnd.value = "";
  if (taskEndOpen) taskEndOpen.checked = false;
  setEndOpenUI(taskEnd, taskEndOpen);
  setCreatePriority("");
}

function toggleDone(id, checked) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;

  if (checked) {
    const now = new Date();
    t.status = "done";
    t.doneAt = toISODate(now);
    t.doneTime = toISOTime(now);
  } else {
    // balik ke To Do
    t.status = "todo";
    t.doneAt = "";
    t.doneTime = "";

    // supaya nggak "hilang" gara-gara filter, kita reset filter To Do
    resetTodoFilters();
  }

  saveTasks();
  renderLists();
}

function deleteOne(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderLists();
}

function deleteAllTodo() {
  const has = tasks.some(t => t.status === "todo");
  if (!has) return showAlert("To Do masih kosong.");
  if (!confirm("Yakin ingin menghapus semua task di To Do?")) return;
  tasks = tasks.filter(t => t.status !== "todo");
  saveTasks();
  renderLists();
}

function deleteAllDone() {
  const has = tasks.some(t => t.status === "done");
  if (!has) return showAlert("Done masih kosong.");
  if (!confirm("Yakin ingin menghapus semua task di Done?")) return;
  tasks = tasks.filter(t => t.status !== "done");
  saveTasks();
  renderLists();
}

// ===== Modal Edit =====
function openModal() {
  editModal.classList.remove("hidden");
  editModal.setAttribute("aria-hidden", "false");
}
function closeModal() {
  editModal.classList.add("hidden");
  editModal.setAttribute("aria-hidden", "true");
}

function openEditModal(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;

  editId.value = t.id;
  editText.value = t.text;
  editDue.value = t.dueDate;

  editStart.value = t.startTime || "09:00";
  editEnd.value = t.endOpen ? "" : (t.endTime || "");
  editEndOpen.checked = !!t.endOpen;
  setEndOpenUI(editEnd, editEndOpen);

  setEditPriority(t.priority || "");

  openModal();
}

function saveEdit(e) {
  e.preventDefault();
  const id = (editId.value || "").trim();
  const t = tasks.find(x => x.id === id);
  if (!t) return closeModal();

  const text = (editText.value || "").trim();
  const due = (editDue.value || "").trim();
  const start = (editStart.value || "").trim();
  const endOpen = !!editEndOpen.checked;
  const end = (editEnd.value || "").trim();

  if (!text) return showAlert("Tugas wajib diisi.");
  if (!due) return showAlert("Target tanggal wajib diisi.");
  if (!start) return showAlert("Jam mulai wajib diisi.");
  if (!editSelectedPriority) return showAlert("Pilih Level Prioritas.");

  if (!endOpen && end && end < start) return showAlert("Jam selesai tidak boleh lebih kecil dari jam mulai.");

  t.text = text;
  t.dueDate = due;
  t.startTime = start;
  t.endOpen = endOpen;
  t.endTime = endOpen ? "" : end;
  t.priority = editSelectedPriority;

  saveTasks();
  renderLists();
  closeModal();
}

// ===== Events =====
prioButtons.forEach(btn => btn.addEventListener("click", () => setCreatePriority(btn.dataset.priority)));
editPrioBtns.forEach(btn => btn.addEventListener("click", () => setEditPriority(btn.dataset.priority)));

taskEndOpen?.addEventListener("change", () => setEndOpenUI(taskEnd, taskEndOpen));
editEndOpen?.addEventListener("change", () => setEndOpenUI(editEnd, editEndOpen));

profileForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  profile = {
    name: (profileName.value || "").trim(),
    role: (profileRole.value || "").trim()
  };
  if (!profile.name || !profile.role) return showAlert("Nama & Jabatan wajib diisi.");
  saveProfile();
  renderProfile();
});

btnEditProfile?.addEventListener("click", () => {
  // toggle edit view
  profileForm?.classList.toggle("hidden");
  profileView?.classList.toggle("hidden");
});
taskForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  addTask();
});

searchTodo?.addEventListener("input", () => {
  showTodoList = true;
  allowFeatured = true;
  renderLists();
});

filterDate?.addEventListener("change", () => {
  showTodoList = true;
  allowFeatured = true;
  renderLists();
});

prioFilterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    showTodoList = true;
    allowFeatured = true;
    togglePrioFilter(selectedPrioFilters, prioFilterBtns, btn.dataset.filter);
  });
});
donePrioFilterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    showDoneList = true; // ✅ buka list Done saat user interaksi
    togglePrioFilter(selectedDonePrioFilters, donePrioFilterBtns, btn.dataset.filter);
  });
});

searchDone?.addEventListener("input", () => {
  showDoneList = true;
  renderLists();
});

filterDoneYear?.addEventListener("change", () => {
  showDoneList = true;
  renderLists();
});

btnDeleteAllTodo?.addEventListener("click", deleteAllTodo);
btnDeleteAllDone?.addEventListener("click", deleteAllDone);

// modal
btnCloseModal?.addEventListener("click", closeModal);
btnCancelModal?.addEventListener("click", closeModal);
editBackdrop?.addEventListener("click", closeModal);
editForm?.addEventListener("submit", saveEdit);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !editModal.classList.contains("hidden")) closeModal();
});

// ===== Init =====
function init() {
  loadData(); // tasks & profile kebaca dari localStorage

  // Profile tetap (tidak direset)
  renderProfile();

  // Reset UI filter setiap refresh (TASK tetap ada)
  if (searchTodo) searchTodo.value = "";
  if (filterDate) filterDate.value = "";
  if (searchDone) searchDone.value = "";
  if (filterDoneYear) filterDoneYear.value = "";


  selectedPrioFilters.clear();
  prioFilterBtns.forEach((b) => b.classList.remove("active"));

  selectedDonePrioFilters.clear();
  donePrioFilterBtns.forEach((b) => b.classList.remove("active"));

  // default date: today (untuk form tambah task)
  if (taskDue) taskDue.value = toISODate(new Date());
  setCreatePriority("");

  setEndOpenUI(taskEnd, taskEndOpen);
  setEndOpenUI(editEnd, editEndOpen);

  // Time
  renderTime();
  setInterval(renderTime, 1000);

  // Landing mode: awal refresh sembunyikan list + featured
  allowFeatured = false;
  showTodoList = false;
  showDoneList = false;

  renderLists();
}
init();