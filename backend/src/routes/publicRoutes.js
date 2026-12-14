import { Router } from 'express';
import {
  cancelRegistration,
  downloadCertificatePdf,
  getPublicEventById,
  listCategories,
  listPublicEvents,
  lookupTickets,
  registerForEvent,
  verifyCertificate,
} from '../controllers/publicController.js';

const router = Router();

router.get('/categories', listCategories);
router.get('/events', listPublicEvents);
router.get('/events/:id', getPublicEventById);
router.post('/events/:id/register', registerForEvent);

router.get('/tickets/lookup', lookupTickets);
router.post('/tickets/:ticketCode/cancel', cancelRegistration);

router.get('/certificates/verify/:verifyCode', verifyCertificate);
router.get('/certificates/download/:verifyCode', downloadCertificatePdf);

export default router;
