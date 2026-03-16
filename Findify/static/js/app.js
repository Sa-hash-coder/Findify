/*
 * js/app.js
 * Frontend Logic for Findify
 */

// --- State ---
let currentUser = null;
const API_URL = 'http://127.0.0.1:5000';

// --- DOM Elements ---
const el = (id) => document.getElementById(id);

// Screens
const screens = {
    loading: el('loading-spinner'),
    auth: el('auth-screen'),
};

// Pages
const pages = {
    home: el('home-page'),
    community: el('community-page'),
    myItems: el('my-items-page'),
    leaderboard: el('leaderboard-page'),
    login: el('login-page'),
    signup: el('signup-page')
};

// Nav Buttons
const navBtns = {
    home: el('btn-nav-home'),
    community: el('btn-nav-community'),
    myItems: el('btn-nav-my-items'),
    leaderboard: el('btn-nav-leaderboard')
};

// Header Elements
const header = {
    loginBtnContainer: el('login-nav-btn-container'),
    loginBtn: el('btn-nav-login'),
    userInfo: el('user-nav-info'),
    logoutBtn: el('btn-logout'),
    userEmail: el('user-email'),
    userTier: el('user-tier'),
    userCredits: el('user-credits')
};

// Feeds
const feeds = {
    lost: el('lost-items-feed'),
    found: el('found-items-feed'),
    myLostItems: el('my-lost-items-feed'),
    myFoundItems: el('my-found-items-feed')
};

// Feed Columns (For toggling visibility)
const feedColumns = {
    lost: el('lost-feed-column'),
    found: el('found-feed-column')
};

// Search Elements
const communitySearch = {
    grid: el('community-grid'),
    input: el('community-search-input'),
    filterForm: el('community-filter-form')
};

// Modals
const modals = {
    item: el('item-modal'),
    notifications: el('notifications-modal'),
    image: el('image-modal'),
    detail: el('detail-modal')
};

// Auth Form Elements
const auth = {
    loginForm: el('login-form'),
    signupForm: el('signup-form'),
    btnLogin: el('btn-login'),
    btnSignup: el('btn-signup'),
    btnShowLogin: el('btn-show-login'),
    btnShowSignup: el('btn-show-signup'),
    loginError: el('login-error'),
    signupError: el('signup-error'),
    closeBtn: el('auth-modal-close'),
    overlay: el('auth-modal-overlay')
};

// Image Modal Elements
const imageModal = {
    img: el('image-modal-img'),
    closeBtn: el('image-modal-close')
};

// --- Main Initialization ---
function init() {
    // 1. Header Buttons
    header.loginBtn.addEventListener('click', showAuthModal);
    header.logoutBtn.addEventListener('click', handleLogout);

    // 2. Auth Modal Logic
    auth.loginForm.addEventListener('submit', handleLogin);
    auth.signupForm.addEventListener('submit', handleSignup);
    auth.btnShowLogin.addEventListener('click', (e) => { e.preventDefault(); showAuthPage('login'); });
    auth.btnShowSignup.addEventListener('click', (e) => { e.preventDefault(); showAuthPage('signup'); });
    auth.closeBtn.addEventListener('click', closeAuthModal);
    auth.overlay.addEventListener('click', closeAuthModal);

    // 3. Navigation Toggles
    navBtns.home.addEventListener('click', () => showPage('home'));
    navBtns.community.addEventListener('click', () => showPage('community'));
    navBtns.leaderboard.addEventListener('click', () => showPage('leaderboard'));
    navBtns.myItems.addEventListener('click', () => showPage('myItems'));

    // 4. Report Item Buttons (Home Page)
    el('btn-report-lost').onclick = () => {
        if (!currentUser) { showAuthModal('lost'); return; }
        showItemModal('lost');
    };
    el('btn-report-found').onclick = () => {
        if (!currentUser) { showAuthModal('found'); return; }
        showItemModal('found');
    };

    // 5. Item Modal Logic
    el('item-modal-cancel').onclick = closeItemModal;
    el('item-form').addEventListener('submit', handleItemSubmit);

    // 6. Notification Logic
    el('btn-notifications').onclick = showNotificationsModal;
    el('notifications-close').onclick = closeNotificationsModal;
    el('notifications-clear').onclick = clearNotifications;
    
    // 7. Global Event Delegation (Handle Confirm & Image Clicks)
    document.body.addEventListener('click', (e) => {
        // Handle Confirm Button
        if (e.target.classList.contains('confirm-match-btn')) {
            handleConfirmClick(e);
        }
        // Handle Image Click (Zoom)
        const zoomContainer = e.target.closest('.zoom-icon-container');
        if (zoomContainer) {
            const card = zoomContainer.closest('.item-card');
            const img = card.querySelector('img');
            if (img) openImageModal(img.src);
        }
    });

    // 8. Search & Filter
    communitySearch.input.addEventListener('input', handleCommunitySearch);
    communitySearch.filterForm.addEventListener('change', handleCommunitySearch);
    
    // 9. Image Modal Logic
    modals.image.addEventListener('click', (e) => {
        if (e.target === modals.image || e.target === imageModal.closeBtn || e.target.closest('button') === imageModal.closeBtn) {
            closeImageModal();
        }
    });
    
    // 10. Detail Modal Logic
    el('detail-modal-close').onclick = closeDetailModal;
    modals.detail.addEventListener('click', (e) => {
       if (e.target === modals.detail) closeDetailModal(); 
    });

    // 11. Startup
    checkLoginState();
    renderAllFeeds();
    showPage('home'); 
    lucide.createIcons();
}

// --- Detail View Modal ---
function openDetailModal(item) {
    const placeholder = `https://placehold.co/400x400/f1f5f9/94a3b8?text=No+Image`;
    const imageUrl = (item.imageUrl) ? `${API_URL}/uploads/${item.imageUrl}` : placeholder;
    
    el('detail-img').src = imageUrl;
    el('detail-title').textContent = item.name;
    el('detail-category').textContent = item.category;
    el('detail-location').textContent = item.location;
    el('detail-contact').textContent = item.contact || 'No contact info provided';
    
    const date = new Date(item.createdAt);
    el('detail-date').textContent = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});

    const badge = el('detail-status-badge');
    badge.className = "inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3";
    
    if (item.status === 'resolved') {
        badge.textContent = 'Resolved';
        badge.classList.add('bg-green-100', 'text-green-700');
    } else if (item.status === 'match_found') {
        badge.textContent = 'Match Found';
        badge.classList.add('bg-yellow-100', 'text-yellow-700');
    } else {
        badge.textContent = 'Pending';
        badge.classList.add('bg-gray-100', 'text-gray-600');
    }

    modals.detail.classList.remove('hidden');
    lucide.createIcons();
}

function closeDetailModal() {
    modals.detail.classList.add('hidden');
}

// --- NEW FUNCTION to handle clicking a match ---
// Attached to window because it's called from an inline onclick handler
window.openMatchDetail = function(match) {
    // We map the "match" object to the format our modal expects
    const itemFormat = {
        name: match.item_name,
        category: 'Potential Match', 
        location: match.location || 'Location not listed',
        contact: match.contact || 'No contact info visible', // <--- Shows matched user's contact
        imageUrl: match.imageUrl,
        createdAt: new Date().toISOString(), // Fallback date since matches don't usually carry full dates
        status: 'match_found'
    };
    openDetailModal(itemFormat);
}

// --- Image Modal Functions ---
function openImageModal(src) {
    if (src.includes('placehold.co')) return;
    imageModal.img.src = src;
    modals.image.classList.remove('hidden');
    setTimeout(() => {
        imageModal.img.classList.remove('scale-95', 'opacity-0');
    }, 10);
}

function closeImageModal() {
    imageModal.img.classList.add('scale-95', 'opacity-0');
    setTimeout(() => {
        modals.image.classList.add('hidden');
        imageModal.img.src = '';
    }, 300); 
}

// --- Auth & Session Management ---
function checkLoginState() {
    const user = JSON.parse(sessionStorage.getItem('findify_session_user') || 'null');
    if (user) {
        currentUser = user;
        renderMyItemsFeed();
        renderNotifications();
    } else {
        currentUser = null;
    }
    renderHeader();
    screens.loading.classList.add('hidden');
}

function renderHeader() {
    if (currentUser) {
        header.userInfo.classList.remove('hidden');
        header.loginBtnContainer.classList.add('hidden');
        
        navBtns.community.classList.remove('hidden');
        navBtns.myItems.classList.remove('hidden');
        navBtns.leaderboard.classList.remove('hidden');

        header.userEmail.textContent = currentUser.email.split('@')[0]; 
        header.userCredits.textContent = `${currentUser.credits} pts`;
        header.userTier.textContent = currentUser.tier;
    } else {
        header.userInfo.classList.add('hidden');
        header.loginBtnContainer.classList.remove('hidden');

        navBtns.community.classList.add('hidden');
        navBtns.myItems.classList.add('hidden');
        navBtns.leaderboard.classList.add('hidden');
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const email = el('login-email').value;
    const pass = el('login-password').value;
    
    auth.loginError.classList.add('hidden');
    auth.btnLogin.disabled = true;
    auth.btnLogin.textContent = 'Signing in...';

    try {
        const response = await fetch(API_URL + '/api/login', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ email: email, password: pass })
        });
        const data = await response.json();
        
        if (!response.ok) throw new Error(data.error || 'Unknown error');
        
        currentUser = data.user; 
        sessionStorage.setItem('findify_session_user', JSON.stringify(currentUser));
        
        renderHeader();
        renderMyItemsFeed();
        renderNotifications();
        closeAuthModal();
        showPage('community'); 
        
    } catch (err) {
        auth.loginError.textContent = err.message;
        auth.loginError.classList.remove('hidden');
    } finally {
        auth.btnLogin.disabled = false;
        auth.btnLogin.textContent = 'Sign In';
    }
}

async function handleSignup(e) {
    e.preventDefault();
    const email = el('signup-email').value;
    const pass = el('signup-password').value;
    const passConfirm = el('signup-password-confirm').value;
    
    auth.signupError.classList.add('hidden');
    if (pass !== passConfirm) {
        auth.signupError.textContent = "Passwords do not match.";
        auth.signupError.classList.remove('hidden');
        return;
    }
    
    auth.btnSignup.disabled = true;
    auth.btnSignup.textContent = 'Creating Account...';

    try {
        const response = await fetch(API_URL + '/api/signup', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ email: email, password: pass })
        });
        const data = await response.json();
        
        if (!response.ok) throw new Error(data.error || 'Unknown error');
        
        currentUser = data.user; 
        sessionStorage.setItem('findify_session_user', JSON.stringify(currentUser));
        
        renderHeader();
        renderMyItemsFeed();
        renderNotifications();
        closeAuthModal();
        showPage('community');

    } catch (err) {
        auth.signupError.textContent = err.message;
        auth.signupError.classList.remove('hidden');
    } finally {
        auth.btnSignup.disabled = false;
        auth.btnSignup.textContent = 'Create Account';
    }
}

function handleLogout() {
    currentUser = null;
    sessionStorage.removeItem('findify_session_user');
    renderHeader();
    showPage('home');
    renderMyItemsFeed();
}

function showAuthModal() {
    showAuthPage('login');
    screens.auth.classList.remove('hidden');
    lucide.createIcons();
}
function closeAuthModal() {
    screens.auth.classList.add('hidden');
}
function showAuthPage(pageName) {
    auth.loginError.classList.add('hidden');
    auth.signupError.classList.add('hidden');
    if (pageName === 'login') {
        pages.login.classList.remove('hidden');
        pages.signup.classList.add('hidden');
    } else {
        pages.login.classList.add('hidden');
        pages.signup.classList.remove('hidden');
    }
}

function showPage(pageName) { 
    Object.values(pages).forEach(p => {
        if(p && !p.id.includes('login') && !p.id.includes('signup')) p.classList.add('hidden');
    });
    Object.values(navBtns).forEach(btn => {
        btn.classList.remove('active-nav-btn');
        btn.classList.add('inactive-nav-btn');
    });

    if (pageName === 'home') {
        pages.home.classList.remove('hidden');
        navBtns.home.classList.add('active-nav-btn');
        navBtns.home.classList.remove('inactive-nav-btn');
    } else if (pageName === 'community') {
        pages.community.classList.remove('hidden');
        navBtns.community.classList.add('active-nav-btn');
        navBtns.community.classList.remove('inactive-nav-btn');
    } else if (pageName === 'myItems') {
        pages.myItems.classList.remove('hidden');
        navBtns.myItems.classList.add('active-nav-btn');
        navBtns.myItems.classList.remove('inactive-nav-btn');
    } else if (pageName === 'leaderboard') {
        pages.leaderboard.classList.remove('hidden');
        navBtns.leaderboard.classList.add('active-nav-btn');
        navBtns.leaderboard.classList.remove('inactive-nav-btn');
        renderLeaderboard();
    }
}

async function renderLeaderboard() {
    const podiumEl = el('leaderboard-podium');
    const listEl = el('leaderboard-list');
    podiumEl.innerHTML = '<div class="animate-pulse flex space-x-4"><div class="h-32 w-24 bg-gray-200 rounded"></div></div>';
    
    try {
        const response = await fetch(`${API_URL}/api/leaderboard`);
        const users = await response.json();
        
        podiumEl.innerHTML = '';
        listEl.innerHTML = '';
        
        if (users.length === 0) {
            podiumEl.innerHTML = '<p class="text-gray-500">No users yet!</p>';
            return;
        }

        const top3 = users.slice(0, 3);
        const podiumOrder = [1, 0, 2]; 
        
        podiumOrder.forEach(idx => {
            if (top3[idx]) {
                const user = top3[idx];
                const rank = idx + 1;
                let height = 'h-32';
                let color = 'bg-indigo-100';
                let icon = '';
                let scale = '';
                
                if (rank === 1) { height = 'h-48'; color = 'bg-yellow-100 border-yellow-200'; icon = '🥇'; scale = 'transform scale-110 z-10'; }
                if (rank === 2) { height = 'h-36'; color = 'bg-gray-100 border-gray-200'; icon = '🥈'; }
                if (rank === 3) { height = 'h-32'; color = 'bg-orange-100 border-orange-200'; icon = '🥉'; }

                const div = document.createElement('div');
                div.className = `flex flex-col items-center justify-end ${scale} animate-podium-up`;
                div.style.animationDelay = `${rank * 150}ms`;
                div.innerHTML = `
                    <div class="mb-2 text-center">
                        <span class="text-3xl block mb-1">${icon}</span>
                        <p class="font-bold text-gray-800 text-sm">${user.email}</p>
                        <p class="text-xs text-indigo-600 font-semibold">${user.funny_title}</p>
                    </div>
                    <div class="${height} w-24 ${color} border-t-4 rounded-t-2xl flex items-end justify-center pb-4 shadow-sm">
                        <span class="text-2xl font-bold text-gray-700 opacity-50">${rank}</span>
                    </div>
                    <div class="mt-3 font-bold text-gray-900 bg-white px-3 py-1 rounded-full text-xs shadow-sm border border-gray-100">
                        ${user.credits} pts
                    </div>
                `;
                podiumEl.appendChild(div);
            }
        });

        const rest = users.slice(3);
        rest.forEach((user, index) => {
            const tr = document.createElement('tr');
            tr.className = "hover:bg-gray-50 transition-colors";
            tr.innerHTML = `
                <td class="px-8 py-4 whitespace-nowrap text-sm text-gray-500 font-medium">#${index + 4}</td>
                <td class="px-8 py-4 whitespace-nowrap text-sm font-bold text-gray-900 flex items-center gap-2">
                    <div class="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center text-xs text-gray-500 font-bold">${user.email.charAt(0).toUpperCase()}</div>
                    ${user.email}
                </td>
                <td class="px-8 py-4 whitespace-nowrap text-sm text-indigo-600 font-medium"><span class="bg-indigo-50 px-2 py-1 rounded-lg">${user.funny_title}</span></td>
                <td class="px-8 py-4 whitespace-nowrap text-sm text-gray-900 text-right font-extrabold">${user.credits}</td>
            `;
            listEl.appendChild(tr);
        });

    } catch (err) {
        console.error(err);
        podiumEl.innerHTML = '<p class="text-red-500">Failed to load leaderboard.</p>';
    }
}

// --- Item Feeds & Rendering ---
async function renderAllFeeds(query = '', filter = 'all') {
    if (filter === 'all' || filter === 'lost') { renderFeed('lost', feeds.lost, query); }
    if (filter === 'all' || filter === 'found') { renderFeed('found', feeds.found, query); }
}

function handleCommunitySearch() {
    const query = communitySearch.input.value.toLowerCase();
    const filter = communitySearch.filterForm.querySelector('input[name="item-filter"]:checked').value;
    renderAllFeeds(query, filter);
    toggleFeedVisibility(filter);
}

function toggleFeedVisibility(filter) {
    const lostCol = feedColumns.lost;
    const foundCol = feedColumns.found;
    const grid = communitySearch.grid;

    grid.classList.remove('lg:grid-cols-2', 'lg:grid-cols-1');
    
    if (filter === 'lost') {
        lostCol.classList.remove('hidden');
        foundCol.classList.add('hidden');
        grid.classList.add('lg:grid-cols-1'); 
    } else if (filter === 'found') {
        lostCol.classList.add('hidden');
        foundCol.classList.remove('hidden');
        grid.classList.add('lg:grid-cols-1');
    } else { 
        lostCol.classList.remove('hidden');
        foundCol.classList.remove('hidden');
        grid.classList.add('lg:grid-cols-2');
    }
}

async function renderMyItemsFeed() {
    if (!currentUser) {
        feeds.myLostItems.innerHTML = `<p class="pt-20 text-center text-gray-400 text-sm">Please log in to track your items.</p>`;
        feeds.myFoundItems.innerHTML = `<p class="pt-20 text-center text-gray-400 text-sm">Please log in to track your items.</p>`;
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/api/my-items/${currentUser.id}`);
        const items = await response.json();
        
        const myLostItems = items.filter(item => item.type === 'lost');
        const myFoundItems = items.filter(item => item.type === 'found');

        feeds.myLostItems.innerHTML = ''; 
        feeds.myFoundItems.innerHTML = '';

        if (!myLostItems || myLostItems.length === 0) { 
            feeds.myLostItems.innerHTML = `<div class="flex flex-col items-center justify-center h-64 text-gray-400"><i data-lucide="clipboard-list" class="h-10 w-10 mb-2 opacity-50"></i><p>No lost items reported.</p></div>`; 
        } else { 
            myLostItems.forEach(item => feeds.myLostItems.append(createCard(item, 'myItems'))); 
        }
        
        if (!myFoundItems || myFoundItems.length === 0) { 
            feeds.myFoundItems.innerHTML = `<div class="flex flex-col items-center justify-center h-64 text-gray-400"><i data-lucide="check-circle-2" class="h-10 w-10 mb-2 opacity-50"></i><p>No found items reported.</p></div>`; 
        } else { 
            myFoundItems.forEach(item => feeds.myFoundItems.append(createCard(item, 'myItems'))); 
        }
        lucide.createIcons();
    } catch (err) {
        const errorMsg = `<p class="pt-16 text-center text-red-400">Could not load items.</p>`;
        feeds.myLostItems.innerHTML = errorMsg; 
        feeds.myFoundItems.innerHTML = errorMsg;
    }
}

async function renderFeed(type, feedElement, query = '') { 
    try {
        const response = await fetch(`${API_URL}/api/items/${type}`);
        const items = await response.json();
        let filteredItems = items;
        if (query) {
            filteredItems = items.filter(item => 
                item.name.toLowerCase().includes(query) || 
                item.location.toLowerCase().includes(query) || 
                item.category.toLowerCase().includes(query)
            );
        }
        feedElement.innerHTML = '';
        if (!filteredItems || filteredItems.length === 0) {
            feedElement.innerHTML = `<div class="flex flex-col items-center justify-center h-64 text-gray-400"><i data-lucide="search-x" class="h-10 w-10 mb-2 opacity-50"></i><p>${query ? `No matches found.` : `No ${type} items yet.`}</p></div>`;
        } else {
            filteredItems.forEach(item => { feedElement.append(createCard(item, type)); });
        }
        lucide.createIcons();
    } catch (err) {
        feedElement.innerHTML = `<p class="pt-16 text-center text-red-400">Error loading feed.</p>`;
    }
}

function createCard(item, type) {
    let borderColor = 'border-l-4 border-l-indigo-500';
    const itemType = type === 'myItems' ? item.type : type; 
    
    if (itemType === 'lost') borderColor = 'border-l-4 border-l-red-500';
    if (itemType === 'found') borderColor = 'border-l-4 border-l-green-500';

    const placeholder = `https://placehold.co/100x100/f1f5f9/94a3b8?text=No+Img`;
    const imageUrl = (item.imageUrl) ? `${API_URL}/uploads/${item.imageUrl}` : placeholder;

    const article = document.createElement('article');
    article.className = `item-card bg-white rounded-2xl p-5 shadow-sm border border-gray-100 ${borderColor} flex flex-col mb-4 cursor-pointer hover:shadow-md transition-shadow`;
    article.dataset.itemId = item.id;
    article.dataset.itemType = itemType;
    
    // --- CLICK HANDLER FOR DETAIL VIEW ---
    article.addEventListener('click', (e) => {
        // Don't open if clicking the Zoom icon or Confirm button or match trigger
        if (e.target.closest('.zoom-icon-container') || 
            e.target.closest('.confirm-match-btn') || 
            e.target.closest('.match-click-trigger')) {
            return;
        }
        openDetailModal(item);
    });

    article.innerHTML = `
        <div class="flex space-x-5">
            <div class="item-image-wrapper h-24 w-24 flex-shrink-0 rounded-xl overflow-hidden border border-gray-100 bg-gray-50 relative cursor-pointer group">
                <img src="${imageUrl}" alt="${item.name}" class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110" onerror="this.src='${placeholder}'">
                <!-- Zoom Icon Overlay -->
                <div class="zoom-icon-container absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center cursor-pointer">
                    <i data-lucide="zoom-in" class="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-md"></i>
                </div>
            </div>
            <div class="flex-1 min-w-0">
                <h4 class="text-lg font-bold text-gray-900 truncate mb-1">${item.name}</h4>
                <div class="flex items-center text-sm text-gray-500 mb-1">
                    <i data-lucide="map-pin" class="h-3 w-3 mr-1"></i>
                    <span class="truncate">${item.location}</span>
                </div>
                
                <div class="flex items-center text-sm text-indigo-600 mb-3 font-medium">
                    <i data-lucide="phone" class="h-3 w-3 mr-1"></i>
                    <span class="truncate">${item.contact || 'No contact info'}</span>
                </div>

                <div class="flex items-center gap-2">
                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-medium bg-gray-100 text-gray-700 capitalize border border-gray-200">
                        ${item.category}
                    </span>
                    ${buildStatusBadge(item, type)}
                </div>
            </div>
        </div>
        ${buildMatchList(item, type)}
    `;
    return article;
}

function buildStatusBadge(item, type) {
    if (type !== 'myItems' || !item.status) return '';
    if (item.status === 'resolved') return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold bg-green-100 text-green-700 border border-green-200">Resolved</span>`;
    if (item.status === 'match_found') return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold bg-yellow-100 text-yellow-700 border border-yellow-200">Match Found!</span>`;
    return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold bg-gray-100 text-gray-600 border border-gray-200">Pending</span>`;
}

function buildMatchList(item, type) {
    if (type !== 'myItems' || !item.potential_matches || item.potential_matches.length === 0 || item.status === 'resolved') return '';
    
    // Updated match list logic with Click-to-View functionality
    const matchesHTML = item.potential_matches.map(match => {
        const matchData = JSON.stringify(match).replace(/"/g, '&quot;');
        
        return `
        <div class="match-item group flex justify-between items-center p-3 bg-slate-50 rounded-lg mb-2 border border-slate-100 hover:bg-white hover:shadow-sm transition-all">
            <div class="match-click-trigger flex items-center overflow-hidden cursor-pointer" onclick="openMatchDetail(${matchData})">
                <div class="h-8 w-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center mr-3 font-bold text-xs border border-green-200">
                    ${match.percent}%
                </div>
                <div class="flex flex-col">
                    <span class="text-sm font-bold text-slate-700 hover:text-indigo-600 transition-colors underline decoration-dotted">${match.item_name}</span>
                    <span class="text-[10px] text-slate-400">Click to view contact</span>
                </div>
            </div>
            <button class="confirm-match-btn bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-1.5 px-3 rounded-lg transition-colors" data-match-id="${match.item_id}">Confirm</button>
        </div>
    `}).join('');

    return `<div class="mt-4 pt-4 border-t border-slate-100">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Potential Matches Found</p>
                <div class="space-y-2">${matchesHTML}</div>
            </div>`;
}

// --- Modal Controls ---
function showItemModal(type) {
    el('item-form').reset();
    el('item-type').value = type;
    const title = el('item-modal-title');
    const submitBtn = el('item-modal-submit');
    const iconContainer = el('item-modal-icon-container');
    
    submitBtn.className = "inline-flex justify-center py-2.5 px-5 border border-transparent rounded-xl shadow-md text-sm font-bold text-white transition-all focus:outline-none focus:ring-2 focus:ring-offset-2";
    iconContainer.className = "h-16 w-16 rounded-full flex items-center justify-center shadow-inner mb-4 border-4 border-white";
    
    if (type === 'lost') {
        title.textContent = 'Report a Lost Item';
        submitBtn.classList.add('bg-red-600', 'hover:bg-red-700', 'focus:ring-red-500');
        submitBtn.textContent = 'Report Loss';
        iconContainer.classList.add('bg-red-50');
        iconContainer.innerHTML = `<i data-lucide="frown" class="h-8 w-8 text-red-500"></i>`;
    } else {
        title.textContent = 'Report a Found Item';
        submitBtn.classList.add('bg-green-600', 'hover:bg-green-700', 'focus:ring-green-500');
        submitBtn.textContent = 'Report Finding';
        iconContainer.classList.add('bg-green-50');
        iconContainer.innerHTML = `<i data-lucide="smile" class="h-8 w-8 text-green-500"></i>`;
    }
    lucide.createIcons();
    modals.item.classList.remove('hidden');
}
function closeItemModal() { modals.item.classList.add('hidden'); }

async function handleItemSubmit(e) {
    e.preventDefault();
    const fileInput = el('item-imageFile');
    const formData = new FormData();
    formData.append('type', el('item-type').value);
    formData.append('name', el('item-name').value);
    formData.append('category', el('item-category').value);
    formData.append('location', el('item-location').value);
    formData.append('contact', el('item-contact').value); 
    
    formData.append('reporterId', currentUser.id);
    if (fileInput.files[0]) { formData.append('imageFile', fileInput.files[0]); }

    const submitBtn = el('item-modal-submit');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Uploading...';

    try {
        const response = await fetch(`${API_URL}/api/items`, { method: 'POST', body: formData });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to report item');
        
        if (data.user) {
            currentUser = data.user;
            sessionStorage.setItem('findify_session_user', JSON.stringify(currentUser));
            renderHeader();
        }
        renderAllFeeds(); renderMyItemsFeed(); renderNotifications(); closeItemModal();
        
    } catch (err) { alert('Error: ' + err.message); } 
    finally { submitBtn.disabled = false; }
}

async function handleConfirmClick(e) {
    if (!e.target.classList.contains('confirm-match-btn')) return;
    
    const confirmBtn = e.target;
    confirmBtn.disabled = true; 
    confirmBtn.textContent = '...';
    confirmBtn.classList.add('opacity-75');

    const card = e.target.closest('.item-card');

    try {
        const response = await fetch(`${API_URL}/api/confirm-match`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                userId: currentUser.id,
                myItemID: card.dataset.itemId,
                myItemType: card.dataset.itemType,
                matchItemID: e.target.dataset.matchId
            })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to confirm');
        
        if (data.user) {
            currentUser = data.user;
            sessionStorage.setItem('findify_session_user', JSON.stringify(currentUser));
            renderHeader();
        }
        renderMyItemsFeed(); renderNotifications();
        
    } catch (err) { 
        alert('Error confirming match: ' + err.message); 
        confirmBtn.disabled = false; 
        confirmBtn.textContent = 'Confirm';
        confirmBtn.classList.remove('opacity-75');
    }
}

// --- Notification Controls ---
async function renderNotifications() {
    if (!currentUser) return;
    const list = el('notifications-list');
    const badge = el('notification-badge');
    const response = await fetch(`${API_URL}/api/notifications/${currentUser.id}`);
    const notifications = await response.json();
    
    list.innerHTML = '';
    let unreadCount = 0;
    
    if (notifications.length === 0) {
        list.innerHTML = `<div class="flex flex-col items-center justify-center pt-10 pb-6 text-gray-400"><i data-lucide="bell-off" class="h-12 w-12 mb-3 opacity-30"></i><p class="text-sm">No new notifications.</p></div>`;
        lucide.createIcons();
    } else {
        notifications.forEach(n => { if (!n.read) unreadCount++; list.append(createNotificationElement(n)); });
    }
    
    badge.textContent = unreadCount;
    if (unreadCount > 0) {
        badge.classList.remove('hidden');
        badge.classList.add('animate-bounce');
    } else {
        badge.classList.add('hidden');
    }
}

function createNotificationElement(notification) {
    const div = document.createElement('div');
    div.className = `p-4 rounded-xl border transition-all mb-2 ${notification.read ? 'bg-white border-gray-100' : 'bg-indigo-50 border-indigo-100 shadow-sm'}`;
    div.innerHTML = `
        <div class="flex gap-3">
            <div class="mt-1.5 h-2.5 w-2.5 flex-shrink-0 rounded-full ${notification.read ? 'bg-gray-200' : 'bg-indigo-500 ring-2 ring-indigo-100'}"></div>
            <div>
                <p class="font-bold text-gray-900 text-sm leading-snug">${notification.text}</p>
                <p class="text-xs text-gray-500 mt-1 leading-relaxed">${notification.details}</p>
                <p class="text-[10px] text-gray-400 mt-2 font-semibold uppercase tracking-wide">${new Date(notification.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
            </div>
        </div>
    `;
    return div;
}

function showNotificationsModal() { 
    if (!currentUser) { showAuthModal(); return; } 
    modals.notifications.classList.remove('hidden'); 
}

async function closeNotificationsModal() {
    modals.notifications.classList.add('hidden');
    // Mark all as read on close
    await fetch(`${API_URL}/api/notifications/read`, { 
        method: 'POST', 
        headers: {'Content-Type': 'application/json'}, 
        body: JSON.stringify({ userId: currentUser.id }) 
    });
    renderNotifications();
}

async function clearNotifications() {
    await fetch(`${API_URL}/api/notifications/clear`, { 
        method: 'POST', 
        headers: {'Content-Type': 'application/json'}, 
        body: JSON.stringify({ userId: currentUser.id }) 
    });
    renderNotifications();
}

// Start
init();