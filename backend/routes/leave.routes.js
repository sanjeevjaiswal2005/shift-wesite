const express = require('express');
const router = express.Router();
const { applyLeave, getLeaves, getLeave, reviewLeave, cancelLeave } = require('../controllers/leave.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { validate, createLeaveSchema, reviewLeaveSchema } = require('../validators');

router.use(protect);

router.post('/', validate(createLeaveSchema), applyLeave);
router.get('/', getLeaves);
router.get('/:id', getLeave);
router.patch('/:id/review', authorize('admin', 'manager'), validate(reviewLeaveSchema), reviewLeave);
router.patch('/:id/cancel', cancelLeave);

module.exports = router;
