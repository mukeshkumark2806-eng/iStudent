import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, signInWithEmailAndPassword } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const adminAuthForm = document.getElementById('adminAuthForm');
const alertBox = document.getElementById('alertBox');
const submitBtn = document.getElementById('submitBtn');

function showAlert(message, type = 'error') {
  alertBox.textContent = message;
  alertBox.className = `alert ${type}`;
}

if (adminAuthForm) {
  adminAuthForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    submitBtn.disabled = true;
    submitBtn.textContent = 'Verifying...';

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      
      // Verify in supabase if admin role
      const { data, error } = await supabase
        .from('students')
        .select('role')
        .eq('user_id', userCredential.user.uid)
        .single();
        
      if (data && data.role === 'admin') {
        window.location.href = 'admin-dashboard.html';
      } else {
        showAlert('Access Denied. You do not have admin privileges.');
        await auth.signOut();
      }
    } catch (error) {
      showAlert(error.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Log In as Admin';
    }
  });
}
