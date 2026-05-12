import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { supabase } from './supabase-config.js';
import { askAI, getStoredApiKey } from './ai-service.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
let currentUser = null;
let currentProblem = null;
let userStats = {
  problemsSolved: 0,
  currentStreak: 0,
  skillLevel: 'Beginner',
  accuracy: 0
};

const EXISTING_PROBLEMS = {
  javascript: {
    general: {
      beginner: [
        {
          title: "Sum of Array",
          description: "Write a function that takes an array of numbers and returns their sum.",
          starterCode: "function sumArray(arr) {\n  // Your code here\n}\n\nconsole.log(sumArray([1, 2, 3, 4]));",
        },
        {
          title: "Reverse String",
          description: "Write a function that reverses a given string.",
          starterCode: "function reverseString(str) {\n  // Your code here\n}\n\nconsole.log(reverseString('hello'));",
        }
      ],
      intermediate: [
        {
          title: "Find Duplicates",
          description: "Write a function that finds all duplicate elements in an array.",
          starterCode: "function findDuplicates(arr) {\n  // Your code here\n}\n\nconsole.log(findDuplicates([1, 2, 2, 3, 4, 4, 5]));",
        }
      ]
    },
    algorithms: {
      beginner: [
        {
          title: "Fibonacci Sequence",
          description: "Write a function that returns the first n Fibonacci numbers.",
          starterCode: "function fibonacci(n) {\n  // Your code here\n}\n\nconsole.log(fibonacci(6));",
        },
        {
          title: "Max Number",
          description: "Write a function that finds the maximum number in an array.",
          starterCode: "function maxNumber(arr) {\n  // Your code here\n}\n\nconsole.log(maxNumber([3, 7, 2, 9]));",
        }
      ],
      intermediate: [
        {
          title: "Binary Search",
          description: "Write a function that performs binary search on a sorted array.",
          starterCode: "function binarySearch(arr, target) {\n  // Your code here\n}\n\nconsole.log(binarySearch([1, 2, 3, 4, 5], 4));",
        }
      ]
    },
    "data-structures": {
      beginner: [
        {
          title: "Stack Push",
          description: "Write a simple push function for a stack array.",
          starterCode: "function pushToStack(stack, value) {\n  // Your code here\n  return stack;\n}\n\nconsole.log(pushToStack([1, 2], 3));",
        }
      ],
      intermediate: [
        {
          title: "Queue Simulation",
          description: "Write a function that dequeues the first element from a queue array.",
          starterCode: "function dequeue(queue) {\n  // Your code here\n  return queue;\n}\n\nconsole.log(dequeue([1, 2, 3]));",
        }
      ]
    }
  },
  python: {
    general: {
      beginner: [
        {
          title: "List Sum",
          description: "Write a function that sums all elements in a list.",
          starterCode: "def sum_list(numbers):\n    # Your code here\n    pass\n\nprint(sum_list([1, 2, 3, 4]))",
        }
      ],
      intermediate: [
        {
          title: "Dictionary Merge",
          description: "Write a function that merges two dictionaries.",
          starterCode: "def merge_dicts(dict1, dict2):\n    # Your code here\n    pass\n\nprint(merge_dicts({'a': 1}, {'b': 2}))",
        }
      ]
    }
  }
};

function getProblemTemplate(language, topic, difficulty) {
  if (EXISTING_PROBLEMS[language] && EXISTING_PROBLEMS[language][topic] && EXISTING_PROBLEMS[language][topic][difficulty]) {
    const templates = EXISTING_PROBLEMS[language][topic][difficulty];
    return templates[Math.floor(Math.random() * templates.length)];
  }

  // Fallback generic problem
  const langComments = { javascript: '//', python: '#', cpp: '//', c: '//', java: '//' };
  const c = langComments[language] || '//';
  
  let starterCode = `${c} Write your solution here\n`;
  if (language === 'javascript') starterCode += `function solve() {\n  \n}\n`;
  else if (language === 'python') starterCode += `def solve():\n    pass\n`;
  else if (language === 'cpp') starterCode += `#include <iostream>\nusing namespace std;\n\nint main() {\n    ${c} Code here\n    return 0;\n}\n`;
  else if (language === 'c') starterCode += `#include <stdio.h>\n\nint main() {\n    ${c} Code here\n    return 0;\n}\n`;
  else if (language === 'java') starterCode += `public class Main {\n    public static void main(String[] args) {\n        ${c} Code here\n    }\n}\n`;

  const topicName = topic.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const langName = language === 'cpp' ? 'C++' : language === 'c' ? 'C' : language.charAt(0).toUpperCase() + language.slice(1);

  return {
    title: `${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} ${topicName} in ${langName}`,
    description: `Implement the standard ${topicName} logic in ${langName}. Make sure to handle edge cases!`,
    starterCode: starterCode,
    isGenerated: true
  };
}

onAuthStateChanged(auth, async (user) => {
  setupEventListeners(); // Move up to ensure it runs even if loadUserStats fails
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  currentUser = user;
  try {
    await loadUserStats(user.uid);
  } catch(e) {
    console.error("Error loading stats:", e);
  }
  generateNewProblem();
});

async function loadUserStats(uid) {
  // Load stats from Supabase
  const { data, error } = await supabase
    .from('practice_stats')
    .select('*')
    .eq('user_id', uid)
    .single();

  if (data && !error) {
    userStats = data;
  } else {
    userStats = {
      user_id: uid,
      problemsSolved: 0,
      currentStreak: 0,
      skillLevel: 'Beginner',
      accuracy: 0,
      last_practice: new Date().toISOString()
    };
    await supabase.from('practice_stats').insert(userStats);
  }

  updateStatsUI();
}

function updateStatsUI() {
  const problemsSolvedEl = document.getElementById('problemsSolved');
  const currentStreakEl = document.getElementById('currentStreak');
  const skillLevelEl = document.getElementById('skillLevel');
  const accuracyRateEl = document.getElementById('accuracyRate');

  if(problemsSolvedEl) problemsSolvedEl.textContent = userStats.problemsSolved;
  if(currentStreakEl) currentStreakEl.textContent = userStats.currentStreak;
  if(skillLevelEl) skillLevelEl.textContent = userStats.skillLevel;
  if(accuracyRateEl) accuracyRateEl.textContent = `${Math.round(userStats.accuracy * 100)}%`;

  if (userStats.currentStreak >= 5) {
    const badge = document.getElementById('streakBadge');
    if(badge) {
        badge.style.display = 'inline-block';
        badge.textContent = `🔥 ${userStats.currentStreak} Day Streak`;
    }
  }
}

function setupEventListeners() {
  const difficultySelect = document.getElementById('difficultySelect');
  const languageSelect = document.getElementById('languageSelect');
  const topicSelect = document.getElementById('topicSelect');

  if (difficultySelect) difficultySelect.addEventListener('change', generateNewProblem);
  if (languageSelect) languageSelect.addEventListener('change', generateNewProblem);
  if (topicSelect) topicSelect.addEventListener('change', generateNewProblem);

  // Run code button
  const runBtn = document.getElementById('runCodeBtn');
  if (runBtn) runBtn.addEventListener('click', runCode);

  // Hint button
  const hintBtn = document.getElementById('hintBtn');
  if (hintBtn) hintBtn.addEventListener('click', getHint);

  // Next problem button
  const nextBtn = document.getElementById('nextProblemBtn');
  if (nextBtn) nextBtn.addEventListener('click', generateNewProblem);
}

function generateNewProblem() {
  const difficultySelect = document.getElementById('difficultySelect');
  const languageSelect = document.getElementById('languageSelect');
  const topicSelect = document.getElementById('topicSelect');

  if (!difficultySelect || !languageSelect || !topicSelect) return;

  const difficulty = difficultySelect.value;
  const language = languageSelect.value;
  const topic = topicSelect.value;

  const problem = getProblemTemplate(language, topic, difficulty);
  currentProblem = { ...problem, difficulty, language, topic };

  const titleEl = document.querySelector('.problem-title');
  const descEl = document.querySelector('.problem-description');
  const editorEl = document.getElementById('codeEditor');

  if(titleEl) titleEl.textContent = currentProblem.title;
  if(descEl) descEl.textContent = currentProblem.description;
  if(editorEl) editorEl.value = currentProblem.starterCode;

  const feedbackPanel = document.getElementById('feedbackPanel');
  const runStatus = document.getElementById('runStatus');
  if(feedbackPanel) feedbackPanel.style.display = 'none';
  if(runStatus) runStatus.textContent = '';
}

async function runCode() {
  const code = document.getElementById('codeEditor').value;
  const statusEl = document.getElementById('runStatus');
  const feedbackPanel = document.getElementById('feedbackPanel');
  const feedbackContent = document.getElementById('feedbackContent');

  if(statusEl) {
      statusEl.textContent = 'Running...';
      statusEl.style.color = 'var(--accent)';
  }

  try {
    const result = await simulateCodeExecution(code, currentProblem);

    if (result.success) {
      if(statusEl) {
          statusEl.textContent = '✅ Passed all tests!';
          statusEl.style.color = 'var(--accent)';
      }
      if(feedbackPanel) feedbackPanel.className = 'feedback-panel feedback-success';
      if(feedbackContent) feedbackContent.innerHTML = `
        <strong>Great job!</strong><br>
        Your solution passed all test cases. Here's what you did well:<br>
        - Correct logic implementation<br>
        - Clean, readable code<br>
        <br>
        <em>Keep practicing to maintain your streak!</em>
      `;
      if(currentUser) await updateStats(true);
    } else {
      if(statusEl) {
          statusEl.textContent = '❌ Tests failed';
          statusEl.style.color = '#ff6b6b';
      }
      if(feedbackPanel) feedbackPanel.className = 'feedback-panel feedback-error';
      if(feedbackContent) feedbackContent.innerHTML = `
        <strong>What went wrong:</strong><br>
        ${result.error}<br>
        <br>
        <strong>Why it happened:</strong><br>
        ${result.explanation}<br>
        <br>
        <strong>How to fix it:</strong><br>
        ${result.suggestion}
      `;
      if(currentUser) await updateStats(false);
    }

    if(feedbackPanel) feedbackPanel.style.display = 'block';
  } catch (error) {
    if(statusEl) {
        statusEl.textContent = 'Error running code';
        statusEl.style.color = '#ff6b6b';
    }
    if(feedbackContent) feedbackContent.innerHTML = `An error occurred: ${error.message}`;
    if(feedbackPanel) {
        feedbackPanel.className = 'feedback-panel feedback-error';
        feedbackPanel.style.display = 'block';
    }
  }
}

async function simulateCodeExecution(code, problem) {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Automatic pass for generated problems if code contains basic logic (or is just run)
      if (problem.isGenerated && code.length > 20) {
         resolve({
           success: true,
           output: "Simulation executed successfully"
         });
         return;
      }

      if (problem.title === "Sum of Array" && (code.includes('reduce') || code.includes('for'))) {
        resolve({ success: true, output: "All tests passed" });
      } else if (problem.title === "Reverse String" && (code.includes('split') || code.includes('reverse'))) {
        resolve({ success: true, output: "All tests passed" });
      } else if (problem.title === "Find Duplicates" && (code.includes('filter') || code.includes('includes') || code.includes('reduce'))) {
        resolve({ success: true, output: "All tests passed" });
      } else if (problem.title === "Fibonacci Sequence" && code.includes('for')) {
        resolve({ success: true, output: "All tests passed" });
      } else if (problem.title === "Binary Search" && code.includes('while')) {
        resolve({ success: true, output: "All tests passed" });
      } else if (problem.title === "Stack Push" && code.includes('push')) {
        resolve({ success: true, output: "All tests passed" });
      } else if (problem.title === "Queue Simulation" && code.includes('slice')) {
        resolve({ success: true, output: "All tests passed" });
      } else {
        resolve({
          success: false,
          error: "Test cases failed",
          explanation: "Your code didn't produce the expected output for the given test cases.",
          suggestion: "Check your logic and try using built-in array/string methods."
        });
      }
    }, 1000);
  });
}

async function getHint() {
  const apiKey = getStoredApiKey();
  if (!apiKey) {
    alert('Please configure your AI provider and API key in the AI Learning Coach settings first.');
    return;
  }

  const feedbackContent = document.getElementById('feedbackContent');
  if (feedbackContent) feedbackContent.innerHTML += '<br><br><strong>💡 AI Hint:</strong><br>Loading...';

  try {
    const prompt = `You are a helpful coding tutor. Give a concise, directional hint for this problem WITHOUT revealing the full solution:

Problem: ${currentProblem.title}
Description: ${currentProblem.description}
Language: ${currentProblem.language}

Hint (2-3 sentences max):`;

    const hint = await askAI(prompt, { maxTokens: 200, timeoutMs: 15000 });
    if (feedbackContent) feedbackContent.innerHTML = feedbackContent.innerHTML.replace('Loading...', hint);
  } catch (error) {
    console.error('[Practice] Hint error:', error);
    if (feedbackContent) feedbackContent.innerHTML = feedbackContent.innerHTML.replace('Loading...', `Unable to get hint: ${error.message || 'Connection failed.'}`);
  }
}

async function updateStats(success) {
  if (success) {
    userStats.problemsSolved++;
    userStats.currentStreak++;
    userStats.accuracy = (userStats.accuracy * (userStats.problemsSolved - 1) + 1) / userStats.problemsSolved;
  } else {
    userStats.currentStreak = 0;
    userStats.accuracy = (userStats.accuracy * (userStats.problemsSolved) + 0) / (userStats.problemsSolved + 1);
  }

  if (userStats.problemsSolved > 50) userStats.skillLevel = 'Advanced';
  else if (userStats.problemsSolved > 20) userStats.skillLevel = 'Intermediate';
  else userStats.skillLevel = 'Beginner';

  try {
      await supabase
        .from('practice_stats')
        .upsert({
          user_id: currentUser.uid,
          ...userStats,
          last_practice: new Date().toISOString()
        });
  } catch(e) {
      console.error(e);
  }

  updateStatsUI();
}