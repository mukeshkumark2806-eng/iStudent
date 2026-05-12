import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const authForm = document.getElementById('authForm');
const alertBox = document.getElementById('alertBox');
const submitBtn = document.getElementById('submitBtn');

function showAlert(message, type = 'error') {
  alertBox.textContent = message;
  alertBox.className = `alert ${type}`;
}

function getFirebaseErrorMessage(code) {
  switch (code) {
    case 'auth/invalid-email':        return 'Invalid email address.';
    case 'auth/user-not-found':       return 'No account found with this email.';
    case 'auth/wrong-password':       return 'Incorrect password. Please try again.';
    case 'auth/email-already-in-use': return 'This email is already registered. Please log in.';
    case 'auth/weak-password':        return 'Password should be at least 6 characters.';
    case 'auth/invalid-credential':   return 'Invalid email or password. Please check and try again.';
    case 'auth/too-many-requests':    return 'Too many attempts. Please wait a moment and try again.';
    default:                          return null;
  }
}

if (authForm) {
  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email    = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const isLogin  = window.isLoginMode !== false; // true by default

    submitBtn.disabled = true;
    submitBtn.textContent = 'Please wait...';
    showAlert('', ''); // clear previous alert

    try {
      if (isLogin) {
        // ── STUDENT LOGIN ──────────────────────────────────────────
        const { user } = await signInWithEmailAndPassword(auth, email, password);

        const { data, error: dbError } = await supabase
          .from('students')
          .select('role')
          .eq('user_id', user.uid)
          .single();

        if (dbError) {
          console.warn('Supabase lookup error (login):', dbError.message);
        }

        if (data && data.role === 'admin') {
          showAlert('Please use the Admin Login page for admin access.');
          await auth.signOut();
        } else {
          // Log activity
          await supabase.from('activities').insert([
            { user_id: user.uid, pages_visited: 'login', activity_date: new Date().toISOString() }
          ]);
          window.location.href = 'student-dashboard.html';
        }

      } else {
        // ── STUDENT SIGNUP ─────────────────────────────────────────
        const fullName = document.getElementById('fullName').value.trim();
        if (!fullName) { showAlert('Please enter your full name.'); return; }

        const { user } = await createUserWithEmailAndPassword(auth, email, password);

        // user.uid is a plain string like "XQlT3abc..." — store it as TEXT
        const { error: dbError } = await supabase
          .from('students')
          .insert({
            user_id:    user.uid,   // TEXT column — NOT a UUID
            name:       fullName,
            email:      email,
            role:       'student',
            created_at: new Date().toISOString()
          });

        if (dbError) {
          console.error('Supabase insert error (signup):', dbError);
          // Delete the Firebase user so the account is not orphaned
          await user.delete();
          throw new Error('Failed to save profile: ' + dbError.message);
        }

        showAlert('Account created! Redirecting to setup...', 'success');
        setTimeout(() => { window.location.href = 'onboarding.html'; }, 1500);
      }

    } catch (err) {
      console.error('Auth error:', err);
      const msg = getFirebaseErrorMessage(err.code) || err.message;
      showAlert(msg);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = isLogin ? 'Log In' : 'Sign Up';
    }
  });
}
