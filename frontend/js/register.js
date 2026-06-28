import { apiCall } from './api.js';
import { setToken, setUser, showAlert, getToken } from './helper.js';
import {
  validateRequired,
  validateEmail,
  validateUsername,
  validatePassword,
  clearInputErrors,
  displayInputError
} from './validation.js';

document.addEventListener('DOMContentLoaded', () => {
  // If already logged in, redirect to index
  if (getToken()) {
    window.location.href = '/index.html';
    return;
  }

  const registerForm = document.getElementById('register-form');
  const submitBtn = document.getElementById('register-submit-btn');
  const spinner = document.getElementById('register-spinner');
  const btnText = submitBtn ? submitBtn.querySelector('.btn-text') : null;
  const errorsContainer = document.getElementById('form-errors');

  if (!registerForm) return;

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearInputErrors('register-form');

    const formData = new FormData(registerForm);
    const name = formData.get('name');
    const username = formData.get('username');
    const email = formData.get('email');
    const password = formData.get('password');
    const profileImage = formData.get('profileImage');
    const bio = formData.get('bio');

    // Client-side Validations
    let isValid = true;

    if (!validateRequired(name)) {
      displayInputError('name', 'Full Name is required');
      isValid = false;
    }

    if (!validateRequired(username)) {
      displayInputError('username', 'Username is required');
      isValid = false;
    } else if (!validateUsername(username)) {
      displayInputError('username', 'Username must be between 3 and 20 alphanumeric characters or underscores');
      isValid = false;
    }

    if (!validateRequired(email)) {
      displayInputError('email', 'Email is required');
      isValid = false;
    } else if (!validateEmail(email)) {
      displayInputError('email', 'Please provide a valid email address');
      isValid = false;
    }

    if (!validateRequired(password)) {
      displayInputError('password', 'Password is required');
      isValid = false;
    } else if (!validatePassword(password)) {
      displayInputError('password', 'Password must be at least 6 characters');
      isValid = false;
    }

    if (!isValid) return;

    // Loading state
    setLoadingState(true);

    try {
      const response = await apiCall('/auth/register', {
        method: 'POST',
        body: formData
      });

      // Save token and user details
      setToken(response.data.token);
      setUser(response.data.user);

      showAlert('Registration successful! Redirecting to feed...', 'success');

      // Small delay for toast visibility
      setTimeout(() => {
        window.location.href = '/index.html';
      }, 1000);

    } catch (error) {
      console.error('Registration submission error:', error);
      setLoadingState(false);

      if (errorsContainer) {
        if (error.errors && Array.isArray(error.errors)) {
          // Display specific validation errors from express-validator
          errorsContainer.innerHTML = `
            <ul>
              ${error.errors.map(err => `<li>${err.msg}</li>`).join('')}
            </ul>
          `;
        } else {
          errorsContainer.innerText = error.message || 'Server error during registration. Please try again.';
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
