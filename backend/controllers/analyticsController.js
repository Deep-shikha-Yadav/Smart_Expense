const Expense = require('../models/Expense');
const Budget = require('../models/Budget');
const { formatDashboardForAPI, formatSuccessResponse } = require('../utils/formatters');
const { HTTP_STATUS } = require('../utils/constants');
const { asyncHandler } = require('../middleware/errorHandler');
const { getCurrentMonthRange, getCurrentWeekRange } = require('../utils/helpers');

// 🔧 FIXED: Get dashboard data with proper response structure
const getDashboardData = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();
  
  console.log('📊 Getting dashboard data for user:', userId);
  
  // Today's date range
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart);
  todayEnd.setHours(23, 59, 59, 999);
  
  // Today's expenses
  const todayExpenses = await Expense.aggregate([
    {
      $match: {
        userId,
        date: { $gte: todayStart, $lte: todayEnd },
        isDeleted: { $ne: true }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    }
  ]);

  // This week's expenses
  const { start: weekStart, end: weekEnd } = getCurrentWeekRange();
  const weekExpenses = await Expense.aggregate([
    {
      $match: {
        userId,
        date: { $gte: weekStart, $lte: weekEnd },
        isDeleted: { $ne: true }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    }
  ]);

  // This month's expenses
  const { start: monthStart, end: monthEnd } = getCurrentMonthRange();
  const monthExpenses = await Expense.aggregate([
    {
      $match: {
        userId,
        date: { $gte: monthStart, $lte: monthEnd },
        isDeleted: { $ne: true }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    }
  ]);

  // Recent transactions (last 10)
  const recentTransactions = await Expense.find({
    userId,
    isDeleted: { $ne: true }
  })
  .sort({ createdAt: -1 })
  .limit(10)
  .lean();

  // Category breakdown for current month
  const categoryBreakdown = await Expense.aggregate([
    {
      $match: {
        userId,
        date: { $gte: monthStart, $lte: monthEnd },
        isDeleted: { $ne: true }
      }
    },
    {
      $group: {
        _id: '$category',
        amount: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { amount: -1 }
    }
  ]);

  // Weekly trend (last 7 days)
  const weeklyTrend = await Expense.aggregate([
    {
      $match: {
        userId,
        date: { $gte: weekStart, $lte: weekEnd },
        isDeleted: { $ne: true }
      }
    },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
        amount: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { '_id': 1 }
    }
  ]);

  // Budget summary
  const currentBudget = await Budget.findOne({
    userId,
    budgetType: 'monthly',
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    isActive: true
  });

  const dashboardData = {
    todayExpenses: todayExpenses[0] || { total: 0, count: 0 },
    weekExpenses: weekExpenses[0] || { total: 0, count: 0 },
    monthExpenses: monthExpenses[0] || { total: 0, count: 0 },
    recentTransactions: recentTransactions || [],
    categoryBreakdown: categoryBreakdown.reduce((acc, cat) => {
      acc[cat._id] = { amount: cat.amount, count: cat.count };
      return acc;
    }, {}),
    weeklyTrend: {
      labels: weeklyTrend.map(w => w._id),
      data: weeklyTrend.map(w => w.amount)
    },
    budgetSummary: currentBudget ? currentBudget.getBudgetSummary() : null
  };

  console.log('📊 Dashboard data prepared:', {
    todayTotal: dashboardData.todayExpenses.total,
    recentCount: dashboardData.recentTransactions.length,
    monthTotal: dashboardData.monthExpenses.total
  });

  // 🔧 FIXED: Don't spread dashboardData, return it as direct properties
  res.status(HTTP_STATUS.OK).json({
    success: true,
    todayExpenses: dashboardData.todayExpenses,
    weekExpenses: dashboardData.weekExpenses, 
    monthExpenses: dashboardData.monthExpenses,
    recentTransactions: dashboardData.recentTransactions,
    categoryBreakdown: dashboardData.categoryBreakdown,
    weeklyTrend: dashboardData.weeklyTrend,
    budgetSummary: dashboardData.budgetSummary,
    message: 'Dashboard data retrieved successfully'
  });
});

// Get spending trends
const getSpendingTrends = asyncHandler(async (req, res) => {
  const { period = 'month', startDate, endDate } = req.query;
  const userId = req.user._id;

  let groupBy, dateRange;
  
  if (startDate && endDate) {
    dateRange = { $gte: new Date(startDate), $lte: new Date(endDate) };
  } else {
    const now = new Date();
    switch (period) {
      case 'week':
        const { start, end } = getCurrentWeekRange();
        dateRange = { $gte: start, $lte: end };
        groupBy = { $dateToString: { format: "%Y-%m-%d", date: "$date" } };
        break;
      case 'month':
        dateRange = { $gte: new Date(now.getFullYear(), now.getMonth(), 1), $lte: now };
        groupBy = { $dateToString: { format: "%Y-%m-%d", date: "$date" } };
        break;
      case 'year':
        dateRange = { $gte: new Date(now.getFullYear(), 0, 1), $lte: now };
        groupBy = { $dateToString: { format: "%Y-%m", date: "$date" } };
        break;
      default:
        dateRange = { $gte: new Date(now.getFullYear(), now.getMonth(), 1), $lte: now };
        groupBy = { $dateToString: { format: "%Y-%m-%d", date: "$date" } };
    }
  }

  const trends = await Expense.aggregate([
    {
      $match: {
        userId,
        date: dateRange,
        isDeleted: { $ne: true }
      }
    },
    {
      $group: {
        _id: groupBy,
        totalAmount: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { '_id': 1 }
    }
  ]);

  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse({
      trends,
      period,
      totalExpenses: trends.reduce((sum, t) => sum + t.count, 0),
      totalAmount: trends.reduce((sum, t) => sum + t.totalAmount, 0)
    }, 'Spending trends retrieved successfully')
  );
});

// Get category analysis
const getCategoryAnalysis = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const userId = req.user._id;
  
  const { start, end } = startDate && endDate ? 
    { start: new Date(startDate), end: new Date(endDate) } :
    getCurrentMonthRange();

  const analysis = await Expense.aggregate([
    {
      $match: {
        userId,
        date: { $gte: start, $lte: end },
        isDeleted: { $ne: true }
      }
    },
    {
      $group: {
        _id: '$category',
        totalAmount: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' },
        maxAmount: { $max: '$amount' },
        minAmount: { $min: '$amount' }
      }
    },
    {
      $sort: { totalAmount: -1 }
    }
  ]);

  const totalSpent = analysis.reduce((sum, cat) => sum + cat.totalAmount, 0);
  
  const categoryAnalysis = analysis.map(cat => ({
    ...cat,
    percentage: totalSpent > 0 ? ((cat.totalAmount / totalSpent) * 100).toFixed(2) : 0
  }));

  res.status(HTTP_STATUS.OK).json(
    formatSuccessResponse({
      categories: categoryAnalysis,
      totalSpent,
      totalTransactions: analysis.reduce((sum, cat) => sum + cat.count, 0)
    }, 'Category analysis retrieved successfully')
  );
});

module.exports = {
  getDashboardData,
  getSpendingTrends,
  getCategoryAnalysis
};
