




// Get the filter elements
const sectionFilter = document.getElementById("section-filter");
const seatsFilter = document.getElementById("seats-filter");
const clearFilters = document.getElementById("clear-filters");

// Get the sidebar elements
const ticketList = document.getElementById("ticket-list");
const resultsCount = document.getElementById("results-count");
const noResultsMessage = document.getElementById("no-results");

// Get the seating map and selected seats summary
const seatingContainer = document.querySelector(".seating-container");
const selectedSeatsDisplay = document.getElementById("selected-seats");
const seatAnnouncement = document.getElementById("seat-announcement");

// Get all available seats
const availableSeats = document.querySelectorAll(".seat.available");

// Find a matching seat on the map
function findSeat(section, row, number) {
    return document.querySelector(
        '.seat.available[data-section="' + section +
        '"][data-row="' + row +
        '"][data-seat="' + number + '"]'
    );
}

// Update a seat's selection state
function setSeatSelected(seat, selected) {
    seat.setAttribute("aria-pressed", selected ? "true" : "false");
    seat.classList.toggle("selected", selected);
}

// Announce seat selection changes to screen readers
function announceSeatChange(message) {
    if (seatAnnouncement) {
        seatAnnouncement.textContent = message;
    }
}

// Generate available seat groups in the sidebar
function generateTicketListings() {
    ticketList.innerHTML = "";

    const quantity = Number(seatsFilter.value);
    const selectedSection = sectionFilter.value;
    const rows = {};

    // Organize available seats by section and row
    availableSeats.forEach(function(seat) {
        const section = seat.dataset.section;
        const row = seat.dataset.row;

        if (selectedSection !== "all" && section !== selectedSection) {
            return;
        }

        const key = section + "-" + row;

        if (!rows[key]) {
            rows[key] = [];
        }

        rows[key].push(Number(seat.dataset.seat));
    });

    let totalGroups = 0;

    // Find consecutive groups within each row
    Object.keys(rows).forEach(function(key) {
        const parts = key.split("-");
        const section = parts[0];
        const row = parts[1];

        const rowSeats = rows[key].sort(function(a, b) {
            return a - b;
        });

        for (let i = 0; i <= rowSeats.length - quantity; i++) {
            const group = rowSeats.slice(i, i + quantity);

            const isConsecutive = group.every(function(seatNumber, index) {
                return index === 0 ||
                    seatNumber === group[index - 1] + 1;
            });

            if (!isConsecutive) {
                continue;
            }

            totalGroups++;

            // Create the ticket card
            const card = document.createElement("article");
            card.classList.add("ticket-card");

            const heading = document.createElement("h3");
            heading.textContent = "Section " + section;

            const seatInfo = document.createElement("p");
            seatInfo.textContent =
                "Row " + row + " · Seats " +
                group[0] +
                (quantity > 1 ? "–" + group[group.length - 1] : "");

            const quantityInfo = document.createElement("p");
            quantityInfo.textContent =
                quantity === 1
                    ? "1 seat available"
                    : quantity + " seats together";

            // Check whether the entire group is selected
            const groupIsSelected = group.every(function(number) {
                const seat = findSeat(section, row, number);

                return seat &&
                    seat.getAttribute("aria-pressed") === "true";
            });

            // Create the selection button
            const selectButton = document.createElement("button");
            selectButton.type = "button";
            selectButton.classList.add("select-ticket");

            selectButton.textContent = groupIsSelected
                ? (quantity === 1 ? "Deselect Seat" : "Deselect " + quantity + " Seats")
                : (quantity === 1 ? "Select Seat" : "Select " + quantity + " Seats");

            selectButton.setAttribute(
                "aria-pressed",
                groupIsSelected ? "true" : "false"
            );

            // Store the group information
            selectButton.dataset.section = section;
            selectButton.dataset.row = row;
            selectButton.dataset.seats = JSON.stringify(group);

            card.appendChild(heading);
            card.appendChild(seatInfo);
            card.appendChild(quantityInfo);
            card.appendChild(selectButton);

            ticketList.appendChild(card);
        }
    });

    // Update results counter
    resultsCount.textContent = quantity === 1
        ? "Showing " + totalGroups + " available seats"
        : "Showing " + totalGroups + " groups of " + quantity + " seats";

    // Show a message if no matching groups are available
    noResultsMessage.hidden = totalGroups !== 0;
}

// Update sidebar buttons without rebuilding the ticket list
function syncTicketListingStates() {
    const buttons = ticketList.querySelectorAll(".select-ticket");

    buttons.forEach(function(button) {
        const section = button.dataset.section;
        const row = button.dataset.row;
        const group = JSON.parse(button.dataset.seats);

        const groupIsSelected = group.every(function(number) {
            const seat = findSeat(section, row, number);

            return seat &&
                seat.getAttribute("aria-pressed") === "true";
        });

        const quantity = group.length;

        button.textContent = groupIsSelected
            ? (quantity === 1 ? "Deselect Seat" : "Deselect " + quantity + " Seats")
            : (quantity === 1 ? "Select Seat" : "Select " + quantity + " Seats");

        button.setAttribute(
            "aria-pressed",
            groupIsSelected ? "true" : "false"
        );
    });
}

// Update the selected seats summary
function updateSelectedSeats() {
    const selectedSeats = document.querySelectorAll(".seat.selected");

    selectedSeatsDisplay.innerHTML = "";

    if (selectedSeats.length === 0) {
        selectedSeatsDisplay.textContent = "No seats selected";
        return;
    }

    selectedSeats.forEach(function(seat) {
        const seatTag = document.createElement("div");
        seatTag.classList.add("seat-tag");

        const seatName = document.createElement("span");
        seatName.textContent = seat.getAttribute("aria-label");

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.textContent = "×";

        removeButton.setAttribute(
            "aria-label",
            "Remove " + seat.getAttribute("aria-label")
        );

        removeButton.addEventListener("click", function() {
            setSeatSelected(seat, false);

            announceSeatChange(
                seat.getAttribute("aria-label") + ", deselected"
            );

            updateSelectedSeats();
            syncTicketListingStates();

            // Return keyboard focus to the seat on the map
            seat.focus();
        });

        seatTag.appendChild(seatName);
        seatTag.appendChild(removeButton);

        selectedSeatsDisplay.appendChild(seatTag);
    });
}

// Select or deselect a group from the sidebar
ticketList.addEventListener("click", function(event) {
    const button = event.target.closest(".select-ticket");
    if (!button) return;

    const section = button.dataset.section;
    const row = button.dataset.row;
    const seatsData = button.dataset.seats;
    const group = JSON.parse(seatsData);

    const groupIsSelected = group.every(function(number) {
        const seat = findSeat(section, row, number);

        return seat &&
            seat.getAttribute("aria-pressed") === "true";
    });

    group.forEach(function(number) {
        const seat = findSeat(section, row, number);

        if (seat) {
            setSeatSelected(seat, !groupIsSelected);
        }
    });

    announceSeatChange(
        "Section " + section + ", Row " + row +
        ", " + group.length + " seats " +
        (groupIsSelected ? "deselected" : "selected")
    );

    updateSelectedSeats();
    syncTicketListingStates();

    // Restore focus to the same sidebar button
    button.focus();
});

// Select or deselect individual seats on the map
seatingContainer.addEventListener("click", function(event) {
    const seat = event.target.closest(".seat.available");
    if (!seat) return;

    const isSelected =
        seat.getAttribute("aria-pressed") === "true";

    const newSelectionState = !isSelected;

    setSeatSelected(seat, newSelectionState);

    announceSeatChange(
        seat.getAttribute("aria-label") +
        (newSelectionState ? ", selected" : ", deselected")
    );

    updateSelectedSeats();
    syncTicketListingStates();
});

// Update listings when filters change
sectionFilter.addEventListener("change", generateTicketListings);
seatsFilter.addEventListener("change", generateTicketListings);

// Clear filters
clearFilters.addEventListener("click", function() {
    sectionFilter.value = "all";
    seatsFilter.value = "1";
    generateTicketListings();
});

// Generate the initial sidebar listings
generateTicketListings();
