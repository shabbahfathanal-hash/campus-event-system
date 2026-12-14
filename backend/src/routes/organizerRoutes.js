import { Router } from 'express';
import {
  addEventScanner,
  createEvent,
  deleteEvent,
  deleteEventScanner,
  exportAttendanceExcel,
  getEventRegistrations,
  getOrganizerDashboard,
  issueBulkCertificates,
  listEventScanners,
  updateEvent,
  updateRegistrationStatus,
} from '../controllers/organizerController.js';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.js';
import { uploadPoster } from '../middlewares/upload.js';

const router = Router();

router.use(authenticateJWT, authorizeRoles('organizer'));

router.get('/dashboard', getOrganizerDashboard);

router.post('/events', uploadPoster.single('poster'), createEvent);
router.put('/events/:id', uploadPoster.single('poster'), updateEvent);
router.delete('/events/:id', deleteEvent);

router.get('/events/:eventId/scanners', listEventScanners);
router.post('/events/:eventId/scanners', addEventScanner);
router.delete('/events/:eventId/scanners/:scannerId', deleteEventScanner);

router.get('/events/:eventId/registrations', getEventRegistrations);
router.patch('/events/:eventId/registrations/:regId', updateRegistrationStatus);
router.get('/events/:eventId/export', exportAttendanceExcel);
router.post('/events/:eventId/certificates/issue', issueBulkCertificates);

export default router;
