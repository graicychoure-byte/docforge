exports.handler = async function (event) {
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

  try {
    const { prompt, systemPrompt } = JSON.parse(event.body);

    if (!prompt) {
      return { statusCode: 400, headers, body: "Missing prompt" };
    }

    // OpenRouter API — free model, no cost
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "HTTP-Referer": process.env.SITE_URL || "https://docforge.netlify.app",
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
      const err = await response.json();
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({ error: err.error?.message || "API error" }),
      };
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "";

    return { statusCode: 200, headers, body: text };

  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message }),
    };
  }
};