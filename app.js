// Initialize Lucide Icons on load
document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) {
    window.lucide.createIcons();
  }
});

// Configure your Google Sheets Web App URL or n8n Webhook URL here
const SUBMIT_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzU18lsPloXaMN-vnI2LRhOx6EoTDnh0Y6RmskoVnFdWrIYNfnxPwzJpVibyDFE8UwkNw/exec';

// Select DOM Elements
const form = document.getElementById('registrationForm');
const resetBtn = document.getElementById('resetBtn');
const submitBtn = document.getElementById('submitBtn');
const submitIcon = document.getElementById('submitIcon');
const submitText = document.getElementById('submitText');
const toastContainer = document.getElementById('toastContainer');

// Validation rules regex and helper functions
const validationRules = {
  regId: {
    validate: (val) => /^[a-zA-Z0-9\-_]{3,20}$/.test(val.trim()),
    errorId: 'regIdError'
  },
  fullName: {
    validate: (val) => /^[a-zA-Z\s]{2,50}$/.test(val.trim()),
    errorId: 'fullNameError'
  },
  email: {
    validate: (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim()),
    errorId: 'emailError'
  },
  phone: {
    validate: (val) => {
      const cleanVal = val.replace(/\D/g, '');
      return /^\+?[0-9\s\-()]{10,20}$/.test(val.trim()) && cleanVal.length >= 10 && cleanVal.length <= 15;
    },
    errorId: 'phoneError'
  },
  department: {
    validate: (val) => val !== null && val !== '',
    errorId: 'departmentError'
  },
  birthDate: {
    validate: (val) => {
      if (!val) return false;
      const dob = new Date(val);
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const m = today.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
        age--;
      }
      return age >= 15 && age <= 120; // Logical human age boundaries
    },
    errorId: 'birthDateError'
  },
  nidNumber: {
    validate: (val) => /^\d{10}$|^\d{13}$|^\d{17}$/.test(val.trim()),
    errorId: 'nidNumberError'
  },
  rollNumber: {
    validate: (val) => /^\d{2,10}$/.test(val.trim()),
    errorId: 'rollNumberError'
  }
};

// Real-time Input validation wrapper
function validateField(inputElement) {
  const name = inputElement.name;
  const val = inputElement.value;
  const rule = validationRules[name];

  if (!rule) return true; // not a validated field

  const isValid = rule.validate(val);
  const formGroup = inputElement.closest('.form-group');

  if (isValid) {
    formGroup.classList.remove('error');
    formGroup.classList.add('success');
  } else {
    formGroup.classList.remove('success');
    formGroup.classList.add('error');
  }

  return isValid;
}

// Bind live event validation to all fields
Object.keys(validationRules).forEach(fieldName => {
  const input = document.getElementById(fieldName);
  if (input) {
    // Validate on blur and input events
    input.addEventListener('blur', () => validateField(input));
    input.addEventListener('input', () => {
      // If already marked as error, validate in real-time as user types
      if (input.closest('.form-group').classList.contains('error')) {
        validateField(input);
      }
    });
  }
});

// Toast System
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let iconName = 'info';
  if (type === 'success') iconName = 'check-circle-2';
  if (type === 'danger') iconName = 'alert-triangle';

  toast.innerHTML = `
    <i data-lucide="${iconName}"></i>
    <span>${message}</span>
  `;

  toastContainer.appendChild(toast);
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // Remove toast after duration
  setTimeout(() => {
    toast.classList.add('toast-fadeOut');
    toast.addEventListener('animationend', () => {
      toast.remove();
    });
  }, 4000);
}

// Form Submission Event
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  // Validate all fields
  let formIsValid = true;
  let firstInvalidInput = null;

  const inputs = form.querySelectorAll('input, select');
  inputs.forEach(input => {
    const isValid = validateField(input);
    if (!isValid && formIsValid) {
      formIsValid = false;
      firstInvalidInput = input;
    }
  });

  if (!formIsValid) {
    if (firstInvalidInput) {
      firstInvalidInput.focus();
    }
    showToast('Please correct the highlighted errors in the form.', 'danger');
    return;
  }

  // Check if endpoint is configured
  if (SUBMIT_ENDPOINT === 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE' || !SUBMIT_ENDPOINT) {
    showToast('Submit endpoint is not configured in app.js yet.', 'danger');
    return;
  }

  // Create submission object
  const newSubmission = {
    regId: document.getElementById('regId').value.trim(),
    fullName: document.getElementById('fullName').value.trim(),
    email: document.getElementById('email').value.trim(),
    phone: document.getElementById('phone').value.trim(),
    department: document.getElementById('department').value,
    birthDate: document.getElementById('birthDate').value,
    nidNumber: document.getElementById('nidNumber').value.trim(),
    rollNumber: document.getElementById('rollNumber').value.trim(),
    timestamp: new Date().toISOString()
  };

  // Set visual loading state
  setLoadingState(true);

  try {
    // Send data to endpoint
    // Using no-cors mode allows the browser to write to Google Sheets from a local file without CORS errors.
    await fetch(SUBMIT_ENDPOINT, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(newSubmission)
    });

    showToast('Registration submitted and saved to Google Sheet!', 'success');
    form.reset();
    
    // Remove success classes
    inputs.forEach(input => {
      input.closest('.form-group').classList.remove('success', 'error');
    });
  } catch (error) {
    console.error('Error submitting form:', error);
    showToast('Failed to save to Google Sheet. Check network connection.', 'danger');
  } finally {
    // Reset visual loading state
    setLoadingState(false);
  }
});

// Helper to set loading UI state
function setLoadingState(isLoading) {
  if (isLoading) {
    submitBtn.disabled = true;
    resetBtn.disabled = true;
    submitBtn.classList.add('loading');
    submitText.textContent = 'Submitting...';
    
    // Change icon to rotating loader
    submitIcon.setAttribute('data-lucide', 'loader-2');
    submitIcon.classList.add('spin');
  } else {
    submitBtn.disabled = false;
    resetBtn.disabled = false;
    submitBtn.classList.remove('loading');
    submitText.textContent = 'Submit Registration';
    
    // Change icon back to send
    submitIcon.setAttribute('data-lucide', 'send');
    submitIcon.classList.remove('spin');
  }

  // Refresh Lucide icon rendering
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// Reset Button Logic
resetBtn.addEventListener('click', () => {
  form.reset();
  const inputs = form.querySelectorAll('input, select');
  inputs.forEach(input => {
    input.closest('.form-group').classList.remove('success', 'error');
  });
  showToast('Form cleared.', 'info');
});
