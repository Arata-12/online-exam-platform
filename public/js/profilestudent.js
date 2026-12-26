// ---------------------------------
document.getElementById('notification').addEventListener('click', function () {
  const flashMsg = document.createElement('div');
  flashMsg.textContent = 'This feature is coming soon...';
  flashMsg.style.position = 'fixed';
  flashMsg.style.top = '20px';
  flashMsg.style.right = '130px';
  flashMsg.style.padding = '12px 20px';
  flashMsg.style.background = '#f8d7da';
  flashMsg.style.color = '#721c24';
  flashMsg.style.borderRadius = '5px';
  flashMsg.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
  flashMsg.style.zIndex = '1000';
  flashMsg.style.animation = 'fadeIn 0.3s ease-out';

  document.body.appendChild(flashMsg);

  setTimeout(() => {
    flashMsg.style.animation = 'fadeOut 0.3s ease-out';
    setTimeout(() => flashMsg.remove(), 300);
  }, 1000);
});
// ---------------------------------
document.getElementById('userDropdownToggle').addEventListener('click', () => {
  document.getElementById('userDropdown').classList.toggle('show');
});

// Hide dropdown on outside click
window.addEventListener('click', (e) => {
  const dropdown = document.getElementById('userDropdown');
  const toggle = document.getElementById('userDropdownToggle');

  if (!toggle.contains(e.target) && !dropdown.contains(e.target)) {
    dropdown.classList.remove('show');
  }
});

// Logout handler
const logoutBtn = document.getElementById('logout');
if (logoutBtn) {
  logoutBtn.addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('token');
    localStorage.removeItem('user_type');
    window.location.href = 'index.html';
  });
}

// Flash messages
function showFlashMessage(message, type = 'success') {
  const flash = document.getElementById('flash-message');
  if (!flash) return;
  flash.textContent = message;
  flash.className = `flash ${type}`;
  flash.classList.remove('hidden');
  setTimeout(() => flash.classList.add('hidden'), 3000);
}

// Load and update student profile
document.addEventListener('DOMContentLoaded', () => {
  const profileForm = document.getElementById('profileForm');
  const submitBtn = profileForm ? profileForm.querySelector('button[type="submit"]') : null;
  const defaultBtnText = submitBtn ? submitBtn.textContent : 'Update Profile';
  const token = localStorage.getItem('token');
  let isUpdating = false;
  let lastSavedProfile = null;

  if (!token) {
    showFlashMessage('You must log in first', 'error');
    window.location.href = 'login.html';
    return;
  }

  function populateForm(profile) {
    if (!profileForm || !profile) return;
    const fields = ['first_name', 'last_name', 'email', 'Institution', 'filiere'];
    for (const field of fields) {
      if (profileForm[field]) {
        profileForm[field].value = profile[field] ?? '';
      }
    }
    lastSavedProfile = {
      first_name: (profile.first_name ?? '').trim(),
      last_name: (profile.last_name ?? '').trim(),
      Institution: (profile.Institution ?? '').trim(),
      filiere: (profile.filiere ?? '').trim(),
    };
  }

  async function fetchProfileData() {
    try {
      const response = await fetch(`${window.API_BASE_URL}/api/student/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user_type');
        window.location.href = 'login.html';
        return;
      }

      const data = await response.json();

      if (response.ok && data.success) {
        populateForm(data.profile);
      } else {
        showFlashMessage(data.message || 'Failed to load profile', 'error');
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
      showFlashMessage('Failed to load profile', 'error');
    }
  }

  if (profileForm) {
    profileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isUpdating) return;

      const formData = {
        first_name: profileForm.first_name.value.trim(),
        last_name: profileForm.last_name.value.trim(),
        Institution: profileForm.Institution.value.trim(),
        filiere: profileForm.filiere.value.trim(),
      };

      if (
        lastSavedProfile &&
        formData.first_name === lastSavedProfile.first_name &&
        formData.last_name === lastSavedProfile.last_name &&
        formData.Institution === lastSavedProfile.Institution &&
        formData.filiere === lastSavedProfile.filiere
      ) {
        showFlashMessage('No changes to save', 'error');
        return;
      }

      isUpdating = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Updating...';
      }

      let cooldownMs = 0;
      try {
        const response = await fetch(`${window.API_BASE_URL}/api/student/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(formData),
        });

        if (response.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user_type');
          window.location.href = 'login.html';
          return;
        }

        const data = await response.json();

        if (response.status === 429) {
          showFlashMessage(data.message || 'Too many requests. Please wait a minute.', 'error');
          cooldownMs = 5000;
          return;
        }

        if (response.ok && data.success) {
          lastSavedProfile = { ...formData };
          showFlashMessage(data.message || 'Profile updated successfully', 'success');
          cooldownMs = 3000;
        } else {
          showFlashMessage(data.message || 'Failed to update profile', 'error');
        }
      } catch (error) {
        console.error('Failed to update profile:', error);
        showFlashMessage('Failed to update profile', 'error');
      } finally {
        const release = () => {
          isUpdating = false;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = defaultBtnText;
          }
        };
        if (cooldownMs > 0) {
          setTimeout(release, cooldownMs);
        } else {
          release();
        }
      }
    });
  }

  fetchProfileData();
});
