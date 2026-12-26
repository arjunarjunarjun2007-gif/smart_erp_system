const express = require('express');
const router = express.Router();
const {
  getCompanies,
  createCompany,
  updateCompany,
  deleteCompany
} = require('../controllers/placementController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);

router.get('/', getCompanies);
router.post('/', authorize('placement_officer', 'admin'), createCompany);
router.put('/:id', authorize('placement_officer', 'admin'), updateCompany);
router.delete('/:id', authorize('placement_officer', 'admin'), deleteCompany);

module.exports = router;
