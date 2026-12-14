const cloudinary = require('../config/cloudinary');
const streamifier = require('streamifier');
const multer = require('multer');

const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 3 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images are allowed'), false);
  }
});

const uploadBufferToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'krishibondhu_scans' },
      (error, result) => {
        if (result) resolve(result);
        else reject(error);
      }
    );
    streamifier.createReadStream(buffer).pipe(stream);
  });
};

const analyzeCropImage = async (req, res) => {
  try {
    const files = req.files
      ? [...(req.files.images || []), ...(req.files.image || [])]
      : [];

    if (!files.length) {
      return res.status(400).json({ message: 'Please upload an image' });
    }

    const limitedFiles = files.slice(0, 3);
    const lang = req.body.lang || 'bn';
    const targetLanguage = lang === 'bn' ? 'Bangla' : 'English';

    let history = [];
    if (req.body.history) {
      try {
        history = JSON.parse(req.body.history);
      } catch (e) {
        console.error('Failed to parse history', e);
      }
    }

    // Upload all images to Cloudinary
    const imageUrls = [];
    for (const file of limitedFiles) {
      const result = await uploadBufferToCloudinary(file.buffer);
      imageUrls.push(result.secure_url);
    }

    const imageParts = limitedFiles.map((file) => ({
      inline_data: {
        mime_type: file.mimetype,
        data: file.buffer.toString('base64')
      }
    }));

    const systemPrompt = `You are KrishiBondhu AI, an expert agricultural pathologist.
    You MUST reply in ${targetLanguage}.

    STRICT RULES:
    1. NEVER start your response with any greeting or salutation. Do NOT use the words "নমস্কার", "Nomoskar", "Hello", "Hi", "আসসালামু আলাইকুম", "Salam", or similar. Start immediately with the diagnosis.
    2. Examine the images carefully and identify the plant and the likely disease.
    3. Give a short, numbered list of treatments.
    4. At the end of your response, ask the farmer ONE relevant follow-up question to keep the conversation going.
    5. Keep the formatting clean. Do not use asterisks. Do NOT invent a human name for yourself.`;

    const contents = [];
    if (history && Array.isArray(history)) {
      history.forEach((msg) => {
        contents.push({ role: msg.role === 'user' ? 'user' : 'model', parts: msg.parts });
      });
    }

    contents.push({
      role: 'user',
      parts: [
        { text: 'Please analyze these images of my plant.' },
        ...imageParts
      ]
    });

    const primaryModel = 'gemini-3.5-flash-lite';
    const fallbackModel = 'gemini-3.8-flash';

    async function callGemini(modelName) {
      return await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': process.env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: contents
          })
        }
      );
    }

    let response = await callGemini(primaryModel);
    if (!response.ok) response = await callGemini(fallbackModel);

    const data = await response.json();
    const aiAdvice =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      (lang === 'bn' ? 'ছবিটি বিশ্লেষণ করা সম্ভব হয়নি।' : 'Could not analyze the image.');

    res.status(200).json({
      success: true,
      image_url: imageUrls[0],     // backward compatibility
      image_urls: imageUrls,        // full array (1 to 3)
      ai_analysis: aiAdvice
    });
  } catch (error) {
    console.error('Disease Scan Error:', error);
    res.status(500).json({ message: 'Failed to analyze image.' });
  }
};

module.exports = { analyzeCropImage, upload };