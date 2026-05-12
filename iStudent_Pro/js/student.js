import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';
import { askAI, getStoredApiKey } from './ai-service.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
let currentUser = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  currentUser = user;
  
  // Initial load
  await refreshDashboard(user.uid);
  
  // Log login activity
  await supabase.from('activities').insert([
    { user_id: user.uid, pages_visited: 'dashboard_refresh', activity_date: new Date().toISOString() }
  ]);
});

async function refreshDashboard(uid) {
  try {
    // 1. Fetch Student Core Data
    const { data: student, error: sError } = await supabase.from('students').select('*').eq('user_id', uid).single();
    if (sError) throw sError;

    updateProfileUI(student);

    // 2. Fetch Roadmap Data
    const { data: roadmap } = await supabase.from('roadmaps').select('*').eq('user_id', uid).single();
    const roadmapProgress = roadmap ? (roadmap.progress_percent || 0) : 0;
    updateNextTaskUI(roadmap);
    setupRoadmapPreview(roadmap);

    // 3. Fetch Assessment Scores
    const { data: assessments } = await supabase.from('assessments').select('score').eq('user_id', uid);
    const avgAssessment = assessments && assessments.length > 0 
      ? assessments.reduce((acc, curr) => acc + curr.score, 0) / assessments.length 
      : 0;

    // 4. Fetch Activity Count (Last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const { count: activityCount } = await supabase
      .from('activities')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', uid)
      .gte('activity_date', sevenDaysAgo.toISOString());

    // 5. Calculate & Update Readiness
    // Formula: 50% Roadmap + 40% Assessments + 10% Activity Frequency
    const activityBonus = Math.min((activityCount || 0) * 5, 10); // Max 10% bonus for 2+ activities
    const totalReadiness = Math.round((roadmapProgress * 0.5) + (avgAssessment * 0.4) + activityBonus);
    
    updateReadinessUI(totalReadiness);

    // 6. Update Growth Score & Skill Level
    const totalPoints = (student.growth_score || 0);
    updateSkillUI(totalPoints);

    // 7. Load Dynamic Lists
    await loadRecentActivities(uid);
    await loadUpcomingDeadlines();

    // 8. Generate AI Insight
    await generateAIInsight(student, totalReadiness);

  } catch (err) {
    console.error('Dashboard Refresh Error:', err);
  }
}

async function generateAIInsight(student, readiness) {
  const insightCard = document.getElementById('aiInsightCard');
  const insightText = document.getElementById('aiInsightText');
  const apiKey = getStoredApiKey();

  if (!insightCard || !insightText || !apiKey) return;

  try {
    const prompt = `You are an expert AI Career Coach for students.
Student Name: ${student.name}
Career Goal: ${student.career_goal}
Placement Readiness: ${readiness}%

Provide ONE powerful, actionable sentence:
- If readiness < 40%: a specific study/skill tip to accelerate progress
- If readiness 40-75%: a project or portfolio tip to stand out
- If readiness > 75%: a networking or interview strategy tip

Be direct, specific, and motivating. No fluff.`;

    const insight = await askAI(prompt, { maxTokens: 120, timeoutMs: 15000 });

    insightCard.style.display = 'block';
    insightText.textContent = insight.trim();
  } catch (err) {
    console.error('[Dashboard] AI Insight Error:', err);
    // Silently hide the card if AI fails — don't break the dashboard
    if (insightCard) insightCard.style.display = 'none';
  }
}

function updateProfileUI(data) {
  const firstName = (data.name || 'Student').split(' ')[0];
  if(document.getElementById('studentFirstName')) document.getElementById('studentFirstName').textContent = firstName;
  if(document.getElementById('studentNameTop')) document.getElementById('studentNameTop').textContent = data.name || 'Student';
  if(document.getElementById('avatarInitial')) document.getElementById('avatarInitial').textContent = (data.name || 'S').charAt(0).toUpperCase();
  
  if(document.getElementById('careerGoalTitle')) document.getElementById('careerGoalTitle').textContent = data.career_goal || 'Undecided';
  
  // Set Career Description based on goal
  const descEl = document.getElementById('careerGoalDesc');
  const emojiEl = document.getElementById('goalEmoji');
  if (descEl && emojiEl) {
    const goals = {
      'Full Stack Developer': { emoji: '💻', desc: 'Designing and developing end-to-end digital solutions with modern frameworks.' },
      'Data Scientist': { emoji: '📊', desc: 'Unlocking insights from complex datasets using advanced statistical models.' },
      'AI/ML Engineer': { emoji: '🤖', desc: 'Building intelligent systems and neural networks for the future.' },
      'UI/UX Designer': { emoji: '🎨', desc: 'Crafting beautiful, intuitive, and user-centric digital experiences.' }
    };
    const config = goals[data.career_goal] || { emoji: '🚀', desc: 'Charting your unique path in the technology landscape.' };
    emojiEl.textContent = config.emoji;
    descEl.textContent = config.desc;
  }
}

function updateReadinessUI(val) {
  const readinessEl = document.getElementById('placementReadiness');
  const fillEl = document.getElementById('readinessFill');
  const statusEl = document.getElementById('readinessStatus');

  if (readinessEl) readinessEl.textContent = `${val}%`;
  if (fillEl) fillEl.style.width = `${val}%`;
  
  if (statusEl) {
    if (val > 80) { statusEl.textContent = 'Elite'; statusEl.style.color = '#00ff88'; }
    else if (val > 50) { statusEl.textContent = 'High'; statusEl.style.color = 'var(--cyan)'; }
    else if (val > 20) { statusEl.textContent = 'Growing'; statusEl.style.color = '#ffcc00'; }
    else { statusEl.textContent = 'Starting'; statusEl.style.color = 'var(--text-muted)'; }
  }
}

function updateSkillUI(points) {
  const skillEl = document.getElementById('skillLevel');
  const scoreEl = document.getElementById('progressScore');
  
  if (scoreEl) scoreEl.textContent = points;
  
  if (skillEl) {
    if (points > 800) skillEl.textContent = 'Advanced';
    else if (points > 300) skillEl.textContent = 'Intermediate';
    else skillEl.textContent = 'Beginner';
  }
}

function updateNextTaskUI(roadmap) {
  const taskEl = document.getElementById('nextTaskName');
  if (!taskEl) return;

  if (!roadmap || !roadmap.roadmap_data) {
    taskEl.textContent = 'Initialize your roadmap to see tasks.';
    return;
  }

  // Find first uncompleted task
  let nextTask = null;
  for (const stage of roadmap.roadmap_data) {
    const uncompleted = stage.tasks.find(t => !t.completed);
    if (uncompleted) {
      nextTask = uncompleted.name;
      break;
    }
  }

  taskEl.textContent = nextTask || 'Roadmap Completed! 🎉';
}

function setupRoadmapPreview(roadmap) {
  const previewBtn = document.getElementById('roadmapPreviewBtn');
  const modal = document.getElementById('roadmapPreviewModal');
  const closeBtn = document.getElementById('roadmapPreviewClose');
  const closeFooterBtn = document.getElementById('roadmapPreviewCloseBtn');
  const content = document.getElementById('roadmapPreviewContent');
  const openFullBtn = document.getElementById('roadmapOpenFullBtn');

  if (!previewBtn || !modal || !closeBtn || !closeFooterBtn || !content || !openFullBtn) return;

  const renderPreview = () => {
    if (!roadmap || !roadmap.roadmap_data || roadmap.roadmap_data.length === 0) {
      content.innerHTML = `
        <div class="roadmap-preview-stage">
          <h4>Roadmap not available yet</h4>
          <p style="color: #b8c7dc; margin: 0;">Your personalized roadmap will appear here once it is generated.</p>
        </div>
      `;
      return;
    }

    const previewItems = roadmap.roadmap_data.slice(0, 3).map(stage => {
      const tasks = (stage.tasks || []).slice(0, 3).map(task => {
        const name = typeof task === 'string' ? task : task.name || 'Task';
        return `<li>${name}</li>`;
      }).join('');

      return `
        <div class="roadmap-preview-stage">
          <h4>${stage.title}</h4>
          <ul>${tasks}</ul>
        </div>
      `;
    }).join('');

    content.innerHTML = previewItems;
  };

  const openModal = () => {
    renderPreview();
    modal.classList.add('visible');
    modal.setAttribute('aria-hidden', 'false');
  };

  const closeModal = () => {
    modal.classList.remove('visible');
    modal.setAttribute('aria-hidden', 'true');
  };

  previewBtn.onclick = (event) => {
    event.preventDefault();
    openModal();
  };

  closeBtn.onclick = closeModal;
  closeFooterBtn.onclick = closeModal;
  openFullBtn.onclick = () => {
    window.location.href = 'roadmap.html';
  };

  modal.onclick = (event) => {
    if (event.target === modal) closeModal();
  };
}

async function loadRecentActivities(uid) {
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('user_id', uid)
    .order('activity_date', { ascending: false })
    .limit(5);

  const container = document.getElementById('activityList');
  if (!container) return;
  container.innerHTML = '';

  if (error || !data || data.length === 0) {
    container.innerHTML = '<div class="activity-item" style="color: var(--text-muted);">No activity recorded yet. Time to build!</div>';
    return;
  }

  data.forEach(act => {
    const item = document.createElement('div');
    item.className = 'activity-item';
    const date = new Date(act.activity_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    
    // Clean up activity name
    const action = act.pages_visited.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    
    item.innerHTML = `
      <div class="activity-dot"></div>
      <span>Action: <b>${action}</b></span>
      <span style="margin-left: auto; color: var(--text-muted); font-size: 0.75rem;">${date}</span>
    `;
    container.appendChild(item);
  });
}

async function loadUpcomingDeadlines() {
  const { data, error } = await supabase
    .from('opportunities')
    .select('*')
    .order('expiry_date', { ascending: true })
    .limit(3);

  const container = document.getElementById('deadlineList');
  if (!container) return;
  container.innerHTML = '';

  if (error || !data || data.length === 0) {
    container.innerHTML = '<div class="activity-item">No upcoming opportunities. Check back soon!</div>';
    return;
  }

  data.forEach(opp => {
    const div = document.createElement('div');
    div.className = 'deadline-card';
    div.innerHTML = `
      <div style="font-size: 0.7rem; color: var(--accent); font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">${opp.type}</div>
      <div style="font-weight: 700; margin: 4px 0; font-size: 1rem;">${opp.title}</div>
      <div style="font-size: 0.85rem; color: var(--text-secondary);">${opp.company} • Exp: ${opp.expiry_date}</div>
    `;
    container.appendChild(div);
  });
}

function openSettingsModal() {
  const modal = document.getElementById('settingsModal');
  if (!modal || !currentUser) return;
  loadSettingsForm(currentUser.uid);
  modal.classList.add('active');
  modal.setAttribute('aria-hidden', 'false');
}

function closeSettingsModal() {
  const modal = document.getElementById('settingsModal');
  const status = document.getElementById('settingsStatus');
  if (!modal) return;
  modal.classList.remove('active');
  modal.setAttribute('aria-hidden', 'true');
  if (status) status.textContent = '';
}

async function loadSettingsForm(uid) {
  const status = document.getElementById('settingsStatus');
  if (status) status.textContent = '';

  try {
    const { data: student, error } = await supabase.from('students').select('*').eq('user_id', uid).single();
    if (error) throw error;

    document.getElementById('settingsCareer').value = student.career_goal || '';
    document.getElementById('settingsField').value = student.field_of_interest || '';
    document.getElementById('settingsDegree').value = student.course || '';
    document.getElementById('settingsDepartment').value = student.department || '';
    document.getElementById('settingsYear').value = student.current_year || '';
  } catch (err) {
    console.warn('Unable to load settings from server:', err);
  }

  document.getElementById('settingsTrack').value = localStorage.getItem('preferredTrack') || 'Skill Building';
  document.getElementById('notifyProgress').checked = localStorage.getItem('notifyProgress') === 'true';
  document.getElementById('notifyRoadmap').checked = localStorage.getItem('notifyRoadmap') === 'true';
  document.getElementById('settingsTheme').value = localStorage.getItem('themePreference') || 'dark';
}

async function saveSettings(event) {
  event.preventDefault();
  if (!currentUser) return;

  const status = document.getElementById('settingsStatus');
  if (status) status.textContent = 'Saving settings...';

  const updates = {
    career_goal: document.getElementById('settingsCareer').value,
    field_of_interest: document.getElementById('settingsField').value,
    course: document.getElementById('settingsDegree').value,
    department: document.getElementById('settingsDepartment').value,
    current_year: document.getElementById('settingsYear').value,
    updated_at: new Date().toISOString()
  };

  try {
    const { error } = await supabase.from('students').update(updates).eq('user_id', currentUser.uid);
    if (error) throw error;

    localStorage.setItem('preferredTrack', document.getElementById('settingsTrack').value);
    localStorage.setItem('notifyProgress', document.getElementById('notifyProgress').checked);
    localStorage.setItem('notifyRoadmap', document.getElementById('notifyRoadmap').checked);
    localStorage.setItem('themePreference', document.getElementById('settingsTheme').value);

    if (status) status.textContent = 'Settings saved successfully.';
    await refreshDashboard(currentUser.uid);

    setTimeout(() => {
      closeSettingsModal();
    }, 700);
  } catch (err) {
    console.error('Settings save error:', err);
    if (status) status.textContent = 'Unable to save settings. Please try again.';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsClose = document.getElementById('settingsClose');
  const cancelSettings = document.getElementById('cancelSettings');
  const settingsForm = document.getElementById('settingsForm');
  const settingsModal = document.getElementById('settingsModal');

  if (settingsBtn) settingsBtn.addEventListener('click', openSettingsModal);
  if (settingsClose) settingsClose.addEventListener('click', closeSettingsModal);
  if (cancelSettings) cancelSettings.addEventListener('click', closeSettingsModal);
  if (settingsForm) settingsForm.addEventListener('submit', saveSettings);

  if (settingsModal) {
    settingsModal.addEventListener('click', (event) => {
      if (event.target === settingsModal) closeSettingsModal();
    });
  }

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeSettingsModal();
  });
});
