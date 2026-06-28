import { apiCall } from './api.js';
import { setToken, setUser, showAlert, getToken } from './helper.js';
import { validateRequired, clearInputErrors, displayInputError } from './validation.js';

document.addEventListener('DOMContentLoaded', () => {
  // If already logged in, redirect to index
  if (getToken()) {
    window.location.href = '/index.html';
    return;
  }

  const loginForm = document.getElementById('login-form');
  const submitBtn = document.getElementById('login-submit-btn');
  const spinner = document.getElementById('login-spinner');
  const btnText = submitBtn ? submitBtn.querySelector('.btn-text') : null;
  const errorsContainer = document.getElementById('form-errors');

  if (!loginForm) return;

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearInputErrors('login-form');

    const formData = new FormData(loginForm);
    const loginIdentifier = formData.get('loginIdentifier');
    const password = formData.get('password');

    // Client-side Validations
    let isValid = true;

    if (!validateRequired(loginIdentifier)) {
      displayInputError('loginIdentifier', 'Username or Email is required');
      isValid = false;
    }

    if (!validateRequired(password)) {
      displayInputError('password', 'Password is required');
      isValid = false;
    }

    if (!isValid) return;

    // Loading state
    setLoadingState(true);

    try {
      const response = await apiCall('/auth/login', {
        method: 'POST',
        body: { loginIdentifier, password }
      });

      // Save token and user profile details
      setToken(response.data.token);
      setUser(response.data.user);

      showAlert('Login successful! Redirecting...', 'success');

      // Small delay for toast visibility
      setTimeout(() => {
        window.location.href = '/index.html';
      }, 1000);

    } catch (error) {
      console.error('Login submission error:', error);
      setLoadingState(false);

      if (errorsContainer) {
        if (error.errors && Array.isArray(error.errors)) {
          // Display express-validator validation errors array
          errorsContainer.innerHTML = `
            <ul>
              ${error.errors.map(err => `<li>${err.msg}</li>`).join('')}
            </ul>
          `;
        } else {
          errorsContainer.innerText = error.message || 'Incorrect email/username or password.';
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
