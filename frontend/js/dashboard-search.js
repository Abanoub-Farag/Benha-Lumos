document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("dashboardSearch");

    if (!searchInput) return;

    searchInput.addEventListener("input", () => {
        const searchTerm = searchInput.value.trim().toLowerCase();

        // Get elements every time the user searches,
        // including activities loaded dynamically from the API.
        const searchableElements = document.querySelectorAll(`
            .stat-card,
            .panel-item,
            .campaign-card,
            .donation-card,
            .request-card,
            .volunteer-card,
            .admin-table tbody tr
        `);

        searchableElements.forEach(element => {
            const text = element.textContent.toLowerCase();

            element.style.display =
                !searchTerm || text.includes(searchTerm)
                    ? ""
                    : "none";
        });
    });
});