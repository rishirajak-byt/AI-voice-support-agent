import { Request, Response } from 'express';
import path from 'path';
import { createRequire } from 'module';
import mammoth from 'mammoth';
import { ingestDocument, deleteDocument, listDocuments } from '../services/rag/rag.service.js';
import { logger } from '../utils/logger.js';

const require = createRequire(import.meta.url);

async function extractText(buffer: Buffer, filename: string): Promise<string> {
  const ext = path.extname(filename).toLowerCase();

  if (ext === '.pdf') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfParse = require('pdf-parse') as (buf: Buffer) => Promise<{ text: string }>;
    const parsed = await pdfParse(buffer);
    return parsed.text;
  }

  if (ext === '.docx') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  return buffer.toString('utf-8');
}

export async function uploadDocument(req: Request, res: Response): Promise<void> {
  const file = req.file;
  if (!file) { res.status(400).json({ error: 'No file uploaded' }); return; }

  const allowedExts = ['.pdf', '.docx', '.txt'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowedExts.includes(ext)) {
    res.status(400).json({ error: 'Only PDF, DOCX, and TXT files are supported' });
    return;
  }

  try {
    const text = await extractText(file.buffer, file.originalname);
    if (!text.trim()) { res.status(400).json({ error: 'Could not extract text from file' }); return; }

    const docId = await ingestDocument(file.originalname, text);
    res.status(201).json({ docId, filename: file.originalname, message: 'Document ingested successfully' });
  } catch (err) {
    logger.error('Document ingestion failed', { error: err instanceof Error ? err.message : err, filename: file.originalname });
    res.status(500).json({ error: 'Failed to process document' });
  }
}

export async function getDocuments(_req: Request, res: Response): Promise<void> {
  const docs = await listDocuments();
  res.json(docs);
}

export async function removeDocument(req: Request, res: Response): Promise<void> {
  const { docId } = req.params;
  await deleteDocument(docId!);
  res.json({ success: true });
}
