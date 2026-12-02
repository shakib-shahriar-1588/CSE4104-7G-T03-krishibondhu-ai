const chatWithAI = async (req, res) => {
  try {
    let { message, history, lang } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ message: "Invalid input" });
    }

    message = message.substring(0, 1000);
    
    // Force the language based on the frontend toggle
    const targetLanguage = lang === 'bn' ? 'Bangla' : 'English';

    const systemPrompt = `You are KrishiBondhu AI, an expert agricultural advisor for farmers in Bangladesh. 
    You have access to the recent chat history. Use it to answer follow-up questions accurately.
    
    CRITICAL INSTRUCTION: You MUST reply in ${targetLanguage}. Even if the user asks the question in another language, you must translate your answer and reply ONLY in ${targetLanguage}.
    
    IMPORTANT FORMATTING RULES:
    1. Do NOT write long paragraphs. 
    2. Use clear numbered lists (1, 2, 3) or bullet points for all steps and solutions.
    3. Do NOT use any greetings (e.g., Nomoskar, Hello).
    4. ONLY add this disclaimer at the very end IF your advice involves applying pesticides, insecticides, or chemicals: "AI suggestion: Confirm with your Upazila Agriculture Officer before using pesticides."
    5. If the advice is general, DO NOT include the disclaimer.`;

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