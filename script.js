
// Sample data

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const STORAGE_KEY = "schedulr_database_v1";

const defaultData = {
    instructors: [
        {
            id: 1,
            name: "Juan Dela Cruz",
            department: "Computer Science",
            availability: "Mon, Wed, Fri",
            start: "08:00",
            end: "16:00"
        },
        {
            id: 2,
            name: "Maria Santos",
            department: "Information Systems",
            availability: "Tue, Thu",
            start: "09:00",
            end: "15:00"
        },
        {
            id: 3,
            name: "Pedro Reyes",
            department: "Mathematics",
            availability: "Mon, Tue, Wed, Thu, Fri",
            start: "08:00",
            end: "17:00"
        },
        {
            id: 4,
            name: "Ana Lim",
            department: "Information Systems",
            availability: "Mon, Tue, Wed, Thu, Fri",
            start: "08:00",
            end: "17:00"
        }
    ],

    subjects: [
        { id: 1, name: "Programming 1", code: "CS101", units: 3 },
        { id: 2, name: "Database Management", code: "IS202", units: 3 },
        { id: 3, name: "Discrete Mathematics", code: "MATH101", units: 3 },
        { id: 4, name: "Web Development", code: "IS203", units: 3 }
    ],

    rooms: [
        { id: 1, name: "Lab 1", type: "Computer Laboratory", capacity: 40 },
        { id: 2, name: "Lab 2", type: "Computer Laboratory", capacity: 35 },
        { id: 3, name: "Room 204", type: "Lecture Room", capacity: 45 },
        { id: 4, name: "Lab 3", type: "Computer Laboratory", capacity: 40 }
    ],

    sections: [
        { id: 1, name: "ICT 12-A", program: "ICT", size: 32 },
        { id: 2, name: "ICT 12-B", program: "ICT", size: 30 },
        { id: 3, name: "BSIS 2-A", program: "BSIS", size: 35 }
    ],

    schedules: [
        {
            id: 1,
            subject: 1,
            instructor: 1,
            room: 1,
            section: 1,
            days: ["Mon", "Wed", "Fri"],
            start: "08:00",
            end: "09:00",
            semester: "1st Semester",
            year: "2026–2027"
        },
        {
            id: 2,
            subject: 2,
            instructor: 2,
            room: 2,
            section: 2,
            days: ["Tue", "Thu"],
            start: "10:00",
            end: "11:30",
            semester: "1st Semester",
            year: "2026–2027"
        },
        {
            id: 3,
            subject: 3,
            instructor: 3,
            room: 3,
            section: 1,
            days: ["Tue", "Thu"],
            start: "08:00",
            end: "09:30",
            semester: "1st Semester",
            year: "2026–2027"
        },
        {
            id: 4,
            subject: 4,
            instructor: 4,
            room: 4,
            section: 1,
            days: ["Mon", "Wed", "Fri"],
            start: "09:00",
            end: "10:00",
            semester: "1st Semester",
            year: "2026–2027"
        }
    ]
};

// Initialization

let database;

try {
    const savedData = localStorage.getItem(STORAGE_KEY);

    database = savedData
        ? JSON.parse(savedData)
        : JSON.parse(JSON.stringify(defaultData));

} catch (error) {
    database = JSON.parse(JSON.stringify(defaultData));
}

let currentPage = "dashboard";
let editingSchedule = null;
let editingRecord = null;
let currentCategory = null;
let currentReport = "class";
let lastConflict = "";
let toastTimer;

const pageContent = document.getElementById("pageContent");

function saveDatabase() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(database));
}

function refreshIcons() {
    if (window.lucide) {
        lucide.createIcons();
    }
}

function icon(name) {
    return `<i data-lucide="${name}"></i>`;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

function getRecord(category, id) {
    return database[category].find(item => item.id === Number(id));
}

function getName(category, id) {
    return getRecord(category, id)?.name || "Unavailable";
}

function generateId(category) {
    return Math.max(0, ...database[category].map(item => item.id)) + 1;
}

function formatTime(time) {
    if (!time) return "";

    const [hour, minute] = time.split(":").map(Number);

    return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

function timeToMinutes(time) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
}

function showToast(message) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.hidden = false;

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.hidden = true;
    }, 3500);
}

// Navigation

function navigate(page) {
    currentPage = page;
    editingSchedule = null;

    document.querySelectorAll("[data-page]").forEach(button => {
        button.classList.toggle("active", button.dataset.page === page);
    });

    document.getElementById("breadcrumb").textContent = capitalize(page);

    renderPage();
    window.scrollTo(0, 0);
}

function renderPage() {
    switch (currentPage) {
        case "dashboard":
            renderDashboard();
            break;

        case "schedules":
            renderSchedules();
            break;

        case "instructors":
        case "subjects":
        case "rooms":
        case "sections":
            renderManagement(currentPage);
            break;

        case "reports":
            renderReports();
            break;
    }

    refreshIcons();
}

function pageHeading(title, description, action = "") {
    return `
        <div class="page-heading">
            <div>
                <h1>${escapeHTML(title)}</h1>
                <p>${escapeHTML(description)}</p>
            </div>
            ${action}
        </div>
    `;
}

function sectionHeading(title, description = "") {
    return `
        <div class="section-heading">
            <div>
                <h2>${escapeHTML(title)}</h2>
                <p>${escapeHTML(description)}</p>
            </div>
        </div>
    `;
}

// Dashboard

function renderDashboard() {
    const stats = [
        {
            name: "Total Instructors",
            value: database.instructors.length,
            icon: "users",
            color: "lavender",
            description: "Registered instructors"
        },
        {
            name: "Total Rooms",
            value: database.rooms.length,
            icon: "building-2",
            color: "blue",
            description: "Registered classrooms"
        },
        {
            name: "Total Subjects",
            value: database.subjects.length,
            icon: "book-open",
            color: "green",
            description: "Academic subjects"
        },
        {
            name: "Active Schedules",
            value: database.schedules.length,
            icon: "calendar-days",
            color: "peach",
            description: "Scheduled classes"
        }
    ];

    const statCards = stats.map(stat => `
        <div class="stat-card ${stat.color}">
            <div class="stat-top">
                <div class="stat-icon">${icon(stat.icon)}</div>
                ${icon("arrow-up-right")}
            </div>
            <div class="stat-label">${stat.name}</div>
            <div class="stat-value">${stat.value}</div>
            <div class="stat-description">${stat.description}</div>
        </div>
    `).join("");

    const counts = DAYS.map(day =>
        database.schedules.filter(schedule =>
            schedule.days.includes(day)
        ).length
    );

    const maximum = Math.max(...counts, 1);

    const chart = DAYS.map((day, index) => `
        <div class="chart-column">
            <div class="chart-value">${counts[index]}</div>
            <div class="chart-bar"
                 style="height:${Math.max(2, counts[index] / maximum * 75)}%">
            </div>
            <div class="chart-label">${day}</div>
        </div>
    `).join("");

    pageContent.innerHTML = `
        ${pageHeading(
            "Dashboard",
            "Welcome back, Admin. Manage your academic schedules in one place.",
            `<button class="button button-primary" data-action="create-schedule">
                ${icon("plus")} Create Schedule
            </button>`
        )}

        <div class="stats-grid">${statCards}</div>

        <div class="dashboard-grid">

            <div class="card">
                ${sectionHeading(
                    "Schedule Overview",
                    "Number of scheduled classes per weekday"
                )}
                <div class="chart-container">${chart}</div>
            </div>

            <div class="card">
                ${sectionHeading(
                    "Quick Actions",
                    "Frequently used scheduling tools"
                )}

                <div class="quick-actions">
                    ${quickAction("calendar-plus", "Create Schedule", "create-schedule")}
                    ${quickAction("user-plus", "Add Instructor", "add-record:instructors")}
                    ${quickAction("building-2", "Add Room", "add-record:rooms")}
                    ${quickAction("book-open", "Add Subject", "add-record:subjects")}
                </div>
            </div>

        </div>

        <div class="dashboard-bottom">

            <div class="card">
                ${sectionHeading(
                    "Conflict Monitor",
                    "Review scheduling validation alerts"
                )}

                ${lastConflict
                    ? `
                        <div class="alert alert-danger">
                            ${icon("alert-triangle")}
                            <div>
                                <strong>Last validation failed</strong>
                                <p>${escapeHTML(lastConflict)}</p>
                            </div>
                        </div>
                    `
                    : `
                        <div class="alert alert-success">
                            ${icon("shield-check")}
                            <div>
                                <strong>No recent conflict alerts</strong>
                                <p>New schedules are checked before saving.</p>
                            </div>
                        </div>
                    `
                }
            </div>

            <div class="card">
                ${sectionHeading(
                    "Room Utilization",
                    "Weekly classroom usage against a 48-hour reference"
                )}
                ${renderRoomProgress()}
            </div>

        </div>

        <div class="card">

            <div class="section-heading">
                <div>
                    <h2>Current Class Schedules</h2>
                    <p>Overview of scheduled academic classes</p>
                </div>

                <button class="button button-secondary" data-page="schedules">
                    View All ${icon("arrow-right")}
                </button>
            </div>

            ${scheduleTable(database.schedules.slice(0, 5), false)}

        </div>
    `;
}

function quickAction(iconName, label, action) {
    return `
        <button class="quick-action" data-action="${action}">
            <div class="quick-action-icon">${icon(iconName)}</div>
            <strong>${label}</strong>
        </button>
    `;
}

function roomHours(roomId) {
    return database.schedules
        .filter(schedule => schedule.room === roomId)
        .reduce((total, schedule) => {
            const duration =
                timeToMinutes(schedule.end) - timeToMinutes(schedule.start);

            return total + duration * schedule.days.length / 60;
        }, 0);
}

function renderRoomProgress() {
    if (!database.rooms.length) {
        return `<div class="empty-state">No rooms available.</div>`;
    }

    return database.rooms.slice(0, 4).map(room => {
        const hours = roomHours(room.id);
        const percentage = Math.min(hours / 48 * 100, 100);

        return `
            <div class="progress-item">
                <div class="progress-label">
                    <strong>${escapeHTML(room.name)}</strong>
                    <span>${hours.toFixed(1)} hrs</span>
                </div>

                <div class="progress-track">
                    <div class="progress-fill" style="width:${percentage}%"></div>
                </div>
            </div>
        `;
    }).join("");
}

// Table components

function createTable(headers, rows) {
    return `
        <div class="table-wrapper">
            <table>
                <thead>
                    <tr>
                        ${headers.map(header =>
                            `<th>${escapeHTML(header)}</th>`
                        ).join("")}
                    </tr>
                </thead>

                <tbody>
                    ${rows.length
                        ? rows.map(row => `
                            <tr>
                                ${row.map(cell => `<td>${cell}</td>`).join("")}
                            </tr>
                        `).join("")
                        : `
                            <tr>
                                <td colspan="${headers.length}">
                                    <div class="empty-state">No records found.</div>
                                </td>
                            </tr>
                        `
                    }
                </tbody>
            </table>
        </div>
    `;
}

function actionButtons(editAction, deleteAction) {
    return `
        <div class="table-actions">

            <button class="action-button" title="Edit" data-action="${editAction}">
                ${icon("pencil")}
            </button>

            <button class="action-button delete" title="Delete" data-action="${deleteAction}">
                ${icon("trash-2")}
            </button>

        </div>
    `;
}

function searchBox(placeholder) {
    return `
        <div class="search-box">
            ${icon("search")}
            <input type="search" id="tableSearch"
                   placeholder="${placeholder}" autocomplete="off">
        </div>
    `;
}

// Schedule management

function scheduleTable(schedules, showActions = true) {
    const headers = [
        "Subject", "Instructor", "Room", "Section",
        "Days", "Time", "Status"
    ];

    if (showActions) headers.push("Actions");

    const rows = schedules.map(schedule => {
        const row = [
            `<span class="table-primary">
                ${escapeHTML(getName("subjects", schedule.subject))}
            </span>`,

            escapeHTML(getName("instructors", schedule.instructor)),
            escapeHTML(getName("rooms", schedule.room)),
            escapeHTML(getName("sections", schedule.section)),
            escapeHTML(schedule.days.join(", ")),

            `${formatTime(schedule.start)} – ${formatTime(schedule.end)}`,

            `<span class="status-badge">Scheduled</span>`
        ];

        if (showActions) {
            row.push(actionButtons(
                `edit-schedule:${schedule.id}`,
                `delete-schedule:${schedule.id}`
            ));
        }

        return row;
    });

    return createTable(headers, rows);
}

function resourceOptions(category, selectedId) {
    return `
        <option value="">Select an option</option>

        ${database[category].map(item => `
            <option value="${item.id}"
                ${item.id === Number(selectedId) ? "selected" : ""}>
                ${escapeHTML(item.name)}
            </option>
        `).join("")}
    `;
}

function selectField(label, name, category, selectedId) {
    return `
        <div class="form-group">
            <label for="${name}">${label}</label>

            <select class="form-control" id="${name}" name="${name}" required>
                ${resourceOptions(category, selectedId)}
            </select>
        </div>
    `;
}

function renderSchedules() {
    const schedule = editingSchedule
        ? getRecord("schedules", editingSchedule)
        : null;

    pageContent.innerHTML = `
        ${pageHeading(
            "Class Schedules",
            "Create and manage conflict-free academic schedules."
        )}

        <div class="schedule-layout">

            <div class="card">

                ${sectionHeading(
                    schedule ? "Edit Schedule" : "Create Schedule",
                    "Configure the class schedule below."
                )}

                <form id="scheduleForm">

                    ${selectField("Subject", "subject", "subjects", schedule?.subject)}
                    ${selectField("Instructor", "instructor", "instructors", schedule?.instructor)}
                    ${selectField("Room", "room", "rooms", schedule?.room)}
                    ${selectField("Section", "section", "sections", schedule?.section)}

                    <div class="form-group">
                        <label>Class Days</label>

                        <div class="day-selector">
                            ${DAYS.map(day => `
                                <label class="day-option">
                                    <input type="checkbox" name="days" value="${day}"
                                        ${schedule?.days.includes(day) ? "checked" : ""}>
                                    <span>${day}</span>
                                </label>
                            `).join("")}
                        </div>
                    </div>

                    <div class="form-row">

                        <div class="form-group">
                            <label>Start Time</label>
                            <input type="time" name="start" class="form-control"
                                   value="${schedule?.start || "08:00"}" required>
                        </div>

                        <div class="form-group">
                            <label>End Time</label>
                            <input type="time" name="end" class="form-control"
                                   value="${schedule?.end || "09:00"}" required>
                        </div>

                    </div>

                    <div class="form-group">
                        <label>Semester</label>

                        <select name="semester" class="form-control" required>
                            ${["1st Semester", "2nd Semester", "Summer"].map(semester => `
                                <option ${schedule?.semester === semester ? "selected" : ""}>
                                    ${semester}
                                </option>
                            `).join("")}
                        </select>
                    </div>

                    <div class="form-group">
                        <label>School Year</label>

                        <select name="year" class="form-control" required>
                            ${["2026–2027", "2027–2028", "2028–2029"].map(year => `
                                <option ${schedule?.year === year ? "selected" : ""}>
                                    ${year}
                                </option>
                            `).join("")}
                        </select>
                    </div>

                    <div id="scheduleAlert"></div>

                    <div class="form-buttons">

                        <button type="submit" class="button button-primary button-full">
                            ${icon("shield-check")} Validate & Save Schedule
                        </button>

                        <button type="button" class="button button-secondary button-full"
                                data-action="create-schedule">
                            Clear Form
                        </button>

                    </div>

                </form>

            </div>

            <div class="card">

                ${sectionHeading(
                    "Existing Schedules",
                    "Manage and review scheduled classes."
                )}

                <div class="toolbar">

                    ${searchBox("Search schedules...")}

                    <select id="semesterFilter" class="form-control" style="width:auto">
                        <option value="">All Semesters</option>
                        <option>1st Semester</option>
                        <option>2nd Semester</option>
                        <option>Summer</option>
                    </select>

                </div>

                <div id="tableContent">
                    ${scheduleTable(database.schedules)}
                </div>

            </div>

        </div>
    `;
}

// Conflict validation

function validateSchedule(schedule, ignoredId = null) {
    const errors = [];

    if (!schedule.days.length) {
        errors.push("Select at least one class day.");
    }

    if (schedule.start >= schedule.end) {
        errors.push("End time must be later than start time.");
    }

    const instructor = getRecord("instructors", schedule.instructor);
    const room = getRecord("rooms", schedule.room);
    const section = getRecord("sections", schedule.section);

    if (!instructor || !room || !section ||
        !getRecord("subjects", schedule.subject)) {

        errors.push("Select valid academic resources.");
        return errors;
    }

    const availableDays = instructor.availability
        .split(",")
        .map(day => day.trim());

    if (schedule.days.some(day => !availableDays.includes(day))) {
        errors.push("Instructor is unavailable on the selected days.");
    }

    if (schedule.start < instructor.start || schedule.end > instructor.end) {
        errors.push("Schedule is outside the instructor's available hours.");
    }

    if (Number(section.size) > Number(room.capacity)) {
        errors.push("Room capacity is insufficient for this section.");
    }

    database.schedules.forEach(existing => {

        if (existing.id === ignoredId) return;

        if (existing.semester !== schedule.semester ||
            existing.year !== schedule.year) return;

        const sameDay = existing.days.some(day =>
            schedule.days.includes(day)
        );

        const overlappingTime =
            schedule.start < existing.end &&
            schedule.end > existing.start;

        if (!sameDay || !overlappingTime) return;

        const conflicts = [];

        if (existing.instructor === schedule.instructor) {
            conflicts.push("Instructor");
        }

        if (existing.room === schedule.room) {
            conflicts.push("Room");
        }

        if (existing.section === schedule.section) {
            conflicts.push("Section");
        }

        if (conflicts.length) {
            errors.push(
                `${conflicts.join(", ")} conflict with ${
                    getName("subjects", existing.subject)
                } (${getName("sections", existing.section)}).`
            );
        }
    });

    return errors;
}

function saveSchedule(form) {
    const values = new FormData(form);

    const schedule = {
        id: editingSchedule || generateId("schedules"),
        subject: Number(values.get("subject")),
        instructor: Number(values.get("instructor")),
        room: Number(values.get("room")),
        section: Number(values.get("section")),
        days: values.getAll("days"),
        start: values.get("start"),
        end: values.get("end"),
        semester: values.get("semester"),
        year: values.get("year")
    };

    const errors = validateSchedule(schedule, editingSchedule);

    if (errors.length) {
        lastConflict = errors.join(" ");

        document.getElementById("scheduleAlert").innerHTML = `
            <div class="alert alert-danger">
                ${icon("alert-triangle")}

                <div>
                    <strong>Conflict Detected</strong>
                    ${errors.map(error => `<p>${escapeHTML(error)}</p>`).join("")}
                </div>
            </div>
        `;

        refreshIcons();
        return;
    }

    if (editingSchedule) {
        const index = database.schedules.findIndex(
            item => item.id === editingSchedule
        );

        database.schedules[index] = schedule;

    } else {
        database.schedules.push(schedule);
    }

    lastConflict = "";
    editingSchedule = null;

    saveDatabase();
    renderPage();
    showToast("Schedule successfully validated and saved.");
}

// Resource management

const managementConfig = {
    instructors: {
        singular: "Instructor",
        description: "Manage instructors and their teaching availability.",
        fields: [
            ["name", "Instructor Name", "text"],
            ["department", "Department", "text"],
            ["availability", "Available Days (Mon, Tue, Wed...)", "text"],
            ["start", "Available From", "time"],
            ["end", "Available Until", "time"]
        ]
    },

    subjects: {
        singular: "Subject",
        description: "Manage academic subjects, codes, and units.",
        fields: [
            ["name", "Subject Name", "text"],
            ["code", "Subject Code", "text"],
            ["units", "Number of Units", "number"]
        ]
    },

    rooms: {
        singular: "Room",
        description: "Manage classrooms, laboratories, and capacities.",
        fields: [
            ["name", "Room Name", "text"],
            ["type", "Room Type", "text"],
            ["capacity", "Room Capacity", "number"]
        ]
    },

    sections: {
        singular: "Section",
        description: "Manage student sections and class sizes.",
        fields: [
            ["name", "Section Name", "text"],
            ["program", "Program", "text"],
            ["size", "Number of Students", "number"]
        ]
    }
};

function instructorLoad(id) {
    return database.schedules
        .filter(schedule => schedule.instructor === id)
        .reduce((total, schedule) => {
            const subject = getRecord("subjects", schedule.subject);
            return total + Number(subject?.units || 0);
        }, 0);
}

function renderManagement(category) {
    const config = managementConfig[category];

    pageContent.innerHTML = `
        ${pageHeading(
            `${config.singular} Management`,
            config.description,
            `<button class="button button-primary" data-action="add-record:${category}">
                ${icon("plus")} Add ${config.singular}
            </button>`
        )}

        <div class="card">

            ${sectionHeading(
                `All ${capitalize(category)}`,
                `${database[category].length} registered records`
            )}

            <div class="toolbar">

                ${searchBox(`Search ${category}...`)}

                ${category === "instructors"
                    ? `
                        <select id="departmentFilter" class="form-control" style="width:auto">

                            <option value="">All Departments</option>

                            ${[...new Set(database.instructors.map(
                                item => item.department
                            ))].map(department => `
                                <option value="${escapeHTML(department)}">
                                    ${escapeHTML(department)}
                                </option>
                            `).join("")}

                        </select>
                    `
                    : ""
                }

            </div>

            <div id="tableContent">
                ${managementTable(category, database[category])}
            </div>

        </div>
    `;
}

function managementTable(category, records) {
    let headers = [];
    let rows = [];

    if (category === "instructors") {
        headers = [
            "Instructor", "Department", "Availability",
            "Teaching Load", "Actions"
        ];

        rows = records.map(item => [
            `<strong>${escapeHTML(item.name)}</strong>`,

            escapeHTML(item.department),

            `${escapeHTML(item.availability)}
             <br>
             <span class="table-secondary">
                 ${formatTime(item.start)} – ${formatTime(item.end)}
             </span>`,

            `${instructorLoad(item.id)} units`,

            actionButtons(
                `edit-record:${category}:${item.id}`,
                `delete-record:${category}:${item.id}`
            )
        ]);

    } else {
        const fields = managementConfig[category].fields;

        headers = [
            ...fields.map(field => field[1]),
            "Actions"
        ];

        rows = records.map(item => [
            ...fields.map(field => escapeHTML(item[field[0]])),

            actionButtons(
                `edit-record:${category}:${item.id}`,
                `delete-record:${category}:${item.id}`
            )
        ]);
    }

    return createTable(headers, rows);
}

// Add and edit records

function openRecordModal(category, id = null) {
    currentCategory = category;
    editingRecord = id;

    const config = managementConfig[category];
    const record = id ? getRecord(category, id) : {};

    document.getElementById("modalTitle").textContent =
        `${id ? "Edit" : "Add"} ${config.singular}`;

    document.getElementById("modalFields").innerHTML =
        config.fields.map(([name, label, type]) => `
            <div class="form-group">

                <label for="record-${name}">${escapeHTML(label)}</label>

                <input id="record-${name}"
                       class="form-control"
                       type="${type}"
                       name="${name}"
                       value="${escapeHTML(record[name] ?? "")}"
                       ${type === "number" ? 'min="1" step="1"' : ""}
                       required>

            </div>
        `).join("");

    document.getElementById("modalOverlay").hidden = false;

    document.querySelector("#modalFields input")?.focus();
    refreshIcons();
}

function closeRecordModal() {
    document.getElementById("modalOverlay").hidden = true;

    editingRecord = null;
    currentCategory = null;
}

function saveRecord(form) {
    const category = currentCategory;
    const formData = new FormData(form);

    const record = {
        id: editingRecord || generateId(category)
    };

    managementConfig[category].fields.forEach(([name, label, type]) => {
        record[name] = type === "number"
            ? Number(formData.get(name))
            : String(formData.get(name)).trim();
    });

    if (managementConfig[category].fields.some(([name]) => record[name] === "")) {
        showToast("Please complete all required fields.");
        return;
    }

    const duplicate = database[category].some(item =>
        item.id !== editingRecord &&
        item.name.toLowerCase() === record.name.toLowerCase()
    );

    if (duplicate) {
        showToast("A record with this name already exists.");
        return;
    }

    if (category === "subjects") {
        const duplicateCode = database.subjects.some(item =>
            item.id !== editingRecord &&
            item.code.toLowerCase() === record.code.toLowerCase()
        );

        if (duplicateCode) {
            showToast("Subject code already exists.");
            return;
        }
    }

    if (category === "instructors") {
        const availableDays = record.availability
            .split(",")
            .map(day => day.trim());

        if (availableDays.some(day => !DAYS.includes(day)) ||
            record.start >= record.end) {

            showToast(
                "Use valid days, such as Mon, Wed, Fri, and valid available hours."
            );

            return;
        }

        record.availability = [...new Set(availableDays)].join(", ");
    }

    if (editingRecord) {
        const index = database[category].findIndex(
            item => item.id === editingRecord
        );

        const previous = database[category][index];

        database[category][index] = record;

        const invalidSchedule = database.schedules.find(schedule =>
            validateSchedule(schedule, schedule.id).length > 0
        );

        if (invalidSchedule) {
            database[category][index] = previous;

            showToast("This change would invalidate an existing schedule.");
            return;
        }

    } else {
        database[category].push(record);
    }

    saveDatabase();
    closeRecordModal();
    renderPage();

    showToast("Record saved successfully.");
}

// Delete records

function deleteRecord(category, id) {
    const scheduleFields = {
        instructors: "instructor",
        subjects: "subject",
        rooms: "room",
        sections: "section"
    };

    const isAssigned = database.schedules.some(schedule =>
        schedule[scheduleFields[category]] === id
    );

    if (isAssigned) {
        showToast(
            "This record is assigned to a schedule. Remove its assignment first."
        );

        return;
    }

    if (!confirm("Are you sure you want to delete this record?")) {
        return;
    }

    database[category] = database[category].filter(
        record => record.id !== id
    );

    saveDatabase();
    renderPage();
    showToast("Record deleted successfully.");
}

function deleteSchedule(id) {
    if (!confirm("Are you sure you want to delete this schedule?")) {
        return;
    }

    database.schedules = database.schedules.filter(
        schedule => schedule.id !== id
    );

    editingSchedule = null;

    saveDatabase();
    renderPage();
    showToast("Schedule deleted successfully.");
}

// Reports

const reportTypes = [
    {
        key: "class",
        title: "Class Schedule Report",
        icon: "calendar-days",
        description: "View all academic class schedules."
    },
    {
        key: "instructor",
        title: "Instructor Load Report",
        icon: "users",
        description: "Review teaching assignments and units."
    },
    {
        key: "room",
        title: "Room Utilization Report",
        icon: "building-2",
        description: "Monitor classroom usage."
    },
    {
        key: "section",
        title: "Section Schedule Report",
        icon: "layers",
        description: "Review schedules by section."
    }
];

function renderReports() {
    const activeReport = reportTypes.find(
        report => report.key === currentReport
    );

    pageContent.innerHTML = `
        ${pageHeading(
            "Reports",
            "Find information quickly and generate clear academic reports.",
            `<button class="button button-primary" data-action="print-report">
                ${icon("printer")} Print Report
            </button>`
        )}

        <div class="report-grid">

            ${reportTypes.map(report => `
                <button class="report-card ${currentReport === report.key ? "selected" : ""}"
                        data-action="select-report:${report.key}">

                    ${icon(report.icon)}
                    <h3>${report.title}</h3>
                    <p>${report.description}</p>

                </button>
            `).join("")}

        </div>

        <div class="card">

            ${sectionHeading(activeReport.title, "Academic scheduling report")}

            <div class="toolbar">
                ${searchBox("Search report...")}
            </div>

            <div id="tableContent">
                ${generateReport()}
            </div>

        </div>
    `;
}

function scheduleSearchText(schedule) {
    return [
        getName("subjects", schedule.subject),
        getName("instructors", schedule.instructor),
        getName("rooms", schedule.room),
        getName("sections", schedule.section),
        schedule.semester,
        schedule.year,
        ...schedule.days
    ].join(" ").toLowerCase();
}

function generateReport(query = "") {
    query = query.toLowerCase();

    const matches = value =>
        String(value).toLowerCase().includes(query);

    const schedules = database.schedules.filter(
        schedule => scheduleSearchText(schedule).includes(query)
    );

    if (currentReport === "class") {
        return scheduleTable(schedules, false);
    }

    if (currentReport === "section") {
        return scheduleTable(
            [...schedules].sort((first, second) =>
                getName("sections", first.section).localeCompare(
                    getName("sections", second.section)
                )
            ),
            false
        );
    }

    if (currentReport === "instructor") {
        return createTable(
            ["Instructor", "Department", "Assigned Subjects", "Teaching Load"],

            database.instructors
                .filter(instructor =>
                    matches(`${instructor.name} ${instructor.department}`)
                )
                .map(instructor => [
                    escapeHTML(instructor.name),
                    escapeHTML(instructor.department),

                    escapeHTML(
                        database.schedules
                            .filter(schedule => schedule.instructor === instructor.id)
                            .map(schedule => getName("subjects", schedule.subject))
                            .join(", ") || "None"
                    ),

                    `${instructorLoad(instructor.id)} units`
                ])
        );
    }

    if (currentReport === "room") {
        return createTable(
            ["Room", "Room Type", "Capacity", "Scheduled Classes", "Weekly Hours"],

            database.rooms
                .filter(room => matches(`${room.name} ${room.type}`))
                .map(room => [
                    escapeHTML(room.name),
                    escapeHTML(room.type),
                    room.capacity,

                    database.schedules.filter(
                        schedule => schedule.room === room.id
                    ).length,

                    `${roomHours(room.id).toFixed(1)} hrs`
                ])
        );
    }

    return "";
}

// Search and filters

function filterTable() {
    const tableContent = document.getElementById("tableContent");

    if (!tableContent) return;

    const query = (
        document.getElementById("tableSearch")?.value || ""
    ).toLowerCase().trim();

    if (currentPage === "schedules") {
        const semester =
            document.getElementById("semesterFilter")?.value || "";

        const results = database.schedules.filter(schedule =>
            scheduleSearchText(schedule).includes(query) &&
            (!semester || schedule.semester === semester)
        );

        tableContent.innerHTML = scheduleTable(results);

    } else if (currentPage === "reports") {
        tableContent.innerHTML = generateReport(query);

    } else if (managementConfig[currentPage]) {
        const department =
            document.getElementById("departmentFilter")?.value || "";

        const records = database[currentPage].filter(item =>
            Object.values(item).join(" ").toLowerCase().includes(query) &&
            (!department || item.department === department)
        );

        tableContent.innerHTML = managementTable(currentPage, records);
    }

    refreshIcons();
}

// Dark mode

function applyTheme(darkMode) {
    document.body.classList.toggle("dark-mode", darkMode);

    document.getElementById("themeToggle").innerHTML = `
        ${icon(darkMode ? "sun" : "moon")}
        <span>${darkMode ? "Light Mode" : "Dark Mode"}</span>
    `;

    localStorage.setItem("schedulr_theme", darkMode ? "dark" : "light");

    refreshIcons();
}

document.getElementById("themeToggle").addEventListener("click", () => {
    applyTheme(!document.body.classList.contains("dark-mode"));
});

// Event listeners

document.addEventListener("click", event => {
    const button = event.target.closest("button");

    if (!button) return;

    if (button.dataset.page) {
        navigate(button.dataset.page);
        return;
    }

    if (!button.dataset.action) return;

    const [action, value, id] = button.dataset.action.split(":");

    switch (action) {
        case "create-schedule":
            navigate("schedules");
            break;

        case "edit-schedule":
            editingSchedule = Number(value);
            renderPage();
            break;

        case "delete-schedule":
            deleteSchedule(Number(value));
            break;

        case "add-record":
            navigate(value);
            openRecordModal(value);
            break;

        case "edit-record":
            openRecordModal(value, Number(id));
            break;

        case "delete-record":
            deleteRecord(value, Number(id));
            break;

        case "select-report":
            currentReport = value;
            renderPage();
            break;

        case "print-report":
            window.print();
            break;
    }
});

document.addEventListener("submit", event => {
    if (event.target.id === "scheduleForm") {
        event.preventDefault();
        saveSchedule(event.target);
    }

    if (event.target.id === "recordForm") {
        event.preventDefault();
        saveRecord(event.target);
    }
});

document.addEventListener("input", event => {
    if (event.target.id === "tableSearch") {
        filterTable();
    }
});

document.addEventListener("change", event => {
    if (event.target.id === "departmentFilter" ||
        event.target.id === "semesterFilter") {
        filterTable();
    }
});

document.getElementById("closeModal")
    .addEventListener("click", closeRecordModal);

document.getElementById("cancelModal")
    .addEventListener("click", closeRecordModal);

document.getElementById("modalOverlay")
    .addEventListener("click", event => {
        if (event.target.id === "modalOverlay") {
            closeRecordModal();
        }
    });

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeRecordModal();
    }
});

document.getElementById("searchButton")
    .addEventListener("click", () => {
        if (currentPage === "dashboard") {
            navigate("schedules");
        }

        document.getElementById("tableSearch")?.focus();
    });

document.getElementById("notificationButton")
    .addEventListener("click", () => {
        showToast(lastConflict || "No new conflict alerts.");
    });

// Start application

applyTheme(localStorage.getItem("schedulr_theme") === "dark");

navigate("dashboard");

saveDatabase();

