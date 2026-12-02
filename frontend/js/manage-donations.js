const tableBody = document.getElementById('donationsTableBody');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const campaignFilter = document.getElementById('campaignFilter');
const tabs = Array.from(document.querySelectorAll('.donation-tab'));

let donations = [];
let activeType = 'all';
let selectedId = null;

const detailFields = {
    id: document.getElementById('detailId'),
    type: document.getElementById('detailType'),
    donor: document.getElementById('detailDonor'),
    email: document.getElementById('detailEmail'),
    campaign: document.getElementById('detailCampaign'),
    amount: document.getElementById('detailAmount'),
    payment: document.getElementById('detailPayment'),
    date: document.getElementById('detailDate'),
    status: document.getElementById('detailStatus'),
    category: document.getElementById('detailCategory'),
    quantity: document.getElementById('detailQuantity'),
    address: document.getElementById('detailAddress'),
    notes: document.getElementById('detailNotes')
};

// ==============================
// GENERAL FUNCTIONS
// ==============================

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

function money(value) {
    return 'EGP ' + Number(value || 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatDate(value) {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

function formatTime(value) {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

function statusLabel(status) {
    const labels = {
        pending: 'Pending',
        approved: 'Approved',
        collected: 'Collected',
        completed: 'Completed',
        rejected: 'Rejected'
    };

    return labels[status] || status;
}

function typeLabel(donation) {
    if (donation.donationType === 'money') return 'Money';
    if (donation.donationType === 'clothes') return 'Clothes';

    return 'Items';
}

function isMoney(donation) {
    return donation.donationType === 'money';
}

function isInKind(donation) {
    return ['clothes', 'items'].includes(donation.donationType);
}

function displayId(id) {
    return 'DON-' + String(id).padStart(3, '0');
}

function setBadge(element, status) {
    element.textContent = statusLabel(status);

    element.className =
        'status-badge ' +
        String(status).toLowerCase().replace(/[^a-z-]/g, '');
}

function getDonorName(donation) {
    return donation.user?.name || 'Guest';
}

function getCampaignName(donation) {
    return donation.campaign?.title || 'General Donation';
}

// ==============================
// CREATE TABLE ROW
// ==============================

function createDonationRow(donation) {
    const id = displayId(donation.id);

    const type = typeLabel(donation);
    const donor = getDonorName(donation);
    const campaign = getCampaignName(donation);

    const date = formatDate(donation.createdAt);
    const time = formatTime(donation.createdAt);

    const amount = isMoney(donation)
        ? money(donation.amount)
        : `${donation.quantity ?? 0} ${Number(donation.quantity) === 1 ? 'item' : 'items'}`;

    const typeClass = isMoney(donation)
        ? 'money-pill'
        : 'inkind-pill';

    const typeIcon = isMoney(donation)
        ? 'fa-sack-dollar'
        : 'fa-gift';

    const row = document.createElement('tr');

    row.className = 'donation-row';
    row.dataset.id = donation.id;

    row.innerHTML = `
            <td>
                <input type="checkbox"
                    class="row-check"
                    aria-label="Select ${escapeHTML(id)}">
            </td>

            <td>${escapeHTML(id)}</td>

            <td>
                <span class="type-pill ${typeClass}">
                    <i class="fa-solid ${typeIcon}"></i>
                    ${escapeHTML(type)}
                </span>
            </td>

            <td>${escapeHTML(donor)}</td>

            <td>${escapeHTML(campaign)}</td>

            <td class="${isMoney(donation) ? 'value-cell' : ''}">
                ${escapeHTML(amount)}
            </td>

            <td>
                ${escapeHTML(date)}
                <br>
                <small>${escapeHTML(time)}</small>
            </td>

            <td>
                <span class="status-badge ${escapeHTML(donation.status)}">
                    ${escapeHTML(statusLabel(donation.status))}
                </span>
            </td>

            <td>
                <button class="view-btn" type="button">
                    View
                </button>

                <button class="row-menu" type="button"
                    aria-label="More actions"
                    title="More actions">
                    <i class="fa-solid fa-ellipsis-vertical"></i>
                </button>
            </td>
        `;

    return row;
}

function renderDonations() {
    tableBody.innerHTML = '';

    if (donations.length === 0) {
        tableBody.innerHTML = `
                <tr>
                    <td colspan="9" style="text-align:center; padding:30px;">
                        No donations available.
                    </td>
                </tr>
            `;

        return;
    }

    donations.forEach(donation => {
        tableBody.appendChild(createDonationRow(donation));
    });

    if (
        selectedId === null ||
        !donations.some(item => item.id === selectedId)
    ) {
        selectedId = donations[0].id;
    }
}

function rows() {
    return Array.from(
        tableBody.querySelectorAll('.donation-row')
    );
}

// ==============================
// DONATION DETAILS
// ==============================

function showDetails(donation) {
    if (!donation) return;

    selectedId = donation.id;

    rows().forEach(row => {
        row.classList.toggle(
            'selected',
            Number(row.dataset.id) === donation.id
        );
    });

    const moneyDonation = isMoney(donation);
    const type = typeLabel(donation);

    detailFields.id.textContent = displayId(donation.id);

    detailFields.type.textContent =
        moneyDonation ? 'Money Donation' : type + ' Donation';

    detailFields.donor.textContent = getDonorName(donation);

    detailFields.email.textContent =
        donation.user?.email || 'Not available';

    detailFields.campaign.textContent = getCampaignName(donation);

    detailFields.amount.textContent = moneyDonation
        ? money(donation.amount)
        : `${donation.quantity ?? 0} items`;

    document.getElementById('detailValueLabel').textContent =
        moneyDonation ? 'Amount' : 'Quantity';

    detailFields.payment.textContent =
        donation.paymentMethod || 'N/A';

    detailFields.date.textContent =
        formatDate(donation.createdAt) +
        ' · ' +
        formatTime(donation.createdAt);

    detailFields.category.textContent =
        donation.itemCategory || '—';

    detailFields.quantity.textContent =
        donation.quantity ?? '—';

    detailFields.address.textContent =
        donation.pickupAddress || '—';

    detailFields.notes.textContent =
        donation.notes || '—';

    setBadge(detailFields.status, donation.status);

    document.getElementById('detailTypeIcon').innerHTML =
        moneyDonation
            ? '<i class="fa-solid fa-sack-dollar"></i>'
            : '<i class="fa-solid fa-gift"></i>';

    document.getElementById('newStatus').value =
        donation.status;

    document.getElementById('statusMessageText').innerHTML =
        '<i class="fa-solid fa-circle-info"></i> ' +
        escapeHTML(statusMessage(donation.status));

    document.getElementById('feedbackMessage').textContent = '';

    updateTimeline(donation);
}

function statusMessage(status) {
    const messages = {
        pending: 'This donation is waiting for review.',
        approved: 'This donation has been approved.',
        collected: 'The in-kind donation has been collected.',
        completed: 'Donation completed successfully.',
        rejected: 'This donation has been rejected.'
    };

    return messages[status] || 'Donation status updated.';
}

// ==============================
// DONATION TIMELINE
// ==============================

function updateTimeline(donation) {
    const steps = isMoney(donation)
        ? [
            'Donation Submitted',
            'Payment Processing',
            'Donation Approved',
            'Completed'
        ]
        : [
            'Donation Submitted',
            'Donation Reviewed',
            'Donation Collected',
            'Completed'
        ];

    const progress = {
        pending: 0,
        approved: 1,
        collected: 2,
        completed: 3,
        rejected: 0
    };

    const endIndex = progress[donation.status] ?? 0;

    document.getElementById('progressTrack').innerHTML =
        steps.map((step, index) => `
                <div class="timeline-step
                    ${index <= endIndex ? 'done' : ''}
                    ${donation.status === 'rejected' && index === 1
                ? 'timeline-failed'
                : ''}">

                    <span class="timeline-marker">
                        ${donation.status === 'rejected' && index === 1
                ? '<i class="fa-solid fa-xmark"></i>'
                : index <= endIndex
                    ? '<i class="fa-solid fa-check"></i>'
                    : ''
            }
                    </span>

                    <div>
                        <strong>${escapeHTML(step)}</strong>
                        <small>
                            ${index === 0
                ? formatDate(donation.createdAt) +
                ' · ' + formatTime(donation.createdAt)
                : index <= endIndex
                    ? 'Status confirmed'
                    : 'Awaiting update'
            }
                        </small>
                    </div>
                </div>
            `).join('');
}

// ==============================
// CAMPAIGN FILTER
// ==============================

function updateCampaignFilter() {
    const selectedCampaign = campaignFilter.value;

    const campaigns = [
        ...new Set(
            donations
                .map(item => item.campaign?.title)
                .filter(Boolean)
        )
    ];

    campaignFilter.innerHTML =
        '<option value="all">All Campaigns</option>';

    campaigns.forEach(campaign => {
        const option = document.createElement('option');

        option.value = campaign;
        option.textContent = campaign;

        campaignFilter.appendChild(option);
    });

    if (campaigns.includes(selectedCampaign)) {
        campaignFilter.value = selectedCampaign;
    }
}

// ==============================
// FILTER DONATIONS
// ==============================

function filterDonations() {
    const query = searchInput.value.trim().toLowerCase();

    const dateQuery =
        document.getElementById('dateFilter')
            .value.trim().toLowerCase();

    let visible = 0;

    rows().forEach(row => {
        const donation = donations.find(
            item => item.id === Number(row.dataset.id)
        );

        if (!donation) return;

        const searchable = [
            displayId(donation.id),
            getDonorName(donation),
            donation.user?.email || '',
            getCampaignName(donation),
            donation.donationType,
            donation.itemCategory || '',
            donation.pickupAddress || '',
            donation.notes || ''
        ].join(' ').toLowerCase();

        const date = formatDate(donation.createdAt).toLowerCase();

        const typeMatches =
            activeType === 'all' ||
            (activeType === 'Money' && isMoney(donation)) ||
            (activeType === 'In-Kind' && isInKind(donation));

        const show =
            searchable.includes(query) &&
            (!dateQuery || date.includes(dateQuery)) &&
            typeMatches &&
            (
                statusFilter.value === 'all' ||
                donation.status === statusFilter.value
            ) &&
            (
                campaignFilter.value === 'all' ||
                getCampaignName(donation) === campaignFilter.value
            );

        row.hidden = !show;

        if (show) visible++;
    });

    document.getElementById('emptyState').hidden = visible !== 0;

    const selected = donations.find(
        item => item.id === selectedId
    );

    const selectedRow = rows().find(
        row =>
            Number(row.dataset.id) === selectedId &&
            !row.hidden
    );

    if (selectedRow && selected) {
        showDetails(selected);
    } else {
        const firstVisibleRow = rows().find(row => !row.hidden);

        if (firstVisibleRow) {
            const donation = donations.find(
                item => item.id === Number(firstVisibleRow.dataset.id)
            );

            showDetails(donation);
        } else {
            selectedId = null;

            Object.values(detailFields).forEach(field => {
                if (field) field.textContent = '—';
            });

            document.getElementById('progressTrack').innerHTML = '';
        }
    }
}

// ==============================
// STATISTICS AND CHARTS
// ==============================

function updateStats() {
    const total = donations.length;

    const moneyDonations = donations.filter(isMoney);
    const inKindDonations = donations.filter(isInKind);

    const countStatus = status =>
        donations.filter(item => item.status === status).length;

    const completed = countStatus('completed');
    const pending = countStatus('pending');
    const approved = countStatus('approved');
    const collected = countStatus('collected');
    const rejected = countStatus('rejected');

    // Total money amount
    const totalAmount = moneyDonations.reduce(
        (sum, item) => sum + Number(item.amount || 0),
        0
    );

    // Total donated items
    const totalItems = inKindDonations.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
    );

    // Summary cards
    document.getElementById('totalDonations').textContent = total;

    document.getElementById('totalAmount').textContent =
        money(totalAmount);

    document.getElementById('pendingDonations').textContent = pending;

    document.getElementById('completedDonations').textContent =
        completed;

    // Tabs
    document.getElementById('allCount').textContent = total;

    document.getElementById('moneyTabCount').textContent =
        moneyDonations.length;

    document.getElementById('inkindTabCount').textContent =
        inKindDonations.length;

    // Chart values
    document.getElementById('chartTotal').textContent = total;

    // Money and in-kind donation counts
    document.getElementById('moneyCount').textContent =
        moneyDonations.length;

    document.getElementById('inkindCount').textContent =
        inKindDonations.length;

    // Display actual totals in the chart labels
    document.querySelector('.money-bar')
        .previousElementSibling.textContent =
        money(totalAmount);

    document.querySelector('.inkind-bar')
        .previousElementSibling.textContent =
        totalItems + ' items';

    // Status chart
    const chartGroups = [
        {
            count: completed,
            countId: 'legendCompleted',
            percentageId: 'completedPercentage'
        },
        {
            count: pending,
            countId: 'legendPending',
            percentageId: 'pendingPercentage'
        },
        {
            count: approved,
            countId: 'legendReceived',
            percentageId: 'receivedPercentage'
        },
        {
            count: collected,
            countId: 'legendCollected',
            percentageId: 'collectedPercentage'
        },
        {
            count: rejected,
            countId: 'legendRejected',
            percentageId: 'rejectedPercentage'
        }
    ];
    chartGroups.forEach(group => {
        const percentage = total
            ? Math.round(group.count / total * 100)
            : 0;

        document.getElementById(group.countId).textContent =
            group.count;

        document.getElementById(group.percentageId).textContent =
            percentage + '%';
    });
    const divisor = total || 1;

    const donut = document.getElementById('donutChart');

    donut.style.setProperty(
        '--completed-share',
        completed / divisor * 100 + '%'
    );

    donut.style.setProperty(
        '--pending-share',
        pending / divisor * 100 + '%'
    );

    donut.style.setProperty(
        '--received-share',
        approved / divisor * 100 + '%'
    );

    donut.style.setProperty(
        '--collected-share',
        collected / divisor * 100 + '%'
    );

    donut.style.setProperty(
        '--rejected-share',
        rejected / divisor * 100 + '%'
    );

    // Donation type chart:
    // Bar height represents number of donations of each type.
    const moneyPercentage = total
        ? moneyDonations.length / total * 100
        : 0;

    const inkindPercentage = total
        ? inKindDonations.length / total * 100
        : 0;

    document.querySelector('.money-bar').style.height =
        moneyPercentage + '%';

    document.querySelector('.inkind-bar').style.height =
        inkindPercentage + '%';
}

// ==============================
// THREE DOTS ACTION MENU
// ==============================

// Create menu styling
const menuStyle = document.createElement('style');

menuStyle.textContent = `
        .donation-actions-menu {
            position: fixed;
            z-index: 99999;
            min-width: 175px;
            background: #fff;
            border: 1px solid #eee;
            border-radius: 10px;
            box-shadow: 0 5px 22px rgba(0,0,0,.15);
            padding: 6px;
        }

        .donation-actions-menu button {
            display: flex;
            align-items: center;
            gap: 10px;
            width: 100%;
            padding: 10px;
            border: none;
            border-radius: 7px;
            background: transparent;
            cursor: pointer;
            text-align: left;
            font: inherit;
            color: #444;
        }

        .donation-actions-menu button:hover {
            background: #f5efe6;
        }

        .donation-actions-menu .reject-action {
            color: #c0392b;
        }

        .donation-actions-menu button:disabled {
            opacity: .5;
            cursor: not-allowed;
        }
    `;

document.head.appendChild(menuStyle);

let activeMenu = null;

function closeActionMenu() {
    if (activeMenu) {
        activeMenu.remove();
        activeMenu = null;
    }
}

function openActionMenu(button, donation) {
    closeActionMenu();

    const menu = document.createElement('div');

    menu.className = 'donation-actions-menu';

    menu.innerHTML = `
            <button type="button" data-action="view">
                <i class="fa-regular fa-eye"></i>
                View Details
            </button>

            <button type="button" data-action="approved">
                <i class="fa-solid fa-check"></i>
                Approve
            </button>

            <button type="button" data-action="collected">
                <i class="fa-solid fa-box"></i>
                Mark Collected
            </button>

            <button type="button" data-action="completed">
                <i class="fa-solid fa-circle-check"></i>
                Complete
            </button>

            <button type="button" data-action="rejected"
                class="reject-action">
                <i class="fa-solid fa-xmark"></i>
                Reject
            </button>
        `;

    document.body.appendChild(menu);

    const rect = button.getBoundingClientRect();

    const menuHeight = menu.offsetHeight;
    const menuWidth = menu.offsetWidth;

    let top = rect.bottom + 5;
    let left = rect.right - menuWidth;

    if (top + menuHeight > window.innerHeight) {
        top = rect.top - menuHeight - 5;
    }

    if (left < 5) left = 5;

    menu.style.top = top + 'px';
    menu.style.left = left + 'px';

    activeMenu = menu;

    menu.addEventListener('click', async event => {
        const actionButton = event.target.closest('button');

        if (!actionButton) return;

        const action = actionButton.dataset.action;

        closeActionMenu();

        if (action === 'view') {
            showDetails(donation);

            document.querySelector('.details-section')
                .classList.remove('details-collapsed');

            return;
        }

        await updateDonationStatus(donation, action);
    });
}

// ==============================
// UPDATE DONATION STATUS
// ==============================

async function updateDonationStatus(donation, newStatus) {
    const feedback = document.getElementById('feedbackMessage');
    const saveButton = document.getElementById('saveStatusBtn');

    if (!donation) return;

    if (donation.status === newStatus) {
        if (feedback) {
            feedback.textContent = 'Status is unchanged.';
        }

        return;
    }

    if (feedback) {
        feedback.textContent = 'Saving changes...';
    }

    if (saveButton) {
        saveButton.disabled = true;
    }

    try {
        const result = await apiFetch(`/donations/${donation.id}/status`, {
            method: 'PATCH',
            body: {
                status: newStatus
            }
        });

        if (!result.success) {
            throw new Error(
                result.message || 'Could not update donation status.'
            );
        }




        donation.status = newStatus;

        renderDonations();
        updateStats();
        filterDonations();

        showDetails(donation);

        if (feedback) {
            feedback.textContent =
                'Donation status updated successfully!';
        }

    } catch (error) {
        console.error('Status update error:', error);

        if (feedback) {
            feedback.textContent = error.message;
        }
    } finally {
        if (saveButton) {
            saveButton.disabled = false;
        }
    }
}

// ==============================
// LOAD DONATIONS
// ==============================

async function loadDonations() {
    tableBody.innerHTML = `
        <tr>
            <td colspan="9" style="text-align:center; padding:30px;">
                Loading donations...
            </td>
        </tr>
    `;

    try {
        const result = await apiFetch('/donations');

        if (!result.success || !Array.isArray(result.data)) {
            throw new Error('Invalid donations response.');
        }

        donations = result.data;

        renderDonations();
        updateCampaignFilter();
        updateStats();
        filterDonations();

        if (donations.length > 0) {
            const selectedDonation = donations.find(
                item => item.id === selectedId
            ) || donations[0];

            showDetails(selectedDonation);
        }

    } catch (error) {
        console.error('Error loading donations:', error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="9" style="text-align:center; padding:30px;">
                    Unable to load donations.
                    <br>
                    <small>${escapeHTML(error.message)}</small>
                </td>
            </tr>
        `;
    }
}
   
// ==============================
// TABLE CLICK EVENTS
// ==============================

tableBody.addEventListener('click', event => {
    const row = event.target.closest('.donation-row');

    if (!row) return;

    const donation = donations.find(
        item => item.id === Number(row.dataset.id)
    );

    if (!donation) return;

    // Three dots
    if (event.target.closest('.row-menu')) {
        event.stopPropagation();

        openActionMenu(
            event.target.closest('.row-menu'),
            donation
        );

        return;
    }

    // View button
    if (event.target.closest('.view-btn')) {
        showDetails(donation);

        document.querySelector('.details-section')
            .classList.remove('details-collapsed');

        return;
    }

    // Checkbox
    if (event.target.closest('.row-check')) {
        return;
    }

    // Click on row
    showDetails(donation);
});

// Close menu when clicking outside
document.addEventListener('click', event => {
    if (
        activeMenu &&
        !event.target.closest('.donation-actions-menu') &&
        !event.target.closest('.row-menu')
    ) {
        closeActionMenu();
    }
});

// Close menu on scroll
window.addEventListener('scroll', closeActionMenu, true);

// ==============================
// SEARCH AND FILTERS
// ==============================

searchInput.addEventListener('input', filterDonations);

statusFilter.addEventListener('change', filterDonations);

campaignFilter.addEventListener('change', filterDonations);

document.getElementById('dateFilter')
    .addEventListener('input', filterDonations);

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(item => item.classList.remove('active'));

        tab.classList.add('active');

        activeType = tab.dataset.type;

        filterDonations();
    });
});

// ==============================
// SAVE STATUS BUTTON
// ==============================

document.getElementById('saveStatusBtn')
    .addEventListener('click', async () => {

        const donation = donations.find(
            item => item.id === selectedId
        );

        if (!donation) return;

        const newStatus =
            document.getElementById('newStatus').value;

        await updateDonationStatus(donation, newStatus);
    });

// ==============================
// FOCUS SEARCH
// ==============================

const focusSearchButton = document.getElementById('focusSearchBtn');

if (focusSearchButton) {
    focusSearchButton.addEventListener('click', () => {
        searchInput.focus();

        searchInput.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });
    });
}

// ==============================
// CLEAR FILTERS
// ==============================

document.getElementById('clearFiltersBtn')
    .addEventListener('click', () => {

        searchInput.value = '';
        statusFilter.value = 'all';
        campaignFilter.value = 'all';

        document.getElementById('dateFilter').value = '';

        activeType = 'all';

        tabs.forEach(tab => {
            tab.classList.toggle(
                'active',
                tab.dataset.type === 'all'
            );
        });

        filterDonations();
    });

document.getElementById('clearDateBtn')
    .addEventListener('click', () => {

        document.getElementById('dateFilter').value = '';

        filterDonations();
    });

// ==============================
// SELECT ALL
// ==============================

document.getElementById('selectAll')
    .addEventListener('change', event => {

        rows()
            .filter(row => !row.hidden)
            .forEach(row => {
                row.querySelector('.row-check').checked =
                    event.target.checked;
            });
    });

// ==============================
// EXPORT CSV
// ==============================

document.getElementById('exportBtn')
    .addEventListener('click', () => {

        const data = [[
            'Donation ID',
            'Type',
            'Donor',
            'Email',
            'Campaign',
            'Amount',
            'Item Category',
            'Quantity',
            'Pickup Address',
            'Notes',
            'Date',
            'Payment Method',
            'Payment Status',
            'Status'
        ]];

        rows()
            .filter(row => !row.hidden)
            .forEach(row => {

                const donation = donations.find(
                    item => item.id === Number(row.dataset.id)
                );

                if (!donation) return;

                data.push([
                    displayId(donation.id),
                    typeLabel(donation),
                    getDonorName(donation),
                    donation.user?.email || 'Not available',
                    getCampaignName(donation),
                    donation.amount || '',
                    donation.itemCategory || '',
                    donation.quantity ?? '',
                    donation.pickupAddress || '',
                    donation.notes || '',
                    formatDate(donation.createdAt),
                    donation.paymentMethod || '',
                    donation.paymentStatus || '',
                    donation.status
                ]);
            });

        const csv = data.map(line =>
            line.map(value =>
                '"' + String(value).replace(/"/g, '""') + '"'
            ).join(',')
        ).join('\n');

        const url = URL.createObjectURL(
            new Blob(['\uFEFF' + csv], {
                type: 'text/csv;charset=utf-8;'
            })
        );

        const link = document.createElement('a');

        link.href = url;
        link.download = 'lumos-donations-report.csv';

        link.click();

        URL.revokeObjectURL(url);
    });

// ==============================
// CLOSE DETAILS PANEL
// ==============================

const closeDetailsButton = document.querySelector('.close-details');
const detailsSection = document.querySelector('.details-section');

if (closeDetailsButton && detailsSection) {
    closeDetailsButton.addEventListener('click', () => {
        detailsSection.classList.toggle('details-collapsed');
    });
}

// ==============================
// START DASHBOARD
// ==============================

loadDonations();

