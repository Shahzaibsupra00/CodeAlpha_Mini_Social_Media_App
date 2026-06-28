import { checkAuth } from './auth.js';
import { apiCall } from './api.js';
import { getUser, setUser, showAlert } from './helper.js';
import { validateRequired, clearInputErrors, displayInputError } from './validation.js';

document.addEventListener('DOMContentLoaded', () => {
  // Force authentication: user must be logged in to edit settings
  const isAuthenticated = checkAuth(true);
  if (!isAuthenticated) return;

  const currentUser = getUser();
  const editForm = document.getElementById('edit-profile-form');
  const submitBtn = document.getElementById('save-profile-btn');
  const spinner = document.getElementById('save-spinner');
  const btnText = submitBtn ? submitBtn.querySelector('.btn-text') : null;
  const errorsContainer = document.getElementById('form-errors');

  // Prepopulate form fields
  if (editForm && currentUser) {
    const nameInput = editForm.querySelector('#name');
    const bioInput = editForm.querySelector('#bio');

    if (nameInput) nameInput.value = currentUser.name || '';
    if (bioInput) bioInput.value = currentUser.bio || '';
  }

  if (!editForm) return;

  editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearInputErrors('edit-profile-form');

    const formData = new FormData(editForm);
    const name = formData.get('name');
    const profileImage = formData.get('profileImage');
    const bio = formData.get('bio');

    // Remove empty file field to prevent multer from processing an empty entry
    if (profileImage instanceof File && profileImage.size === 0) {
      formData.delete('profileImage');
    }

    // Validations
    let isValid = true;

    if (!validateRequired(name)) {
      displayInputError('name', 'Full Name is required');
      isValid = false;
    }

    if (!isValid) return;

    setLoadingState(true);

    try {
      const response = await apiCall(`/users/${currentUser.id}`, {
        method: 'PUT',
        body: formData
      });

      // Update stored user object (caching)
      setUser(response.data);

      showAlert('Profile updated successfully!', 'success');

      // Redirect back to profile page
      setTimeout(() => {
        window.location.href = `/profile.html?id=${currentUser.id}`;
      }, 1000);

    } catch (error) {
      console.error('Profile update error:', error);
      setLoadingState(false);

      if (errorsContainer) {
        if (error.errors && Array.isArray(error.errors)) {
          errorsContainer.innerHTML = `
            <ul>
              ${error.errors.map(err => `<li>${err.msg}</li>`).join('')}
            </ul>
          `;
        } else {
          errorsContainer.innerText = error.message || 'Failed to update profile details.';
        }
        errorsContainer.classList.remove('hidden');
      }
    }
  });

  const setLoadingState = (isLoading) => {
    if (submitBtn) submitBtn.disabled = isLoading;
    if (spinner) {
      if (isLoading) spinner.classList.remove('hidden');
      else spinner.classList.add('hidden');
    }
    if (btnText) {
      if (isLoading) btnText.style.opacity = '0.5';
      else btnText.style.opacity = '1';
    }
  };
});
