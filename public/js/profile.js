// flashed messages
function showFlashMessage(message, type = 'success') {
  const flash = document.getElementById('flash-message');
  if (!flash) return;
  flash.textContent = message;
  flash.className = `flash ${type}`;
  flash.classList.remove('hidden');
  setTimeout(() => flash.classList.add('hidden'), 3000);
}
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

// Highlight the active link in the sidebar
const currentPage = window.location.pathname.split("/").pop();
document.querySelectorAll('.sidebar-menu a').forEach(link => {
  if (link.getAttribute('href') === currentPage) {
    link.classList.add('active');
  }
});

// Teacher profile load & rate-limited update
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById('profileForm');
  const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
  const defaultBtnText = submitBtn ? submitBtn.textContent : 'Update Profile';
  const token = localStorage.getItem('token');
  let isUpdating = false;
  let lastSavedProfile = null;

  if (!token) {
    showFlashMessage("You must log in first", "error");
    window.location.href = "login.html";
    return;
  }

  // Fetch profile data
  fetch(`${window.API_BASE_URL}/api/teacher/profile`, {
    headers: { Authorization: `Bearer ${token}` }
  })
    .then(async (res) => {
      if (res.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user_type');
        window.location.href = "login.html";
        return null;
      }
      return res.json();
    })
    .then(data => {
      if (!data) return;
      if (data.success && form) {
        for (let key in data.profile) {
          if (form[key]) form[key].value = data.profile[key] ?? '';
        }
        lastSavedProfile = {
          first_name: (data.profile.first_name ?? '').trim(),
          last_name: (data.profile.last_name ?? '').trim(),
          Institution: (data.profile.Institution ?? '').trim(),
          filiere: (data.profile.filiere ?? '').trim(),
        };
      } else {
        showFlashMessage(data.message || "Failed to load profile", "error");
      }
    })
    .catch(() => {
      showFlashMessage("Failed to load profile", "error");
    });

  // Submit profile update
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isUpdating) return;

      const formData = {
        first_name: form.first_name.value.trim(),
        last_name: form.last_name.value.trim(),
        Institution: form.Institution.value.trim(),
        filiere: form.filiere.value.trim(),
      };

      if (
        lastSavedProfile &&
        formData.first_name === lastSavedProfile.first_name &&
        formData.last_name === lastSavedProfile.last_name &&
        formData.Institution === lastSavedProfile.Institution &&
        formData.filiere === lastSavedProfile.filiere
      ) {
        showFlashMessage("No changes to save", "error");
        return;
      }

      isUpdating = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Updating...';
      }

      let cooldownMs = 0;
      try {
        const res = await fetch(`${window.API_BASE_URL}/api/teacher/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(formData)
        });

        if (res.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user_type');
          window.location.href = "login.html";
          return;
        }

        const data = await res.json();

        if (res.status === 429) {
          showFlashMessage(data.message || "Too many requests. Please wait a minute.", "error");
          cooldownMs = 5000;
          return;
        }

        if (res.ok && data.success) {
          lastSavedProfile = { ...formData };
          showFlashMessage(data.message || "Profile updated successfully", "success");
          cooldownMs = 3000;
        } else {
          showFlashMessage(data.message || "Failed to update profile", "error");
        }
      } catch {
        showFlashMessage("Failed to update profile", "error");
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
});
