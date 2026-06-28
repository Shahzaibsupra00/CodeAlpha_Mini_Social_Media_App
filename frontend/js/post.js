import { checkAuth } from './auth.js';
import { apiCall } from './api.js';
import { getUser, showAlert } from './helper.js';
import { validateRequired, clearInputErrors, displayInputError } from './validation.js';

document.addEventListener('DOMContentLoaded', () => {
  // Force authentication: user must be logged in to create posts
  const isAuthenticated = checkAuth(true);
  if (!isAuthenticated) return;

  const createForm = document.getElementById('create-post-form');
  const submitBtn = document.getElementById('post-submit-btn');
  const spinner = document.getElementById('post-spinner');
  const btnText = submitBtn ? submitBtn.querySelector('.btn-text') : null;
  const errorsContainer = document.getElementById('form-errors');

  // Preview elements
  const imageInput = document.getElementById('image');
  const previewContainer = document.getElementById('image-preview-container');
  const previewImage = document.getElementById('image-preview');

  // Image URL Previewer Binding
  if (imageInput && previewContainer && previewImage) {
    const updatePreview = () => {
      const url = imageInput.value.trim();
      if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
        previewImage.src = url;
        previewContainer.classList.remove('hidden');
      } else {
        previewContainer.classList.add('hidden');
        previewImage.src = '';
      }
    };

    imageInput.addEventListener('input', updatePreview);
    imageInput.addEventListener('blur', updatePreview);
  }

  if (!createForm) return;

  createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearInputErrors('create-post-form');

    const formData = new FormData(createForm);
    const caption = formData.get('caption');
    const image = formData.get('image');

    // Validations: at least a caption is required
    let isValid = true;

    if (!validateRequired(caption)) {
      displayInputError('caption', 'What is on your mind? Please add a caption description');
      isValid = false;
    }

    if (image && image.trim().length > 0) {
      if (!image.startsWith('http://') && !image.startsWith('https://')) {
        displayInputError('image', 'Post image URL must start with http:// or https://');
        isValid = false;
      }
    }

    if (!isValid) return;

    setLoadingState(true);

    try {
      await apiCall('/posts', {
        method: 'POST',
        body: { caption, image }
      });

      showAlert('Post published successfully!', 'success');

      // Redirect back to feed
      setTimeout(() => {
        window.location.href = '/index.html';
      }, 1000);

    } catch (error) {
      console.error('Create post error:', error);
      setLoadingState(false);

      if (errorsContainer) {
        if (error.errors && Array.isArray(error.errors)) {
          errorsContainer.innerHTML = `
            <ul>
              ${error.errors.map(err => `<li>${err.msg}</li>`).join('')}
            </ul>
          `;
        } else {
          errorsContainer.innerText = error.message || 'Failed to publish post.';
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
