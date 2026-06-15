// Application State
const state = {
    notes: [],
    filteredNotes: [],
    searchQuery: '',
    activeFilter: 'all',
    selectedUpdate: null,
    isSyncing: false
};

// DOM Elements
const elements = {
    refreshBtn: document.getElementById('refreshBtn'),
    syncStatus: document.getElementById('syncStatus'),
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    filterPills: document.getElementById('filterPills'),
    resultsMeta: document.getElementById('resultsMeta'),
    resultsCount: document.getElementById('resultsCount'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    feedContent: document.getElementById('feedContent'),
    skeletonLoader: document.getElementById('skeletonLoader'),
    emptyState: document.getElementById('emptyState'),
    errorState: document.getElementById('errorState'),
    errorMessage: document.getElementById('errorMessage'),
    retryBtn: document.getElementById('retryBtn'),
    emptyResetBtn: document.getElementById('emptyResetBtn'),
    
    // Modal Elements
    tweetModal: document.getElementById('tweetModal'),
    modalTitle: document.getElementById('modalTitle'),
    tweetContentTextarea: document.getElementById('tweetContentTextarea'),
    charCount: document.getElementById('charCount'),
    charProgressCircle: document.getElementById('charProgressCircle'),
    tweetPreviewText: document.getElementById('tweetPreviewText'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    cancelModalBtn: document.getElementById('cancelModalBtn'),
    tweetSubmitBtn: document.getElementById('tweetSubmitBtn'),
    
    // Toast
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toastMessage'),
    
    // Theme and Utility
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    exportCsvBtn: document.getElementById('exportCsvBtn')
};

// SVG Icons for different update categories
const icons = {
    feature: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    changed: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>`,
    deprecated: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>`,
    resolved: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    update: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.48 2 12s4.477 10 10 10z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>`
};

// Page Init
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    setupEventListeners();
    fetchNotes(false);
    initProgressRing();
});

// Fetch Release Notes from Backend
async function fetchNotes(forceRefresh = false) {
    if (state.isSyncing) return;
    
    setSyncingState(true);
    showState('loading');
    
    try {
        const url = `/api/notes${forceRefresh ? '?force=true' : ''}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            state.notes = result.data;
            filterAndRender();
            
            // Format cache/network metadata info
            const sourceText = result.source === 'cache' ? 'Cached' : 'Synced';
            const dateStr = new Date(result.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            updateStatusText(`${sourceText} at ${dateStr}`);
            
            if (forceRefresh) {
                showToast("Release notes successfully refreshed!");
            }
        } else {
            throw new Error(result.error || "Failed to fetch data");
        }
    } catch (error) {
        console.error("Error loading notes:", error);
        elements.errorMessage.textContent = `Error loading notes: ${error.message}`;
        showState('error');
        updateStatusText("Connection error", "orange");
        showToast("Failed to sync release notes", true);
    } finally {
        setSyncingState(false);
    }
}

// Set visual state for sync button
function setSyncingState(syncing) {
    state.isSyncing = syncing;
    if (syncing) {
        elements.refreshBtn.classList.add('syncing');
        elements.refreshBtn.disabled = true;
        elements.refreshBtn.querySelector('span').textContent = 'Syncing...';
    } else {
        elements.refreshBtn.classList.remove('syncing');
        elements.refreshBtn.disabled = false;
        elements.refreshBtn.querySelector('span').textContent = 'Sync Notes';
    }
}

// Update Connectivity Status Pill
function updateStatusText(text, dotColor = "green") {
    const dot = elements.syncStatus.querySelector('.status-dot');
    const label = elements.syncStatus.querySelector('.status-text');
    
    dot.className = `status-dot ${dotColor}`;
    label.textContent = text;
}

// State display management (loading / content / empty / error)
function showState(view) {
    elements.skeletonLoader.classList.add('hidden');
    elements.feedContent.classList.add('hidden');
    elements.emptyState.classList.add('hidden');
    elements.errorState.classList.add('hidden');
    
    if (view === 'loading') {
        elements.skeletonLoader.classList.remove('hidden');
    } else if (view === 'content') {
        elements.feedContent.classList.remove('hidden');
    } else if (view === 'empty') {
        elements.emptyState.classList.remove('hidden');
    } else if (view === 'error') {
        elements.errorState.classList.remove('hidden');
    }
}

// Event Listeners Configuration
function setupEventListeners() {
    // Refresh click
    elements.refreshBtn.addEventListener('click', () => fetchNotes(true));
    elements.retryBtn.addEventListener('click', () => fetchNotes(true));
    
    // Search inputs
    elements.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.trim();
        toggleClearSearchButton();
        filterAndRender();
    });
    
    elements.clearSearchBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        state.searchQuery = '';
        toggleClearSearchButton();
        filterAndRender();
        elements.searchInput.focus();
    });
    
    // Filter Pills
    elements.filterPills.addEventListener('click', (e) => {
        const pill = e.target.closest('.pill');
        if (!pill) return;
        
        // Remove active class from all, add to clicked
        elements.filterPills.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        
        state.activeFilter = pill.getAttribute('data-type');
        filterAndRender();
    });
    
    // Reset filters
    elements.resetFiltersBtn.addEventListener('click', resetSearchAndFilters);
    elements.emptyResetBtn.addEventListener('click', resetSearchAndFilters);
    
    // Modal Close operations
    elements.closeModalBtn.addEventListener('click', closeTweetModal);
    elements.cancelModalBtn.addEventListener('click', closeTweetModal);
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) closeTweetModal();
    });
    
    // Modal Text Input listener
    elements.tweetContentTextarea.addEventListener('input', handleTweetTextInput);
    
    // Tweet submit
    elements.tweetSubmitBtn.addEventListener('click', submitTweet);
    
    // Theme toggle click
    elements.themeToggleBtn.addEventListener('click', toggleTheme);
    
    // Export to CSV click
    elements.exportCsvBtn.addEventListener('click', exportToCSV);
}

function toggleClearSearchButton() {
    if (state.searchQuery) {
        elements.clearSearchBtn.classList.remove('hidden');
    } else {
        elements.clearSearchBtn.classList.add('hidden');
    }
}

function resetSearchAndFilters() {
    elements.searchInput.value = '';
    state.searchQuery = '';
    toggleClearSearchButton();
    
    elements.filterPills.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
    elements.filterPills.querySelector('[data-type="all"]').classList.add('active');
    state.activeFilter = 'all';
    
    filterAndRender();
}

// Filtering & Rendering Core
function filterAndRender() {
    const query = state.searchQuery.toLowerCase();
    const activeFilter = state.activeFilter.toLowerCase();
    
    const filteredDays = [];
    let matchCount = 0;
    
    state.notes.forEach(day => {
        const matchingUpdates = day.updates.filter(update => {
            // Filter by category
            const matchesCategory = activeFilter === 'all' || update.type.toLowerCase() === activeFilter;
            
            // Filter by search terms
            const matchesSearch = !query || 
                update.type.toLowerCase().includes(query) ||
                update.text.toLowerCase().includes(query) ||
                day.date.toLowerCase().includes(query);
                
            return matchesCategory && matchesSearch;
        });
        
        if (matchingUpdates.length > 0) {
            filteredDays.push({
                ...day,
                updates: matchingUpdates
            });
            matchCount += matchingUpdates.length;
        }
    });
    
    state.filteredNotes = filteredDays;
    
    // Render
    if (matchCount === 0) {
        showState('empty');
        elements.resultsMeta.classList.add('hidden');
    } else {
        showState('content');
        renderFeed();
        
        // Show metadata if search/filter is active
        if (query || activeFilter !== 'all') {
            elements.resultsCount.textContent = `Found ${matchCount} matching update${matchCount !== 1 ? 's' : ''}`;
            elements.resultsMeta.classList.remove('hidden');
        } else {
            elements.resultsMeta.classList.add('hidden');
        }
    }
}

function renderFeed() {
    elements.feedContent.innerHTML = '';
    
    state.filteredNotes.forEach(day => {
        const dayGroup = document.createElement('div');
        dayGroup.className = 'day-group';
        
        // Day Header
        const header = document.createElement('div');
        header.className = 'day-header';
        header.innerHTML = `
            <div class="day-title">${day.date}</div>
            <div class="day-line"></div>
        `;
        dayGroup.appendChild(header);
        
        // Card List container
        const cardsList = document.createElement('div');
        cardsList.className = 'update-cards-list';
        
        day.updates.forEach(update => {
            const card = document.createElement('article');
            const typeClass = update.type.toLowerCase();
            card.className = `update-card type-${typeClass}`;
            
            // Safe SVG Icon mapping
            const iconSvg = icons[typeClass] || icons['update'];
            
            card.innerHTML = `
                <div class="card-header">
                    <span class="type-badge">
                        ${iconSvg}
                        ${update.type}
                    </span>
                    <span class="card-date-meta">${day.date}</span>
                </div>
                <div class="card-body">
                    ${update.html}
                </div>
                <div class="card-actions">
                    <button class="btn-card btn-card-copy" data-text="${escapeHtml(update.text)}" aria-label="Copy update text">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                        Copy
                    </button>
                    <button class="btn-card btn-card-tweet" aria-label="Tweet this update">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        Tweet
                    </button>
                </div>
            `;
            
            // Event Listeners for action buttons inside the card
            card.querySelector('.btn-card-copy').addEventListener('click', (e) => {
                const text = e.currentTarget.getAttribute('data-text');
                copyToClipboard(text);
            });
            
            card.querySelector('.btn-card-tweet').addEventListener('click', () => {
                openTweetComposer(day, update);
            });
            
            cardsList.appendChild(card);
        });
        
        dayGroup.appendChild(cardsList);
        elements.feedContent.appendChild(dayGroup);
    });
}

// Copy to Clipboard Utility
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast("Update text copied to clipboard!");
    }).catch(err => {
        console.error('Could not copy text: ', err);
        showToast("Failed to copy text", true);
    });
}

// Toast Notification Controller
let toastTimeout;
function showToast(message, isError = false) {
    clearTimeout(toastTimeout);
    
    elements.toastMessage.textContent = message;
    
    if (isError) {
        elements.toast.classList.add('error');
    } else {
        elements.toast.classList.remove('error');
    }
    
    elements.toast.classList.remove('hidden');
    // Force a reflow to restart transition
    elements.toast.offsetWidth;
    elements.toast.classList.add('show');
    
    toastTimeout = setTimeout(() => {
        elements.toast.classList.remove('show');
        setTimeout(() => {
            elements.toast.classList.add('hidden');
        }, 300);
    }, 3500);
}

// Circular progress ring setup
let progressCircumference;
function initProgressRing() {
    const circle = elements.charProgressCircle;
    const radius = circle.r.baseVal.value;
    progressCircumference = radius * 2 * Math.PI;
    
    circle.style.strokeDasharray = `${progressCircumference} ${progressCircumference}`;
    circle.style.strokeDashoffset = progressCircumference;
}

function setProgress(percent) {
    const circle = elements.charProgressCircle;
    const offset = progressCircumference - (percent / 100) * progressCircumference;
    circle.style.strokeDashoffset = Math.max(0, offset);
    
    // Change color depending on length remaining
    if (percent >= 100) {
        circle.style.stroke = 'var(--color-deprecated)';
    } else if (percent >= 85) {
        circle.style.stroke = 'var(--color-changed)';
    } else {
        circle.style.stroke = 'var(--accent)';
    }
}

// Tweet Composer Modal Management
function openTweetComposer(day, update) {
    state.selectedUpdate = { day, update };
    
    // Format default tweet content
    // Headline style: "BigQuery Update [June 15, 2026]: Feature description"
    const datePrefix = `BigQuery [${day.date}]: `;
    const cleanText = update.text;
    
    // Max characters = 280. 
    // Standard URL counts as 23 chars. 
    // We append the feed link or fallback link.
    const link = day.link || "https://cloud.google.com/bigquery/docs/release-notes";
    
    // Draft text formulation
    const maxAvailableTextChars = 280 - datePrefix.length - 25; // 25 covers spacing + t.co URL
    let textDraft = cleanText;
    if (textDraft.length > maxAvailableTextChars) {
        textDraft = textDraft.substring(0, maxAvailableTextChars - 3) + "...";
    }
    
    const defaultText = `${datePrefix}${textDraft}`;
    
    elements.tweetContentTextarea.value = defaultText;
    
    // Trigger input update to refresh previews and character counters
    handleTweetTextInput();
    
    // Display Modal
    elements.tweetModal.classList.remove('hidden');
    elements.tweetContentTextarea.focus();
    // Position cursor at the end of the text
    elements.tweetContentTextarea.setSelectionRange(defaultText.length, defaultText.length);
}

function closeTweetModal() {
    elements.tweetModal.classList.add('hidden');
    state.selectedUpdate = null;
}

function handleTweetTextInput() {
    const text = elements.tweetContentTextarea.value;
    const link = state.selectedUpdate?.day.link || "https://cloud.google.com/bigquery/docs/release-notes";
    
    // Twitter handles URLs uniquely (counts as exactly 23 characters)
    // Characters used = text length + 1 (for space) + 23 (for link)
    const textLength = text.length;
    const urlChars = 23;
    const totalCharsUsed = textLength + (textLength > 0 ? 1 + urlChars : 0);
    
    const charsRemaining = 280 - totalCharsUsed;
    elements.charCount.textContent = charsRemaining;
    
    // Over-limit indicator styling
    if (charsRemaining < 0) {
        elements.charCount.classList.add('over-limit');
        elements.tweetSubmitBtn.disabled = true;
        elements.tweetSubmitBtn.style.opacity = '0.5';
    } else {
        elements.charCount.classList.remove('over-limit');
        elements.tweetSubmitBtn.disabled = false;
        elements.tweetSubmitBtn.style.opacity = '1';
    }
    
    // Update progress ring percentage
    const fillPercent = Math.min(100, (totalCharsUsed / 280) * 100);
    setProgress(fillPercent);
    
    // Update live Twitter UI preview
    let previewHtml = escapeHtml(text);
    if (textLength > 0) {
        previewHtml += ` <a href="${link}" target="_blank">${link}</a>`;
    }
    elements.tweetPreviewText.innerHTML = previewHtml;
}

function submitTweet() {
    const text = elements.tweetContentTextarea.value;
    const link = state.selectedUpdate?.day.link || "https://cloud.google.com/bigquery/docs/release-notes";
    
    if (!text.trim()) return;
    
    // Twitter Web Intent format
    // twitter.com/intent/tweet?text={text}&url={url}
    const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`;
    
    // Open in a new tab
    window.open(twitterIntentUrl, '_blank', 'noopener,noreferrer');
    
    closeTweetModal();
    showToast("Opening X / Twitter...");
}

// HTML Escape Utility
function escapeHtml(unsafe) {
    return unsafe
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
}

// Light/Dark Theme Initialization and Toggling
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
        updateThemeToggleIcon(true);
    } else {
        document.body.classList.remove('light-theme');
        updateThemeToggleIcon(false);
    }
}

function toggleTheme() {
    const isCurrentlyLight = document.body.classList.contains('light-theme');
    if (isCurrentlyLight) {
        document.body.classList.remove('light-theme');
        localStorage.setItem('theme', 'dark');
        updateThemeToggleIcon(false);
        showToast("Switched to Dark Mode");
    } else {
        document.body.classList.add('light-theme');
        localStorage.setItem('theme', 'light');
        updateThemeToggleIcon(true);
        showToast("Switched to Light Mode");
    }
}

function updateThemeToggleIcon(isLight) {
    const sunIcon = elements.themeToggleBtn.querySelector('.icon-sun');
    const moonIcon = elements.themeToggleBtn.querySelector('.icon-moon');
    
    if (isLight) {
        sunIcon.classList.remove('hidden');
        moonIcon.classList.add('hidden');
    } else {
        sunIcon.classList.add('hidden');
        moonIcon.classList.remove('hidden');
    }
}

// Export to CSV Function
function escapeCSVValue(val) {
    if (val === null || val === undefined) return '';
    const escaped = val.toString().replace(/"/g, '""');
    return `"${escaped}"`;
}

function exportToCSV() {
    if (!state.filteredNotes || state.filteredNotes.length === 0) {
        showToast("No data to export", true);
        return;
    }
    
    const csvRows = [];
    // Header row
    csvRows.push(['Date', 'Category', 'Update Description', 'Link'].map(escapeCSVValue).join(','));
    
    state.filteredNotes.forEach(day => {
        const date = day.date;
        const link = day.link || "https://cloud.google.com/bigquery/docs/release-notes";
        
        day.updates.forEach(update => {
            const category = update.type;
            const text = update.text;
            
            const row = [date, category, text, link];
            csvRows.push(row.map(escapeCSVValue).join(','));
        });
    });
    
    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `bigquery_release_notes_${state.activeFilter}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast("CSV file downloaded successfully!");
}
