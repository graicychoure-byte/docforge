exports.handler = async function (event) {

  // Handle CORS preflight
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
      body: "",
    };
  }

  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "text/plain; charset=utf-8",
  };

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: "Method Not Allowed" };
  }

  // Check API key exists
  if (!process.env.OPENROUTER_API_KEY) {
    return {
      statusCode: 500,
      headers,
      body: "Server configuration error: API key not set. Please add OPENROUTER_API_KEY in Netlify environment variables.",
    };
  }

  let prompt, systemPrompt;
  try {
    const body = JSON.parse(event.body);
    prompt = body.prompt;
    systemPrompt = body.systemPrompt;
  } catch (e) {
    return { statusCode: 400, headers, body: "Invalid request body" };
  }

  if (!prompt) {
    return { statusCode: 400, headers, body: "Missing prompt" };
  }

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "HTTP-Referer": process.env.SITE_URL || "https://mydocforge.netlify.app",
        "X-Title": "DocForge",
      },
      body: JSON.stringify({
        model: "mistralai/mistral-7b-instruct:free",
        max_tokens: 2500,
        messages: [
          {
            role: "system",
            content: systemPrompt || "You are a world-class professional document writer with 20 years of experience in HR, corporate communications, executive presentation design, and business development. You create documents that are genuinely premium — specific, detailed, impactful, and ready to use. Never use generic placeholders. Always output complete, polished, ready-to-use documents."
          },
          {
            role: "user",
            content: prompt
          }
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("OpenRouter error:", errText);
      return {
        statusCode: response.status,
        headers,
        body: `OpenRouter API error: ${response.status}. Please check your API key in Netlify environment variables.`,
      };
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "";

    if (!text) {
      return { statusCode: 500, headers, body: "Empty response from model. Please try again." };
    }

    return { statusCode: 200, headers, body: text };

  } catch (err) {
    console.error("Function error:", err);
    return {
      statusCode: 500,
      headers,
      body: `Server error: ${err.message}`,
    };
  }
};