/**
 * ==========================================================================
 * MINI SOCIAL MEDIA PLATFORM - HELPER UTILITIES
 * ==========================================================================
 */

/**
 * Saves authentication token to localStorage
 * @param {string} token
 */
export const setToken = (token) => {
  localStorage.setItem('auth_token', token);
};

/**
 * Retrieves authentication token from localStorage
 */
export const getToken = () => {
  return localStorage.getItem('auth_token');
};

/**
 * Saves current user object to localStorage
 * @param {Object} user
 */
export const setUser = (user) => {
  localStorage.setItem('auth_user', JSON.stringify(user));
};

/**
 * Retrieves current user object from localStorage
 */
export const getUser = () => {
  const user = localStorage.getItem('auth_user');
  return user ? JSON.parse(user) : null;
};

/**
 * Clears all auth data from localStorage
 */
export const clearSession = () => {
  localStorage.removeItem('auth_token');
  localStorage.removeItem('auth_user');
};

/**
 * Formats a Date object or timestamp into a relative "time ago" string
 * @param {string|Date} dateVal
 * @returns {string} Relative time string (e.g. "5 minutes ago", "3 days ago")
 */
export const formatTimeAgo = (dateVal) => {
  const date = new Date(dateVal);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);

  if (seconds < 0) return 'Just now'; // Safety clamp

  const intervals = {
    year: 31536000,
    month: 2592000,
    week: 604800,
    day: 86400,
    hour: 3600,
    minute: 60
  };

  if (seconds < 10) {
    return 'just now';
  }

  for (const [unit, value] of Object.entries(intervals)) {
    const count = Math.floor(seconds / value);
    if (count >= 1) {
      return `${count} ${unit}${count > 1 ? 's' : ''} ago`;
    }
  }

  return `${seconds} second${seconds > 1 ? 's' : ''} ago`;
};

/**
 * Displays a premium alert toast notification
 * @param {string} message - Content message.
 * @param {'success'|'error'} [type='success'] - Style configuration.
 */
export const showAlert = (message, type = 'success') => {
  const container = document.getElementById('alert-container');
  if (!container) return;

  const alert = document.createElement('div');
  alert.className = `alert alert-${type}`;

  const textNode = document.createElement('span');
  textNode.innerText = message;
  alert.appendChild(textNode);

  const closeBtn = document.createElement('button');
  closeBtn.className = 'alert-close';
  closeBtn.innerHTML = '&times;';
  closeBtn.onclick = () => {
    alert.style.animation = 'alert-fade-out 0.3s forwards';
    setTimeout(() => alert.remove(), 300);
  };
  alert.appendChild(closeBtn);

  container.appendChild(alert);

  // Auto remove after 4 seconds
  setTimeout(() => {
    if (alert.parentElement) {
      alert.style.animation = 'alert-fade-out 0.3s forwards';
      setTimeout(() => alert.remove(), 300);
    }
  }, 4000);
};

/**
 * Gets URL query parameters
 * @returns {Object} Key-value parameters object.
 */
export const getQueryParams = () => {
  const params = {};
  const search = window.location.search.substring(1);
  if (!search) return params;

  const pairs = search.split('&');
  for (const pair of pairs) {
    const [key, val] = pair.split('=');
    params[decodeURIComponent(key)] = decodeURIComponent(val || '');
  }
  return params;
};

/**
 * Safely renders a user profile image or letters avatar placeholder
 * @param {string} imageUrl - The URL path of the avatar.
 * @param {string} username - Username used to generate placeholder initials.
 * @returns {string} HTML string of image or initials div.
 */
export const renderAvatarHtml = (imageUrl, username) => {
  if (imageUrl && imageUrl.trim().length > 0) {
    return `<img src="${imageUrl}" alt="@${username}" class="avatar-image-render" onerror="this.outerHTML='<div class=&quot;avatar-placeholder&quot;>${username ? username.charAt(0).toUpperCase() : 'U'}</div>'">`;
  }
  const initial = username ? username.charAt(0).toUpperCase() : 'U';
  return `<div class="avatar-placeholder">${initial}</div>`;
};

/**
 * Opens a custom modal for editing post captions
 */
export const openEditModal = (oldCaption, onSave) => {
  let modal = document.getElementById('edit-post-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'edit-post-modal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-content glassmorphic">
        <h3 style="margin-bottom: 1rem; color: var(--text-main); font-family: var(--font-family-header);">Edit Post</h3>
        <textarea id="edit-post-textarea" rows="4" style="width: 100%; padding: 0.8rem; border-radius: var(--border-radius-sm); border: 1px solid var(--border-color); background: hsla(222, 20%, 6%, 0.8); color: var(--text-main); margin-bottom: 1rem; outline: none; resize: vertical; font-family: inherit; font-size: 0.95rem;"></textarea>
        <div style="display: flex; justify-content: flex-end; gap: 0.8rem;">
          <button id="edit-post-cancel" class="btn btn-secondary btn-sm">Cancel</button>
          <button id="edit-post-save" class="btn btn-primary btn-sm">Save Changes</button>
        </div>
      </div>
    `;
    
    const style = document.createElement('style');
    style.innerHTML = `
      .modal-overlay {
        position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
        background: rgba(0, 0, 0, 0.7); backdrop-filter: blur(4px);
        display: flex; justify-content: center; align-items: center;
        z-index: 9999; opacity: 0; pointer-events: none; transition: opacity var(--transition-fast);
      }
      .modal-overlay.active {
        opacity: 1; pointer-events: auto;
      }
      .modal-content {
        width: 90%; max-width: 500px; padding: 2rem;
        transform: translateY(-20px); transition: transform var(--transition-fast);
      }
      .modal-overlay.active .modal-content {
        transform: translateY(0);
      }
      #edit-post-textarea:focus {
        border-color: var(--primary);
      }
    `;
    document.head.appendChild(style);
    document.body.appendChild(modal);
  }

  const textarea = document.getElementById('edit-post-textarea');
  const cancelBtn = document.getElementById('edit-post-cancel');
  const saveBtn = document.getElementById('edit-post-save');

  textarea.value = oldCaption;
  modal.classList.add('active');
  textarea.focus();

  const closeModal = () => {
    modal.classList.remove('active');
    cancelBtn.onclick = null;
    saveBtn.onclick = null;
  };

  cancelBtn.onclick = closeModal;
  saveBtn.onclick = () => {
    const newCaption = textarea.value;
    if (newCaption !== null && newCaption !== undefined) {
      onSave(newCaption);
    }
    closeModal();
  };
};
