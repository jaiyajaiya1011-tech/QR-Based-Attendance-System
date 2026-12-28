
let students = JSON.parse(localStorage.getItem("students")) || [];
let attendance = JSON.parse(localStorage.getItem("attendance")) || [];

let scanner = null;
let scannerRunning = false;

function saveData() {
    localStorage.setItem("students", JSON.stringify(students));
    localStorage.setItem("attendance", JSON.stringify(attendance));
}

function registerStudent() {
    const name = document.getElementById("studentName").value.trim();
    const id = document.getElementById("studentId").value.trim();
    const message = document.getElementById("registerMessage");

    if (!name || !id) {
        message.textContent = "Please enter student name and ID.";
        message.style.color = "red";
        return;
    }

    if (students.some(student => student.id.toLowerCase() === id.toLowerCase())) {
        message.textContent = "Student ID already exists.";
        message.style.color = "red";
        return;
    }

    students.push({ name, id });
    saveData();

    message.textContent = "Student registered successfully!";
    message.style.color = "green";

    document.getElementById("studentName").value = "";
    document.getElementById("studentId").value = "";

    updateStudentSelect();
}

function updateStudentSelect() {
    const select = document.getElementById("studentSelect");

    select.innerHTML = '<option value="">Select a student</option>';

    students.forEach(student => {
        const option = document.createElement("option");
        option.value = student.id;
        option.textContent = `${student.name} (${student.id})`;
        select.appendChild(option);
    });
}

function generateQR() {
    const id = document.getElementById("studentSelect").value;
    const student = students.find(s => s.id === id);
    const qrContainer = document.getElementById("qrcode");

    qrContainer.innerHTML = "";

    if (!student) {
        alert("Please select a student.");
        return;
    }

    new QRCode(qrContainer, {
        text: JSON.stringify({ id: student.id }),
        width: 180,
        height: 180
    });
}

async function startScanner() {
    const message = document.getElementById("scanMessage");

    if (scannerRunning) return;

    try {
        if (!scanner) {
            scanner = new Html5Qrcode("reader");
        }

        await scanner.start(
            { facingMode: "environment" },
            { fps: 10, qrbox: { width: 220, height: 220 } },
            decodedText => {
                markAttendance(decodedText);
            },
            () => {}
        );

        scannerRunning = true;
        message.textContent = "Camera scanner started.";
        message.style.color = "green";

    } catch (error) {
        message.textContent = "Camera error: " + error;
        message.style.color = "red";
    }
}

async function stopScanner() {
    if (scanner && scannerRunning) {
        try {
            await scanner.stop();
            scannerRunning = false;
            document.getElementById("scanMessage").textContent =
                "Scanner stopped.";
        } catch (error) {
            document.getElementById("scanMessage").textContent =
                "Unable to stop scanner.";
        }
    }
}

function markAttendance(qrData) {
    const message = document.getElementById("scanMessage");

    try {
        const data = JSON.parse(qrData);

        if (!data.id) {
            throw new Error("Invalid QR code");
        }

        const student = students.find(s => s.id === data.id);

        if (!student) {
            message.textContent = "Student not registered!";
            message.style.color = "red";
            return;
        }

        const now = new Date();
        const date = now.toLocaleDateString("en-CA");
        const time = now.toLocaleTimeString();

        const alreadyMarked = attendance.some(record =>
            record.id === student.id && record.date === date
        );

        if (alreadyMarked) {
            message.textContent = student.name + " - Attendance already marked today!";
            message.style.color = "red";
            return;
        }

        attendance.push({
            id: student.id,
            name: student.name,
            date: date,
            time: time
        });

        saveData();
        displayAttendance();

        message.textContent = "Attendance marked successfully for " + student.name;
        message.style.color = "green";

    } catch (error) {
        message.textContent = "Invalid QR code!";
        message.style.color = "red";
    }
}

function displayAttendance() {
    const table = document.getElementById("attendanceTable");

    table.innerHTML = "";

    attendance.forEach(record => {
        const row = document.createElement("tr");

        [record.id, record.name, record.date, record.time].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        table.appendChild(row);
    });

    document.getElementById("totalAttendance").textContent =
        "Total Attendance: " + attendance.length;
}

function downloadCSV() {
    if (attendance.length === 0) {
        alert("No attendance records available.");
        return;
    }

    const headers = ["Student ID", "Student Name", "Date", "Time"];

    const rows = attendance.map(record =>
        [record.id, record.name, record.date, record.time]
    );

    const csv = [headers, ...rows]
        .map(row => row.map(value =>
            '"' + String(value).replace(/"/g, '""') + '"'
        ).join(","))
        .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "attendance-report.csv";
    link.click();

    URL.revokeObjectURL(url);
}

updateStudentSelect();
displayAttendance();
