import { apiCall } from './api.js';
import { showAlert, getUser, setUser } from './helper.js';

/**
 * Handles following/unfollowing a user profile
 * @param {string} targetUserId - The ID of the user to follow/unfollow.
 * @param {boolean} isCurrentlyFollowing - Current state.
 * @param {Function} onSuccessCallback - Callback that receives the updated followers/following counts.
 */
export const toggleFollow = async (targetUserId, isCurrentlyFollowing, onSuccessCallback) => {
  const currentUser = getUser();
  if (!currentUser) {
    showAlert('You must be logged in to follow users', 'error');
    return;
  }

  if (targetUserId === currentUser.id) {
    showAlert('You cannot follow yourself', 'error');
    return;
  }

  const method = isCurrentlyFollowing ? 'DELETE' : 'POST';

  try {
    const response = await apiCall(`/users/${targetUserId}/follow`, { method });
    
    showAlert(response.message || 'Action completed successfully', 'success');

    // Update logged-in user counts in localStorage
    if (response.data && response.data.followingCount !== undefined) {
      currentUser.followingCount = response.data.followingCount;
      setUser(currentUser);
    }

    if (onSuccessCallback) {
      onSuccessCallback(response.data);
    }
  } catch (error) {
    console.error('Follow request failed:', error);
    showAlert(error.message || 'Unable to complete follow action', 'error');
  }
};
export default toggleFollow;
