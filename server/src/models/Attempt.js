import mongoose from 'mongoose';
const AttemptSchema = new mongoose.Schema({ caseId: { type: mongoose.Schema.Types.ObjectId, index: true }, sessionId: String, theoryId: String, reasoning: String, correct: Boolean, score: Number, cluesReferenced: [String] }, { timestamps: { createdAt: true, updatedAt: false } });
export default mongoose.models.Attempt || mongoose.model('Attempt', AttemptSchema);
