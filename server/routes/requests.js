const express      = require('express');
const router       = express.Router();
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const reqCtrl      = require('../controllers/requestController');
const appCtrl      = require('../controllers/approvalController');

const ALL_ROLES = ['student', 'activity_incharge', 'year_incharge', 'hod', 'class_teacher', 'event_coordinator', 'admin'];

router.get(  '/',     authenticate, authorize(ALL_ROLES),          reqCtrl.list);
router.post( '/',     authenticate, authorize('student'),          reqCtrl.create);
router.get(  '/:id',  authenticate, authorize(ALL_ROLES),          reqCtrl.getById);
router.put(  '/:id',  authenticate, authorize('student'),          reqCtrl.update);
router.post( '/:id/decision', authenticate,
  authorize(['activity_incharge', 'year_incharge', 'hod', 'event_coordinator']), appCtrl.decide);

module.exports = router;
