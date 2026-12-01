const SavedRecommendation = require('../models/SavedRecommendation');

// @desc    Save an advice
const saveAdvice = async (req, res) => {
  try {
    console.log("Saving advice for user:", req.user._id);
    const { content } = req.body;
    
    if (!content) {
      console.log("Error: No content provided");
      return res.status(400).json({ message: 'Content is required' });
    }

    const saved = await SavedRecommendation.create({
      user_id: req.user._id,
      content
    });
    
    console.log("Saved successfully:", saved._id);
    res.status(201).json(saved);
  } catch (error) {
    console.error("Save Error:", error);
    res.status(500).json({ message: 'Failed to save advice', error: error.message });
  }
};

// @desc    Get all saved advice
const getSavedAdvice = async (req, res) => {
  try {
    const saved = await SavedRecommendation.find({ user_id: req.user._id }).sort({ created_at: -1 });
    res.status(200).json(saved);
  } catch (error) {
    console.error("Fetch Error:", error);
    res.status(500).json({ message: 'Failed to fetch saved advice' });
  }
};

// @desc    Delete an advice
const deleteSavedAdvice = async (req, res) => {
  try {
    const saved = await SavedRecommendation.findById(req.params.id);
    
    if (!saved) return res.status(404).json({ message: 'Not found' });
    if (saved.user_id.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await saved.deleteOne();
    res.status(200).json({ message: 'Deleted successfully' });
  } catch (error) {
    console.error("Delete Error:", error);
    res.status(500).json({ message: 'Failed to delete' });
  }
};

module.exports = { saveAdvice, getSavedAdvice, deleteSavedAdvice };