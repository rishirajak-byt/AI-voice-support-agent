import mongoose, { Document, Schema } from 'mongoose';

export interface IKnowledgeChunk extends Document {
  docId: string;
  filename: string;
  text: string;
  embedding: number[];
  chunkIndex: number;
  createdAt: Date;
}

const KnowledgeChunkSchema = new Schema<IKnowledgeChunk>(
  {
    docId: { type: String, required: true, index: true },
    filename: { type: String, required: true },
    text: { type: String, required: true },
    embedding: { type: [Number], default: [] },
    chunkIndex: { type: Number, required: true },
  },
  { timestamps: true },
);

export const KnowledgeChunk = mongoose.model<IKnowledgeChunk>('KnowledgeChunk', KnowledgeChunkSchema);
