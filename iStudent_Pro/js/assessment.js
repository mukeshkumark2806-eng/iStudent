import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const QUESTIONS = [
  {
    category: 'Programming',
    question: 'Which data structure follows the Last-In-First-Out (LIFO) principle?',
    options: ['Queue', 'Stack', 'Linked List', 'Array'],
    answer: 1
  },
  {
    category: 'Aptitude',
    question: 'A train 120m long passes a pole in 6 seconds. What is its speed in km/h?',
    options: ['60 km/h', '72 km/h', '80 km/h', '50 km/h'],
    answer: 1
  },
  {
    category: 'Programming',
    question: 'What is the complexity of searching in a balanced Binary Search Tree?',
    options: ['O(n)', 'O(n log n)', 'O(log n)', 'O(1)'],
    answer: 2
  },
  {
    category: 'Logical Thinking',
    question: 'If red is called blue, blue is called white, and white is called black, what is the color of clear sky?',
    options: ['Red', 'Blue', 'White', 'Black'],
    answer: 2
  },
  {
    category: 'Communication',
    question: 'Which of these is essential for effective formal communication?',
    options: ['Slang', 'Clarity', 'High Volume', 'Ambiguity'],
    answer: 1
  },
  {
    category: 'Domain Skills',
    question: 'Which protocol is used for sending emails?',
    options: ['HTTP', 'FTP', 'SMTP', 'SSH'],
    answer: 2
  },
  {
    category: 'Programming',
    question: 'Which of the following is NOT a reserved word in JavaScript?',
    options: ['interface', 'throws', 'program', 'short'],
    answer: 2
  },
  {
    category: 'Aptitude',
    question: 'What is 15% of 200?',
    options: ['25', '30', '35', '40'],
    answer: 1
  },
  {
    category: 'Logical Thinking',
    question: 'Complete the series: 2, 6, 12, 20, ?',
    options: ['24', '28', '30', '32'],
    answer: 2
  },
  {
    category: 'Domain Skills',
    question: 'What does SQL stand for?',
    options: ['Simple Query Language', 'Structured Query Language', 'System Query Logic', 'Standard Query List'],
    answer: 1
  }
];

let currentUser = null;
let currentQuestionIdx = 0;
let score = 0;
let selectedOption = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  currentUser = user;
  
  // Load User Data for Header
  const { data: student } = await supabase.from('students').select('name').eq('user_id', user.uid).single();
  if (student) {
    document.getElementById('studentNameTop').textContent = student.name;
    document.getElementById('avatarInitial').textContent = student.name.charAt(0).toUpperCase();
  }
});

const startBtn = document.getElementById('startBtn');
const nextBtn = document.getElementById('nextBtn');
const startScreen = document.getElementById('startScreen');
const quizScreen = document.getElementById('quizScreen');
const resultScreen = document.getElementById('resultScreen');

startBtn.addEventListener('click', () => {
  startScreen.style.display = 'none';
  quizScreen.style.display = 'block';
  showQuestion();
});

function showQuestion() {
  const q = QUESTIONS[currentQuestionIdx];
  document.getElementById('qCategory').textContent = q.category;
  document.getElementById('qText').textContent = q.question;
  document.getElementById('questionNum').textContent = `Question ${currentQuestionIdx + 1} of ${QUESTIONS.length}`;
  document.getElementById('quizProgress').style.width = `${((currentQuestionIdx + 1) / QUESTIONS.length) * 100}%`;
  
  const optionsGrid = document.getElementById('optionsGrid');
  optionsGrid.innerHTML = '';
  
  q.options.forEach((opt, idx) => {
    const btn = document.createElement('div');
    btn.className = 'option-item';
    btn.innerHTML = `
      <div class="option-indicator"></div>
      <span>${opt}</span>
    `;
    btn.onclick = () => selectOption(idx, btn);
    optionsGrid.appendChild(btn);
  });
  
  nextBtn.disabled = true;
  selectedOption = null;
}

function selectOption(idx, btn) {
  document.querySelectorAll('.option-item').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  selectedOption = idx;
  nextBtn.disabled = false;
}

nextBtn.addEventListener('click', () => {
  if (selectedOption === QUESTIONS[currentQuestionIdx].answer) {
    score++;
  }
  
  currentQuestionIdx++;
  
  if (currentQuestionIdx < QUESTIONS.length) {
    showQuestion();
  } else {
    showResults();
  }
});

async function showResults() {
  quizScreen.style.display = 'none';
  resultScreen.style.display = 'block';
  
  const finalScorePercent = Math.round((score / QUESTIONS.length) * 100);
  document.getElementById('finalScore').textContent = score;
  
  let skillLevel = 'Beginner';
  if (score >= 8) skillLevel = 'Advanced';
  else if (score >= 5) skillLevel = 'Intermediate';
  
  document.getElementById('skillLevelLabel').textContent = skillLevel;
  
  // Update Supabase
  const { error } = await supabase
    .from('assessments')
    .insert({
      user_id: currentUser.uid,
      score: score,
      skill_level: skillLevel
    });
    
  if (!error) {
    // Update main student record
    await supabase
      .from('students')
      .update({
        skill_score: score * 100,
        skill_level: skillLevel,
        placement_readiness: 40 + (score * 5) // Base 40 + score weight
      })
      .eq('user_id', currentUser.uid);
  }
}
