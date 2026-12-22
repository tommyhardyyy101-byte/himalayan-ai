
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
          return Response.json({
            error: "Message must be 1–4000 characters"
          }, { status: 400 });
        }

        let response;
        let data;

        for (let attempt = 0; attempt < 3; attempt++) {
          response = await fetch(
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
                    text:
                      "You are Himalayan AI, a helpful business assistant for hotels, homestays, resorts and travel agencies. Give clear, practical answers. Do not claim to make bookings or payments. User message: " + message
                  }]
                }]
              })
            }
          );

          data = await response.json();

          if (response.ok) break;

          if (![429, 500, 502, 503, 504].includes(response.status)) {
            break;
          }

          if (attempt < 2) {
            await new Promise(resolve =>
              setTimeout(resolve, 1000 * (attempt + 1))
            );
          }
        }

        if (!response.ok) {
          return Response.json({
            error: "Google AI error (" + response.status + "): " +
              (data.error?.message || "Please try again later.")
          }, { status: 502 });
        }

        const reply = data.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("") || "Sorry, I couldn't generate a response.";

        return Response.json({ reply });

      } catch (error) {
        return Response.json({
          error: "Request failed. Please try again."
        }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
