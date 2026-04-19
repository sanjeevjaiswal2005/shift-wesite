const express = require('express');
const router = express.Router();
const {
  getEmployees, getEmployee, createEmployee, updateEmployee, deleteEmployee, getManagers,
} = require('../controllers/employee.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { validate, createEmployeeSchema, updateEmployeeSchema } = require('../validators');

router.use(protect);

router.get('/managers', authorize('admin', 'manager'), getManagers);
router.get('/', authorize('admin', 'manager'), getEmployees);
router.post('/', authorize('admin', 'manager'), validate(createEmployeeSchema), createEmployee);
router.get('/:id', authorize('admin', 'manager'), getEmployee);
router.put('/:id', authorize('admin', 'manager'), validate(updateEmployeeSchema), updateEmployee);
router.delete('/:id', authorize('admin'), deleteEmployee);

module.exports = router;
