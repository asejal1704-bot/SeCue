
/* =========================================
   SECUE 🎀 - COMPLETE APP JAVASCRIPT
========================================= */

const STORAGE = {
    reminders: "secue_reminders",
    tasks: "secue_tasks",
    notes: "secue_notes",
    theme: "secue_theme"
};

let reminders = loadData(STORAGE.reminders, []);
let tasks = loadData(STORAGE.tasks, []);
let notes = loadData(STORAGE.notes, []);

let currentFilter = "all";
let calendarDate = new Date();
let selectedDate = formatDate(new Date());
let editingNoteId = null;

/* =========================================
   BASIC HELPERS
========================================= */

function loadData(key, fallback) {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    } catch {
        return fallback;
    }
}

function saveData() {
    localStorage.setItem(STORAGE.reminders, JSON.stringify(reminders));
    localStorage.setItem(STORAGE.tasks, JSON.stringify(tasks));
    localStorage.setItem(STORAGE.notes, JSON.stringify(notes));
}

function createId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function formatDisplayDate(dateString) {
    if (!dateString) return "No date";
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function formatDisplayTime(time) {
    if (!time) return "";
    const [hours, minutes] = time.split(":").map(Number);
    return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit"
    });
}

function showMessage(message) {
    alert(message);
}

/* =========================================
   THEME TOGGLE 🌙
========================================= */

const themeToggle = document.getElementById("themeToggle");

function applyTheme(theme) {
    document.body.classList.toggle("dark-mode", theme === "dark");

    if (themeToggle) {
        themeToggle.textContent = theme === "dark"
            ? "☀ Light mode"
            : "☾ Dark mode";
    }

    localStorage.setItem(STORAGE.theme, theme);
}

applyTheme(localStorage.getItem(STORAGE.theme) || "light");

themeToggle?.addEventListener("click", () => {
    const isDark = document.body.classList.contains("dark-mode");
    applyTheme(isDark ? "light" : "dark");
});

/* =========================================
   TAB NAVIGATION
========================================= */

document.querySelectorAll(".tab").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach(tab => {
            tab.classList.remove("active");
        });

        document.querySelectorAll(".panel").forEach(panel => {
            panel.classList.remove("active");
        });

        button.classList.add("active");

        const target = document.getElementById(button.dataset.tab);
        if (target) target.classList.add("active");
    });
});

document.querySelectorAll("[data-open-tab]").forEach(button => {
    button.addEventListener("click", () => {
        const targetTab = document.querySelector(`.tab[data-tab="${button.dataset.openTab}"]`);
        targetTab?.click();
        if (button.dataset.openTab === "tasks") {
            document.getElementById("taskTitle")?.focus({ preventScroll: true });
        }
    });
});

document.getElementById("addNew")?.addEventListener("click", () => {
    document.querySelector('.tab[data-tab="tasks"]')?.click();
    document.getElementById("taskTitle")?.focus({ preventScroll: true });
});

document.getElementById("profileButton")?.addEventListener("click", () => {
    const menu = document.querySelector(".utility-row");
    const isOpen = menu.classList.toggle("open");
    document.getElementById("profileButton").setAttribute("aria-expanded", String(isOpen));
});

document.addEventListener("click", event => {
    const menu = document.querySelector(".utility-row");
    if (!menu?.classList.contains("open")) return;
    if (event.target.closest(".utility-row, #profileButton")) return;
    menu.classList.remove("open");
    document.getElementById("profileButton")?.setAttribute("aria-expanded", "false");
});

/* =========================================
   DASHBOARD STATS
========================================= */

function renderStats() {
    const now = new Date();
    document.getElementById("todayLabel").textContent =
        `${now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} · ${now.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}`;
}

function renderDashboard() {
    const reminderPreview = document.getElementById("dashboardReminders");
    const upcoming = [...reminders]
        .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
        .slice(0, 3);

    reminderPreview.innerHTML = upcoming.length
        ? upcoming.map((reminder, index) => `
            <article class="reminder-preview">
                <h3>${escapeHTML(reminder.title)}</h3>
                <span class="preview-bell" aria-hidden="true">♧</span>
                <span class="preview-time">◷ ${escapeHTML(formatDisplayTime(reminder.time))} · ${escapeHTML(formatDisplayDate(reminder.date))}</span>
                <span class="preview-tag">${index === 0 ? "Upcoming" : "Reminder"}</span>
            </article>
        `).join("")
        : '<div class="preview-empty">Your morning is clear.<br>Add a reminder to keep a moment in view.</div>';

    const completed = tasks.filter(task => task.completed).length;
    const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
    document.getElementById("taskProgressLabel").textContent =
        `${completed} of ${tasks.length} Completed (${progress}%)`;
    document.getElementById("taskProgressBar").style.width = `${progress}%`;

    const taskPreview = document.getElementById("dashboardTasks");
    taskPreview.innerHTML = tasks.length
        ? tasks.slice(0, 6).map(task => `
            <div class="task-preview ${task.completed ? "done" : ""}">
                <input type="checkbox" data-action="toggle-task" data-id="${task.id}" ${task.completed ? "checked" : ""} aria-label="Mark ${escapeHTML(task.title)} as completed">
                <label>${escapeHTML(task.title)}</label>
            </div>
        `).join("")
        : '<div class="preview-empty">No tasks yet.<br>Add one small thing to your list.</div>';

    const notePreview = document.getElementById("dashboardNotes");
    notePreview.innerHTML = notes.length
        ? [...notes].reverse().slice(0, 2).map(note => `
            <article class="note-preview">
                <span class="note-pin" aria-hidden="true"></span>
                <h3>${escapeHTML(note.title)}</h3>
                <p>${escapeHTML(note.body)}</p>
            </article>
        `).join("")
        : '<div class="note-empty">Your quick notes will sit here.<br>Save a thought to pin it to the board.</div>';
}

document.getElementById("dashboardTasks")?.addEventListener("change", event => {
    const checkbox = event.target.closest('input[data-action="toggle-task"]');
    if (!checkbox) return;
    const task = tasks.find(item => item.id === checkbox.dataset.id);
    if (!task) return;
    task.completed = checkbox.checked;
    saveData();
    renderAll();
});

/* =========================================
   REMINDERS ⏰
========================================= */

const reminderForm = document.getElementById("reminderForm");

reminderForm.addEventListener("submit", async event => {
    event.preventDefault();

    const title = document.getElementById("reminderTitle").value.trim();
    const date = document.getElementById("reminderDate").value;
    const time = document.getElementById("reminderTime").value;
    const details = document.getElementById("reminderDetails").value.trim();
    const audioFile = document.getElementById("reminderAudio").files[0];

    if (!title || !date || !time) {
        showMessage("Please fill in the reminder title, date and time 🌷");
        return;
    }

    let audio = "";

    if (audioFile) {
        if (!audioFile.type.startsWith("audio/")) {
            showMessage("Please select a valid audio file 🎵");
            return;
        }

        try {
            audio = await readFileAsDataURL(audioFile);
        } catch {
            showMessage("Could not read this audio file. Please try again.");
            return;
        }
    }

    reminders.push({
        id: createId(),
        title,
        date,
        time,
        details,
        audio,
        dayBeforeNotified: false,
        dueNotified: false
    });

    saveData();
    reminderForm.reset();

    renderAll();
    showMessage("Your reminder has been saved! 💗");
});

function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

function renderReminders() {
    const container = document.getElementById("reminderList");

    const sorted = [...reminders].sort((a, b) =>
        `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
    );

    if (sorted.length === 0) {
        container.innerHTML = `
            <div class="item-card">
                <h3>🌸 No reminders yet!</h3>
                <p>Your little reminders will appear here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = sorted.map(reminder => `
        <article class="item-card">
            <h3>⏰ ${escapeHTML(reminder.title)}</h3>
            <p>${escapeHTML(reminder.details || "No extra details added.")}</p>

            <div class="item-meta">
                <span>📅 ${formatDisplayDate(reminder.date)}</span>
                <span>🕒 ${formatDisplayTime(reminder.time)}</span>
                ${reminder.audio ? "<span>🎵 Alarm attached</span>" : ""}
            </div>

            <div class="item-actions">
                ${reminder.audio ? `
                    <button type="button" data-action="play-audio" data-id="${reminder.id}">
                        ▶️ Play Alarm
                    </button>
                ` : ""}
                <button type="button" data-action="delete-reminder" data-id="${reminder.id}">
                    🗑️ Delete
                </button>
            </div>
        </article>
    `).join("");
}

/* =========================================
   REMINDER ACTIONS
========================================= */

document.getElementById("reminderList").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;
    const reminder = reminders.find(item => item.id === id);

    if (!reminder) return;

    if (action === "delete-reminder") {
        if (!confirm("Delete this reminder? 🥺")) return;

        reminders = reminders.filter(item => item.id !== id);
        saveData();
        renderAll();
    }

    if (action === "play-audio" && reminder.audio) {
        playAlarm(reminder.audio);
    }
});

function playAlarm(audioData) {
    try {
        const audio = new Audio(audioData);
        audio.play().catch(() => {
            showMessage("Your browser blocked automatic audio. Try pressing Play Alarm again 🎵");
        });
    } catch {
        showMessage("Could not play this audio file.");
    }
}

/* =========================================
   NOTIFICATION PERMISSION 🔔
========================================= */

const notifyBtn = document.getElementById("notifyBtn");

function updateNotificationButton() {
    if (!("Notification" in window)) {
        notifyBtn.textContent = "🔔 Notifications unavailable";
        notifyBtn.disabled = true;
        return;
    }

    notifyBtn.textContent = Notification.permission === "granted"
        ? "✅ Notifications Enabled"
        : "🔔 Enable Notifications";
}

notifyBtn.addEventListener("click", async () => {
    if (!("Notification" in window)) {
        showMessage("This browser does not support notifications.");
        return;
    }

    try {
        const permission = await Notification.requestPermission();

        updateNotificationButton();

        if (permission === "granted") {
            showMessage("Notifications enabled! 🔔");
        } else {
            showMessage("Notifications were not enabled. You can allow them in browser settings.");
        }
    } catch {
        showMessage("Could not request notification permission.");
    }
});

updateNotificationButton();

function sendNotification(title, message) {
    if (!("Notification" in window) || Notification.permission !== "granted") {
        return;
    }

    try {
        new Notification(title, {
            body: message,
            icon: "icon.svg"
        });
    } catch (error) {
        console.log("Notification could not be displayed:", error);
    }
}

/* =========================================
   REMINDER CHECKER
========================================= */

function checkReminders() {
    const now = new Date();
    let changed = false;

    reminders.forEach(reminder => {
        if (!reminder.date || !reminder.time) return;

        const dueTime = new Date(`${reminder.date}T${reminder.time}`);
        if (Number.isNaN(dueTime.getTime())) return;

        const timeLeft = dueTime.getTime() - now.getTime();

        // Reminder one day before, within a one-minute window
        if (
            !reminder.dayBeforeNotified &&
            timeLeft > 0 &&
            timeLeft <= 24 * 60 * 60 * 1000 &&
            timeLeft > 24 * 60 * 60 * 1000 - 60 * 1000
        ) {
            sendNotification(
                "🌷 Reminder for tomorrow!",
                reminder.title
            );

            reminder.dayBeforeNotified = true;
            changed = true;
        }

        // Reminder at due time, within a one-minute window
        if (
            !reminder.dueNotified &&
            timeLeft <= 0 &&
            timeLeft >= -60 * 1000
        ) {
            sendNotification(
                "⏰ It's reminder time!",
                reminder.title
            );

            if (reminder.audio) playAlarm(reminder.audio);

            reminder.dueNotified = true;
            changed = true;
        }
    });

    if (changed) {
        saveData();
    }
}

checkReminders();
setInterval(checkReminders, 15000);

/* =========================================
   TO-DO TASKS ✅
========================================= */

const taskForm = document.getElementById("taskForm");

taskForm.addEventListener("submit", event => {
    event.preventDefault();

    const title = document.getElementById("taskTitle").value.trim();
    const date = document.getElementById("taskDate").value;
    const priority = document.getElementById("taskPriority").value;

    if (!title) return;

    tasks.push({
        id: createId(),
        title,
        date,
        priority,
        completed: false
    });

    saveData();
    taskForm.reset();

    renderAll();
});

function renderTasks() {
    const container = document.getElementById("taskList");

    let filtered = [...tasks];

    if (currentFilter === "open") {
        filtered = filtered.filter(task => !task.completed);
    } else if (currentFilter === "done") {
        filtered = filtered.filter(task => task.completed);
    }

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="item-card">
                <h3>🌼 Nothing here right now!</h3>
                <p>Add a task and make today productive.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(task => `
        <article class="item-card ${task.completed ? "completed" : ""}">
            <div style="display:flex;align-items:flex-start;gap:10px;">
                <input
                    class="task-checkbox"
                    type="checkbox"
                    data-action="toggle-task"
                    data-id="${task.id}"
                    ${task.completed ? "checked" : ""}
                    aria-label="Mark task as completed"
                    style="width:18px;height:18px;min-width:18px;margin-top:2px;accent-color:#d96d9e;"
                >

                <div style="flex:1;min-width:0;">
                    <h3>${escapeHTML(task.title)}</h3>
                    <p>${task.date ? "📅 " + formatDisplayDate(task.date) : "🌷 No due date"}</p>

                    <div class="item-meta">
                        <span class="priority ${escapeHTML(task.priority)}">
                            ${escapeHTML(task.priority)} Priority
                        </span>
                        <span>${task.completed ? "🌟 Completed" : "⏳ Pending"}</span>
                    </div>
                </div>
            </div>

            <div class="item-actions">
                <button type="button" data-action="delete-task" data-id="${task.id}">
                    🗑️ Delete
                </button>
            </div>
        </article>
    `).join("");
}

document.getElementById("taskList").addEventListener("change", event => {
    const checkbox = event.target.closest('input[data-action="toggle-task"]');
    if (!checkbox) return;

    const task = tasks.find(item => item.id === checkbox.dataset.id);
    if (!task) return;

    task.completed = checkbox.checked;
    saveData();
    renderAll();
});

document.getElementById("taskList").addEventListener("click", event => {
    const button = event.target.closest('button[data-action="delete-task"]');
    if (!button) return;

    if (!confirm("Delete this task? 🥺")) return;

    tasks = tasks.filter(task => task.id !== button.dataset.id);
    saveData();
    renderAll();
});

/* TASK FILTERS */

document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".filter").forEach(filter => {
            filter.classList.remove("active");
        });

        button.classList.add("active");
        currentFilter = button.dataset.filter;
        renderTasks();
    });
});

/* =========================================
   NOTES 📔
========================================= */

const noteForm = document.getElementById("noteForm");

noteForm.addEventListener("submit", event => {
    event.preventDefault();

    const title = document.getElementById("noteTitle").value.trim();
    const body = document.getElementById("noteBody").value.trim();

    if (!title || !body) return;

    if (editingNoteId) {
        const note = notes.find(item => item.id === editingNoteId);

        if (note) {
            note.title = title;
            note.body = body;
            note.updatedAt = new Date().toISOString();
        }

        editingNoteId = null;
    } else {
        notes.push({
            id: createId(),
            title,
            body,
            createdAt: new Date().toISOString()
        });
    }

    saveData();
    noteForm.reset();

    const submitButton = noteForm.querySelector('button[type="submit"]');
    submitButton.textContent = "💖 Save My Note";

    renderAll();
});

function renderNotes() {
    const container = document.getElementById("noteList");

    if (notes.length === 0) {
        container.innerHTML = `
            <div class="item-card">
                <h3>📔 Your journal is waiting!</h3>
                <p>Write your first little note here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = [...notes].reverse().map(note => `
        <article class="item-card">
            <h3>💌 ${escapeHTML(note.title)}</h3>
            <p>${escapeHTML(note.body).replace(/\n/g, "<br>")}</p>

            <div class="item-meta">
                <span>🗓️ ${note.updatedAt
                    ? new Date(note.updatedAt).toLocaleDateString("en-IN")
                    : note.createdAt
                        ? new Date(note.createdAt).toLocaleDateString("en-IN")
                        : "Saved note"}</span>
            </div>

            <div class="item-actions">
                <button type="button" data-action="edit-note" data-id="${note.id}">
                    ✏️ Edit
                </button>
                <button type="button" data-action="delete-note" data-id="${note.id}">
                    🗑️ Delete
                </button>
            </div>
        </article>
    `).join("");
}

document.getElementById("noteList").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const note = notes.find(item => item.id === button.dataset.id);
    if (!note) return;

    if (button.dataset.action === "edit-note") {
        editingNoteId = note.id;

        document.getElementById("noteTitle").value = note.title;
        document.getElementById("noteBody").value = note.body;

        noteForm.querySelector('button[type="submit"]').textContent = "💗 Update Note";

        document.getElementById("notes").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        document.getElementById("noteTitle").focus();
    }

    if (button.dataset.action === "delete-note") {
        if (!confirm("Delete this note? 🥺")) return;

        notes = notes.filter(item => item.id !== note.id);

        if (editingNoteId === note.id) {
            editingNoteId = null;
            noteForm.reset();
            noteForm.querySelector('button[type="submit"]').textContent = "💖 Save My Note";
        }

        saveData();
        renderAll();
    }
});

/* =========================================
   MINI CALENDAR 📅
========================================= */

const calendarGrid = document.getElementById("calendarGrid");
const calendarMonth = document.getElementById("calendarMonth");

function renderCalendar() {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    calendarMonth.textContent = calendarDate.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
    });

    let html = "";

    for (let i = 0; i < firstDay; i++) {
        html += `<div class="calendar-day empty"></div>`;
    }

    const today = formatDate(new Date());

    for (let day = 1; day <= daysInMonth; day++) {
        const dateString = formatDate(new Date(year, month, day));
        const hasEvent = reminders.some(reminder => reminder.date === dateString);

        const classes = [
            "calendar-day",
            dateString === today ? "today" : "",
            dateString === selectedDate ? "selected" : "",
            hasEvent ? "has-event" : ""
        ].filter(Boolean).join(" ");

        html += `
            <button
                type="button"
                class="${classes}"
                data-date="${dateString}"
                aria-label="${dateString}${hasEvent ? ", has reminders" : ""}"
            >
                ${day}
            </button>
        `;
    }

    calendarGrid.innerHTML = html;

    renderSelectedDate();
}

document.getElementById("prevMonth").addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() - 1);
    renderCalendar();
});

document.getElementById("nextMonth").addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() + 1);
    renderCalendar();
});

calendarGrid.addEventListener("click", event => {
    const dayButton = event.target.closest("button[data-date]");
    if (!dayButton) return;

    selectedDate = dayButton.dataset.date;
    renderCalendar();
});

function renderSelectedDate() {
    const label = document.getElementById("selectedDateLabel");
    const container = document.getElementById("selectedDateEvents");

    label.textContent = "🌷 " + formatDisplayDate(selectedDate);

    const dayReminders = reminders
        .filter(reminder => reminder.date === selectedDate)
        .sort((a, b) => a.time.localeCompare(b.time));

    if (dayReminders.length === 0) {
        container.innerHTML = `
            <p class="muted">No reminders for this day. Enjoy your free time! 🦋</p>
        `;
        return;
    }

    container.innerHTML = dayReminders.map(reminder => `
        <div class="calendar-event">
            <strong>⏰ ${escapeHTML(reminder.title)}</strong>
            <p>${escapeHTML(formatDisplayTime(reminder.time))}</p>
        </div>
    `).join("");
}

/* =========================================
   EXPORT BACKUP 📥
========================================= */

document.getElementById("exportBtn").addEventListener("click", () => {
    const backup = {
        app: "SECUE",
        version: 1,
        exportedAt: new Date().toISOString(),
        reminders,
        tasks,
        notes
    };

    const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `SECUE_Backup_${formatDate(new Date())}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    showMessage("Your SECUE backup is ready! 🎁");
});

/* =========================================
   IMPORT / RESTORE BACKUP 📤
========================================= */

const importFile = document.getElementById("importFile");

document.getElementById("importBtn").addEventListener("click", () => {
    importFile.click();
});

importFile.addEventListener("change", async () => {
    const file = importFile.files[0];
    if (!file) return;

    try {
        const text = await file.text();
        const backup = JSON.parse(text);

        if (
            !backup ||
            !Array.isArray(backup.reminders) ||
            !Array.isArray(backup.tasks) ||
            !Array.isArray(backup.notes)
        ) {
            throw new Error("Invalid backup format");
        }

        const validReminders = backup.reminders.every(item =>
            item &&
            typeof item.title === "string" &&
            typeof item.date === "string" &&
            typeof item.time === "string"
        );

        const validTasks = backup.tasks.every(item =>
            item &&
            typeof item.title === "string" &&
            typeof item.completed === "boolean"
        );

        const validNotes = backup.notes.every(item =>
            item &&
            typeof item.title === "string" &&
            typeof item.body === "string"
        );

        if (!validReminders || !validTasks || !validNotes) {
            throw new Error("Backup contains invalid data");
        }

        const confirmed = confirm(
            "Restore this backup? Your current SECUE reminders, tasks and notes will be replaced. Export a backup of your current data first if you want to keep it."
        );

        if (!confirmed) {
            importFile.value = "";
            return;
        }

        reminders = backup.reminders;
        tasks = backup.tasks;
        notes = backup.notes;

        saveData();
        renderAll();

        showMessage("Backup restored successfully! Welcome back 💗");

    } catch (error) {
        showMessage("This backup file is invalid or could not be read. Please choose a SECUE JSON backup.");
    }

    importFile.value = "";
});

/* =========================================
   RENDER EVERYTHING
========================================= */

function renderAll() {
    renderStats();
    renderDashboard();
    renderReminders();
    renderTasks();
    renderNotes();
    renderCalendar();
}

renderAll();

/* =========================================
   SERVICE WORKER
========================================= */

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
            .then(() => console.log("SECUE is ready for offline use 🌷"))
            .catch(error => console.log("Service worker registration failed:", error));
    });
}
