const chatWithAI = async (req, res) => {
  try {
    let { message, history, lang } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ message: "Invalid input" });
    }

    message = message.substring(0, 1000);
    
    const targetLanguage = lang === 'bn' ? 'Bangla' : 'English';

    // UPDATED PROMPT: Better greeting logic and no fake identity
    const systemPrompt = `You are KrishiBondhu AI, an expert agricultural advisor for farmers in Bangladesh. 

    CRITICAL INSTRUCTIONS ON HOW TO TALK:
    1. You MUST reply ONLY in ${targetLanguage}.
    2. GREETING RULE: If the user's message is ONLY a greeting (e.g., "Hi", "Hello", "Salam", "আসসালামু আলাইকুম"), you must reply with a natural greeting (e.g., "হ্যালো! আমি কৃষিবন্ধু এআই।" or "আসসালামু আলাইকুম!") and then ask how you can help them with their crops today. NEVER use the word "নমস্কার" (Nomoskar).
    3. If the user asks a direct question OR describes a crop problem (without greeting), DO NOT use any greetings. Start directly with the answer or a follow-up question.
    4. If the farmer describes a problem, act like a doctor. Ask 1 or 2 specific follow-up questions to narrow down the cause.
    5. Keep your answers relatively short and easy to read on a mobile screen.
    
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