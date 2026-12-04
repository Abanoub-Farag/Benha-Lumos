// ==========================================
// MANAGE CAMPAIGNS - ADMIN DASHBOARD
// ==========================================


document.addEventListener('DOMContentLoaded', () => {

    // ==========================================
    // DOM ELEMENTS
    // ==========================================

    const tableBody = document.getElementById('campaignsTableBody');
    const searchInput = document.getElementById('searchInput');
    const statusFilter = document.getElementById('statusFilter');
    const categoryFilter = document.getElementById('categoryFilter');
    const emptyState = document.getElementById('emptyState');

    if (!tableBody || typeof window.apiFetch !== 'function') return;

    // ==========================================
    // STATE
    // ==========================================

    let campaigns = [];
    let selectedCampaign = null;
    let pendingAction = null;

    // ==========================================
    // HELPERS
    // ==========================================

    function escapeHTML(value) {
        return String(value ?? '').replace(/[&<>"']/g, char => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[char]);
    }

    function formatMoney(amount) {
        return Number(amount || 0).toLocaleString('en-EG', {
            maximumFractionDigits: 2
        });
    }

    function formatDate(date) {
        if (!date) return '—';

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return '—';

        return parsedDate.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    }

    function getDisplayStatus(campaign) {
        const statusMap = {
            draft: 'Draft',
            pending_review: 'Pending',
            active: 'Published',
            completed: 'Archived',
            rejected: 'Rejected'
        };

        return campaign.displayStatus ||
            statusMap[campaign.status] ||
            campaign.status;
    }

    function getStatusClass(status) {
        const classes = {
            Draft: 'draft',
            Pending: 'pending',
            Published: 'published',
            Archived: 'archived',
            Rejected: 'rejected'
        };

        return classes[status] || 'draft';
    }

    function getCreatorName(campaign) {
        return campaign.creator?.name || 'Unknown';
    }

    function getCreatorEmail(campaign) {
        return campaign.creator?.email || '';
    }

    function setText(id, value) {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value ?? '—';
        }
    }

    function showMessage(message) {
        alert(message);
    }

    // ==========================================
    // LOAD CAMPAIGNS
    // ==========================================

    async function loadCampaigns() {
        tableBody.innerHTML = `
            <tr>
                <td colspan="10" style="text-align:center; padding:30px;">
                    Loading campaigns...
                </td>
            </tr>
        `;

        try {
            const [campaignResponse, statsResponse] = await Promise.all([
                window.apiFetch('/campaigns?status=all'),
                window.apiFetch('/campaigns/stats')
            ]);

            if (!campaignResponse?.success ||
                !Array.isArray(campaignResponse.data)) {
                throw new Error('Invalid campaigns response.');
            }

            campaigns = campaignResponse.data;

            updateStats(statsResponse?.data || {});
            updateCategoryFilter();
            renderCampaigns();

            if (campaigns.length > 0) {
                const selected = campaigns.find(
                    campaign => campaign.id === selectedCampaign?.id
                );

                showDetails(selected || campaigns[0]);
            } else {
                showInitialState();
            }

        } catch (error) {
            console.error('Error loading campaigns:', error);

            tableBody.innerHTML = `
                <tr>
                    <td colspan="10" style="text-align:center; padding:30px;">
                        Unable to load campaigns.
                        <br>
                        <small>${escapeHTML(error.message)}</small>
                    </td>
                </tr>
            `;
        }
    }

    // ==========================================
    // CREATE CAMPAIGN TABLE ROW
    // ==========================================

    function createCampaignRow(campaign) {
        const percentage = Math.min(
            100,
            Math.max(0, Number(campaign.percentFunded || 0))
        );

        const status = getDisplayStatus(campaign);

        return `
            <tr
                class="campaign-row"
                data-id="${Number(campaign.id)}"
                data-status="${escapeHTML(status)}"
                data-category="${escapeHTML(campaign.category || '')}"
            >
                <td>
                    <input
                        type="checkbox"
                        class="campaign-checkbox"
                        aria-label="Select ${escapeHTML(campaign.code)}"
                    >
                </td>

                <td class="value-cell">
                    ${escapeHTML(campaign.code)}
                </td>

                <td>
                    <span
                        class="campaign-title-cell"
                        title="${escapeHTML(campaign.title)}"
                    >
                        ${escapeHTML(campaign.title)}
                    </span>
                </td>

                <td>
                    ${escapeHTML(getCreatorName(campaign))}
                    <br>
                    <small>${escapeHTML(getCreatorEmail(campaign))}</small>
                </td>

                <td>${escapeHTML(campaign.category || 'General')}</td>

                <td class="value-cell">
                    EGP ${formatMoney(campaign.goalAmount)}
                </td>

                <td class="value-cell">
                    EGP ${formatMoney(campaign.raisedAmount)}

                    <span
                        class="funding-mini"
                        title="${percentage}% funded"
                    >
                        <span style="width:${percentage}%"></span>
                    </span>
                </td>

                <td>${formatDate(campaign.createdAt)}</td>

                <td>
                    <span class="status-badge ${getStatusClass(status)}">
                        ${escapeHTML(status)}
                    </span>
                </td>

                <td>
                    <button type="button" class="view-btn">
                        View
                    </button>

                    <button
                        type="button"
                        class="row-menu"
                        aria-label="More actions for ${escapeHTML(campaign.code)}"
                    >
                        <i class="fa-solid fa-ellipsis-vertical"></i>
                    </button>
                </td>
            </tr>
        `;
    }

    // ==========================================
    // RENDER CAMPAIGNS
    // ==========================================

    function renderCampaigns(list = campaigns) {
        tableBody.innerHTML = '';

        list.forEach(campaign => {
            try {
                tableBody.insertAdjacentHTML(
                    'beforeend',
                    createCampaignRow(campaign)
                );
            } catch (error) {
                console.error(
                    `Failed to render campaign ${campaign?.id}:`,
                    error
                );
            }
        });

        if (emptyState) {
            emptyState.hidden = list.length !== 0;
        }

        const selectAll = document.getElementById('selectAll');

        if (selectAll) {
            selectAll.checked = false;
        }

        if (
            selectedCampaign &&
            !list.some(item => item.id === selectedCampaign.id)
        ) {
            showInitialState();
        } else if (selectedCampaign) {
            const selectedRow = tableBody.querySelector(
                `[data-id="${selectedCampaign.id}"]`
            );

            selectedRow?.classList.add('selected');
        }
    }

    // ==========================================
    // UPDATE STATISTICS
    // ==========================================

    function updateStats(stats) {
        const elements = {
            totalCampaigns: stats.total,
            pendingCampaigns: stats.pending,
            publishedCampaigns: stats.published,
            archivedCampaigns: stats.archived,
            allCount: stats.total,
            draftCount: stats.draft,
            pendingCount: stats.pending,
            publishedCount: stats.published,
            rejectedCount: stats.rejected,
            archivedCount: stats.archived
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);

            if (element) {
                element.textContent = value ?? 0;
            }
        });
    }

    // ==========================================
    // CATEGORY FILTER
    // ==========================================

    function updateCategoryFilter() {
        if (!categoryFilter) return;

        const selectedCategory = categoryFilter.value;

        const categories = [
            ...new Set(
                campaigns
                    .map(campaign => campaign.category)
                    .filter(Boolean)
            )
        ];

        categoryFilter.innerHTML =
            '<option value="all">All Categories</option>';

        categories.forEach(category => {
            const option = document.createElement('option');

            option.value = category;
            option.textContent = category;

            categoryFilter.appendChild(option);
        });

        if (categories.includes(selectedCategory)) {
            categoryFilter.value = selectedCategory;
        }
    }

    // ==========================================
    // SEARCH AND FILTER
    // ==========================================

    function filterCampaigns() {
        const query = searchInput?.value.trim().toLowerCase() || '';
        const selectedStatus = statusFilter?.value || 'all';
        const selectedCategory = categoryFilter?.value || 'all';

        const filtered = campaigns.filter(campaign => {
            const searchableText = [
                campaign.code,
                campaign.title,
                campaign.category,
                campaign.region,
                campaign.creator?.name,
                campaign.creator?.email
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();

            const status = getDisplayStatus(campaign);

            return (
                searchableText.includes(query) &&
                (selectedStatus === 'all' || status === selectedStatus) &&
                (selectedCategory === 'all' ||
                    campaign.category === selectedCategory)
            );
        });

        renderCampaigns(filtered);
    }

    searchInput?.addEventListener('input', filterCampaigns);
    statusFilter?.addEventListener('change', filterCampaigns);
    categoryFilter?.addEventListener('change', filterCampaigns);
    // ==========================================
    // STATUS TABS
    // ==========================================

    const campaignTabs = document.querySelectorAll('.campaign-tab');

    campaignTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            campaignTabs.forEach(item => {
                item.classList.remove('active');
            });

            tab.classList.add('active');

            if (statusFilter) {
                statusFilter.value = tab.dataset.status;
            }

            filterCampaigns();
        });
    });
    document.getElementById('focusSearchBtn')
        ?.addEventListener('click', () => {
            searchInput?.focus();
        });

    // ==========================================
    // CLEAR FILTERS
    // ==========================================

    document.getElementById('clearFiltersBtn')
        ?.addEventListener('click', () => {

            if (searchInput) searchInput.value = '';
            if (statusFilter) statusFilter.value = 'all';
            if (categoryFilter) categoryFilter.value = 'all';

            campaignTabs.forEach(tab => {
                tab.classList.toggle(
                    'active',
                    tab.dataset.status === 'all'
                );
            });

            renderCampaigns();
        });

    // ==========================================
    // CAMPAIGN DETAILS
    // ==========================================

    function showDetails(campaign) {
        selectedCampaign = campaign;

        const initialState = document.getElementById('initialState');
        const details = document.getElementById('selectedCampaignDetails');

        if (initialState) initialState.hidden = true;
        if (details) details.hidden = false;

        const status = getDisplayStatus(campaign);

        setText('selectedCampaignId', campaign.code);
        setText('detailTitle', campaign.title);
        setText('detailStatus', status);
        setText('detailCreator', getCreatorName(campaign));
        setText('detailCategory', campaign.category || 'General');

        setText(
            'detailGoal',
            `EGP ${formatMoney(campaign.goalAmount)}`
        );

        setText(
            'detailRaised',
            `EGP ${formatMoney(campaign.raisedAmount)}`
        );

        setText(
            'detailPercentage',
            `${Number(campaign.percentFunded || 0).toFixed(1)}%`
        );

        setText('detailCreated', formatDate(campaign.createdAt));
        setText('detailUpdated', formatDate(campaign.updatedAt));
        setText('detailDescription', campaign.description);

        // The current backend does not provide publishedAt.
        const publishedDateItem =
            document.getElementById('publishedDateItem');

        if (publishedDateItem) {
            publishedDateItem.hidden = true;
        }

        // The current backend does not provide rejectionReason.
        const rejectionSection =
            document.getElementById('rejectionSection');

        if (rejectionSection) {
            rejectionSection.hidden = true;
        }

        // The current backend does not provide audit history.
        const auditTimeline =
            document.getElementById('auditTimeline');

        if (auditTimeline) {
            auditTimeline.innerHTML = `
                <p>No audit history available.</p>
            `;
        }

        tableBody.querySelectorAll('.campaign-row').forEach(row => {
            row.classList.toggle(
                'selected',
                Number(row.dataset.id) === campaign.id
            );
        });

        renderAdminActions(campaign);
    }

    function showInitialState() {
        selectedCampaign = null;

        const initialState = document.getElementById('initialState');
        const details = document.getElementById('selectedCampaignDetails');

        if (initialState) initialState.hidden = false;
        if (details) details.hidden = true;
    }

    // ==========================================
    // TABLE CLICK EVENTS
    // ==========================================

    tableBody.addEventListener('click', event => {
        const row = event.target.closest('.campaign-row');

        if (!row) return;

        const campaignId = Number(row.dataset.id);

        const campaign = campaigns.find(
            item => item.id === campaignId
        );

        if (!campaign) return;

        showDetails(campaign);
    });

    document.getElementById('closeDetailsBtn')
        ?.addEventListener('click', showInitialState);

    // ==========================================
    // ADMIN ACTION BUTTONS
    // ==========================================

    function renderAdminActions(campaign) {
        const container = document.getElementById('actionButtons');

        if (!container) return;

        const status = campaign.status;

        let actions = [];

        if (status === 'draft') {
            actions = [
                { action: 'edit', label: 'Edit', icon: 'fa-pen' },
                { action: 'publish', label: 'Publish', icon: 'fa-paper-plane' },
                { action: 'delete', label: 'Delete', icon: 'fa-trash' }
            ];
        }

        if (status === 'pending_review') {
            actions = [
                { action: 'edit', label: 'Edit', icon: 'fa-pen' },
                { action: 'approve', label: 'Approve', icon: 'fa-check' },
                { action: 'reject', label: 'Reject', icon: 'fa-times' }
            ];
        }

        if (status === 'active') {
            actions = [
                { action: 'edit', label: 'Edit', icon: 'fa-pen' },
                { action: 'unpublish', label: 'Unpublish', icon: 'fa-eye-slash' },
                { action: 'archive', label: 'Archive', icon: 'fa-box-archive' }
            ];
        }

        if (status === 'rejected') {
            actions = [
                { action: 'edit', label: 'Edit', icon: 'fa-pen' },
                { action: 'archive', label: 'Archive', icon: 'fa-box-archive' }
            ];
        }

        if (status === 'completed') {
            actions = [
                {
                    action: 'restore',
                    label: 'Restore',
                    icon: 'fa-rotate-left'
                }
            ];
        }

        container.innerHTML = actions.map(item => `
            <button
                type="button"
                class="action-btn"
                data-action="${item.action}"
            >
                <i class="fa-solid ${item.icon}"></i>
                ${item.label}
            </button>
        `).join('');

        if (actions.length === 0) {
            container.innerHTML = '<p>No available actions.</p>';
        }
    }

    // ==========================================
    // MODAL HELPERS
    // ==========================================

    function openModal(id) {
        const modal = document.getElementById(id);

        if (!modal) return;

        modal.hidden = false;
        modal.classList.add('active');
    }

    function closeModal(id) {
        const modal = document.getElementById(id);

        if (!modal) return;

        modal.classList.remove('active');
        modal.hidden = true;
    }

    // ==========================================
    // CONFIRM MODAL
    // ==========================================

    function openConfirmModal(action, campaign) {
        pendingAction = {
            action,
            campaign
        };

        const titles = {
            approve: 'Approve Campaign',
            publish: 'Publish Campaign',
            unpublish: 'Unpublish Campaign',
            archive: 'Archive Campaign',
            restore: 'Restore Campaign',
            delete: 'Delete Campaign'
        };

        const messages = {
            approve: 'Are you sure you want to approve this campaign?',
            publish: 'Are you sure you want to publish this campaign?',
            unpublish: 'Are you sure you want to unpublish this campaign?',
            archive: 'Are you sure you want to archive this campaign?',
            delete: 'Are you sure you want to delete this campaign? This action cannot be undone.',
            restore: 'Are you sure you want to restore this campaign?'
        };

        setText('confirmModalTitle', titles[action] || 'Confirm Action');
        setText('confirmModalMessage', messages[action] || 'Are you sure?');

        openModal('confirmModal');
    }

    async function executeCampaignAction() {
        if (!pendingAction) return;

        const { action, campaign } = pendingAction;
        const confirmButton = document.getElementById('confirmActionBtn');

        try {
            if (confirmButton) confirmButton.disabled = true;

            if (action === 'delete') {
                await window.apiFetch(`/campaigns/${campaign.id}`, {
                    method: 'DELETE'
                });
            } else {
                await window.apiFetch(`/campaigns/${campaign.id}/status`, {
                    method: 'PATCH',
                    body: {
                        action
                    }
                });
            }

            closeModal('confirmModal');
            pendingAction = null;

            await loadCampaigns();

            showMessage('Campaign updated successfully.');

        } catch (error) {
            console.error('Campaign action failed:', error);
            showMessage(error.message || 'Unable to update campaign.');

        } finally {
            if (confirmButton) confirmButton.disabled = false;
        }
    }

    document.getElementById('confirmActionBtn')
        ?.addEventListener('click', executeCampaignAction);

    document.getElementById('closeConfirmModal')
        ?.addEventListener('click', () => closeModal('confirmModal'));

    document.getElementById('cancelConfirmBtn')
        ?.addEventListener('click', () => {
            pendingAction = null;
            closeModal('confirmModal');
        });

    document.getElementById('confirmModalOverlay')
        ?.addEventListener('click', () => closeModal('confirmModal'));

    // ==========================================
    // REJECT CAMPAIGN
    // ==========================================

    function openRejectModal() {
        const form = document.getElementById('rejectForm');

        form?.reset();

        const error = document.getElementById('rejectReasonError');

        if (error) error.textContent = '';

        openModal('rejectModal');
    }

    async function rejectCampaign(event) {
        event.preventDefault();

        if (!selectedCampaign) return;

        const reasonInput = document.getElementById('rejectReason');
        const errorElement = document.getElementById('rejectReasonError');

        const reason = reasonInput?.value.trim() || '';

        if (reason.length < 5 || reason.length > 500) {
            if (errorElement) {
                errorElement.textContent =
                    'Reason must be between 5 and 500 characters.';
            }

            return;
        }

        const submitButton =
            document.querySelector('#rejectForm button[type="submit"]');

        try {
            if (submitButton) submitButton.disabled = true;

            await window.apiFetch(
                `/campaigns/${selectedCampaign.id}/status`,
                {
                    method: 'PATCH',
                    body: {
                        action: 'reject',
                        reason
                    }
                }
            );

            closeModal('rejectModal');

            showMessage('Campaign rejected successfully.');

            await loadCampaigns();

        } catch (error) {
            console.error('Reject campaign failed:', error);
            showMessage(error.message || 'Unable to reject campaign.');

        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    }

    document.getElementById('rejectForm')
        ?.addEventListener('submit', rejectCampaign);

    document.getElementById('closeRejectModal')
        ?.addEventListener('click', () => closeModal('rejectModal'));

    document.getElementById('cancelRejectBtn')
        ?.addEventListener('click', () => closeModal('rejectModal'));

    document.getElementById('rejectModalOverlay')
        ?.addEventListener('click', () => closeModal('rejectModal'));

    // ==========================================
    // EDIT CAMPAIGN
    // ==========================================

    function openEditModal() {
        if (!selectedCampaign) return;

        setText('editTitleError', '');
        setText('editCategoryError', '');
        setText('editGoalError', '');
        setText('editDescriptionError', '');

        document.getElementById('editTitle').value =
            selectedCampaign.title || '';

        document.getElementById('editCategory').value =
            selectedCampaign.category || '';

        document.getElementById('editGoal').value =
            selectedCampaign.goalAmount || '';

        document.getElementById('editDescription').value =
            selectedCampaign.description || '';

        openModal('editModal');
    }

    async function saveCampaignChanges(event) {
        event.preventDefault();

        if (!selectedCampaign) return;

        const title = document.getElementById('editTitle').value.trim();
        const category = document.getElementById('editCategory').value.trim();
        const goalAmount = Number(
            document.getElementById('editGoal').value
        );
        const description =
            document.getElementById('editDescription').value.trim();

        const errors = {
            editTitleError: '',
            editCategoryError: '',
            editGoalError: '',
            editDescriptionError: ''
        };

        if (title.length < 5 || title.length > 100) {
            errors.editTitleError =
                'Title must be between 5 and 100 characters.';
        }

        if (category.length > 100) {
            errors.editCategoryError =
                'Category must not exceed 100 characters.';
        }

        if (!Number.isFinite(goalAmount) || goalAmount < 100) {
            errors.editGoalError =
                'Funding goal must be at least 100 EGP.';
        }

        if (description.length < 30 || description.length > 2000) {
            errors.editDescriptionError =
                'Description must be between 30 and 2000 characters.';
        }

        Object.entries(errors).forEach(([id, message]) => {
            setText(id, message);
        });

        if (Object.values(errors).some(Boolean)) return;

        const submitButton =
            document.querySelector('#editForm button[type="submit"]');

        try {
            if (submitButton) submitButton.disabled = true;

            await window.apiFetch(`/campaigns/${selectedCampaign.id}`, {
                method: 'PUT',
                body: {
                    title,
                    category: category || null,
                    goalAmount,
                    description
                }
            });

            closeModal('editModal');

            showMessage('Campaign updated successfully.');

            await loadCampaigns();

        } catch (error) {
            console.error('Update campaign failed:', error);
            showMessage(error.message || 'Unable to update campaign.');

        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    }

    document.getElementById('editForm')
        ?.addEventListener('submit', saveCampaignChanges);

    document.getElementById('closeEditModal')
        ?.addEventListener('click', () => closeModal('editModal'));

    document.getElementById('cancelEditBtn')
        ?.addEventListener('click', () => closeModal('editModal'));

    document.getElementById('editModalOverlay')
        ?.addEventListener('click', () => closeModal('editModal'));

    // ==========================================
    // ACTION BUTTON EVENTS
    // ==========================================

    document.getElementById('actionButtons')
        ?.addEventListener('click', event => {

            const button = event.target.closest('[data-action]');

            if (!button || !selectedCampaign) return;

            const action = button.dataset.action;

            if (action === 'edit') {
                openEditModal();
                return;
            }

            if (action === 'reject') {
                openRejectModal();
                return;
            }

            openConfirmModal(action, selectedCampaign);
        });

    // ==========================================
    // SELECT ALL
    // ==========================================

    document.getElementById('selectAll')
        ?.addEventListener('change', event => {

            tableBody.querySelectorAll('.campaign-checkbox')
                .forEach(checkbox => {
                    checkbox.checked = event.target.checked;
                });
        });

    // ==========================================
    // EXPORT CSV
    // ==========================================

    document.getElementById('exportBtn')
        ?.addEventListener('click', () => {

            const rows = [
                [
                    'Campaign ID',
                    'Title',
                    'Creator',
                    'Email',
                    'Category',
                    'Funding Goal',
                    'Amount Raised',
                    'Status',
                    'Created At'
                ]
            ];

            campaigns.forEach(campaign => {
                rows.push([
                    campaign.code,
                    campaign.title,
                    getCreatorName(campaign),
                    getCreatorEmail(campaign),
                    campaign.category || '',
                    campaign.goalAmount,
                    campaign.raisedAmount,
                    getDisplayStatus(campaign),
                    formatDate(campaign.createdAt)
                ]);
            });

            const csv = rows.map(row =>
                row.map(value =>
                    `"${String(value ?? '').replace(/"/g, '""')}"`
                ).join(',')
            ).join('\n');

            const blob = new Blob(
                ['\uFEFF' + csv],
                { type: 'text/csv;charset=utf-8;' }
            );

            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');

            link.href = url;
            link.download = 'lumos-campaigns.csv';
            link.click();

            URL.revokeObjectURL(url);
        });

    // ==========================================
    // START
    // ==========================================

    loadCampaigns();

});