
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return Response.json(
          { error: "POST required" },
          { status: 405 }
        );
      }

      if (!env.GROQ_API_KEY) {
        return Response.json(
          { error: "Groq API key is not configured" },
          { status: 500 }
        );
      }

      try {
        const body = await request.json();
        const message = String(body.message || "").trim();

        if (!message || message.length > 4000) {
          return Response.json(
            { error: "Message must be 1–4000 characters" },
            { status: 400 }
          );
        }

        const response = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": "Bearer " + env.GROQ_API_KEY
            },
            body: JSON.stringify({
              model: "openai/gpt-oss-20b",
              messages: [
                {
                  role: "system",
                  content: "You are Himalayan AI, a helpful business assistant for hotels, homestays, resorts and travel agencies. Give clear, practical answers. Do not claim to make bookings or payments."
                },
                {
                  role: "user",
                  content: message
                }
              ],
              max_completion_tokens: 1024
            })
          }
        );

        const data = await response.json();

        if (!response.ok) {
          return Response.json(
            {
              error: "Groq API error (" + response.status + "): " +
                (data.error?.message || "Please try again later.")
            },
            { status: 502 }
          );
        }

        const reply =
          data.choices?.[0]?.message?.content ||
          "Sorry, I couldn't generate a response.";

        return Response.json({ reply });

      } catch (error) {
        return Response.json(
          { error: "Request failed. Please try again." },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
