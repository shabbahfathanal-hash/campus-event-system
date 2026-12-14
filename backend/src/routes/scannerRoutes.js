import { Router } from 'express';
import {
  checkinParticipant,
  getScannerEventInfo,
  getScannerHistory,
  scannerAuth,
} from '../controllers/scannerController.js';
import { authenticateScannerJWT } from '../middlewares/auth.js';

const router = Router();

router.get('/event/:eventId', getScannerEventInfo);
router.post('/auth', scannerAuth);
router.post('/checkin', authenticateScannerJWT, checkinParticipant);
router.get('/history', authenticateScannerJWT, getScannerHistory);

export default router;
