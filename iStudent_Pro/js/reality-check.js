import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const rootId = 'realityRoot';
let selectedDomain = 'Artificial Intelligence';
let currentStudent = null;

const COMPETITION_DATA = {
  "Artificial Intelligence": {
    icon: "🤖", color: "#A78BFA",
    totalStudents: 142000,
    activelyPreparing: 38000,
    placementReady: 8200,
    topTier: 1400,
    skillDistribution: [
      { label: "Complete Beginner", pct: 38, count: 53960 },
      { label: "Learning Basics", pct: 28, count: 39760 },
      { label: "Intermediate", pct: 18, count: 25560 },
      { label: "Project-Ready", pct: 11, count: 15620 },
      { label: "Interview-Ready", pct: 4, count: 5680 },
      { label: "Top Tier", pct: 1, count: 1420 },
    ],
    topBenchmarks: [
      { level: "Top 1%", skills: ["3+ ML papers / Kaggle Expert", "Production AI systems", "Open source contributor"], salary: "₹25–60 LPA", color: "#FFD700" },
      { level: "Top 10%", skills: ["2+ end-to-end ML projects", "Cloud deployment", "Strong DSA"], salary: "₹15–28 LPA", color: "#C0C0C0" },
      { level: "Top 25%", skills: ["1 solid ML project", "Python + basics", "Kaggle participant"], salary: "₹10–16 LPA", color: "#CD7F32" },
    ],
    placementModel: {
      noPrep: 8,
      basicPrep: 24,
      goodPrep: 52,
      topPrep: 84,
    },
    saturationLevel: "High",
    differentiatorTip: "Niche down: MLOps, AI Safety, or domain-specific AI (HealthAI, FinAI) to escape the crowd",
    avgTimeToPlacement: "14 months",
    dropoutRate: 68,
    consistencyRare: true,
    jobsAvailable: 12400,
    candidatesApplying: 142000,
    selectionRatio: "1 in 11",
  },
  "Web Development": {
    icon: "🌐", color: "#34D399",
    totalStudents: 320000,
    activelyPreparing: 95000,
    placementReady: 28000,
    topTier: 3200,
    skillDistribution: [
      { label: "Complete Beginner", pct: 42, count: 134400 },
      { label: "Learning Basics", pct: 25, count: 80000 },
      { label: "Intermediate", pct: 17, count: 54400 },
      { label: "Project-Ready", pct: 10, count: 32000 },
      { label: "Interview-Ready", pct: 5, count: 16000 },
      { label: "Top Tier", pct: 1, count: 3200 },
    ],
    topBenchmarks: [
      { level: "Top 1%", skills: ["5+ deployed apps", "Open source PRs", "Strong system design"], salary: "₹20–40 LPA", color: "#FFD700" },
      { level: "Top 10%", skills: ["3 full-stack projects", "DSA solved 200+", "One internship"], salary: "₹12–22 LPA", color: "#C0C0C0" },
      { level: "Top 25%", skills: ["2 frontend projects", "Basic React + Node", "HTML/CSS solid"], salary: "₹7–14 LPA", color: "#CD7F32" },
    ],
    placementModel: { noPrep: 5, basicPrep: 18, goodPrep: 46, topPrep: 78 },
    saturationLevel: "Very High",
    differentiatorTip: "Add AI integration skills to web projects — 'AI-powered web dev' is a rare combo hiring managers love",
    avgTimeToPlacement: "10 months",
    dropoutRate: 72,
    consistencyRare: true,
    jobsAvailable: 38000,
    candidatesApplying: 320000,
    selectionRatio: "1 in 8",
  },
  "Data Science": {
    icon: "📊", color: "#60A5FA",
    totalStudents: 198000,
    activelyPreparing: 52000,
    placementReady: 11000,
    topTier: 1800,
    skillDistribution: [
      { label: "Complete Beginner", pct: 35, count: 69300 },
      { label: "Learning Basics", pct: 30, count: 59400 },
      { label: "Intermediate", pct: 20, count: 39600 },
      { label: "Project-Ready", pct: 10, count: 19800 },
      { label: "Interview-Ready", pct: 4, count: 7920 },
      { label: "Top Tier", pct: 1, count: 1980 },
    ],
    topBenchmarks: [
      { level: "Top 1%", skills: ["Published research / Kaggle Master", "End-to-end data pipelines", "Domain expertise"], salary: "₹22–45 LPA", color: "#FFD700" },
      { level: "Top 10%", skills: ["Strong SQL + Python", "2 analysis projects", "One domain specialization"], salary: "₹12–20 LPA", color: "#C0C0C0" },
      { level: "Top 25%", skills: ["Basic Python + pandas", "Exploratory analysis", "One dashboard"], salary: "₹8–12 LPA", color: "#CD7F32" },
    ],
    placementModel: { noPrep: 6, basicPrep: 20, goodPrep: 48, topPrep: 80 },
    saturationLevel: "High",
    differentiatorTip: "Pivot to Data Engineering — same tools, far less competition, 40% higher salaries",
    avgTimeToPlacement: "12 months",
    dropoutRate: 65,
    consistencyRare: true,
    jobsAvailable: 18000,
    candidatesApplying: 198000,
    selectionRatio: "1 in 11",
  },
  "Cybersecurity": {
    icon: "🔒", color: "#F87171",
    totalStudents: 48000,
    activelyPreparing: 18000,
    placementReady: 5200,
    topTier: 640,
    skillDistribution: [
      { label: "Complete Beginner", pct: 30, count: 14400 },
      { label: "Learning Basics", pct: 28, count: 13440 },
      { label: "Intermediate", pct: 22, count: 10560 },
      { label: "Project-Ready", pct: 13, count: 6240 },
      { label: "Interview-Ready", pct: 6, count: 2880 },
      { label: "Top Tier", pct: 1, count: 480 },
    ],
    topBenchmarks: [
      { level: "Top 1%", skills: ["Bug bounty earnings", "CVE published", "CEH/OSCP certified"], salary: "₹18–35 LPA", color: "#FFD700" },
      { level: "Top 10%", skills: ["5+ CTF wins", "Networking solid", "One cert (Security+)"], salary: "₹10–18 LPA", color: "#C0C0C0" },
      { level: "Top 25%", skills: ["TryHackMe rooms done", "Basic Linux", "Networking basics"], salary: "₹7–12 LPA", color: "#CD7F32" },
    ],
    placementModel: { noPrep: 10, basicPrep: 30, goodPrep: 60, topPrep: 88 },
    saturationLevel: "Low",
    differentiatorTip: "Lowest competition of all domains — if you can get certified and do CTFs, you stand out automatically",
    avgTimeToPlacement: "11 months",
    dropoutRate: 55,
    consistencyRare: false,
    jobsAvailable: 9800,
    candidatesApplying: 48000,
    selectionRatio: "1 in 5",
  },
  "Cloud Computing": {
    icon: "☁️", color: "#FBBF24",
    totalStudents: 86000,
    activelyPreparing: 28000,
    placementReady: 7400,
    topTier: 920,
    skillDistribution: [
      { label: "Complete Beginner", pct: 32, count: 27520 },
      { label: "Learning Basics", pct: 27, count: 23220 },
      { label: "Intermediate", pct: 22, count: 18920 },
      { label: "Project-Ready", pct: 13, count: 11180 },
      { label: "Interview-Ready", pct: 5, count: 4300 },
      { label: "Top Tier", pct: 1, count: 860 },
    ],
    topBenchmarks: [
      { level: "Top 1%", skills: ["AWS Solutions Architect Pro", "Multi-cloud architect", "FinOps certified"], salary: "₹22–50 LPA", color: "#FFD700" },
      { level: "Top 10%", skills: ["AWS/Azure associate cert", "Terraform project", "1 deployment"], salary: "₹13–22 LPA", color: "#C0C0C0" },
      { level: "Top 25%", skills: ["Cloud fundamentals cert", "Basic AWS services", "Linux knowledge"], salary: "₹9–14 LPA", color: "#CD7F32" },
    ],
    placementModel: { noPrep: 9, basicPrep: 28, goodPrep: 56, topPrep: 85 },
    saturationLevel: "Medium",
    differentiatorTip: "AWS + DevOps combo is the sweet spot — companies desperately need engineers who can do both",
    avgTimeToPlacement: "12 months",
    dropoutRate: 58,
    consistencyRare: false,
    jobsAvailable: 14200,
    candidatesApplying: 86000,
    selectionRatio: "1 in 6",
  },
};

const SAT_COLOR = { "Low": "#00E5A0", "Medium": "#FBBF24", "High": "#F87171", "Very High": "#DC2626" };
const fmt = (n) => n >= 1000 ? (n / 1000).toFixed(0) + "K" : n;

function renderSkillDistribution(distribution, color) {
  const max = Math.max(...distribution.map((d) => d.pct));
  return `
    <div style="display:flex;align-items:flex-end;gap:8px;height:120px;margin-bottom:12px;">
      ${distribution.map((d, i) => {
        const height = Math.round((d.pct / max) * 90);
        const isTop = i === distribution.length - 1;
        return `
          <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;">
            <div style="color:${isTop ? '#FFD700' : color};font-size:9px;font-family:'DM Sans',sans-serif;margin-bottom:6px;font-weight:700;">${d.pct}%</div>
            <div style="width:100%;height:${height}px;background:${isTop ? 'linear-gradient(180deg,#FFD700,#FFA500)' : `${color}aa`};border-radius:8px 8px 0 0;box-shadow:${isTop ? '0 0 12px rgba(255,215,0,0.3)' : 'none'}"></div>
          </div>
        `;
      }).join('')}
    </div>
    <div style="display:flex;gap:8px;">
      ${distribution.map((d, i) => `
        <div style="flex:1;text-align:center;">
          <div style="font-size:9px;color:${i === distribution.length - 1 ? '#FFD700' : '#444'};font-family:'DM Sans',sans-serif;line-height:1.3;">
            ${d.label.split(' ').map((w) => `<div>${w}</div>`).join('')}
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderPlacementFunnel(data, color) {
  const items = [
    { label: 'Total Students', val: data.totalStudents, icon: '👥' },
    { label: 'Actively Preparing', val: data.activelyPreparing, icon: '📚' },
    { label: 'Placement Ready', val: data.placementReady, icon: '✅' },
    { label: 'Top Tier', val: data.topTier, icon: '⭐' },
  ];
  const max = items[0].val;
  return items.map((item) => {
    const width = ((item.val / max) * 100).toFixed(1);
    return `
      <div style="margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
          <span style="color:#aaa;font-size:12px;font-family:'DM Sans',sans-serif;">${item.icon} ${item.label}</span>
          <span style="color:#fff;font-size:12px;font-family:'Sora',sans-serif;font-weight:700;">${fmt(item.val)} <span style="color:#444;font-weight:400;font-size:10px;">(${width}%)</span></span>
        </div>
        <div class="funnel-bar">
          <div style="height:100%;width:${width}%;background:${item.label === 'Top Tier' ? 'linear-gradient(90deg,#FFD700,#FFA500)' : `linear-gradient(90deg, ${color}, ${color}88)`};border-radius:6px;transition:width 1.2s cubic-bezier(0.4,0,0.2,1);"></div>
        </div>
      </div>
    `;
  }).join('');
}

function renderPlacementProbability(model, color) {
  const items = [
    { label: 'No Preparation', value: model.noPrep, desc: 'Random submissions', bad: true },
    { label: 'Basic Prep', value: model.basicPrep, desc: 'Tutorials + 1 project' },
    { label: 'Good Prep', value: model.goodPrep, desc: 'Projects + DSA + internship' },
    { label: 'Top Prep', value: model.topPrep, desc: 'Portfolio + community + research', gold: true },
  ];
  return `
    <div style="display:flex;flex-direction:column;gap:12px;">
      ${items.map((item) => `
        <div style="background:${item.gold ? 'rgba(255,215,0,0.06)' : item.bad ? 'rgba(248,113,113,0.04)' : 'rgba(255,255,255,0.02)'};border:${item.gold ? '1px solid rgba(255,215,0,0.2)' : item.bad ? '1px solid rgba(248,113,113,0.1)' : '1px solid #1a1a2e'};border-radius:10px;padding:12px 14px;">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
            <div>
              <span style="color:${item.gold ? '#FFD700' : item.bad ? '#F87171' : '#ccc'};font-size:13px;font-family:'DM Sans',sans-serif;font-weight:600;">${item.label}</span>
              <span style="color:#444;font-size:11px;font-family:'DM Sans',sans-serif;margin-left:8px;">${item.desc}</span>
            </div>
            <span style="color:${item.gold ? '#FFD700' : item.bad ? '#F87171' : color};font-family:'Sora',sans-serif;font-weight:800;font-size:16px;">${item.value}%</span>
          </div>
          <div class="funnel-bar">
            <div style="height:100%;width:${item.value}%;background:${item.gold ? 'linear-gradient(90deg,#FFD700,#FFA500)' : item.bad ? '#F87171' : `linear-gradient(90deg, ${color}, ${color}aa)`};border-radius:3px;transition:width 1.4s cubic-bezier(0.4,0,0.2,1);"></div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderBenchmarks(benchmarks) {
  return benchmarks.map((bench, index) => `
    <div class="benchmark-card" style="opacity:0;transform:translateY(18px);animation: fadeUp 0.45s ease ${(index + 1) * 0.1}s forwards; animation-fill-mode: both;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:32px;height:32px;border-radius:50%;background:${bench.color}22;border:2px solid ${bench.color};display:flex;align-items:center;justify-content:center;font-size:14px;">${index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}</div>
          <span style="color:${bench.color};font-family:'Sora',sans-serif;font-weight:800;font-size:15px;">${bench.level}</span>
        </div>
        <span style="color:#00E5A0;font-family:'Sora',sans-serif;font-weight:700;font-size:13px;">${bench.salary}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${bench.skills.map((skill) => `
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="bench-dot" style="background:${bench.color};"></div>
            <span style="color:#aaa;font-size:12px;font-family:'DM Sans',sans-serif;">${skill}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');
}

function renderRealityContent(domain, student) {
  const d = COMPETITION_DATA[domain];
  const baseline = student?.name ? student.name : 'Student';
  const isTop = d.topTier / d.totalStudents;
  const miniText = d.consistencyRare
    ? 'Consistency is the rarest skill in this domain. Just showing up daily for 6 months puts you in the top 30%.'
    : 'The barrier is real but achievable. Structured effort for 8 months consistently is your biggest weapon.';

  return `
    <div style="opacity:0;animation:fadeUp 0.5s ease 0.05s forwards;">
      <div class="reality-header">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:18px;">
          <div>
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
              <div style="width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#00E5A0,#0094FF);display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800;color:#08080f;font-family:'Sora',sans-serif;">i</div>
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="font-size:19px;font-weight:800;color:#fff;font-family:'Sora',sans-serif;">Student</span>
                <span style="color:#2a2a2a;font-size:18px;">|</span>
                <span style="color:${d.color};font-size:13px;font-family:'DM Sans',sans-serif;font-weight:600;">Competition Awareness</span>
              </div>
            </div>
            <h1 style="font-family:'Sora',sans-serif;font-size:28px;font-weight:800;color:#fff;margin:0 0 8px;">Competition <span style="color:${d.color}">Reality</span> Check</h1>
            <p style="color:#555;font-family:'DM Sans',sans-serif;font-size:13px;max-width:640px;line-height:1.7;">See exactly how many students compete with you, where they stand, and what separates winners from the crowd.</p>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="pulse-dot" style="background:${SAT_COLOR[d.saturationLevel]};"></div>
            <span style="color:${SAT_COLOR[d.saturationLevel]};font-size:11px;font-family:'DM Sans',sans-serif;font-weight:600;">${d.saturationLevel} Saturation</span>
          </div>
        </div>
      </div>

      <div class="reality-panel">
        <div class="reality-tabs">
          ${Object.entries(COMPETITION_DATA).map(([name, value]) => `
            <button type="button" data-domain="${name}" class="reality-tab${name === domain ? ' active' : ''}" style="color:${name === domain ? value.color : '#888'};">${value.icon} ${name}</button>
          `).join('')}
        </div>

        <div class="stat-grid">
          ${[
            { label: 'Total in Domain', value: fmt(d.totalStudents), sub: 'students nationally', icon: '👥', color: '#aaa' },
            { label: 'Selection Ratio', value: d.selectionRatio, sub: 'get hired per applicant', icon: '🎯', color: d.color },
            { label: 'Dropout Rate', value: `${d.dropoutRate}%`, sub: 'quit within 6 months', icon: '💨', color: '#F87171' },
            { label: 'Avg Time to Place', value: d.avgTimeToPlacement, sub: 'with consistent effort', icon: '⏱️', color: '#00E5A0' },
          ].map((item) => `
            <div class="stat-card">
              <div class="label">${item.icon} ${item.label}</div>
              <div class="value" style="color:${item.color};">${item.value}</div>
              <div class="sub">${item.sub}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="reality-grid">
        <div class="reality-panel">
          <div class="section-title">🔽 STUDENT FUNNEL REALITY</div>
          ${renderPlacementFunnel(d, d.color)}
          <div style="margin-top:14px;background:rgba(255,215,0,0.06);border:1px solid rgba(255,215,0,0.2);border-radius:10px;padding:12px;">
            <div style="color:#FFD700;font-size:12px;font-family:'DM Sans',sans-serif;line-height:1.5;">
              ⭐ Only ${(d.topTier / d.totalStudents * 100).toFixed(1)}% of students reach Top Tier level. Consistency alone puts you ahead of 90%.
            </div>
          </div>
        </div>

        <div class="reality-panel">
          <div class="section-title">📊 SKILL LEVEL DISTRIBUTION</div>
          ${renderSkillDistribution(d.skillDistribution, d.color)}
          <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:10px;">
            ${d.skillDistribution.map((s, i) => `
              <div style="display:flex;align-items:center;gap:6px;color:#555;font-size:10px;font-family:'DM Sans',sans-serif;">
                <div style="width:6px;height:6px;border-radius:50%;background:${i === d.skillDistribution.length-1 ? '#FFD700' : d.color + '88'};"></div>
                <span>${s.label}: <span style="color:#aaa;">${fmt(s.count)}</span></span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="reality-panel">
        <div class="section-title">⚔️ JOBS AVAILABLE vs CANDIDATES COMPETING</div>
        <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
          <div style="flex:1;min-width:140px;">
            <div style="color:#00E5A0;font-family:'Sora',sans-serif;font-weight:800;font-size:32px;">${fmt(d.jobsAvailable)}</div>
            <div style="color:#555;font-size:12px;font-family:'DM Sans',sans-serif;">Open positions</div>
          </div>
          <div style="padding:10px 20px;background:rgba(255,255,255,0.03);border:1px solid #2a2a2a;border-radius:12px;text-align:center;min-width:180px;">
            <div style="color:${d.color};font-family:'Sora',sans-serif;font-weight:800;font-size:20px;">${d.selectionRatio}</div>
            <div style="color:#555;font-size:10px;font-family:'DM Sans',sans-serif;">selection ratio</div>
          </div>
          <div style="flex:1;min-width:140px;text-align:right;">
            <div style="color:#F87171;font-family:'Sora',sans-serif;font-weight:800;font-size:32px;">${fmt(d.candidatesApplying)}</div>
            <div style="color:#555;font-size:12px;font-family:'DM Sans',sans-serif;">students competing</div>
          </div>
        </div>
        <div style="margin-top:14px;height:12px;background:#1a1a2e;border-radius:6px;overflow:hidden;display:flex;">
          <div style="width:${((d.jobsAvailable/d.candidatesApplying)*100).toFixed(1)}%;background:linear-gradient(90deg,#00E5A0,#00b87a);border-radius:6px 0 0 6px;min-width:4px;"></div>
          <div style="flex:1;background:linear-gradient(90deg,rgba(248,113,113,0.7),rgba(220,38,38,0.7));"></div>
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:6px;font-size:10px;color:#999;font-family:'DM Sans',sans-serif;">
          <span>✅ Jobs</span>
          <span>❌ Competing students</span>
        </div>
      </div>

      <div class="reality-panel">
        <div class="section-title">🏆 TOP-TIER BENCHMARK PROFILES</div>
        <div class="benchmark-grid">${renderBenchmarks(d.topBenchmarks)}</div>
      </div>

      <div class="reality-panel">
        <div class="section-title">📈 PLACEMENT PROBABILITY MODEL</div>
        ${renderPlacementProbability(d.placementModel, d.color)}
      </div>

      <div class="reality-panel mini-grid">
        <div style="background:rgba(255,215,0,0.06);border:1px solid rgba(255,215,0,0.2);border-radius:14px;padding:18px;">
          <div style="color:#FFD700;font-family:'Sora',sans-serif;font-weight:700;font-size:14px;margin-bottom:6px;">Your Differentiator Strategy</div>
          <div style="color:#ccc;font-family:'DM Sans',sans-serif;font-size:13px;line-height:1.7;">${d.differentiatorTip}</div>
        </div>
        <div style="background:rgba(248,113,113,0.04);border:1px solid rgba(248,113,113,0.15);border-radius:14px;padding:18px;display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
          <div style="font-size:28px;">💨</div>
          <div style="flex:1;min-width:180px;">
            <div style="color:#F87171;font-family:'Sora',sans-serif;font-weight:700;font-size:14px;margin-bottom:4px;">${d.dropoutRate}% of students quit within 6 months</div>
            <div style="color:#777;font-family:'DM Sans',sans-serif;font-size:12px;">${miniText}</div>
          </div>
          <div style="background:rgba(0,229,160,0.1);border:1px solid rgba(0,229,160,0.25);border-radius:10px;padding:10px 16px;text-align:center;min-width:100px;">
            <div style="color:#00E5A0;font-family:'Sora',sans-serif;font-weight:800;font-size:18px;">${100 - d.dropoutRate}%</div>
            <div style="color:#555;font-size:10px;font-family:'DM Sans',sans-serif;">stay & win</div>
          </div>
        </div>
      </div>

    </div>
  `;
}

function attachDomainHandlers(student) {
  const buttons = document.querySelectorAll('.reality-tab');
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const domain = button.dataset.domain;
      if (domain && domain !== selectedDomain) {
        selectedDomain = domain;
        renderRealityDashboard(student);
      }
    });
  });
}

function renderRealityDashboard(student) {
  const root = document.getElementById(rootId);
  if (!root) return;
  root.innerHTML = renderRealityContent(selectedDomain, student);
  attachDomainHandlers(student);
  root.style.opacity = '1';
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  const { data: student } = await supabase.from('students').select('*').eq('user_id', user.uid).single();
  currentStudent = student || null;
  renderRealityDashboard(currentStudent);
  const root = document.getElementById(rootId);
  if (root) {
    root.style.opacity = '0';
    setTimeout(() => { root.style.transition = 'opacity 0.5s ease'; root.style.opacity = '1'; }, 80);
  }
});
