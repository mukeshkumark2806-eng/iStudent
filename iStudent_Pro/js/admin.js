import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Check auth state
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'admin-login.html';
    return;
  }
  
  // Verify admin role
  const { data } = await supabase
    .from('students')
    .select('role')
    .eq('user_id', user.uid)
    .single();
    
  if (!data || data.role !== 'admin') {
    await signOut(auth);
    window.location.href = 'login.html';
    return;
  }
  
  await loadDashboardData();
});

const logoutBtn = document.getElementById('logoutBtn');
const studentsBody = document.getElementById('studentsBody');

let allStudents = [];

async function loadDashboardData() {
  // Get all students
  const { data: students, error } = await supabase
    .from('students')
    .select('*')
    .eq('role', 'student')
    .order('created_at', { ascending: false });
    
  if (error) {
    console.error('Error fetching students:', error);
    return;
  }
  
  allStudents = students;
  
  // Populate Stats
  if(document.getElementById('totalStudents')) document.getElementById('totalStudents').textContent = students.length;
  if(document.getElementById('activeUsers')) document.getElementById('activeUsers').textContent = students.filter(s => s.career_goal).length;
  
  // Calculate Avg Score
  const scores = students.filter(s => s.placement_readiness).map(s => s.placement_readiness);
  const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  if(document.getElementById('avgScore')) document.getElementById('avgScore').textContent = `${avg}%`;
  
  // Find Top Goal
  const goals = students.map(s => s.career_goal).filter(g => g);
  const goalCounts = goals.reduce((acc, g) => { acc[g] = (acc[g] || 0) + 1; return acc; }, {});
  const topGoal = Object.keys(goalCounts).sort((a, b) => goalCounts[b] - goalCounts[a])[0] || 'None';
  if(document.getElementById('topGoal')) document.getElementById('topGoal').textContent = topGoal;

  // Render Recent Signups (Top 5)
  renderRecentSignups(students.slice(0, 5));
}

function renderRecentSignups(students) {
  const container = document.getElementById('recentSignups');
  if(!container) return;
  
  container.innerHTML = '';
  
  if (students.length === 0) {
    container.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 40px;">No recent nodes detected in the network.</p>';
    return;
  }
  
  students.forEach(student => {
    const item = document.createElement('div');
    item.className = 'recent-signup-item fade-in';
    
    const initial = (student.name || 'S').charAt(0).toUpperCase();
    const college = student.college_name || 'Global Tech Institute';
    const goal = student.career_goal || 'Not Set';
    
    item.innerHTML = `
      <div class="signup-avatar">${initial}</div>
      <div style="flex: 1;">
        <div style="font-weight: 700; color: #fff; font-size: 15px;">${student.name || 'Anonymous Node'}</div>
        <div style="font-size: 12px; color: var(--text-muted);">${college}</div>
      </div>
      <div style="text-align: right;">
        <div style="font-size: 11px; font-weight: 800; color: var(--accent); text-transform: uppercase; letter-spacing: 1px;">${goal}</div>
        <div style="font-size: 10px; color: var(--text-muted); margin-top: 4px;">Sync Complete</div>
      </div>
    `;
    container.appendChild(item);
  });
  
  const footer = document.createElement('div');
  footer.style.padding = '24px 16px 0';
  footer.style.textAlign = 'center';
  footer.innerHTML = `
    <a href="admin-students.html" class="btn-secondary" style="font-size: 13px; width: 100%; border-color: rgba(255,255,255,0.05);">
      Access Full Directory →
    </a>
  `;
  container.appendChild(footer);
}

// Admin Actions
window.deleteStudent = async (id) => {
  if (!confirm('Are you sure you want to delete this student record?')) return;
  
  const { error } = await supabase
    .from('students')
    .delete()
    .eq('user_id', id);
    
  if (error) {
    alert('Failed to delete: ' + error.message);
  } else {
    loadDashboardData();
  }
};

let currentNoteStudentId = null;
const modal = document.getElementById('noteModal');
const noteInput = document.getElementById('adminNoteText');

window.openNoteModal = async (id, name) => {
  currentNoteStudentId = id;
  document.getElementById('noteStudentName').textContent = `Adding note for ${name}`;
  
  // Load existing note if any
  const { data } = await supabase
    .from('admin_notes')
    .select('note')
    .eq('user_id', id)
    .order('date', { ascending: false })
    .limit(1);
    
  noteInput.value = data && data.length > 0 ? data[0].note : '';
  modal.style.display = 'flex';
};

window.closeModal = () => {
  modal.style.display = 'none';
  currentNoteStudentId = null;
  noteInput.value = '';
};

document.getElementById('saveNoteBtn').addEventListener('click', async () => {
  if (!currentNoteStudentId) return;
  
  const user = auth.currentUser;
  const { error } = await supabase
    .from('admin_notes')
    .insert([{
      user_id: currentNoteStudentId,
      note: noteInput.value,
      added_by_admin: user.uid,
      date: new Date().toISOString()
    }]);
    
  if (error) {
    alert('Failed to save note: ' + error.message);
  } else {
    alert('Note saved successfully!');
    closeModal();
  }
});

// Logout
logoutBtn.addEventListener('click', async () => {
  await signOut(auth);
  window.location.href = 'index.html';
});
