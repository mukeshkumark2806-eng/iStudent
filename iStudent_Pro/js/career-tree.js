import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

let currentUser = null;
let selectedGoal = null;

const CAREER_PATH_DETAILS = {
  'AI/ML Engineer': {
    title: 'AI/ML Engineer',
    description: 'Design and deploy machine learning pipelines at scale.',
    salary: '₹12–28 LPA',
    growth: '+34%',
    demand: 92,
    difficulty: '★★★★☆',
    competition: 'High',
    automationRisk: 'Low',
    timeline: '12–18 months',
    level: 'Advanced',
    skills: ['Python', 'TensorFlow/PyTorch', 'Math & Stats', 'MLOps', 'Cloud APIs'],
    next: ['Senior ML Engineer', 'AI Architect', 'Research Scientist'],
    portfolio: ['ML Projects', 'Kaggle Competitions', 'Research Papers']
  },
  'Full Stack Developer': {
    title: 'Full Stack Developer',
    description: 'Own the full product stack from UI to backend services.',
    salary: '₹10–26 LPA',
    growth: '+26%',
    demand: 93,
    difficulty: '★★★★☆',
    competition: 'High',
    automationRisk: 'Low',
    timeline: '12–18 months',
    level: 'Intermediate',
    skills: ['React', 'Node.js', 'Databases', 'DevOps Basics', 'Cloud'],
    next: ['Tech Lead', 'CTO', 'Startup Founder'],
    portfolio: ['Full Apps', 'SaaS Products', 'Open Source']
  },
  'Data Scientist': {
    title: 'Data Scientist',
    description: 'Extract insights from data to guide smarter strategy.',
    salary: '₹10–22 LPA',
    growth: '+28%',
    demand: 85,
    difficulty: '★★★☆☆',
    competition: 'Very High',
    automationRisk: 'Medium',
    timeline: '8–14 months',
    level: 'Intermediate',
    skills: ['Python/R', 'SQL', 'Statistics', 'Visualization', 'Business Acumen'],
    next: ['Senior Data Scientist', 'ML Engineer', 'Analytics Manager'],
    portfolio: ['EDA Projects', 'Dashboards', 'Case Studies']
  },
  'Cyber Security': {
    title: 'Cyber Security',
    description: 'Hunt threats, secure systems, and protect digital assets.',
    salary: '₹8–22 LPA',
    growth: '+36%',
    demand: 85,
    difficulty: '★★★★☆',
    competition: 'Low',
    automationRisk: 'Very Low',
    timeline: '10–16 months',
    level: 'Advanced',
    skills: ['Ethical Hacking', 'Networking', 'Python', 'OWASP', 'Incident Response'],
    next: ['Senior Pentester', 'Red Team Lead', 'Security Architect'],
    portfolio: ['CTF Writeups', 'Bug Bounty', 'Lab Reports']
  }
};

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  currentUser = user;
  
  const { data: student } = await supabase.from('students').select('*').eq('user_id', user.uid).single();
  if (student) {
    document.getElementById('studentNameTop').textContent = student.name;
    document.getElementById('avatarInitial').textContent = student.name.charAt(0).toUpperCase();
    
    document.querySelectorAll('.career-node').forEach(node => {
      if (node.getAttribute('data-goal') === student.career_goal) {
        node.classList.add('active');
      }
    });
  }
});

const modal = document.getElementById('selectionModal');
const selectedTitle = document.getElementById('selectedGoalTitle');
const selectedDetails = document.getElementById('selectedGoalDetails');
const selectedStats = document.getElementById('selectedGoalStats');
const selectedSkills = document.getElementById('selectedGoalSkills');

function renderSelectedCareerDetails(goal) {
  const details = CAREER_PATH_DETAILS[goal];
  if (!details) return;

  selectedTitle.textContent = details.title;
  selectedDetails.innerHTML = `<strong style="color:#fff;">${details.description}</strong>`;

  selectedStats.innerHTML = `
    <div style="display: grid; gap: 8; padding: 16px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 18px;">
      <div style="font-size:12px; color:#888;">Skill Level</div>
      <div style="color:#fff; font-weight:700;">${details.level}</div>
    </div>
    <div style="display: grid; gap: 8; padding: 16px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 18px;">
      <div style="font-size:12px; color:#888;">Demand</div>
      <div style="color:#fff; font-weight:700;">${details.demand}%</div>
    </div>
    <div style="display: grid; gap: 8; padding: 16px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 18px;">
      <div style="font-size:12px; color:#888;">Timeline</div>
      <div style="color:#fff; font-weight:700;">${details.timeline}</div>
    </div>
  `;

  selectedSkills.innerHTML = `
    <div style="display: grid; gap: 10px; padding: 16px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 18px;">
      <div style="font-size:12px; color:#888;">Core Skills</div>
      <div style="display: flex; flex-wrap: wrap; gap: 8; color:#fff;">
        ${details.skills.map(skill => `<span style="background: rgba(255,255,255,0.08); padding: 6px 10px; border-radius: 999px; font-size:11px;">${skill}</span>`).join('')}
      </div>
    </div>
    <div style="display: grid; gap: 10px; padding: 16px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 18px;">
      <div style="font-size:12px; color:#888;">Next Roles</div>
      <div style="display: flex; flex-wrap: wrap; gap: 8; color:#fff;">
        ${details.next.map(path => `<span style="background: rgba(0, 148, 255, 0.12); padding: 6px 10px; border-radius: 999px; font-size:11px;">${path}</span>`).join('')}
      </div>
    </div>
    <div style="display: grid; gap: 10px; padding: 16px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 18px;">
      <div style="font-size:12px; color:#888;">Portfolio Focus</div>
      <div style="display: flex; flex-wrap: wrap; gap: 8; color:#fff;">
        ${details.portfolio.map(item => `<span style="background: rgba(255,255,255,0.08); padding: 6px 10px; border-radius: 999px; font-size:11px;">${item}</span>`).join('')}
      </div>
    </div>
  `;
}

document.querySelectorAll('.career-node').forEach(node => {
  node.addEventListener('click', () => {
    selectedGoal = node.getAttribute('data-goal');
    renderSelectedCareerDetails(selectedGoal);
    modal.style.display = 'flex';
  });
});

document.getElementById('cancelSelection').onclick = () => {
  modal.style.display = 'none';
};

document.getElementById('confirmSelection').onclick = async () => {
  if (!currentUser || !selectedGoal) return;
  
  const { error } = await supabase
    .from('students')
    .update({ career_goal: selectedGoal })
    .eq('user_id', currentUser.uid);
    
  if (!error) {
    await supabase.from('roadmaps').delete().eq('user_id', currentUser.uid);
    window.location.href = 'student-dashboard.html';
  } else {
    alert('Error updating goal: ' + error.message);
  }
};
