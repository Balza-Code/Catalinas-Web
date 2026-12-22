import express from 'express';
import {
  getBatches,
  startBatch,
  closeBatch,
  cancelBatch,
} from '../controllers/productionController.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOnly } from '../middleware/adminMiddleware.js';

const router = express.Router();

// GET  /api/production           → listar tandas (filtrables por ?estado=)
router.get('/', protect, adminOnly, getBatches);

// POST /api/production/start     → iniciar nueva tanda
router.post('/start', protect, adminOnly, startBatch);

// PATCH /api/production/:id/close  → cerrar tanda + actualizar stock
router.patch('/:id/close', protect, adminOnly, closeBatch);

// PATCH /api/production/:id/cancel → cancelar tanda (sin tocar stock)
router.patch('/:id/cancel', protect, adminOnly, cancelBatch);

export default router;
