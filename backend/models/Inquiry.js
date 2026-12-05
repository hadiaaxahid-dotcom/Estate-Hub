const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    agent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['Message', 'Visit'], default: 'Message' },
    requestedVisitAt: { type: Date, default: null },
    visitStatus: { type: String, enum: ['Requested', 'Confirmed', 'Declined'], default: null },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ['New', 'Contacted', 'In Progress', 'Closed'], default: 'New', index: true },
    response: { type: String, trim: true, maxlength: 2000, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Inquiry', inquirySchema);
