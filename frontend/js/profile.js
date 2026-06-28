import { checkAuth } from './auth.js';
import { apiCall } from './api.js';
import { getUser, getQueryParams, showAlert, formatTimeAgo, renderAvatarHtml, openEditModal } from './helper.js';
import { toggleLike } from './like.js';
import { toggleFollow } from './follow.js';
import { loadComments, submitComment } from './comments.js';

document.addEventListener('DOMContentLoaded', () => {
  const isLoggedIn = checkAuth(false);
  const currentUser = getUser();
  const queryParams = getQueryParams();
  
  // Get target user ID from URL, or default to current user if logged in
  let targetUserId = queryParams.id;
  if (!targetUserId) {
    if (isLoggedIn && currentUser) {
      targetUserId = currentUser.id;
      // Update URL without reloading to look nice
      window.history.replaceState({}, '', `/profile.html?id=${targetUserId}`);
    } else {
      // If neither is true, redirect to login
      window.location.href = '/login.html';
      return;
    }
  }

  // Load profile details and user posts
  loadProfileHeader(targetUserId, isLoggedIn, currentUser);
  loadUserPosts(targetUserId);
});

/**
 * Fetches user profile from API and renders header details
 */
const loadProfileHeader = async (userId, isLoggedIn, currentUser) => {
  const headerCard = document.getElementById('profile-header-card');
  if (!headerCard) return;

  try {
    const response = await apiCall(`/users/${userId}`);
    const profile = response.data;
    const isSelf = currentUser && currentUser.id === profile._id;

    const avatarHtml = renderAvatarHtml(profile.profileImage, profile.username);

    headerCard.innerHTML = `
      <div class="profile-header-content">
        <div class="profile-avatar-container">
          <div class="profile-avatar">${avatarHtml}</div>
        </div>
        <div class="profile-details">
          <div class="profile-name-row">
            <div>
              <h1 class="profile-name">${profile.name}</h1>
              <div class="profile-username">@${profile.username}</div>
            </div>
            <div id="profile-actions-container">
              ${isSelf ? `
                <a href="/edit-profile.html" class="btn btn-secondary btn-sm">Edit Profile</a>
              ` : isLoggedIn ? `
                <button id="profile-follow-btn" class="btn ${profile.isFollowing ? 'btn-secondary' : 'btn-primary'} btn-sm" data-following="${profile.isFollowing}">
                  ${profile.isFollowing ? 'Followed' : 'Follow'}
                </button>
              ` : ''}
            </div>
          </div>

          <div class="profile-stats">
            <div class="stat-item">
              <span class="stat-number" id="posts-count">0</span>
              <span class="stat-label">Posts</span>
            </div>
            <div class="stat-item" id="followers-stat-btn" style="cursor: pointer;" title="View Followers">
              <span class="stat-number" id="followers-count">${profile.followersCount}</span>
              <span class="stat-label">Followers</span>
            </div>
            <div class="stat-item" id="following-stat-btn" style="cursor: pointer;" title="View Following">
              <span class="stat-number" id="following-count">${profile.followingCount}</span>
              <span class="stat-label">Following</span>
            </div>
          </div>

          <div class="profile-bio">${profile.bio || 'No biography written yet.'}</div>
        </div>
      </div>
    `;

    // Bind Follow/Unfollow click action
    const followBtn = document.getElementById('profile-follow-btn');
    if (followBtn) {
      followBtn.addEventListener('click', async () => {
        const isFollowing = followBtn.getAttribute('data-following') === 'true';
        followBtn.disabled = true;

        await toggleFollow(userId, isFollowing, (updatedCounts) => {
          followBtn.disabled = false;
          const newState = !isFollowing;
          
          // Toggle button UI
          followBtn.setAttribute('data-following', String(newState));
          followBtn.className = newState ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm';
          followBtn.innerText = newState ? 'Followed' : 'Follow';

          // Update followers stats count on screen
          const followersSpan = document.getElementById('followers-count');
          if (followersSpan && updatedCounts.followersCount !== undefined) {
            followersSpan.innerText = updatedCounts.followersCount;
          }
        });
      });
    }

    // Bind follower/following modal triggers
    const followersBtn = document.getElementById('followers-stat-btn');
    if (followersBtn) {
      followersBtn.addEventListener('click', async () => {
        try {
          const res = await apiCall(`/users/${userId}/followers`);
          openUserListModal('Followers', res.data, isLoggedIn);
        } catch (error) {
          console.error('Followers modal error:', error);
          showAlert('Failed to load followers', 'error');
        }
      });
    }

    const followingBtn = document.getElementById('following-stat-btn');
    if (followingBtn) {
      followingBtn.addEventListener('click', async () => {
        try {
          const res = await apiCall(`/users/${userId}/following`);
          openUserListModal('Following', res.data, isLoggedIn);
        } catch (error) {
          console.error('Following modal error:', error);
          showAlert('Failed to load following', 'error');
        }
      });
    }

  } catch (error) {
    console.error('Failed to load profile header:', error);
    headerCard.innerHTML = `<div class="loading-placeholder error">Failed to load profile details. Error: ${error.message}</div>`;
  }
};

/**
 * Fetches and renders all posts created by this user
 */
const loadUserPosts = async (userId) => {
  const postsContainer = document.getElementById('profile-posts-container');
  const loader = document.getElementById('profile-posts-loader');
  const badge = document.getElementById('posts-count-badge');

  if (!postsContainer) return;

  if (loader) loader.classList.remove('hidden');

  try {
    const response = await apiCall(`/posts?userId=${userId}`);
    const posts = response.data;

    if (loader) loader.classList.add('hidden');

    // Update posts counts indicators
    if (badge) badge.innerText = `${posts.length} Post${posts.length !== 1 ? 's' : ''}`;
    const postsCountSpan = document.getElementById('posts-count');
    if (postsCountSpan) postsCountSpan.innerText = posts.length;

    if (posts.length === 0) {
      postsContainer.innerHTML = `
        <div class="glassmorphic loading-placeholder" style="text-align: center; padding: 2.5rem;">
          <p style="color: var(--text-muted); font-size: 0.95rem;">This user hasn't posted anything yet.</p>
        </div>
      `;
      return;
    }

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
              <div class="post-author-avatar">${avatarHtml}</div>
              <div class="post-meta">
                <span class="post-author-name">${post.user.name}</span>
                <span class="post-time">${formatTimeAgo(post.createdAt)}</span>
              </div>
            </div>

            <!-- Post options for owner -->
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

            <button class="post-action-btn btn-comment-trigger" data-post-id="${post._id}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
              <span>${post.comments.length} Comment${post.comments.length !== 1 ? 's' : ''}</span>
            </button>
          </div>

          <!-- Comments Drawer Section -->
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
    bindPostActions(userId);

  } catch (error) {
    console.error('Failed to load user posts:', error);
    postsContainer.innerHTML = `<div class="glassmorphic loading-placeholder error">Failed to load posts. Error: ${error.message}</div>`;
  }
};

/**
 * Binds click events to likes, comments, and options triggers (same as feed.js)
 */
const bindPostActions = (userId) => {
  // Likes
  const likeBtns = document.querySelectorAll('.btn-like');
  likeBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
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

  // Comment submit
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
        loadComments(postId, listContainer);
        
        // Update comments count label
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

  // Post owner options dropdown triggers
  const optionsTriggers = document.querySelectorAll('.post-options-trigger');
  optionsTriggers.forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const postId = trigger.getAttribute('data-post-id');
      
      document.querySelectorAll('.post-options-dropdown').forEach(d => {
        if (d.id !== `dropdown-${postId}`) d.classList.add('hidden');
      });

      const dropdown = document.getElementById(`dropdown-${postId}`);
      if (dropdown) dropdown.classList.toggle('hidden');
    });
  });

  document.addEventListener('click', () => {
    document.querySelectorAll('.post-options-dropdown').forEach(d => d.classList.add('hidden'));
  });

  // Edit caption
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

  // Delete post
  const deleteBtns = document.querySelectorAll('.btn-delete-post');
  deleteBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const postId = btn.getAttribute('data-post-id');
      if (confirm('Are you sure you want to delete this post?')) {
        try {
          await apiCall(`/posts/${postId}`, { method: 'DELETE' });
          document.getElementById(`post-${postId}`).remove();
          showAlert('Post deleted successfully', 'success');
          // Reload timeline to refresh counts
          loadUserPosts(userId);
        } catch (error) {
          showAlert(error.message || 'Failed to delete post', 'error');
        }
      }
    });
  });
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

/**
 * Opens a modal displaying a list of users
 */
const openUserListModal = (title, usersList, isLoggedIn) => {
  // Inject modal CSS if not already present
  if (!document.getElementById('user-list-modal-styles')) {
    const style = document.createElement('style');
    style.id = 'user-list-modal-styles';
    style.innerHTML = `
      .modal-overlay {
        position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
        background: rgba(0, 0, 0, 0.7); backdrop-filter: blur(4px);
        display: flex; justify-content: center; align-items: center;
        z-index: 9999; opacity: 0; pointer-events: none; transition: opacity 0.2s ease;
      }
      .modal-overlay.active {
        opacity: 1; pointer-events: auto;
      }
      .modal-content {
        width: 90%; max-width: 500px; padding: 2rem;
        transform: translateY(-20px); transition: transform 0.2s ease;
      }
      .modal-overlay.active .modal-content {
        transform: translateY(0);
      }
      .user-list-item {
        display: flex; align-items: center; padding: 0.6rem 0;
        border-bottom: 1px solid hsla(0, 0%, 100%, 0.05);
      }
      .user-list-item:last-child { border-bottom: none; }
      .user-list-info { display: flex; align-items: center; gap: 0.8rem; flex: 1; }
      .user-list-names { display: flex; flex-direction: column; }
      .user-list-name { color: var(--text-main); font-weight: 500; text-decoration: none; }
      .user-list-name:hover { text-decoration: underline; }
      .user-list-username { color: var(--text-muted); font-size: 0.85rem; }
      .user-list-avatar { width: 42px; height: 42px; border-radius: 50%; overflow: hidden; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
      .user-list-avatar img,
      .user-list-avatar .avatar-image-render { width: 42px; height: 42px; object-fit: cover; border-radius: 50%; display: block; }
      .user-list-avatar .avatar-placeholder { width: 42px; height: 42px; border-radius: 50%; font-size: 1rem; display: flex; align-items: center; justify-content: center; }
    `;
    document.head.appendChild(style);
  }

  let modal = document.getElementById('user-list-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'user-list-modal';
    modal.className = 'modal-overlay';
    document.body.appendChild(modal);
  }

  let contentHtml = `
    <div class="modal-content glassmorphic" style="max-height: 80vh; overflow-y: auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <h3 style="color: var(--text-main); font-family: var(--font-family-header); margin: 0;">${title}</h3>
        <button id="close-user-list" style="background: none; border: none; color: var(--text-muted); font-size: 1.5rem; cursor: pointer;">&times;</button>
      </div>
      <div id="user-list-container" style="display: flex; flex-direction: column; gap: 1rem;">
  `;

  if (!usersList || usersList.length === 0) {
    contentHtml += `<div class="loading-placeholder" style="text-align:center; padding:1.5rem; color: var(--text-muted);">No users to show.</div>`;
  } else {
    contentHtml += usersList.map(u => {
      const avatar = renderAvatarHtml(u.profileImage, u.username);
      return `
        <div class="user-list-item">
          <div class="user-list-info">
            <a href="/profile.html?id=${u._id}" class="user-list-avatar">${avatar}</a>
            <div class="user-list-names">
              <a href="/profile.html?id=${u._id}" class="user-list-name">${escapeHtml(u.name)}</a>
              <span class="user-list-username">@${escapeHtml(u.username)}</span>
            </div>
          </div>
          ${isLoggedIn && getUser() && getUser().id !== u._id ? `
            <button class="btn ${u.isFollowing ? 'btn-secondary' : 'btn-primary'} btn-sm btn-follow-action" data-user-id="${u._id}" data-following="${u.isFollowing || false}">
              ${u.isFollowing ? 'Followed' : 'Follow'}
            </button>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  contentHtml += `
      </div>
    </div>
  `;

  modal.innerHTML = contentHtml;
  modal.classList.add('active');

  const closeModal = () => {
    modal.classList.remove('active');
  };

  document.getElementById('close-user-list').onclick = closeModal;

  // Close on click outside the modal content
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // Bind follow click events in modal
  const followBtns = modal.querySelectorAll('.btn-follow-action');
  followBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const userId = btn.getAttribute('data-user-id');
      const isFollowing = btn.getAttribute('data-following') === 'true';

      btn.disabled = true;
      await toggleFollow(userId, isFollowing, (updatedCounts) => {
        btn.disabled = false;
        const newState = !isFollowing;
        btn.setAttribute('data-following', String(newState));
        btn.className = newState ? 'btn btn-secondary btn-sm btn-follow-action' : 'btn btn-primary btn-sm btn-follow-action';
        btn.innerText = newState ? 'Followed' : 'Follow';
        
        // Also update the profile page header counts if we are looking at our own profile
        // but this is an edge case (usually they see updated counts on refresh).
      });
    });
  });
};
