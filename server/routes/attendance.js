const express      = require('express');
const router       = express.Router();
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const ctrl         = require('../controllers/attendanceController');

router.get(  '/:request_id', authenticate, authorize('class_teacher'), ctrl.getForRequest);
router.post( '/',            authenticate, authorize('class_teacher'), ctrl.markAttendance);

module.exports = router;
