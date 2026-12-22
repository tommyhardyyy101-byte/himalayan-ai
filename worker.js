export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return Response.json({ error: "POST required" }, { status: 405 });
      }

      if (!env.GEMINI_API_KEY) {
        return Response.json({ error: "AI key is not configured" }, { status: 500 });
      }

      try {
        const body = await request.json();
        const message = String(body.message || "").trim();

        if (!message || message.length > 4000) {
          return Response.json({ error: "Message must be 1–4000 characters" }, { status: 400 });
        }

        const response = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": env.GEMINI_API_KEY
            },
            body: JSON.stringify({
              contents: [{
                parts: [{
                  text: "You are Himalayan AI, a helpful business assistant for hotels, homestays, resorts and travel agencies. Give clear, practical answers. Do not claim to make bookings or payments. User message: " + message
                }]
              }]
            })
          }
        );

        const data = await response.json();

        if (!response.ok) {
          return Response.json({
  error: "Google AI error",
  google_status: response.status,
  details: data.error?.message || data.error?.status || "No details available"
}, { status: 502 });

        const reply = data.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("") || "Sorry, I couldn't generate a response.";

        return Response.json({ reply });
      } catch (error) {
        return Response.json({ error: "Invalid request or AI service error" }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
