import { apiCall } from './api.js';
import { showAlert, getUser, formatTimeAgo, renderAvatarHtml } from './helper.js';

/**
 * Loads and renders comments for a specific post.
 * @param {string} postId
 * @param {HTMLElement} listContainer - The container to inject comment items.
 */
export const loadComments = async (postId, listContainer) => {
  listContainer.innerHTML = '<div class="loading-placeholder">Loading comments...</div>';
  
  try {
    const response = await apiCall(`/posts/${postId}/comments`);
    const comments = response.data;
    const currentUser = getUser();

    if (comments.length === 0) {
      listContainer.innerHTML = '<div class="loading-placeholder">No comments yet. Start the conversation!</div>';
      return;
    }

    listContainer.innerHTML = comments.map(c => {
      const isOwner = currentUser && currentUser.id === c.user._id;
      const avatar = renderAvatarHtml(c.user.profileImage, c.user.username);
      
      return `
        <div class="comment-item" id="comment-${c._id}">
          <a href="/profile.html?id=${c.user._id}" class="comment-avatar-link">
            <div class="comment-avatar">${avatar}</div>
          </a>
          <div class="comment-content">
            <div class="comment-meta">
              <div>
                <a href="/profile.html?id=${c.user._id}" class="comment-author-name">${c.user.name}</a>
                <span class="comment-text">${escapeHtml(c.comment)}</span>
              </div>
              ${isOwner ? `<button class="comment-delete-btn" data-comment-id="${c._id}">Delete</button>` : ''}
            </div>
            <div class="comment-time">${formatTimeAgo(c.createdAt)}</div>
          </div>
        </div>
      `;
    }).join('');

    // Bind delete events
    const deleteBtns = listContainer.querySelectorAll('.comment-delete-btn');
    deleteBtns.forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const commentId = e.target.getAttribute('data-comment-id');
        if (confirm('Are you sure you want to delete this comment?')) {
          await deleteComment(commentId, () => {
            // Remove from DOM
            const commentEl = document.getElementById(`comment-${commentId}`);
            if (commentEl) commentEl.remove();
            
            // Adjust comments count on post card
            const postCard = listContainer.closest('.post-card');
            if (postCard) {
              const commentCountSpan = postCard.querySelector('.post-action-btn[data-action="comment"] span');
              if (commentCountSpan) {
                let count = parseInt(commentCountSpan.innerText.split(' ')[0], 10) || 0;
                count = Math.max(0, count - 1);
                commentCountSpan.innerText = `${count} Comment${count !== 1 ? 's' : ''}`;
              }
            }

            if (listContainer.children.length === 0) {
              listContainer.innerHTML = '<div class="loading-placeholder">No comments yet. Start the conversation!</div>';
            }
          });
        }
      });
    });

  } catch (error) {
    console.error('Failed to load comments:', error);
    listContainer.innerHTML = '<div class="loading-placeholder error">Error loading comments.</div>';
  }
};

/**
 * Submits a new comment to the server.
 * @param {string} postId
 * @param {string} text
 * @param {Function} onAddedCallback
 */
export const submitComment = async (postId, text, onAddedCallback) => {
  if (!text || !text.trim()) return;

  try {
    const response = await apiCall(`/posts/${postId}/comments`, {
      method: 'POST',
      body: { comment: text }
    });

    showAlert('Comment added successfully', 'success');
    if (onAddedCallback) {
      onAddedCallback(response.data);
    }
  } catch (error) {
    console.error('Failed to post comment:', error);
    showAlert(error.message || 'Failed to submit comment', 'error');
  }
};

/**
 * Deletes a comment.
 * @param {string} commentId
 * @param {Function} onDeletedCallback
 */
export const deleteComment = async (commentId, onDeletedCallback) => {
  try {
    await apiCall(`/comments/${commentId}`, { method: 'DELETE' });
    showAlert('Comment deleted', 'success');
    if (onDeletedCallback) {
      onDeletedCallback();
    }
  } catch (error) {
    console.error('Failed to delete comment:', error);
    showAlert(error.message || 'Failed to delete comment', 'error');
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
