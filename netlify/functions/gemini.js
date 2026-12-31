// Fonction serveur Netlify : relaie les appels de l'app vers l'API Google Gemini
// (niveau gratuit) en y ajoutant la clé secrète côté serveur — jamais exposée
// au navigateur.
//
// La clé doit être définie comme variable d'environnement GEMINI_API_KEY dans
// les réglages du site Netlify (Site settings > Environment variables),
// jamais écrite ici en dur. Obtenez une clé gratuite sur https://aistudio.google.com/apikey

const GEMINI_MODEL = "gemini-2.5-flash";

exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Méthode non autorisée" };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "GEMINI_API_KEY n'est pas configurée sur le serveur." })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const message = (body.messages && body.messages[0]) || { content: "" };

    // Convertit le format de message (style Anthropic) utilisé par l'app
    // en "parts" Gemini : texte simple, ou tableau de blocs texte/image.
    const parts = [];
    if (typeof message.content === "string") {
      parts.push({ text: message.content });
    } else if (Array.isArray(message.content)) {
      for (const block of message.content) {
        if (block.type === "text") {
          parts.push({ text: block.text });
        } else if (block.type === "image") {
          parts.push({
            inline_data: {
              mime_type: block.source.media_type,
              data: block.source.data
            }
          });
        }
      }
    }

    const geminiBody = {
      contents: [{ role: "user", parts }],
      generationConfig: {
        maxOutputTokens: Math.max(body.max_tokens || 0, 4000),
        temperature: 0.7
      }
    };

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(geminiBody)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const message = (data && data.error && data.error.message) || "Erreur de l'API Gemini.";
      return { statusCode: response.status, body: JSON.stringify({ error: message }) };
    }

    const candidate = data.candidates && data.candidates[0];

    if (candidate && candidate.finishReason === "MAX_TOKENS") {
      return {
        statusCode: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ error: "La réponse générée était trop longue et a été coupée. Réessayez." })
      };
    }
    if (!candidate || !candidate.content) {
      const reason = (candidate && candidate.finishReason) || "inconnue";
      return {
        statusCode: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ error: `Aucune réponse exploitable de Gemini (raison : ${reason}).` })
      };
    }

    const text = candidate.content.parts
      ? candidate.content.parts.map((p) => p.text || "").join("\n")
      : "";

    // Réponse reformatée dans le style attendu par l'app (compatible avec le
    // code client existant, quel que soit le fournisseur derrière le proxy).
    return {
      statusCode: 200,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ content: [{ type: "text", text }] })
    };
  } catch (err) {
    return {
      statusCode: 502,
      body: JSON.stringify({ error: "Impossible de contacter l'API Gemini.", details: String(err) })
    };
  }
};
