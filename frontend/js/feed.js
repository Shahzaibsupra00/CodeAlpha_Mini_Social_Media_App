import { checkAuth } from './auth.js';
import { apiCall } from './api.js';
import { getUser, showAlert, formatTimeAgo, renderAvatarHtml, openEditModal } from './helper.js';
import { toggleLike } from './like.js';
import { loadComments, submitComment } from './comments.js';
import { toggleFollow } from './follow.js';

document.addEventListener('DOMContentLoaded', () => {
  // Check auth but do not force redirect since public feed viewing is nice, 
  // but we adapt layout if logged in
  const isLoggedIn = checkAuth(false);
  const currentUser = getUser();

  // Render left sidebar profile card if logged in
  renderLeftSidebar(isLoggedIn, currentUser);

  // Render timeline feed
  loadFeed();

  // Render suggested users to follow
  loadSuggestions(isLoggedIn, currentUser);
});

/**
 * Renders user profile card in the left sidebar
 */
const renderLeftSidebar = (isLoggedIn, user) => {
  const card = document.getElementById('sidebar-profile-card');
  const triggerAvatar = document.getElementById('trigger-user-avatar');
  const createPostTrigger = document.querySelector('.create-post-trigger');

  if (!card) return;

  if (isLoggedIn && user) {
    card.classList.remove('hidden');
    if (createPostTrigger) createPostTrigger.classList.remove('hidden');

    const avatarHtml = renderAvatarHtml(user.profileImage, user.username);
    if (triggerAvatar) triggerAvatar.innerHTML = avatarHtml;

    card.innerHTML = `
      <a href="/profile.html?id=${user.id}">
        <div class="summary-avatar">${avatarHtml}</div>
      </a>
      <a href="/profile.html?id=${user.id}" class="summary-name">${user.name}</a>
      <div class="summary-username">@${user.username}</div>
      
      <div class="summary-stats">
        <div class="summary-stat-item">
          <span class="summary-stat-num">${user.followersCount || 0}</span>
          <span class="summary-stat-label">Followers</span>
        </div>
        <div class="summary-stat-item">
          <span class="summary-stat-num">${user.followingCount || 0}</span>
          <span class="summary-stat-label">Following</span>
        </div>
      </div>
      
      <div class="summary-bio">${user.bio || 'No biography written yet.'}</div>
      
      <a href="/edit-profile.html" class="btn btn-secondary btn-block btn-sm">Edit Profile</a>
    `;
  } else {
    card.classList.add('hidden');
    if (createPostTrigger) createPostTrigger.classList.add('hidden');
  }
};

/**
 * Fetches and renders all posts in the feed
 */
const loadFeed = async () => {
  const postsContainer = document.getElementById('posts-container');
  const feedLoader = document.getElementById('feed-loader');
  const feedStatus = document.getElementById('feed-status');

  if (!postsContainer) return;

  if (feedLoader) feedLoader.classList.remove('hidden');
  if (feedStatus) feedStatus.innerText = 'Fetching latest feed...';

  try {
    const response = await apiCall('/posts');
    const posts = response.data;

    if (feedLoader) feedLoader.classList.add('hidden');

    if (posts.length === 0) {
      postsContainer.innerHTML = `
        <div class="glassmorphic loading-placeholder" style="text-align: center; padding: 3rem;">
          <h3 style="margin-bottom: 0.5rem; font-family: var(--font-family-header);">No posts found</h3>
          <p style="color: var(--text-muted); font-size: 0.9rem;">Be the first one to create a post!</p>
          <a href="/create-post.html" class="btn btn-primary btn-sm" style="margin-top: 1rem;">Create Post</a>
        </div>
      `;
      if (feedStatus) feedStatus.innerText = '0 posts';
      return;
    }

    if (feedStatus) feedStatus.innerText = `${posts.length} post${posts.length !== 1 ? 's' : ''}`;

    const currentUser = getUser();

    postsContainer.innerHTML = posts.map(post => {
      const isPostOwner = currentUser && currentUser.id === post.user._id;
      const isLiked = currentUser && post.likes.includes(currentUser.id);
      const avatarHtml = renderAvatarHtml(post.user.profileImage, post.user.username);
      
      return `
        <div class="post-card glassmorphic" id="post-${post._id}">
          <!-- Post Header -->
          <div class="post-header">
            <div class="post-author-info">
              <a href="/profile.html?id=${post.user._id}">
                <div class="post-author-avatar">${avatarHtml}</div>
              </a>
              <div class="post-meta">
                <a href="/profile.html?id=${post.user._id}" class="post-author-name">${post.user.name}</a>
                <span class="post-time">${formatTimeAgo(post.createdAt)}</span>
              </div>
            </div>

            <!-- Post Actions Dropdown for owners -->
            ${isPostOwner ? `
              <div class="post-options">
                <button class="post-options-trigger" data-post-id="${post._id}" aria-label="Post actions">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>
                </button>
                <div class="post-options-dropdown hidden" id="dropdown-${post._id}">
                  <button class="post-option-item btn-edit-post" data-post-id="${post._id}">Edit Caption</button>
                  <button class="post-option-item danger btn-delete-post" data-post-id="${post._id}">Delete Post</button>
                </div>
              </div>
            ` : ''}
          </div>

          <!-- Post Body -->
          <div class="post-body">
            <p class="post-caption" id="caption-${post._id}">${escapeHtml(post.caption)}</p>
            ${post.image ? `
              <div class="post-image-container">
                <img src="${post.image}" alt="Post image" class="post-image" onerror="this.parentElement.style.display='none'">
              </div>
            ` : ''}
          </div>

          <!-- Post Actions Footer -->
          <div class="post-actions-footer">
            <button class="post-action-btn btn-like ${isLiked ? 'liked' : ''}" data-post-id="${post._id}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
              <span class="likes-count">${post.likes.length} Like${post.likes.length !== 1 ? 's' : ''}</span>
            </button>

            <button class="post-action-btn btn-comment-trigger" data-post-id="${post._id}" data-action="comment">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
              <span>${post.comments.length} Comment${post.comments.length !== 1 ? 's' : ''}</span>
            </button>
          </div>

          <!-- Comments Drawer Section (initially hidden) -->
          <div class="comments-section hidden" id="comments-section-${post._id}">
            <div class="comments-list" id="comments-list-${post._id}">
              <!-- Dynamic comments -->
            </div>
            
            ${currentUser ? `
              <form class="comment-form" data-post-id="${post._id}">
                <div class="comment-input-wrapper">
                  <input type="text" placeholder="Write a comment..." required>
                </div>
                <button type="submit" class="comment-submit-btn" aria-label="Send comment">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                </button>
              </form>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');

    // Bind event listeners for actions
    bindPostActions();

  } catch (error) {
    console.error('Failed to load feed:', error);
    if (feedLoader) feedLoader.classList.add('hidden');
    if (postsContainer) {
      postsContainer.innerHTML = `<div class="glassmorphic loading-placeholder error">Failed to load feed. Error: ${error.message}</div>`;
    }
  }
};

/**
 * Binds click events to like, comment, and owner dropdown actions
 */
const bindPostActions = () => {
  // Like buttons
  const likeBtns = document.querySelectorAll('.btn-like');
  likeBtns.forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const postId = btn.getAttribute('data-post-id');
      const countSpan = btn.querySelector('.likes-count');
      await toggleLike(postId, btn, countSpan);
    });
  });

  // Comments toggler
  const commentTriggers = document.querySelectorAll('.btn-comment-trigger');
  commentTriggers.forEach(trigger => {
    trigger.addEventListener('click', () => {
      const postId = trigger.getAttribute('data-post-id');
      const commentSec = document.getElementById(`comments-section-${postId}`);
      const listContainer = document.getElementById(`comments-list-${postId}`);
      
      if (commentSec) {
        const isHidden = commentSec.classList.contains('hidden');
        if (isHidden) {
          commentSec.classList.remove('hidden');
          loadComments(postId, listContainer);
        } else {
          commentSec.classList.add('hidden');
        }
      }
    });
  });

  // Comment Form Submissions
  const commentForms = document.querySelectorAll('.comment-form');
  commentForms.forEach(form => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const postId = form.getAttribute('data-post-id');
      const input = form.querySelector('input');
      const text = input.value;
      const listContainer = document.getElementById(`comments-list-${postId}`);

      await submitComment(postId, text, (newComment) => {
        input.value = '';
        // Reload comments list
        loadComments(postId, listContainer);
        
        // Update comments count badge
        const postCard = document.getElementById(`post-${postId}`);
        if (postCard) {
          const countSpan = postCard.querySelector('.btn-comment-trigger span');
          if (countSpan) {
            let count = parseInt(countSpan.innerText.split(' ')[0], 10) || 0;
            count++;
            countSpan.innerText = `${count} Comment${count !== 1 ? 's' : ''}`;
          }
        }
      });
    });
  });

  // Options Dropdowns (Edit/Delete options)
  const optionsTriggers = document.querySelectorAll('.post-options-trigger');
  optionsTriggers.forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const postId = trigger.getAttribute('data-post-id');
      
      // Close all other dropdowns
      document.querySelectorAll('.post-options-dropdown').forEach(d => {
        if (d.id !== `dropdown-${postId}`) d.classList.add('hidden');
      });

      const dropdown = document.getElementById(`dropdown-${postId}`);
      if (dropdown) dropdown.classList.toggle('hidden');
    });
  });

  // Close dropdowns when clicking outside
  document.addEventListener('click', () => {
    document.querySelectorAll('.post-options-dropdown').forEach(d => d.classList.add('hidden'));
  });

  // Edit post buttons
  const editBtns = document.querySelectorAll('.btn-edit-post');
  editBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const postId = btn.getAttribute('data-post-id');
      const captionTextEl = document.getElementById(`caption-${postId}`);
      const oldCaption = captionTextEl ? captionTextEl.innerText : '';
      
      openEditModal(oldCaption, async (newCaption) => {
        try {
          const response = await apiCall(`/posts/${postId}`, {
            method: 'PUT',
            body: { caption: newCaption.trim() }
          });
          
          if (captionTextEl) {
            captionTextEl.innerText = response.data.caption;
          }
          showAlert('Post updated successfully', 'success');
        } catch (error) {
          showAlert(error.message || 'Failed to update post', 'error');
        }
      });
    });
  });

  // Delete post buttons
  const deleteBtns = document.querySelectorAll('.btn-delete-post');
  deleteBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const postId = btn.getAttribute('data-post-id');
      if (confirm('Are you sure you want to delete this post forever? This will remove all associated comments and likes.')) {
        try {
          await apiCall(`/posts/${postId}`, { method: 'DELETE' });
          document.getElementById(`post-${postId}`).remove();
          showAlert('Post deleted successfully', 'success');
        } catch (error) {
          showAlert(error.message || 'Failed to delete post', 'error');
        }
      }
    });
  });
};

/**
 * Loads suggested connections to follow
 */
const loadSuggestions = async (isLoggedIn, currentUser) => {
  const container = document.getElementById('suggestions-container');
  if (!container) return;

  try {
    const response = await apiCall('/users');
    let users = response.data;

    // Filter out current user and already followed users from suggestions
    if (isLoggedIn && currentUser) {
      users = users.filter(u => u._id !== currentUser.id && !u.isFollowing);
    }

    // Limit to 5 suggestions
    users = users.slice(0, 5);

    if (users.length === 0) {
      container.innerHTML = '<div class="loading-placeholder">No connections suggestions.</div>';
      return;
    }

    container.innerHTML = users.map(u => {
      const avatar = renderAvatarHtml(u.profileImage, u.username);
      return `
        <div class="suggestion-item" id="suggest-${u._id}">
          <div class="suggestion-user-info">
            <a href="/profile.html?id=${u._id}">${avatar}</a>
            <div class="suggestion-names">
              <a href="/profile.html?id=${u._id}" class="suggestion-name">${u.name}</a>
              <span class="suggestion-username">@${u.username}</span>
            </div>
          </div>
          ${isLoggedIn ? `
            <button class="btn ${u.isFollowing ? 'btn-secondary' : 'btn-primary'} btn-follow-action" data-user-id="${u._id}" data-following="${u.isFollowing || false}">
              ${u.isFollowing ? 'Followed' : 'Follow'}
            </button>
          ` : ''}
        </div>
      `;
    }).join('');

    // Bind follow click events
    const followBtns = container.querySelectorAll('.btn-follow-action');
    followBtns.forEach(btn => {
      btn.addEventListener('click', async () => {
        const userId = btn.getAttribute('data-user-id');
        const isFollowing = btn.getAttribute('data-following') === 'true';

        btn.disabled = true;
        await toggleFollow(userId, isFollowing, (updatedCounts) => {
          btn.disabled = false;
          // Toggle button look
          const newState = !isFollowing;
          btn.setAttribute('data-following', String(newState));
          btn.className = newState ? 'btn btn-secondary btn-follow-action' : 'btn btn-primary btn-follow-action';
          btn.innerText = newState ? 'Followed' : 'Follow';
        });
      });
    });

  } catch (error) {
    console.error('Failed to load suggestions:', error);
    container.innerHTML = '<div class="loading-placeholder">Failed to load suggested users.</div>';
  }
};

// Helper function to escape HTML special characters
function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}
