const Budget = require('../models/Budget');
const { formatSuccessResponse, formatErrorResponse } = require('../utils/formatters');
const { HTTP_STATUS, SUCCESS_MESSAGES } = require('../utils/constants');
const { asyncHandler } = require('../middleware/errorHandler');

// ✅ FIXED: Create budget with better error handling
const createBudget = asyncHandler(async (req, res) => {
  const budgetData = { ...req.body, userId: req.user._id };

  try {
    const budget = await Budget.create(budgetData);
    
    res.status(HTTP_STATUS.CREATED).json(
      formatSuccessResponse(budget.getBudgetSummary(), 'Budget created successfully!')
    );
  } catch (error) {
    // Handle duplicate key error (code 11000)
    if (error.code === 11000) {
      return res.status(HTTP_STATUS.CONFLICT).json(
        formatErrorResponse(
          'A budget for this month and year already exists. Please edit the existing budget instead.',
          [],
          'DUPLICATE_BUDGET'
        )
      );
    }
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(HTTP_STATUS.BAD_REQUEST).json(
        formatErrorResponse('Validation failed', validationErrors, 'VALIDATION_ERROR')
      );
    }
    
    throw error; // Let asyncHandler handle other errors
  }
});

// Get user budgets
const getBudgets = asyncHandler(async (req, res) => {
  const { budgetType, year } = req.query;
  const query = { userId: req.user._id, isActive: true };
  
  if (budgetType) query.budgetType = budgetType;
  if (year) query.year = parseInt(year);

  const budgets = await Budget.find(query).sort({ createdAt: -1 });
  
  const budgetSummaries = budgets.map(budget => budget.getBudgetSummary());
  
  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse(budgetSummaries, 'Budgets retrieved successfully')
  );
});

// ✅ FIXED: Get current budget with complete data INCLUDING _id
const getCurrentBudget = asyncHandler(async (req, res) => {
  const now = new Date();
  
  const budget = await Budget.findOne({
    userId: req.user._id,
    budgetType: 'monthly',
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    isActive: true
  });

  if (!budget) {
    return res.status(HTTP_STATUS.OK).json(
      formatSuccessResponse(null, 'No active budget found for current month')
    );
  }

  // ✅ CRITICAL: Return complete budget summary with _id and categoryBudgets
  const budgetSummary = budget.getBudgetSummary();
  
  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse(budgetSummary, 'Current budget retrieved successfully')
  );
});

// Update budget
const updateBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findOne({
    _id: req.params.id,
    userId: req.user._id,
    isActive: true
  });

  if (!budget) {
    return res.status(HTTP_STATUS.NOT_FOUND).json(
      formatErrorResponse('Budget not found', [], 'BUDGET_NOT_FOUND')
    );
  }

  Object.assign(budget, req.body);
  budget.updatedAt = new Date();
  await budget.save();

  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse(budget.getBudgetSummary(), 'Budget updated successfully')
  );
});

// ✅ FIXED: Delete budget
const deleteBudget = asyncHandler(async (req, res) => {
  console.log('🗑️ Delete request for budget ID:', req.params.id);
  
  const budget = await Budget.findOne({
    _id: req.params.id,
    userId: req.user._id,
    isActive: true
  });

  if (!budget) {
    console.log('❌ Budget not found for deletion');
    return res.status(HTTP_STATUS.NOT_FOUND).json(
      formatErrorResponse('Budget not found or already deleted', [], 'BUDGET_NOT_FOUND')
    );
  }

  // Soft delete - mark as inactive
  budget.isActive = false;
  budget.deletedAt = new Date();
  await budget.save();

  console.log('✅ Budget deleted successfully:', budget._id);
  
  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse(null, 'Budget deleted successfully')
  );
});

// Get budget alerts
const getBudgetAlerts = asyncHandler(async (req, res) => {
  const budget = await Budget.findOne({
    userId: req.user._id,
    budgetType: 'monthly',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    isActive: true
  });

  if (!budget) {
    return res.status(HTTP_STATUS.OK).json(
      formatSuccessResponse([], 'No active budget found')
    );
  }

  const alerts = budget.alertHistory.filter(alert => !alert.acknowledged);
  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse(alerts, 'Budget alerts retrieved successfully')
  );
});

module.exports = {
  createBudget,
  getBudgets,
  getCurrentBudget,
  updateBudget,
  deleteBudget,
  getBudgetAlerts
};
