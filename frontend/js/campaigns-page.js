document.addEventListener('DOMContentLoaded', async () => {
    const campaignGrid = document.getElementById('campaignGrid');
    const searchInput = document.querySelector('.campaign-search input');

    if (!campaignGrid) return;

    let campaigns = [];

    const escapeHTML = (value) => {
        return String(value ?? '').replace(/[&<>"']/g, (char) => {
            const entities = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            };

            return entities[char];
        });
    };

    const formatMoney = (amount) => {
        return Number(amount || 0).toLocaleString('en-EG');
    };

    const createCampaignCard = (campaign) => {
        const raised = Number(campaign.raisedAmount || 0);
        const goal = Number(campaign.goalAmount || 0);

        const percentage = Math.min(
            100,
            Math.max(0, Number(campaign.percentFunded || 0))
        );

        const category = escapeHTML(campaign.category || 'General');
        const title = escapeHTML(campaign.title);
        const summary = escapeHTML(campaign.summary || campaign.description);
        const description = escapeHTML(campaign.description);
        const location = escapeHTML(campaign.region || 'Not specified');
        const imageUrl = escapeHTML(campaign.imageUrl || '');

        return `
            <details class="campaign-card" data-campaign-id="${escapeHTML(campaign.id)}">
                <summary class="campaign-summary">
                    <div class="campaign-image">
                        <img src="${imageUrl}" alt="${title}" loading="lazy">
                        <span class="campaign-category">${category}</span>
                    </div>

                    <div class="campaign-body">
                        <h3>${title}</h3>
                        <p>${summary}</p>

                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${percentage}%"></div>
                        </div>

                        <div class="campaign-stats">
                            <strong>EGP${formatMoney(raised)} <span>raised</span></strong>
                            <span>${percentage}%</span>
                        </div>

                        <div class="campaign-footer">
                            <span>Goal: EGP${formatMoney(goal)}</span>
                            <span class="expand-label">
                                View details
                                <i class="fa-solid fa-chevron-down"></i>
                            </span>
                        </div>
                    </div>
                </summary>

                <div class="campaign-expanded">
                    <h3>About this campaign</h3>
                    <p>${description}</p>

                    <div class="expanded-stats">
                        <div>
                            <span>Category</span>
                            <strong>${category}</strong>
                        </div>

                        <div>
                            <span>Location</span>
                            <strong>${location}</strong>
                        </div>

                        <div>
                            <span>Amount raised</span>
                            <strong>EGP${formatMoney(raised)}</strong>
                        </div>
                    </div>

                    <a
    href="campaign-details.html?id=${encodeURIComponent(campaign.id)}#campaign-${encodeURIComponent(campaign.id)}"
    class="details-button"
>
    View Full Details
    <i class="fa-solid fa-arrow-right"></i>
</a>
                </div>
            </details>
        `;
    };

    const renderCampaigns = (items) => {
        if (items.length === 0) {
            campaignGrid.innerHTML = `
                <p class="campaign-message">No campaigns found.</p>
            `;
            return;
        }

        campaignGrid.innerHTML = items.map(createCampaignCard).join('');
    };

    try {
        campaignGrid.innerHTML = '<p>Loading campaigns...</p>';

        const response = await window.apiFetch('/campaigns');

        if (!response || response.success !== true) {
            throw new Error('Unable to load campaigns.');
        }

        campaigns = response.data || [];

        renderCampaigns(campaigns);
    } catch (error) {
        console.error('Campaigns loading error:', error);

        campaignGrid.innerHTML = `
            <p class="campaign-message">
                Unable to load campaigns. Please try again later.
            </p>
        `;
    }

    if (searchInput) {
        searchInput.addEventListener('input', () => {
            const searchTerm = searchInput.value.trim().toLowerCase();

            const filteredCampaigns = campaigns.filter((campaign) => {
                const searchableText = [
                    campaign.title,
                    campaign.summary,
                    campaign.category,
                    campaign.region,
                ].join(' ').toLowerCase();

                return searchableText.includes(searchTerm);
            });

            renderCampaigns(filteredCampaigns);
        });
    }
});