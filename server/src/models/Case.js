import mongoose from 'mongoose';
const CaseSchema = new mongoose.Schema({ sessionId: { type: String, index: true }, seedScenario: String, difficulty: String, calmMode: Boolean, status: String, generationStep: String, warningAcknowledged: Boolean, progress: mongoose.Schema.Types.Mixed, publicCase: mongoose.Schema.Types.Mixed, secret: { type: mongoose.Schema.Types.Mixed, select: false } }, { timestamps: true });
export default mongoose.models.Case || mongoose.model('Case', CaseSchema);
