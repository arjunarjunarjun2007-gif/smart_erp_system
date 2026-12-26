const express = require('express');
const router = express.Router();
const {
  getHods,
  getHodById,
  createHod,
  updateHod,
  deleteHod,
} = require('../controllers/hodController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);

router.get('/', authorize('admin', 'hod'), getHods);
router.get('/:id', authorize('admin', 'hod'), getHodById);
router.post('/', authorize('admin'), createHod);
router.put('/:id', authorize('admin'), updateHod);
router.delete('/:id', authorize('admin'), deleteHod);

module.exports = router;
