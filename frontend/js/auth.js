import { getToken, getUser, clearSession, showAlert, renderAvatarHtml } from './helper.js';
import { apiCall } from './api.js';

/**
 * Checks authentication status and guards private routes.
 * @param {boolean} [requireAuth=true] - Set to false if page is open to public but behaves differently for logged-in.
 * @returns {boolean} True if logged-in, false otherwise.
 */
export const checkAuth = (requireAuth = true) => {
  const token = getToken();
  const user = getUser();

  if (!token || !user) {
    clearSession();
    if (requireAuth) {
      window.location.href = '/login.html';
      return false;
    }
    return false;
  }
  return true;
};

/**
 * Perform logout API request and clear local session state
 */
export const logoutUser = async () => {
  try {
    await apiCall('/auth/logout', { method: 'POST' });
  } catch (error) {
    console.error('API logout failed', error);
  } finally {
    clearSession();
    window.location.href = '/login.html';
  }
};

/**
 * Dynamically renders the header navigation bar depending on user login state
 */
export const renderNavbar = () => {
  const navContainer = document.getElementById('main-nav');
  if (!navContainer) return;

  const user = getUser();
  const token = getToken();

  if (token && user) {
    // Authenticated links
    const avatarImg = renderAvatarHtml(user.profileImage, user.username);
    
    navContainer.innerHTML = `
      <a href="/index.html" class="nav-item ${window.location.pathname.endsWith('index.html') || window.location.pathname === '/' ? 'active' : ''}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
        <span>Feed</span>
      </a>
      <a href="/create-post.html" class="nav-item ${window.location.pathname.endsWith('create-post.html') ? 'active' : ''}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        <span>Create Post</span>
      </a>
      <a href="/profile.html?id=${user.id}" class="nav-item ${window.location.pathname.endsWith('profile.html') && window.location.search.includes(user.id) ? 'active' : ''}">
        <div class="nav-avatar">${avatarImg}</div>
        <span>Profile</span>
      </a>
      <button id="logout-btn" class="nav-item" style="background: none; border: none; cursor: pointer;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
        <span>Logout</span>
      </button>
    `;

    // Bind logout action
    document.getElementById('logout-btn').addEventListener('click', (e) => {
      e.preventDefault();
      logoutUser();
    });
  } else {
    // Unauthenticated links
    navContainer.innerHTML = `
      <a href="/login.html" class="btn btn-secondary btn-sm">Log In</a>
      <a href="/register.html" class="btn btn-primary btn-sm">Sign Up</a>
    `;
  }
};

/**
 * Binds and manages the global user search bar in the header
 */
export const initGlobalSearch = () => {
  const searchInput = document.getElementById('search-input');
  const searchBtn = document.getElementById('search-btn');
  const dropdown = document.getElementById('search-results-dropdown');
  
  if (!searchInput || !dropdown) return;

  let debounceTimer;

  const performSearch = async (query) => {
    if (!query || query.trim().length < 2) {
      dropdown.innerHTML = '';
      dropdown.classList.add('hidden');
      return;
    }

    try {
      const response = await apiCall(`/users?search=${encodeURIComponent(query)}`);
      const users = response.data;

      if (users.length === 0) {
        dropdown.innerHTML = '<div class="search-no-results">No users found</div>';
      } else {
        dropdown.innerHTML = users.map(u => {
          const avatar = renderAvatarHtml(u.profileImage, u.username);
          return `
            <div class="search-result-item" data-id="${u._id}">
              <div class="search-result-avatar">${avatar}</div>
              <div class="search-result-info">
                <span class="search-result-name">${u.name}</span>
                <span class="search-result-username">@${u.username}</span>
              </div>
            </div>
          `;
        }).join('');

        // Bind clicks to search results
        const items = dropdown.querySelectorAll('.search-result-item');
        items.forEach(item => {
          item.addEventListener('click', () => {
            const userId = item.getAttribute('data-id');
            dropdown.classList.add('hidden');
            searchInput.value = '';
            window.location.href = `/profile.html?id=${userId}`;
          });
        });
      }
      dropdown.classList.remove('hidden');
    } catch (error) {
      console.error('Global search error:', error);
    }
  };

  // Keyboard input with debounce
  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      performSearch(e.target.value);
    }, 300);
  });

  // Focus and blur events
  searchInput.addEventListener('focus', () => {
    if (searchInput.value.trim().length >= 2) {
      dropdown.classList.remove('hidden');
    }
  });

  document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.classList.add('hidden');
    }
  });

  if (searchBtn) {
    searchBtn.addEventListener('click', () => {
      performSearch(searchInput.value);
    });
  }
};

// Initialize navbar and search globally on import
document.addEventListener('DOMContentLoaded', () => {
  renderNavbar();
  initGlobalSearch();
});
