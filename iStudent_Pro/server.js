require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Groq = require('groq-sdk');

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Serve static files
app.use(express.static(__dirname));

// Initialize Groq
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Middleware to catch Groq Errors
const handleGroqError = (err, res) => {
  console.error("Groq Error Caught:", err.message);
  
  // Classification of errors for professional UI
  const isQuota = err.status === 429 || 
                  err.message.includes('quota') || 
                  err.message.includes('rate_limit') ||
                  err.code === 'rate_limit_exceeded';

  if (isQuota) {
    return res.status(429).json({
      error_type: "capacity_reached",
      message: "Neural capacity reached. Please try again shortly."
    });
  }

  res.status(500).json({
    error_type: "internal_error",
    message: "Protocol interruption. Our architects have been notified."
  });
};

// 1. Chat Completion Route
app.post('/api/ai/chat', async (req, res) => {
  try {
    const { messages, user_context } = req.body;
    const ctx = user_context || {};

    // Inject user context into system prompt
    const systemPrompt = `
      You are the iStudent AI Learning Coach, an advanced neural mentor.
      User Profile: ${JSON.stringify(ctx)}
      Interests: ${ctx.interests || 'Technology'}
      Goal: ${ctx.career_goal || 'Professional Success'}
      Always use analogies from their interests to explain concepts.
      Style: Encouraging, professional, futuristic, concise.
      Formatting: Use Markdown, bold key terms, and provide code blocks where applicable.
    `;

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        ...messages
      ],
      model: "llama-3.3-70b-versatile",
      temperature: 0.7,
      max_tokens: 1024,
    });

    res.json({ content: chatCompletion.choices[0].message.content });
  } catch (err) {
    handleGroqError(err, res);
  }
});

// 2. Roadmap Generation Route
app.post('/api/ai/roadmap', async (req, res) => {
  try {
    const { goal, current_level, interests } = req.body;
    
    const prompt = `
      Generate a professional 5-step career roadmap for a student.
      Goal: ${goal}
      Level: ${current_level}
      Interests: ${interests}
      
      Return ONLY a JSON object with this structure:
      {
        "title": "Roadmap Title",
        "steps": [
          { "title": "Step 1", "description": "...", "estimated_days": 15 },
          ...
        ]
      }
    `;

    const completion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" }
    });

    res.json(JSON.parse(completion.choices[0].message.content));
  } catch (err) {
    handleGroqError(err, res);
  }
});

// 3. Skill Analysis Route
app.post('/api/ai/analyze', async (req, res) => {
  try {
    const { skill_data } = req.body;
    const prompt = `Analyze this skill profile and provide 3 futuristic growth insights: ${JSON.stringify(skill_data)}`;
    
    const completion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama-3.3-70b-versatile",
    });

    res.json({ analysis: completion.choices[0].message.content });
  } catch (err) {
    handleGroqError(err, res);
  }
});

// Start Server
app.listen(port, () => {
  console.log(`iStudent Intelligence Gateway running on port ${port}`);
});
