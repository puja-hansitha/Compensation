const express      = require('express');
const router       = express.Router();
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const ctrl         = require('../controllers/attendanceController');

// Must come before /:request_id to avoid being swallowed by that param route
router.get(  '/summary/my-class',              authenticate, authorize('class_teacher'), ctrl.getClassSummary);
router.post( '/acknowledge/:request_id',       authenticate, authorize('class_teacher'), ctrl.acknowledgeRequest);

router.get(  '/:request_id', authenticate, authorize('class_teacher'), ctrl.getForRequest);
router.post( '/',            authenticate, authorize('class_teacher'), ctrl.markAttendance);

module.exports = router;
