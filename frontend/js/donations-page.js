// ==========================================
// DONATIONS PAGE
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    const container = document.getElementById('featuredCampaigns');
    const searchInput = document.getElementById('donationSearch');
    const emptyState = document.getElementById('campaignSearchEmpty');

    if (!container || typeof window.apiFetch !== 'function') {
        console.error('Donations page initialization failed.');
        return;
    }

    let campaigns = [];

    // ==========================================
    // CAMPAIGN IMAGES
    // ==========================================

    const campaignImages = {
        1: '../../images/photo-1488521787991-ed7bbaae773c.avif',
        2: '../../images/63935c71333bf49b433a442364d2a635.jpg',
        3: '../../images/32570ba08d550fd265997e1f2a04a131.jpg',
        4: '../../images/3e93feb0777eb984125202906e922840.jpg',
        5: '../../images/2254ecd8e6633e3272216c5436744f14.jpg',
        6: '../../images/5c0cfce1ce978631ced2a5f9f8e82f1e.jpg'
    };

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

    function formatMoney(value) {
        return Number(value || 0).toLocaleString('en-EG', {
            maximumFractionDigits: 2
        });
    }

    function getCampaignImage(campaign) {
        return campaign.imageUrl ||
            campaignImages[campaign.id] ||
            '../../images/donation.jpeg';
    }

    function getCampaignCategory(campaign) {
        return campaign.category || 'Community';
    }

    // ==========================================
    // CREATE CAMPAIGN CARD
    // ==========================================

    function createCampaignCard(campaign) {
        const goal = Number(campaign.goalAmount || 0);
        const raised = Number(campaign.raisedAmount || 0);

        const percentage = goal > 0
            ? Math.min(Math.max((raised / goal) * 100, 0), 100)
            : 0;

        const image = getCampaignImage(campaign);
        const category = getCampaignCategory(campaign);

        const card = document.createElement('article');
        card.className = 'campaign-card';

        card.innerHTML = `
            <a
                href="campaign-details.html?id=${encodeURIComponent(campaign.id)}"
                class="campaign-image"
            >
                <img
                    src="${escapeHTML(image)}"
                    alt="${escapeHTML(campaign.title)}"
                >

                <span class="campaign-category">
                    ${escapeHTML(category)}
                </span>
            </a>

            <div class="campaign-body">

                <h3>
                    <a href="campaign-details.html?id=${encodeURIComponent(campaign.id)}">
                        ${escapeHTML(campaign.title)}
                    </a>
                </h3>

                <p>
                    ${escapeHTML(campaign.summary || campaign.description || '')}
                </p>

                <div class="progress-bar">
                    <div
                        class="progress-fill"
                        style="width: ${percentage}%"
                    ></div>
                </div>

                <div class="campaign-stats">
                    <strong>
                        EGP ${formatMoney(raised)}
                        <span>raised</span>
                    </strong>

                    <span>${percentage.toFixed(0)}%</span>
                </div>

                <div class="campaign-footer">
                    <span>
                        Goal: EGP ${formatMoney(goal)}
                    </span>

                    <a
                        href="money-donation.html?campaign=${encodeURIComponent(campaign.id)}"
                        class="donate-link"
                    >
                        Donate →
                    </a>
                </div>

            </div>
        `;

        card.querySelector('.donate-link')
            .addEventListener('click', () => {
                sessionStorage.setItem(
                    'donationCampaignId',
                    String(campaign.id)
                );
            });

        return card;
    }

    // ==========================================
    // RENDER CAMPAIGNS
    // ==========================================

    function renderCampaigns(list) {
        container.innerHTML = '';

        if (emptyState) {
            emptyState.hidden = list.length > 0;
        }

        if (list.length === 0) {
            return;
        }

        list.forEach(campaign => {
            container.appendChild(createCampaignCard(campaign));
        });
    }

    // ==========================================
    // SEARCH
    // ==========================================

    function searchCampaigns() {
        const query = searchInput?.value.trim().toLowerCase() || '';

        const filteredCampaigns = campaigns.filter(campaign => {
            const searchableText = [
                campaign.title,
                campaign.category,
                campaign.summary,
                campaign.description,
                campaign.region
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();

            return searchableText.includes(query);
        });

        renderCampaigns(filteredCampaigns);
    }

    searchInput?.addEventListener('input', searchCampaigns);

    // ==========================================
    // LOAD CAMPAIGNS
    // ==========================================

    async function loadCampaigns() {
        try {
            const response = await window.apiFetch('/campaigns');

            campaigns = Array.isArray(response)
                ? response
                : Array.isArray(response?.data)
                    ? response.data
                    : Array.isArray(response?.data?.data)
                        ? response.data.data
                        : [];

            // Only show published campaigns to users.
            campaigns = campaigns.filter(campaign =>
                campaign.status === 'active' ||
                campaign.displayStatus === 'Published'
            );

            campaigns.sort((a, b) => Number(b.id) - Number(a.id));

            renderCampaigns(campaigns.slice(0, 3));

        } catch (error) {
            console.error('Campaign loading failed:', error);

            container.textContent =
                'Unable to load campaigns. Please try again later.';
        }
    }

    loadCampaigns();

});