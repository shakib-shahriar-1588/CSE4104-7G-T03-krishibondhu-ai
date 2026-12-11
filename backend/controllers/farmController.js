const FarmRecord = require('../models/FarmRecord');

const createRecord = async (req, res) => {
  try {
    const record = await FarmRecord.create({ 
      user_id: req.user._id,
      crop_name: req.body.crop_name,
      field_name: req.body.field_name,
      area_decimal: req.body.area_decimal,
      sowing_date: req.body.sowing_date
    }); 
    res.status(201).json(record);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create record' });
  }
};

const getRecords = async (req, res) => {
  try {
    const records = await FarmRecord.find({ user_id: req.user._id }).sort({ created_at: -1 });
    res.status(200).json(records);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch records' });
  }
};

// NEW: Update a record (Edit or Mark Complete)
const updateRecord = async (req, res) => {
  try {
    const record = await FarmRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });
    if (record.user_id.toString() !== req.user._id.toString()) return res.status(401).json({ message: 'Not authorized' });

    record.crop_name = req.body.crop_name || record.crop_name;
    record.field_name = req.body.field_name || record.field_name;
    record.area_decimal = req.body.area_decimal || record.area_decimal;
    record.sowing_date = req.body.sowing_date || record.sowing_date;
    record.status = req.body.status || record.status;

    const updatedRecord = await record.save();
    res.status(200).json(updatedRecord);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update record' });
  }
};

const deleteRecord = async (req, res) => {
  try {
    const record = await FarmRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });
    if (record.user_id.toString() !== req.user._id.toString()) return res.status(401).json({ message: 'Not authorized' });

    await record.deleteOne();
    res.status(200).json({ message: 'Record deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete record' });
  }
};

module.exports = { createRecord, getRecords, updateRecord, deleteRecord };