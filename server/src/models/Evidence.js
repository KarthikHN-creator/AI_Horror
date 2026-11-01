import mongoose from 'mongoose';
const EvidenceSchema = new mongoose.Schema({ caseId: { type: mongoose.Schema.Types.ObjectId, index: true }, planId: String, type: String, stage: Number, dreadLevel: Number, soundscape: String, title: String, description: String, foundAt: String, status: String, content: mongoose.Schema.Types.Mixed });
export default mongoose.models.Evidence || mongoose.model('Evidence', EvidenceSchema);
