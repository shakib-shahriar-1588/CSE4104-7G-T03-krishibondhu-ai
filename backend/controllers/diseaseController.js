const cloudinary = require('../config/cloudinary');
const streamifier = require('streamifier');
const multer = require('multer');

const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images are allowed'), false);
  }
});

const analyzeCropImage = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Please upload an image" });

    // Get language from the request body (passed from frontend)
    const lang = req.body.lang || 'bn';
    const targetLanguage = lang === 'bn' ? 'Bangla' : 'English';

    const uploadFromBuffer = (req) => {
      return new Promise((resolve, reject) => {
        const cld_upload_stream = cloudinary.uploader.upload_stream(
          { folder: "krishibondhu_scans" },
          (error, result) => {
            if (result) resolve(result);
            else reject(error);
          }
        );
        streamifier.createReadStream(req.file.buffer).pipe(cld_upload_stream);
      });
    };

    const cloudinaryResult = await uploadFromBuffer(req);
    const imageUrl = cloudinaryResult.secure_url;
    const base64Image = req.file.buffer.toString("base64");
    
    const systemPrompt = `You are KrishiBondhu AI, an expert agricultural pathologist. 
    You MUST reply in ${targetLanguage}.
    1. Identify the plant and the disease.
    2. Provide the cure/treatment using a clear numbered list (1, 2, 3).
    3. Ask 1 relevant follow-up question.
    
    IMPORTANT: Do NOT write long paragraphs. Do NOT use greetings. 
    ONLY include a pesticide disclaimer if your cure specifically requires chemical sprays.`;

    const primaryModel = 'gemini-3.5-flash-lite';
    const fallbackModel = 'gemini-3.8-flash';

    async function callGemini(modelName) {
      return await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: [{
              parts: [
                { text: "Analyze this image." },
                { inline_data: { mime_type: req.file.mimetype, data: base64Image } }
              ]
            }],
          }),
        }
      );
    }

    let response = await callGemini(primaryModel);
    if (!response.ok) response = await callGemini(fallbackModel);

    const data = await response.json();
    const aiAdvice = data.candidates?.[0]?.content?.parts?.[0]?.text || (lang === 'bn' ? "ছবিটি বিশ্লেষণ করা সম্ভব হয়নি।" : "Could not analyze the image.");

    res.status(200).json({ success: true, image_url: imageUrl, ai_analysis: aiAdvice });

  } catch (error) {
    console.error("Disease Scan Error:", error);
    res.status(500).json({ message: "Failed to analyze image." });
  }
};

module.exports = { analyzeCropImage, upload };