import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

let allStudents = [];

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = 'admin-login.html'; return; }
  await loadStudents();
});

async function loadStudents() {
  const { data: students, error } = await supabase
    .from('students')
    .select('*')
    .eq('role', 'student')
    .order('created_at', { ascending: false });

  if (error) return;
  allStudents = students;
  renderStudents(students);
}

function renderStudents(students) {
  const body = document.getElementById('studentsBody');
  body.innerHTML = '';
  
  students.forEach(s => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="font-weight: 500;">${s.name}<br><span style="font-size: 0.8rem; color: var(--text-muted);">${s.email}</span></td>
      <td style="font-size: 0.9rem;">${s.college_name || 'N/A'}<br><span style="color: var(--text-muted);">${s.course || ''}</span></td>
      <td style="font-size: 0.85rem;">${s.field_of_interest || 'N/A'}</td>
      <td><span class="badge">${s.career_goal || 'None'}</span></td>
      <td style="font-weight: 700; color: var(--cyan);">${s.placement_readiness || 0}%</td>
      <td style="display: flex; gap: 8px;">
        <button class="action-btn" onclick="window.openNoteModal('${s.user_id}', '${s.name}')">Note</button>
        <button class="action-btn delete" onclick="window.deleteStudent('${s.user_id}')">Delete</button>
      </td>
    `;
    body.appendChild(tr);
  });
}

// Search
document.getElementById('searchInput').addEventListener('input', (e) => {
  const q = e.target.value.toLowerCase();
  const filtered = allStudents.filter(s => 
    s.name.toLowerCase().includes(q) || 
    (s.college_name && s.college_name.toLowerCase().includes(q)) ||
    (s.career_goal && s.career_goal.toLowerCase().includes(q))
  );
  renderStudents(filtered);
});

// Actions
window.deleteStudent = async (id) => {
  if (!confirm('Delete this student?')) return;
  const { error } = await supabase.from('students').delete().eq('user_id', id);
  if (!error) loadStudents();
};

const modal = document.getElementById('noteModal');
let currentNoteUid = null;

window.openNoteModal = (id, name) => {
  currentNoteUid = id;
  document.getElementById('noteStudentName').textContent = `Note for ${name}`;
  modal.style.display = 'flex';
};

document.getElementById('closeModalBtn').onclick = () => modal.style.display = 'none';

document.getElementById('saveNoteBtn').onclick = async () => {
  const note = document.getElementById('adminNoteText').value;
  if (!note) return;
  
  const { error } = await supabase.from('admin_notes').insert({
    user_id: currentNoteUid,
    note: note,
    added_by_admin: auth.currentUser.uid
  });
  
  if (!error) {
    alert('Note saved!');
    modal.style.display = 'none';
  }
};

document.getElementById('logoutBtn').onclick = async () => {
  await signOut(auth);
  window.location.href = 'index.html';
};
