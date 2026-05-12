import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const alertBox = document.getElementById('alertBox');
const form = document.getElementById('onboardingForm');
const submitBtn = document.getElementById('submitBtn');

function showAlert(message, type = 'error') {
  alertBox.textContent = message;
  alertBox.className = `alert ${type}`;
}

let currentUser = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  currentUser = user;
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  if (!currentUser) {
    showAlert('User not authenticated.');
    return;
  }
  
  // Gather selected interests
  const selectedInterests = Array.from(document.querySelectorAll('.interest-btn.selected'))
    .map(btn => btn.getAttribute('data-interest'))
    .join(', ');

  const updates = {
    college_name: document.getElementById('college_name').value,
    mobile_number: document.getElementById('mobile_number').value,
    course: document.getElementById('course').value,
    department: document.getElementById('department').value,
    current_year: document.getElementById('current_year').value,
    city: document.getElementById('city').value,
    favorite_activities: selectedInterests,
    career_goal: document.getElementById('career_goal').value,
    field_of_interest: document.getElementById('field_of_interest').value,
    updated_at: new Date().toISOString()
  };
  
  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';
  
  try {
    const { error } = await supabase
      .from('students')
      .update(updates)
      .eq('user_id', currentUser.uid);
      
    if (error) throw error;
    
    // Create initial progress record
    await supabase.from('progress').insert([
      { user_id: currentUser.uid, roadmap_stage: 'Discovery' }
    ]);
    
    showAlert('Profile completed successfully!', 'success');
    setTimeout(() => {
      window.location.href = 'student-dashboard.html';
    }, 1500);
  } catch (error) {
    showAlert(error.message);
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save & Go to Dashboard';
  }
});
