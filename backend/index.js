// backend/index.js
import express from "express";
import axios from "axios";
import bodyParser from "body-parser";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

const PORT = process.env.PORT || 4000;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

if (!GROQ_API_KEY) {
  console.warn("⚠️ GROQ_API_KEY not set in .env – requests will fail until you add it.");
}

// 🧠 Function to call Groq API (Llama 3)
async function callLLM(messages, max_tokens = 600, temperature = 0.3) {
  const url = "https://api.groq.com/openai/v1/chat/completions";
  const payload = {
    model: "llama-3.3-70b-versatile",
    messages,
    max_tokens,
    temperature,
  };

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${GROQ_API_KEY}`,
  };

  try {
    const response = await axios.post(url, payload, { headers });
    return response.data.choices?.[0]?.message?.content ?? "No response from Groq";
  } catch (error) {
    console.error("❌ Groq API Error:", error.response?.data || error.message);
    throw error;
  }
}

// 🧩 Build the assistant prompt
function buildPrompt(task, codeContext, selection) {
  if (task === "complete") {
    return [
      { role: "system", content: "You are a professional code assistant. Complete the code precisely." },
      { role: "user", content: `Complete the following code:\n\n${codeContext}\n\nSelected:\n${selection || "<none>"}` }
    ];
  } else if (task === "explain") {
    return [
      { role: "system", content: "You are a patient teacher who explains code step by step." },
      { role: "user", content: `Explain this code clearly:\n\n${selection || codeContext}` }
    ];
  } else if (task === "tests") {
    return [
      { role: "system", content: "You are an expert at writing tests in Jest." },
      { role: "user", content: `Write tests for this code:\n\n${codeContext}` }
    ];
  } else {
    return [
      { role: "system", content: "You are a helpful coding assistant." },
      { role: "user", content: `${task}\n\nContext:\n${codeContext}\n\nSelection:\n${selection || "<none>"}` }
    ];
  }
}

// 🛠️ API route
app.post("/api/assist", async (req, res) => {
  try {
    const { task = "complete", codeContext = "", selection = "", max_tokens = 600 } = req.body;
    const messages = buildPrompt(task, codeContext, selection);
    const result = await callLLM(messages, max_tokens);
    res.json({ ok: true, completion: result });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.response?.data || err.message });
  }
});

// 🚀 Start server
app.listen(PORT, () => {
  console.log(`✅ Groq backend running on http://localhost:${PORT}`);
});
