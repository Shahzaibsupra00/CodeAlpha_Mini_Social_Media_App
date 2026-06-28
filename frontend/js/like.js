import { apiCall } from './api.js';
import { showAlert, getUser } from './helper.js';

/**
 * Handles liking/unliking a post
 * @param {string} postId - ID of the post.
 * @param {HTMLButtonElement} btnElement - The action button.
 * @param {HTMLSpanElement} countElement - The span containing like counts.
 */
export const toggleLike = async (postId, btnElement, countElement) => {
  const currentUser = getUser();
  if (!currentUser) {
    showAlert('You must be logged in to like posts', 'error');
    return;
  }

  const isLiked = btnElement.classList.contains('liked');
  const method = isLiked ? 'DELETE' : 'POST';

  // Optimistic UI updates
  btnElement.classList.toggle('liked');
  let count = parseInt(countElement.innerText, 10) || 0;
  count = isLiked ? Math.max(0, count - 1) : count + 1;
  countElement.innerText = `${count} Like${count !== 1 ? 's' : ''}`;

  try {
    const response = await apiCall(`/posts/${postId}/like`, { method });
    
    // Sync counts with server response
    if (response && response.data && response.data.likesCount !== undefined) {
      countElement.innerText = `${response.data.likesCount} Like${response.data.likesCount !== 1 ? 's' : ''}`;
    }
  } catch (error) {
    console.error('Like toggle failed', error);
    // Rollback optimistic update
    btnElement.classList.toggle('liked');
    let rollbackCount = parseInt(countElement.innerText, 10) || 0;
    rollbackCount = isLiked ? rollbackCount + 1 : Math.max(0, rollbackCount - 1);
    countElement.innerText = `${rollbackCount} Like${rollbackCount !== 1 ? 's' : ''}`;
    showAlert(error.message || 'Unable to update like', 'error');
  }
};
export default toggleLike;
