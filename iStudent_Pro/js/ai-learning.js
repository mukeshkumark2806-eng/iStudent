import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';
import { AI_SERVICE } from './ai-service.js';

// Firebase Auth
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
let userProfile = null;
let chatHistory = [];

async function fetchUserProfile(userId) {
  try {
    const { data: student } = await supabase.from('students').select('*').eq('user_id', userId).single();
    const { data: assessment } = await supabase.from('assessments').select('*').eq('user_id', userId).order('completed_at', { ascending: false }).limit(1).single();
    
    return {
      ...student,
      latestAssessment: assessment || null,
      interests: student.favorite_activities || 'General Technology'
    };
  } catch (err) {
    console.error('Error fetching user profile:', err);
    return null;
  }
}

function injectInterestTags(interests) {
  const container = document.getElementById('interestTags');
  if (!container || !interests) return;

  container.innerHTML = '<span style="font-size: 12px; font-weight: 800; color: var(--text-muted); text-transform: uppercase; margin-right: 8px; display: flex; align-items: center;">Your Interests:</span>';
  
  const activityList = interests.split(',').map(i => i.trim());
  activityList.forEach(interest => {
    const tag = document.createElement('span');
    tag.style = 'background: rgba(167, 139, 250, 0.05); border: 1px solid rgba(167, 139, 250, 0.2); padding: 4px 12px; border-radius: 100px; font-size: 11px; color: #A78BFA;';
    tag.textContent = interest;
    container.appendChild(tag);
  });
}

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = 'login.html'; return; }

  const studentNameTop = document.getElementById('studentNameTop');
  const avatarInitial = document.getElementById('avatarInitial');
  
  userProfile = await fetchUserProfile(user.uid);
  if (userProfile) {
    studentNameTop.textContent = userProfile.name || 'Student';
    avatarInitial.textContent = (userProfile.name || 'S').charAt(0).toUpperCase();
    injectInterestTags(userProfile.interests);

    // Initial greeting
    const greeting = `Neural link established, ${userProfile.name?.split(' ')[0]}. I'm optimized with your ${userProfile.interests} interests. How can I help architect your journey to becoming a **${userProfile.career_goal}**?`;
    addMessage('AI', greeting);
  }
});

// Quick Actions
document.getElementById('explainWithInterests')?.addEventListener('click', () => {
  userInput.value = "Explain the last concept mentioned using my interests as analogies.";
  document.getElementById('chatForm').dispatchEvent(new Event('submit'));
});

document.getElementById('suggestProjects')?.addEventListener('click', () => {
  userInput.value = "Based on my profile, suggest 3 high-impact projects I should build.";
  document.getElementById('chatForm').dispatchEvent(new Event('submit'));
});

document.getElementById('careerAdvice')?.addEventListener('click', () => {
  userInput.value = "What skills should I prioritize next to reach my career goal?";
  document.getElementById('chatForm').dispatchEvent(new Event('submit'));
});

// Chat Interface
const chatContainer = document.getElementById('chatContainer');
const chatForm = document.getElementById('chatForm');
const userInput = document.getElementById('userInput');

function addMessage(sender, text) {
  const div = document.createElement('div');
  div.className = `message message-${sender === 'User' ? 'user' : 'ai'}`;
  
  if (sender === 'AI') {
    div.innerHTML = marked.parse(text);
  } else {
    div.textContent = text;
  }
  
  chatContainer.appendChild(div);
  chatContainer.scrollTop = chatContainer.scrollHeight;
  return div;
}

function addTypingIndicator() {
  const div = document.createElement('div');
  div.className = 'message message-ai typing-indicator';
  div.id = 'typingIndicator';
  div.innerHTML = '<span></span><span></span><span></span>';
  chatContainer.appendChild(div);
  chatContainer.scrollTop = chatContainer.scrollHeight;
  return div;
}

chatForm.onsubmit = async (e) => {
  e.preventDefault();
  const text = userInput.value.trim();
  if (!text) return;

  addMessage('User', text);
  chatHistory.push({ role: 'user', content: text });
  
  userInput.value = '';
  userInput.disabled = true;
  const indicator = addTypingIndicator();

  try {
    const response = await AI_SERVICE.chat(chatHistory, userProfile);
    indicator.remove();
    addMessage('AI', response);
    chatHistory.push({ role: 'assistant', content: response });
  } catch (err) {
    indicator.remove();
    if (err.message !== "CAPACITY_REACHED") {
      addMessage('AI', "Neural handshake failed. Please check your connection or retry shortly.");
    }
  } finally {
    userInput.disabled = false;
    userInput.focus();
  }
};

document.getElementById('clearChat')?.addEventListener('click', () => {
  chatHistory = [];
  chatContainer.innerHTML = '';
  addMessage('AI', 'Neural buffers purged. Starting fresh—how can I assist?');
});
