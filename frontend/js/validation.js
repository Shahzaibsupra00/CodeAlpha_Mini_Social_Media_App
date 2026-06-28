/**
 * ==========================================================================
 * MINI SOCIAL MEDIA PLATFORM - INPUT FORM VALIDATION
 * ==========================================================================
 */

/**
 * Validates email pattern
 * @param {string} email
 */
export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
};

/**
 * Validates username (alphanumeric and underscore, 3-20 characters)
 * @param {string} username
 */
export const validateUsername = (username) => {
  const re = /^[a-zA-Z0-9_]{3,20}$/;
  return re.test(username);
};

/**
 * Validates password length (minimum 6 characters)
 * @param {string} password
 */
export const validatePassword = (password) => {
  return password && password.length >= 6;
};

/**
 * Validates required field
 * @param {string} value
 */
export const validateRequired = (value) => {
  return value && value.trim().length > 0;
};

/**
 * Displays error message under a specific input element
 * @param {string} inputId - ID of the input element.
 * @param {string} message - Validation message to show.
 */
export const displayInputError = (inputId, message) => {
  const input = document.getElementById(inputId);
  const errorSpan = document.getElementById(`${inputId}-error`);

  if (errorSpan) {
    errorSpan.innerText = message;
    errorSpan.style.opacity = message ? '1' : '0';
  }

  if (input) {
    if (message) {
      input.classList.add('input-error');
    } else {
      input.classList.remove('input-error');
    }
  }
};

/**
 * Clears all error styles and texts inside a form
 * @param {string} formId - ID of the form container.
 */
export const clearInputErrors = (formId) => {
  const form = document.getElementById(formId);
  if (!form) return;

  const errorSpans = form.querySelectorAll('.error-msg');
  errorSpans.forEach(span => {
    span.innerText = '';
    span.style.opacity = '0';
  });

  const inputs = form.querySelectorAll('input, textarea');
  inputs.forEach(input => {
    input.classList.remove('input-error');
  });

  const errorsContainer = document.getElementById('form-errors');
  if (errorsContainer) {
    errorsContainer.innerHTML = '';
    errorsContainer.classList.add('hidden');
  }
};
