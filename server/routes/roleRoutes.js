const express = require('express');
const router = express.Router();
const {
  getRoles,
  createRole,
  updateRole,
  deleteRole,
  assignRole
} = require('../controllers/roleController');
const { protect, checkPermission } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', getRoles);
router.post('/', checkPermission('rbac:create', 'rbac_management'), createRole);
router.put('/:id', checkPermission('rbac:edit', 'rbac_management'), updateRole);
router.delete('/:id', checkPermission('rbac:delete', 'rbac_management'), deleteRole);
router.post('/:id/assign', checkPermission('rbac:assign', 'rbac_management'), assignRole);

module.exports = router;
