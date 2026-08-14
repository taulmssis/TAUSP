const toggle = document.getElementById("dashboard-toggle");
const submenu = document.getElementById("dashboard-submenu");
const arrow = document.getElementById("dashboard-arrow");

if (toggle) {

    toggle.addEventListener("click", function (e) {

        e.preventDefault();

        if (submenu.style.display === "block") {

            submenu.style.display = "none";
            arrow.classList.remove("fa-caret-down");
            arrow.classList.add("fa-caret-right");

        } else {

            submenu.style.display = "block";
            arrow.classList.remove("fa-caret-right");
            arrow.classList.add("fa-caret-down");

        }

    });

}

// hesenbeyy: Load student profile
async function loadStudentProfile() {

    try {

        const response = await fetch(
            "http://localhost:5056/api/students/1"
        );

        if (!response.ok) {
            throw new Error(`HTTP error: ${response.status}`);
        }

        const student = await response.json();

        console.log(student);

    } catch (error) {

        console.error("Failed to load student:", error);

    }

}

loadStudentProfile();
