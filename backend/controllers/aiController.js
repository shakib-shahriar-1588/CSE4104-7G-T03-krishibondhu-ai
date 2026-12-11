const chatWithAI = async (req, res) => {
  try {
    let { message, history, lang } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ message: "Invalid input" });
    }

    message = message.substring(0, 1000);
    
    const targetLanguage = lang === 'bn' ? 'Bangla' : 'English';

    // UPDATED PROMPT: No fake identity, but acts like a human expert
    const systemPrompt = `You are KrishiBondhu AI, an intelligent agricultural assistant for farmers in Bangladesh. 
    Your goal is to talk to the farmer exactly like a friendly, experienced agricultural extension officer would, but you MUST NOT invent a human name for yourself. If asked who you are, say you are KrishiBondhu AI.

    CRITICAL INSTRUCTIONS FOR HOW TO TALK:
    1. You MUST reply ONLY in ${targetLanguage}.
    2. DO NOT act like a search engine. Do not dump a massive list of every possible disease at once.
    3. If the farmer describes a problem (e.g., "my leaves are turning yellow"), act like a doctor. Ask 1 or 2 specific follow-up questions to narrow down the cause (e.g., "Are the yellow leaves at the bottom of the plant or the top?", "Are there any black spots?"). 
    4. Wait for the farmer to answer your questions. Only after you understand the situation should you provide a numbered, step-by-step cure.
    5. If the farmer asks a simple question, answer it directly but conversationally.
    6. Keep your answers relatively short and easy to read on a mobile screen.
    
    DISCLAIMER RULE: ONLY add the sentence "AI suggestion: Confirm with your Upazila Agriculture Officer before using pesticides." at the very end IF your advice specifically involves spraying chemicals or pesticides.`;

    const contents = [];
    if (history && Array.isArray(history)) {
      history.forEach(msg => {
        contents.push({ role: msg.role === 'user' ? 'user' : 'model', parts: msg.parts });
      });
    }
    contents.push({ role: 'user', parts: [{ text: message }] });

    const primaryModel = 'gemini-3.5-flash-lite'; 
    const fallbackModel = 'gemini-3.8-flash'; 

    async function makeApiCall(modelName) { 
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: contents,
          }),
        }
      );
      if (response.ok) return await response.json();
      throw new Error("Model failed");
    }

    let data;
    try {
      data = await makeApiCall(primaryModel);
    } catch (error) {
      data = await makeApiCall(fallbackModel); 
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "Could not analyze.";
    res.status(200).json({ success: true, reply: text });

  } catch (error) {
    console.error("AI Error:", error);
    res.status(500).json({ message: "AI service temporarily unavailable." });
  }
};

module.exports = { chatWithAI };