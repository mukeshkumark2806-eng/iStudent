import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// ─── STATE ─────────────────────────────────────────────────────────────────────
let studentData = null;
let assessmentHistory = [];
let roadmapData = null;
let activityLogs = [];

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }

  try {
    // 1. Fetch Student Profile
    const { data: student } = await supabase
      .from('students')
      .select('*')
      .eq('user_id', user.uid)
      .single();
    
    if (student) {
      studentData = student;
      document.getElementById('studentNameTop').textContent = student.name;
      document.getElementById('avatarInitial').textContent = student.name.charAt(0).toUpperCase();
    }

    // 2. Fetch Assessments (for Skills & Growth Chart)
    const { data: assessments } = await supabase
      .from('assessments')
      .select('*')
      .eq('user_id', user.uid)
      .order('completed_at', { ascending: true });
    
    assessmentHistory = assessments || [];

    // 3. Fetch Roadmap (for Milestones)
    const { data: roadmap } = await supabase
      .from('roadmaps')
      .select('*')
      .eq('user_id', user.uid)
      .single();
    
    roadmapData = roadmap;

    // 4. Fetch Activities (for Heatmap)
    const { data: activities } = await supabase
      .from('activities')
      .select('*')
      .eq('user_id', user.uid)
      .order('activity_date', { ascending: false })
      .limit(100);
    
    activityLogs = activities || [];

    // Initialize Dashboard
    initDashboard();

  } catch (err) {
    console.error("Dashboard Sync Error:", err);
    document.getElementById('progressDashboard').innerHTML = `
      <div style="padding: 40px; text-align: center; color: #ff4d4d;">
        <h3>Sync Protocol Interrupted</h3>
        <p>${err.message}</p>
        <button onclick="location.reload()" class="btn-primary" style="margin-top: 20px;">Retry Handshake</button>
      </div>
    `;
  }
});

// ─── RENDERING ENGINE ─────────────────────────────────────────────────────────

function initDashboard() {
  const color = "#A78BFA"; // Default theme color
  let activeSection = "overview";

  // Data Converters
  const getSkills = () => {
    if (assessmentHistory.length === 0) return [
      { name: "Diagnostic Needed", level: 0, color: "#444", category: "Core" }
    ];
    
    const latest = assessmentHistory[assessmentHistory.length - 1];
    const catScores = latest.category_scores || {};
    return Object.entries(catScores).map(([name, score]) => ({
      name,
      level: score,
      color: "#A78BFA",
      category: "Core"
    }));
  };

  const getSkillGrowth = () => {
    if (assessmentHistory.length < 2) {
      // Fallback: Show single point or projected starting line
      return [
        { month: "Start", overall: 0 },
        { month: "Current", overall: studentData?.skill_score || 0 }
      ];
    }
    return assessmentHistory.slice(-6).map(a => ({
      month: new Date(a.completed_at).toLocaleDateString('en-US', { month: 'short' }),
      overall: a.score
    }));
  };

  const getMilestones = () => {
    if (!roadmapData || !roadmapData.roadmap_data) return [
      { month: "Now", title: "Generate Roadmap", desc: "Open Roadmap tab to begin", done: false, icon: "🗺️", current: true }
    ];
    
    const steps = roadmapData.roadmap_data.steps || [];
    return steps.map((s, i) => ({
      month: `Step ${i + 1}`,
      title: s.title,
      desc: s.description,
      done: s.completed,
      icon: s.completed ? "✅" : "🎯",
      current: !s.completed && (i === 0 || steps[i-1].completed)
    }));
  };

  const getActivityHeatmap = () => {
    // Generate a 12x7 matrix for the last 12 weeks
    const matrix = Array(12).fill(0).map(() => Array(7).fill(0));
    const now = new Date();
    
    activityLogs.forEach(log => {
      const date = new Date(log.activity_date);
      const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
      if (diffDays < 84) {
        const weekIdx = 11 - Math.floor(diffDays / 7);
        const dayIdx = date.getDay(); // 0 (Sun) to 6 (Sat)
        if (weekIdx >= 0 && weekIdx < 12) matrix[weekIdx][dayIdx] = 1;
      }
    });
    return matrix;
  };

  const getRadarData = () => [
    { axis: "Technical Depth", value: studentData?.skill_score || 0 },
    { axis: "Market Readiness", value: studentData?.placement_readiness || 0 },
    { axis: "Growth Velocity", value: studentData?.growth_score || 0 },
    { axis: "Interview Prep", value: Math.min(100, (assessmentHistory.length * 15)) },
    { axis: "Consistency", value: Math.min(100, (activityLogs.length * 2)) },
    { axis: "Goal Alignment", value: 75 },
  ];

  function render() {
    const dashboard = document.getElementById('progressDashboard');
    if (!dashboard) return;

    let html = `
      <div style="animation: fadeUp 0.6s ease;">
        <!-- Header Info Card -->
        <div style="background: linear-gradient(135deg, ${color}14, ${color}06); border: 1px solid ${color}30; border-radius: 18px; padding: 22px; margin-bottom: 24px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px;">
          <div style="display: flex; align-items: center; gap: 16px;">
            <div style="width: 56px; height: 56px; border-radius: 50%; background: ${color}20; border: 2.5px solid ${color}; display: flex; align-items: center; justify-content: center; font-size: 26px; animation: glow 3s ease infinite;">
              ${studentData?.name ? "👤" : "⌛"}
            </div>
            <div>
              <div style="color: #fff; font-family: 'Sora',sans-serif; font-weight: 800; font-size: 18px;">${studentData?.name || "Neural Entity"}</div>
              <div style="color: ${color}; font-size: 13px; font-family: 'DM Sans',sans-serif; font-weight: 600; margin-top: 2px;">${studentData?.career_goal || "Awaiting Direction"} · ${studentData?.skill_level || "Analyzing..."}</div>
              <div style="color: #555; font-size: 11px; font-family: 'DM Sans',sans-serif; margin-top: 2px;">Joined ${new Date(studentData?.created_at).toLocaleDateString()} · Neural Link Established</div>
            </div>
          </div>
          <div style="display: flex; gap: 20px; flex-wrap: wrap;">
            ${[
              { label: "Neural Score", value: studentData?.skill_score || 0, icon: "🧠" },
              { label: "Readiness", value: (studentData?.placement_readiness || 0) + "%", icon: "🎯" },
              { label: "Assessments", value: assessmentHistory.length, icon: "📝" },
              { label: "Growth Index", value: studentData?.growth_score || 0, icon: "🚀" },
            ].map(stat => `
              <div style="text-align: center;">
                <div style="font-size: 18px;">${stat.icon}</div>
                <div style="color: #fff; font-family: 'Sora',sans-serif; font-weight: 800; font-size: 20px;">${stat.value}</div>
                <div style="color: #555; font-size: 10px; font-family: 'DM Sans',sans-serif;">${stat.label}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Navigation -->
        <div style="display: flex; gap: 6px; margin-bottom: 24px;">
          ${[
            { id: "overview", label: "Overview", icon: "📊" },
            { id: "skills", label: "Skill Map", icon: "🧠" },
            { id: "activity", label: "Activity", icon: "🔥" },
            { id: "journey", label: "Journey", icon: "🗺️" },
          ].map(s => `
            <button id="btn-${s.id}" style="padding: 9px 18px; border-radius: 20px; border: 1.5px solid ${activeSection === s.id ? color : '#1e1e2e'}; background: ${activeSection === s.id ? `${color}18` : 'rgba(255,255,255,0.02)'}; color: ${activeSection === s.id ? color : '#555'}; cursor: pointer; font-size: 13px; font-family: 'DM Sans',sans-serif; font-weight: ${activeSection === s.id ? 700 : 400}; transition: all 0.25s;">
              ${s.icon} ${s.label}
            </button>
          `).join('')}
        </div>

        <div id="sectionContent"></div>
      </div>
    `;

    dashboard.innerHTML = html;

    // Attach listeners
    ['overview', 'skills', 'activity', 'journey'].forEach(id => {
      document.getElementById(`btn-${id}`).addEventListener('click', () => {
        activeSection = id;
        renderSection();
      });
    });

    renderSection();
  }

  function renderSection() {
    const container = document.getElementById('sectionContent');
    if (!container) return;
    
    // Update button styles
    ['overview', 'skills', 'activity', 'journey'].forEach(id => {
      const btn = document.getElementById(`btn-${id}`);
      if (id === activeSection) {
        btn.style.borderColor = color;
        btn.style.background = `${color}18`;
        btn.style.color = color;
      } else {
        btn.style.borderColor = '#1e1e2e';
        btn.style.background = 'rgba(255,255,255,0.02)';
        btn.style.color = '#555';
      }
    });

    if (activeSection === "overview") {
      container.innerHTML = `
        <div style="animation: fadeUp 0.4s ease;">
          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px;">
            ${[
              { value: studentData?.skill_score || 0, color: "#A78BFA", label: "Skill Score", sublabel: "Technical competency" },
              { value: studentData?.placement_readiness || 0, color: "#00E5A0", label: "Market Ready", sublabel: "vs Industry targets" },
              { value: Math.min(100, (assessmentHistory.length * 12)), color: "#0094FF", label: "Auth Confidence", sublabel: "Verified assessments" },
              { value: studentData?.growth_score || 0, color: "#FBBF24", label: "Growth Velocity", sublabel: "Learning consistency" },
            ].map(ring => `
              <div style="background: rgba(255,255,255,0.025); border: 1px solid ${ring.color}22; border-radius: 16px; padding: 20px; display: flex; justify-content: center;">
                ${BigScoreRing(ring.value, ring.color, ring.label, ring.sublabel)}
              </div>
            `).join('')}
          </div>

          <div style="background: rgba(255,255,255,0.02); border: 1px solid #1a1a2e; border-radius: 16px; padding: 20px; margin-bottom: 16px;">
            <div style="color: #555; font-size: 10px; font-family: 'DM Sans',sans-serif; letter-spacing: 0.8; margin-bottom: 16px;">📈 NEURAL GROWTH TREND</div>
            ${LineChart(getSkillGrowth(), 860, 130)}
          </div>

          <div style="display: grid; grid-template-columns: 1fr auto; gap: 16px;">
            <div style="display: flex; flex-direction: column; gap: 12px;">
              <div style="background: rgba(255,255,255,0.02); border: 1px solid #1a1a2e; border-radius: 16px; padding: 20px;">
                <h4 style="color: #fff; font-size: 14px; margin-bottom: 12px;">AI Personalized Insight</h4>
                <p style="color: #888; font-size: 13px; line-height: 1.6;">
                  ${getAIInsight()}
                </p>
              </div>
            </div>
            <div style="background: rgba(255,255,255,0.02); border: 1px solid #1a1a2e; border-radius: 16px; padding: 16px;">
              <div style="color: #555; font-size: 10px; font-family: 'DM Sans',sans-serif; letter-spacing: 0.8; margin-bottom: 12px; text-align: center;">🕸️ DOMAIN RADAR</div>
              ${RadarChart(getRadarData(), color, 210)}
            </div>
          </div>
        </div>
      `;
    } else if (activeSection === "skills") {
      container.innerHTML = `
        <div style="animation: fadeUp 0.4s ease;">
          <div style="background: rgba(255,255,255,0.02); border: 1px solid #1a1a2e; border-radius: 16px; padding: 20px;">
            <div style="color: #555; font-size: 10px; font-family: 'DM Sans',sans-serif; letter-spacing: 0.8; margin-bottom: 18px;">🧠 MAPPED CATEGORIES</div>
            ${getSkills().map(skill => SkillBar(skill)).join('')}
          </div>
        </div>
      `;
    } else if (activeSection === "activity") {
      container.innerHTML = `
        <div style="animation: fadeUp 0.4s ease;">
          <div style="background: rgba(255,255,255,0.02); border: 1px solid #1a1a2e; border-radius: 16px; padding: 20px;">
            <div style="color: #555; font-size: 10px; font-family: 'DM Sans',sans-serif; letter-spacing: 0.8; margin-bottom: 16px;">📅 NEURAL HEATMAP (LAST 12 WEEKS)</div>
            ${ActivityHeatmap(getActivityHeatmap(), color)}
          </div>
        </div>
      `;
    } else if (activeSection === "journey") {
      container.innerHTML = `
        <div style="animation: fadeUp 0.4s ease;">
          <div style="background: rgba(255,255,255,0.02); border: 1px solid #1a1a2e; border-radius: 16px; padding: 20px;">
            <div style="color: #555; font-size: 10px; font-family: 'DM Sans',sans-serif; letter-spacing: 0.8; margin-bottom: 18px;">🗺️ ROADMAP MILESTONES</div>
            ${MilestoneTimeline(getMilestones(), color)}
          </div>
        </div>
      `;
    }
  }

  function getAIInsight() {
    const score = studentData?.skill_score || 0;
    const readiness = studentData?.placement_readiness || 0;
    
    if (readiness > 80) return "Your trajectory is exceptional. You are currently in the top 5% of placement-ready students. Focus on high-level system design to solidify your Tier-1 standing.";
    if (score > 60) return "Solid core technical foundation. Your growth velocity suggests you will hit market-readiness in approximately 8 weeks. Increase Practice Arena frequency.";
    return "Intelligence acquisition phase. Focus on completing your Roadmap fundamentals. AI Coach suggests prioritizing core domain concepts this week.";
  }

  render();
}

// ─── HELPER COMPONENTS (SVG/HTML Generators) ───────────────────────────────────

function LineChart(data, width = 400, height = 120) {
  const pad = { l: 20, r: 20, t: 12, b: 20 };
  const w = width - pad.l - pad.r;
  const h = height - pad.t - pad.b;

  const getPoints = () =>
    data.map((d, i) => {
      const x = pad.l + (i / (data.length - 1 || 1)) * w;
      const y = pad.t + (1 - (d.overall || 0) / 100) * h;
      return { x, y };
    });

  const pts = getPoints();
  const dPath = "M " + pts.map(p => `${p.x},${p.y}`).join(" L ");
  
  return `
    <svg width="100%" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">
      <path d="${dPath}" fill="none" stroke="#A78BFA" stroke-width="3" stroke-linecap="round" />
      ${pts.map(p => `<circle cx="${p.x}" cy="${p.y}" r="4" fill="#A78BFA" />`).join('')}
    </svg>
  `;
}

function RadarChart(data, color, size = 200) {
  const cx = size / 2, cy = size / 2, r = size * 0.35;
  const n = data.length;
  const getXY = (i, radius) => {
    const angle = (i * 2 * Math.PI) / n - Math.PI / 2;
    return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
  };

  const dataPoints = data.map((d, i) => getXY(i, (d.value / 100) * r));
  const dPath = "M " + dataPoints.map(p => `${p.x},${p.y}`).join(" L ") + " Z";

  return `
    <svg width="${size}" height="${size}">
      ${[0.25, 0.5, 0.75, 1].map(lvl => {
        const gridPts = Array(n).fill(0).map((_, i) => getXY(i, lvl * r));
        return `<path d="M ${gridPts.map(p => `${p.x},${p.y}`).join(" L ")} Z" fill="none" stroke="rgba(255,255,255,0.05)" />`;
      }).join('')}
      <path d="${dPath}" fill="${color}33" stroke="${color}" stroke-width="2" />
      ${data.map((d, i) => {
        const p = getXY(i, r + 15);
        return `<text x="${p.x}" y="${p.y}" fill="#666" font-size="8" text-anchor="middle">${d.axis}</text>`;
      }).join('')}
    </svg>
  `;
}

function BigScoreRing(value, color, label, sublabel) {
  const circ = 2 * Math.PI * 44;
  const dash = (value / 100) * circ;
  return `
    <div style="text-align: center;">
      <svg width="110" height="110">
        <circle cx="55" cy="55" r="44" fill="none" stroke="#111" stroke-width="8" />
        <circle cx="55" cy="55" r="44" fill="none" stroke="${color}" stroke-width="8" stroke-dasharray="${dash} ${circ}" transform="rotate(-90 55 55)" stroke-linecap="round" />
        <text x="55" y="60" text-anchor="middle" fill="#fff" font-size="20" font-weight="800">${value}</text>
      </svg>
      <div style="margin-top: 10px; font-weight: 700; font-size: 14px;">${label}</div>
      <div style="font-size: 10px; color: #555;">${sublabel}</div>
    </div>
  `;
}

function SkillBar(skill) {
  return `
    <div style="margin-bottom: 12px;">
      <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 13px;">
        <span style="color: #ccc;">${skill.name}</span>
        <span style="color: #A78BFA; font-weight: 800;">${skill.level}%</span>
      </div>
      <div style="height: 6px; background: #111; border-radius: 3px; overflow: hidden;">
        <div style="width: ${skill.level}%; height: 100%; background: #A78BFA;"></div>
      </div>
    </div>
  `;
}

function ActivityHeatmap(data, color) {
  return `
    <div style="display: grid; grid-template-columns: repeat(12, 1fr); gap: 4px;">
      ${data.map(week => `
        <div style="display: grid; grid-template-rows: repeat(7, 1fr); gap: 4px;">
          ${week.map(active => `<div style="width: 12px; height: 12px; border-radius: 2px; background: ${active ? color : '#111'}; opacity: ${active ? 0.8 : 1};"></div>`).join('')}
        </div>
      `).join('')}
    </div>
  `;
}

function MilestoneTimeline(milestones, color) {
  return `
    <div style="position: relative; padding-left: 30px;">
      <div style="position: absolute; left: 10px; top: 0; bottom: 0; width: 2px; background: rgba(255,255,255,0.05);"></div>
      ${milestones.map(m => `
        <div style="margin-bottom: 24px; position: relative;">
          <div style="position: absolute; left: -25px; top: 0; width: 12px; height: 12px; border-radius: 50%; background: ${m.done ? color : '#111'}; border: 2px solid ${color};"></div>
          <div style="font-weight: 700; color: ${m.done ? '#fff' : '#666'};">${m.title}</div>
          <div style="font-size: 12px; color: #555;">${m.desc}</div>
        </div>
      `).join('')}
    </div>
  `;
}
