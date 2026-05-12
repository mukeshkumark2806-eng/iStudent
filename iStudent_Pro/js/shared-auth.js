import { getAuth, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

/**
 * Sets up a unified logout listener
 * @param {string} buttonId - The ID of the logout button
 * @param {string} redirectUrl - Where to send the user after logout
 */
export function setupLogout(buttonId, redirectUrl = 'index.html') {
  const logoutBtn = document.getElementById(buttonId);
  if (logoutBtn) {
    // Remove any existing listeners by cloning the node (cleanest way in JS)
    const newBtn = logoutBtn.cloneNode(true);
    logoutBtn.parentNode.replaceChild(newBtn, logoutBtn);
    
    newBtn.addEventListener('click', async () => {
      try {
        console.log('Initiating global logout...');
        await signOut(auth);
        
        // Clear all session/local state
        localStorage.clear();
        sessionStorage.clear();
        
        // Final redirect
        window.location.href = redirectUrl;
      } catch (err) {
        console.error('Logout Error:', err);
        alert('Logout failed. Please try again.');
      }
    });
  }
}

/**
 * Protects a page from unauthorized access
 * @param {string} roleRequired - 'student' or 'admin'
 */
export function protectRoute(roleRequired = 'student') {
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = roleRequired === 'admin' ? 'admin-login.html' : 'login.html';
    } else {
      // Fetch profile for all protected pages
      loadUserProfile(user.uid);
      // Initialize sidebar active state
      initSidebarActive();
    }
  });
}

/**
 * Automatically detects the current route and highlights the correct sidebar link
 */
export function initSidebarActive() {
  const currentPath = window.location.pathname;
  const fileName = currentPath.substring(currentPath.lastIndexOf('/') + 1) || 'index.html';
  
  const sidebarLinks = document.querySelectorAll('.sidebar-link');
  sidebarLinks.forEach(link => {
    const linkHref = link.getAttribute('href');
    if (linkHref === fileName) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

/**
 * Fetches and displays user profile data globally
 * @param {string} uid - Firebase user ID
 */
export async function loadUserProfile(uid) {
  // Update UI helpers
  const updateUI = (name) => {
    const firstName = name.split(' ')[0];
    const nameTop = document.getElementById('studentNameTop');
    const nameFirst = document.getElementById('studentFirstName');
    const avatar = document.getElementById('avatarInitial');

    if (nameTop) nameTop.textContent = name;
    if (nameFirst) nameFirst.textContent = firstName;
    if (avatar) avatar.textContent = name.charAt(0).toUpperCase();
  };

  // 1. Check Cache First (Zero Flicker)
  const cachedName = localStorage.getItem('student_name');
  if (cachedName) {
    updateUI(cachedName);
  }

  try {
    // 2. Fetch Fresh Data
    const { data: student, error } = await supabase.from('students').select('name').eq('user_id', uid).single();
    if (error) throw error;

    if (student && student.name) {
      updateUI(student.name);
      localStorage.setItem('student_name', student.name);
    }
  } catch (err) {
    console.warn('Profile fetch error:', err);
    // 3. Fallback to Email if everything fails
    const user = auth.currentUser;
    if (user && user.email) {
      const emailName = user.email.split('@')[0];
      const nameTop = document.getElementById('studentNameTop');
      if (nameTop && (nameTop.textContent === 'Loading...' || !nameTop.textContent)) {
        nameTop.textContent = emailName;
      }
    }
  }
}

export { auth };
