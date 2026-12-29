const express      = require('express');
const router       = express.Router();
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const ctrl         = require('../controllers/adminController');

router.get(    '/users',       authenticate, authorize('admin'), ctrl.listUsers);
router.post(   '/users',       authenticate, authorize('admin'), ctrl.createUser);
router.put(    '/users/:id',   authenticate, authorize('admin'), ctrl.updateUser);
router.delete( '/users/:id',   authenticate, authorize('admin'), ctrl.deactivateUser);

router.get(    '/classes',     authenticate, authorize('admin'), ctrl.listClasses);
router.post(   '/classes',     authenticate, authorize('admin'), ctrl.createClass);

// Departments endpoint (used by the frontend's new-request form)
router.get(    '/departments', authenticate, ctrl.listDepartments);

// All authenticated users can fetch activity in-charges (needed by the new-request form)
router.get(    '/activity-incharges',  authenticate, ctrl.listActivityIncharges);

// All authenticated users can fetch event coordinators (needed by the new-request form)
router.get(    '/event-coordinators',  authenticate, ctrl.listEventCoordinators);

module.exports = router;
