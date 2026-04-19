const express = require('express');
const router = express.Router();
const {
  getShifts, getShift, createShift, updateShift, deleteShift, getCalendarShifts,
} = require('../controllers/shift.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { validate, createShiftSchema, updateShiftSchema } = require('../validators');

router.use(protect);

router.get('/calendar', getCalendarShifts);
router.get('/', getShifts);
router.post('/', authorize('admin', 'manager'), validate(createShiftSchema), createShift);
router.get('/:id', getShift);
router.put('/:id', authorize('admin', 'manager'), validate(updateShiftSchema), updateShift);
router.delete('/:id', authorize('admin', 'manager'), deleteShift);

module.exports = router;
