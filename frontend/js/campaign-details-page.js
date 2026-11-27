document.addEventListener('DOMContentLoaded', async () => {
    const detailsContainer = document.getElementById('campaignDetails');

    if (!detailsContainer) return;

    const escapeHTML = (value) => {
        return String(value ?? '').replace(/[&<>"']/g, (char) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
        }[char]));
    };

    const formatMoney = (amount) => {
        return Number(amount || 0).toLocaleString('en-EG');
    };

    const queryCampaignId = new URLSearchParams(location.search).get('id');

    const hashCampaignId = location.hash.startsWith('#campaign-')
        ? decodeURIComponent(location.hash.replace('#campaign-', ''))
        : null;

    const selectedCampaignId = queryCampaignId || hashCampaignId;

    try {
        detailsContainer.innerHTML = '<p>Loading campaigns...</p>';

        const response = await window.apiFetch('/campaigns');

        if (!response || response.success !== true) {
            throw new Error('Unable to load campaigns.');
        }

        const campaigns = response.data || [];

        if (campaigns.length === 0) {
            detailsContainer.innerHTML = '<p>No campaigns available.</p>';
            return;
        }

        const campaignSections = campaigns.map((campaign) => {
            const raised = Number(campaign.raisedAmount || 0);
            const goal = Number(campaign.goalAmount || 0);

            const percentage = Math.min(
                100,
                Math.max(0, Number(campaign.percentFunded || 0))
            );

            const isSelected = String(campaign.id) === String(selectedCampaignId);

            return `
                <section
                    class="details-campaign ${isSelected ? 'selected-campaign' : ''}"
                    id="campaign-${escapeHTML(campaign.id)}"
                >
                    <div class="details-image">
                        <img
                            src="${escapeHTML(campaign.imageUrl || '')}"
                            alt="${escapeHTML(campaign.title)}"
                        >
                    </div>

                    <span class="details-category">
                        ${escapeHTML(campaign.category || 'General')}
                    </span>

                    <h1>${escapeHTML(campaign.title)}</h1>

                    <p class="details-description">
                        ${escapeHTML(campaign.description)}
                    </p>

                    <div class="details-progress">
                        <div
                            class="details-progress-fill"
                            style="width: ${percentage}%"
                        ></div>
                    </div>

                    <div class="details-funding">
                        <span>
                            <strong>EGP${formatMoney(raised)}</strong> raised
                        </span>

                        <span>${percentage}% funded</span>

                        <span>Goal: EGP${formatMoney(goal)}</span>
                    </div>

                    <div class="details-meta">
                        <div class="details-meta-item">
                            <span>Category</span>
                            <strong>${escapeHTML(campaign.category || 'General')}</strong>
                        </div>

                        <div class="details-meta-item">
                            <span>Location</span>
                            <strong>${escapeHTML(campaign.region || 'Not specified')}</strong>
                        </div>

                        <div class="details-meta-item">
                            <span>Campaign goal</span>
                            <strong>EGP${formatMoney(goal)}</strong>
                        </div>
                    </div>
<a
    href="money-donation.html?campaign=${encodeURIComponent(campaign.id)}"
    class="details-donate"
    onclick="sessionStorage.setItem('donationCampaignId', '${campaign.id}')"
>
    Donate Now
    <i class="fa-solid fa-arrow-right"></i>
</a>
                </section>
            `;
        }).join('');

        detailsContainer.innerHTML = campaignSections;

        if (selectedCampaignId) {
            const selectedCampaign = campaigns.find(
                campaign => String(campaign.id) === String(selectedCampaignId)
            );

            if (selectedCampaign) {
                const selectedSection = document.getElementById(
                    `campaign-${selectedCampaign.id}`
                );

                if (selectedSection) {
                    selectedSection.classList.add('selected-campaign');

                    setTimeout(() => {
                        selectedSection.scrollIntoView({
                            behavior: 'auto',
                            block: 'start'
                        });
                    }, 100);
                }
            }
        }

    } catch (error) {
        console.error('Campaign details error:', error);

        detailsContainer.innerHTML = `
            <p class="campaign-message">
                Unable to load campaigns. Please try again later.
            </p>
        `;
    }
});