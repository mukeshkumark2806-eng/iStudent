import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';
import { askAI, getStoredApiKey } from './ai-service.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const ROADMAP_TEMPLATES = {
  'Full Stack Developer': [
    {
      title: 'Stage 1: Frontend Fundamentals',
      tasks: ['Learn HTML5 & Semantic Tags', 'Master CSS3 (Flexbox/Grid)', 'JavaScript ES6+ Basics']
    },
    {
      title: 'Stage 2: Modern Frontend Frameworks',
      tasks: ['React.js Basics', 'State Management (Redux/Context)', 'API Integration with Axios']
    },
    {
      title: 'Stage 3: Backend & Databases',
      tasks: ['Node.js & Express', 'MongoDB or PostgreSQL', 'Authentication & JWT']
    }
  ],
  'Data Scientist': [
    {
      title: 'Stage 1: Mathematics & Statistics',
      tasks: ['Linear Algebra', 'Probability & Statistics', 'Calculus for ML']
    },
    {
      title: 'Stage 2: Python for Data Science',
      tasks: ['NumPy & Pandas', 'Matplotlib & Seaborn', 'Jupyter Notebooks']
    },
    {
      title: 'Stage 3: Machine Learning',
      tasks: ['Supervised Learning', 'Unsupervised Learning', 'Model Evaluation']
    }
  ],
  'AI/ML Engineer': [
    {
      title: 'Stage 1: Core AI Concepts',
      tasks: ['Introduction to AI', 'Search Algorithms', 'Optimization']
    },
    {
      title: 'Stage 2: Deep Learning',
      tasks: ['Neural Networks', 'TensorFlow/PyTorch', 'Computer Vision Basics']
    },
    {
      title: 'Stage 3: Advanced AI',
      tasks: ['NLP Basics', 'Reinforcement Learning', 'AI Model Deployment']
    }
  ]
};

let currentUser = null;
let currentRoadmap = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  currentUser = user;
  await loadUserAndRoadmap(user.uid);
});

async function loadUserAndRoadmap(uid) {
  // Load Student Data for Header
  const { data: student, error: studentError } = await supabase
    .from('students')
    .select('*')
    .eq('user_id', uid)
    .single();

  if (studentError) return;

  document.getElementById('studentNameTop').textContent = student.name || 'Student';
  document.getElementById('avatarInitial').textContent = (student.name || '?').charAt(0).toUpperCase();

  // Load Roadmap
  const { data: roadmap, error: roadmapError } = await supabase
    .from('roadmaps')
    .select('*')
    .eq('user_id', uid)
    .single();

  if (roadmapError && roadmapError.code !== 'PGRST116') {
    console.error('Error loading roadmap:', roadmapError);
    const container = document.getElementById('roadmapContainer');
    if (container) {
      container.innerHTML = `
        <div style="text-align: center; padding: 40px; background: rgba(255,255,255,0.05); border-radius: 24px; border: 1px solid var(--surface-border);">
          <h3 style="color: #ff5757; margin-bottom: 12px;">Database Not Ready</h3>
          <p style="color: var(--text-secondary); margin-bottom: 24px;">The Roadmap system requires additional setup. Please contact your administrator.</p>
          <button onclick="location.reload()" class="btn-secondary">Retry</button>
        </div>
      `;
    }
    return;
  }

  if (!roadmap) {
    // Initialize default roadmap
    const goal = student.career_goal || 'Full Stack Developer';
    const template = ROADMAP_TEMPLATES[goal] || ROADMAP_TEMPLATES['Full Stack Developer'];
    
    // Transform template into instance data
    const roadmapData = template.map(stage => ({
      title: stage.title,
      tasks: stage.tasks.map(t => ({ name: t, completed: false }))
    }));

    const { data: newRoadmap, error: createError } = await supabase
      .from('roadmaps')
      .insert({
        user_id: uid,
        career_goal: goal,
        roadmap_data: roadmapData,
        progress_percent: 0
      })
      .select()
      .single();

    if (createError) {
      console.error('Error creating roadmap:', createError);
      return;
    }
    currentRoadmap = newRoadmap;
  } else {
    currentRoadmap = roadmap;
  }

  // Show AI section
  const aiSection = document.getElementById('aiSection');
  if (aiSection) {
    aiSection.style.display = 'block';
    setupAIGenerator(uid, student.career_goal);
  }

  renderRoadmap();
  setupRoadmapPreview();
}

function setupRoadmapPreview() {
  const previewPanel = document.getElementById('roadmapPreviewPanel');
  const previewItems = document.getElementById('roadmapPreviewItems');
  const enterBtn = document.getElementById('roadmapEnterBtn');
  const keepPreviewBtn = document.getElementById('roadmapKeepPreviewBtn');
  const roadmapContainer = document.getElementById('roadmapContainer');
  const aiSection = document.getElementById('aiSection');
  const previewStageCount = document.getElementById('previewStageCount');

  if (!previewPanel || !previewItems || !enterBtn || !keepPreviewBtn || !roadmapContainer) return;

  roadmapContainer.style.display = 'none';
  if (aiSection) aiSection.style.display = 'none';

  const renderPreview = () => {
    if (!currentRoadmap || !currentRoadmap.roadmap_data || currentRoadmap.roadmap_data.length === 0) {
      previewItems.innerHTML = `
        <div class="roadmap-preview-item">
          <h4>No roadmap data yet</h4>
          <p style="margin: 0; color: var(--text-secondary);">Your strategic path will appear here after the first setup.</p>
        </div>
      `;
      return;
    }

    previewStageCount.textContent = `${currentRoadmap.roadmap_data.length} units`;

    previewItems.innerHTML = currentRoadmap.roadmap_data.slice(0, 2).map(stage => {
      const taskList = (stage.tasks || []).slice(0, 3).map(task => {
        const taskName = typeof task === 'string' ? task : task.name || 'Task';
        return `<li>${taskName}</li>`;
      }).join('');

      return `
        <div class="roadmap-preview-item">
          <h4>${stage.title}</h4>
          <ul>${taskList}</ul>
        </div>
      `;
    }).join('');
  };

  renderPreview();

  enterBtn.onclick = () => {
    previewPanel.style.display = 'none';
    roadmapContainer.style.display = 'block';
    if (aiSection) aiSection.style.display = 'block';
  };
  keepPreviewBtn.onclick = () => {
    previewPanel.scrollIntoView({ behavior: 'smooth' });
  };
}

function setupAIGenerator(uid, goal) {
  const btn = document.getElementById('generateAIRoadmap');
  if (!btn) return;

  btn.onclick = async () => {
    const apiKey = getStoredApiKey();
    if (!apiKey) {
      alert('Please configure your AI provider and API key in the AI Learning Coach settings first.');
      return;
    }

    btn.disabled = true;
    btn.textContent = '✨ Architecting Path...';

    try {
      const prompt = `Generate a 3-stage career roadmap for a student aiming to become a ${goal}.
Return ONLY valid JSON — no markdown fences, no explanation.
Format: [{"title": "Stage Name", "tasks": ["Task 1", "Task 2", "Task 3"]}]`;

      const aiText = await askAI(prompt, { maxTokens: 800, timeoutMs: 25000 });

      // Strip markdown fences if model added them anyway
      let cleanedText = aiText.trim();
      const fenceMatch = cleanedText.match(/```(?:json)?([\s\S]*?)```/);
      if (fenceMatch) cleanedText = fenceMatch[1].trim();

      const newPath = JSON.parse(cleanedText);
      const roadmapData = newPath.map(stage => ({
        title: stage.title,
        tasks: stage.tasks.map(t => ({ name: t, completed: false }))
      }));

      const { error } = await supabase
        .from('roadmaps')
        .update({ roadmap_data: roadmapData, progress_percent: 0 })
        .eq('id', currentRoadmap.id);

      if (!error) {
        currentRoadmap.roadmap_data = roadmapData;
        renderRoadmap();
        alert('✅ Neural Architect has recalibrated your strategic trajectory.');
      } else {
        throw error;
      }
    } catch (err) {
      console.error('[Roadmap] AI Blueprint Error:', err);
      alert('AI failed to architect path: ' + (err.message || 'Please check your API key and try again.'));
    } finally {
      btn.disabled = false;
      btn.textContent = '✨ GENERATE AI BLUEPRINT';
    }
  };
}

function renderRoadmap() {
  const container = document.getElementById('roadmapContainer');
  if (!container || !currentRoadmap) return;
  
  const data = currentRoadmap.roadmap_data;
  container.innerHTML = '';
  
  let totalTasks = 0;
  let completedTasks = 0;

  // Update HUD
  const activeGoal = document.getElementById('activeGoal');
  if (activeGoal) activeGoal.textContent = currentRoadmap.career_goal || 'Architecting...';

  const stageCount = document.getElementById('stageCount');
  if (stageCount) stageCount.textContent = `${data.length} Units`;

  data.forEach((stage, stageIdx) => {
    const stageDiv = document.createElement('div');
    stageDiv.className = 'roadmap-stage';
    
    let stageHtml = `
      <div class="stage-marker">${stageIdx + 1}</div>
      <div class="stage-content">
        <h3 class="display-font" style="font-size: 24px; margin-bottom: 24px; color: #fff;">${stage.title}</h3>
        <div class="tasks-list">
    `;

    stage.tasks.forEach((task, taskIdx) => {
      totalTasks++;
      if (task.completed) completedTasks++;
      
      stageHtml += `
        <div class="task-item ${task.completed ? 'completed' : ''}" data-stage="${stageIdx}" data-task="${taskIdx}">
          <div class="checkbox-custom ${task.completed ? 'checked' : ''}">
            ${task.completed ? '✓' : ''}
          </div>
          <span class="task-text">${task.name}</span>
        </div>
      `;
    });

    stageHtml += `</div></div>`;
    stageDiv.innerHTML = stageHtml;
    container.appendChild(stageDiv);
  });

  // Update Progress Display
  const percent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const progressPercent = document.getElementById('progressPercent');
  const progressBar = document.getElementById('progressBar');
  
  if (progressPercent) progressPercent.textContent = `${percent}%`;
  if (progressBar) progressBar.style.width = `${percent}%`;

  // Attach Listeners
  document.querySelectorAll('.task-item').forEach(item => {
    item.onclick = async () => {
      const sIdx = item.getAttribute('data-stage');
      const tIdx = item.getAttribute('data-task');
      
      currentRoadmap.roadmap_data[sIdx].tasks[tIdx].completed = !currentRoadmap.roadmap_data[sIdx].tasks[tIdx].completed;
      
      // Recalculate percent
      let newTotal = 0;
      let newCompleted = 0;
      currentRoadmap.roadmap_data.forEach(s => s.tasks.forEach(t => {
        newTotal++;
        if(t.completed) newCompleted++;
      }));
      const newPercent = Math.round((newCompleted / newTotal) * 100);
      
      const { error } = await supabase
        .from('roadmaps')
        .update({ 
          roadmap_data: currentRoadmap.roadmap_data,
          progress_percent: newPercent
        })
        .eq('id', currentRoadmap.id);

      if (!error) {
        renderRoadmap();
      }
    };
  });
}
