import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const DUMMY_OPPS = [
  { title: 'Frontend Developer Intern', company: 'Google', type: 'Internship', deadline: 'May 20, 2026' },
  { title: 'AI Research Assistant', company: 'Microsoft', type: 'Internship', deadline: 'June 1, 2026' },
  { title: 'Solutions Challenge', company: 'Google Developers', type: 'Hackathon', deadline: 'April 30, 2026' },
  { title: 'AWS Cloud Practitioner', company: 'Amazon', type: 'Certification', deadline: 'N/A' },
  { title: 'Cybersecurity Workshop', company: 'IBM Security', type: 'Events', deadline: 'May 5, 2026' },
  { title: 'SDE Intern 2026', company: 'Amazon', type: 'Internship', deadline: 'May 15, 2026' }
];

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  
  const { data: student } = await supabase.from('students').select('name').eq('user_id', user.uid).single();
  if (student) {
    document.getElementById('studentNameTop').textContent = student.name;
    document.getElementById('avatarInitial').textContent = student.name.charAt(0).toUpperCase();
  }

  renderOpps('All');
});

// --- Filter Listeners ---
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderOpps(btn.textContent.trim());
  };
});

async function renderOpps(filter) {
  const grid = document.getElementById('opportunityGrid');
  if (!grid) return;
  grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 100px;"><div class="loader" style="margin: 0 auto 20px;"></div><p>Scanning global market nodes...</p></div>';
  
  try {
    const { data: realOpps, error } = await supabase.from('opportunities').select('*');
    if (error) throw error;

    const displayData = (realOpps && realOpps.length > 0) ? realOpps : DUMMY_OPPS;
    const filtered = filter === 'All' ? displayData : displayData.filter(o => o.type === filter);
    
    grid.innerHTML = '';
    if (filtered.length === 0) {
      grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-muted);">No matching nodes found in this sector.</div>';
      return;
    }

    filtered.forEach(opp => {
      const card = document.createElement('div');
      card.className = 'glass-panel opp-card fade-in';
      card.innerHTML = `
        <div class="opp-type">${opp.type}</div>
        <div class="opp-company-logo" style="background: var(--gradient-blue); color: #000;">${(opp.company || 'C').charAt(0)}</div>
        <div class="opp-title" style="font-weight: 800; font-size: 18px; margin-bottom: 8px;">${opp.title}</div>
        <div class="opp-meta" style="margin-bottom: 24px;">
          <div class="opp-meta-item" style="color: var(--text-secondary); font-size: 13px; margin-bottom: 4px;">🏢 ${opp.company}</div>
          <div class="opp-meta-item" style="color: var(--text-muted); font-size: 11px;">📅 Deadline: ${opp.deadline || 'N/A'}</div>
        </div>
        <button class="btn-primary apply-btn" style="margin-top: auto; width: 100%;">INJECT APPLICATION</button>
      `;
      
      const applyBtn = card.querySelector('.apply-btn');
      applyBtn.onclick = () => {
        applyBtn.textContent = '✓ APPLIED';
        applyBtn.classList.replace('btn-primary', 'btn-secondary');
        applyBtn.disabled = true;
      };

      grid.appendChild(card);
    });
  } catch (err) {
    console.error('Hub Error:', err);
    grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #ff5757;">Failed to connect to market nodes. Check network.</div>';
  }
}

const typeFilter = document.getElementById('typeFilter');
if (typeFilter) {
  typeFilter.onchange = (e) => {
    renderOpps(e.target.value || 'All');
  };
}

const searchInput = document.getElementById('searchInput');
if (searchInput) {
  searchInput.oninput = (e) => {
    const term = e.target.value.toLowerCase();
    const grid = document.getElementById('opportunityGrid');
    const cards = grid.querySelectorAll('.opp-card');
    cards.forEach(card => {
      const text = card.textContent.toLowerCase();
      card.style.display = text.includes(term) ? 'flex' : 'none';
    });
  };
}
