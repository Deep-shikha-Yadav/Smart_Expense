const express = require('express');
const router = express.Router();
const {
  createBudget,
  getBudgets,
  getCurrentBudget,
  updateBudget,
  deleteBudget,  // ✅ ADD
  getBudgetAlerts
} = require('../controllers/budgetController');
const { authenticate } = require('../middleware/auth');
const { validate, sanitizeInput } = require('../middleware/validation');
const { generalLimiter } = require('../middleware/rateLimiter');
const { budgetSchema } = require('../utils/validators');

// Apply middleware to all routes
router.use(authenticate);
router.use(sanitizeInput);
router.use(generalLimiter);

// Budget management
router.post('/', validate(budgetSchema), createBudget);
router.get('/', getBudgets);
router.get('/current', getCurrentBudget);
router.get('/alerts', getBudgetAlerts);
router.put('/:id', validate(budgetSchema), updateBudget);
router.delete('/:id', deleteBudget);  // ✅ ADD DELETE ROUTE

module.exports = router;
