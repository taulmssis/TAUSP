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