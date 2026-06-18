import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  getSessions,
  getSession,
  getDashboardStats,
  listConfigs,
  createConfig,
  updateConfig,
  deleteConfig,
  setActiveConfig,
  getAgentConfig,
  getVoices,
} from '../controllers/admin.controller.js';
import {
  uploadDocument,
  getDocuments,
  removeDocument,
} from '../controllers/knowledge.controller.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.use(requireAuth);

// Sessions
router.get('/sessions', getSessions);
router.get('/sessions/:sessionId', getSession);

// Stats
router.get('/stats', getDashboardStats);

// Agent configs (multi-profile)
router.get('/configs', listConfigs);
router.post('/configs', createConfig);
router.put('/configs/:id', updateConfig);
router.delete('/configs/:id', deleteConfig);
router.post('/configs/:id/activate', setActiveConfig);

// Legacy single-config endpoints (backward compat)
router.get('/config', getAgentConfig);
router.put('/config', updateConfig);

// Voices
router.get('/voices', getVoices);

// Knowledge base
router.get('/knowledge', getDocuments);
router.post('/knowledge', upload.single('file'), uploadDocument);
router.delete('/knowledge/:docId', removeDocument);

export default router;
