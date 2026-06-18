import { v4 as uuidv4 } from 'uuid';
import OpenAI from 'openai';
import { KnowledgeChunk } from '../../models/KnowledgeChunk.js';
import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';

let openaiClient: OpenAI | null = null;

function getOpenAI(): OpenAI | null {
  if (!env.OPENAI_API_KEY) return null;
  if (!openaiClient) openaiClient = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  return openaiClient;
}

const CHUNK_SIZE = 500;
const CHUNK_OVERLAP = 50;

function chunkText(text: string): string[] {
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + CHUNK_SIZE, text.length);
    chunks.push(text.slice(start, end).trim());
    start = end - CHUNK_OVERLAP;
    if (start >= end) break;
  }
  return chunks.filter(c => c.length > 20);
}

async function embedText(text: string): Promise<number[]> {
  const client = getOpenAI();
  if (!client) return [];
  const response = await client.embeddings.create({
    model: 'text-embedding-3-small',
    input: text,
  });
  return response.data[0]?.embedding ?? [];
}

// Keyword-based scoring used when no OpenAI key is available
function keywordScore(query: string, text: string): number {
  const qWords = query.toLowerCase().split(/\W+/).filter(w => w.length > 2);
  const tLower = text.toLowerCase();
  if (qWords.length === 0) return 0;
  const matches = qWords.filter(w => tLower.includes(w)).length;
  return matches / qWords.length;
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    normA += a[i]! ** 2;
    normB += b[i]! ** 2;
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB) || 1);
}

export async function ingestDocument(filename: string, text: string): Promise<string> {
  const docId = uuidv4();
  const chunks = chunkText(text);

  logger.info('Ingesting document', { filename, chunks: chunks.length });

  const hasOpenAI = !!getOpenAI();
  const docs = await Promise.all(
    chunks.map(async (chunkText, i) => {
      const embedding = hasOpenAI ? await embedText(chunkText) : [];
      return { docId, filename, text: chunkText, embedding, chunkIndex: i };
    }),
  );

  await KnowledgeChunk.insertMany(docs);
  logger.info('Document ingested', { docId, filename, chunks: docs.length });

  return docId;
}

export async function retrieveRelevantChunks(
  query: string,
  topK = 3,
): Promise<Array<{ text: string; filename: string; score: number }>> {
  const count = await KnowledgeChunk.countDocuments();
  if (count === 0) return [];

  const allChunks = await KnowledgeChunk.find({}, { text: 1, filename: 1, embedding: 1 }).lean();
  if (allChunks.length === 0) return [];

  const queryEmbedding = await embedText(query);
  const useEmbeddings = queryEmbedding.length > 0;

  const scored = allChunks
    .map(chunk => ({
      text: chunk.text,
      filename: chunk.filename,
      score: useEmbeddings
        ? cosineSimilarity(queryEmbedding, chunk.embedding)
        : keywordScore(query, chunk.text),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .filter(c => c.score > (useEmbeddings ? 0.3 : 0.1));

  return scored;
}

export async function deleteDocument(docId: string): Promise<void> {
  await KnowledgeChunk.deleteMany({ docId });
  logger.info('Document deleted', { docId });
}

export async function listDocuments(): Promise<Array<{ docId: string; filename: string; chunks: number; createdAt: Date }>> {
  const result = await KnowledgeChunk.aggregate([
    {
      $group: {
        _id: '$docId',
        filename: { $first: '$filename' },
        chunks: { $sum: 1 },
        createdAt: { $min: '$createdAt' },
      },
    },
    { $sort: { createdAt: -1 } },
    { $project: { _id: 0, docId: '$_id', filename: 1, chunks: 1, createdAt: 1 } },
  ]);
  return result;
}
