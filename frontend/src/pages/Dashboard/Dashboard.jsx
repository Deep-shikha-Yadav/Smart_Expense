import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { analyticsService } from '../../services/analytics'
import { useNotification } from '../../context/NotificationContext'
import { 
  TrendingUpIcon, 
  WalletIcon, 
  PieChartIcon, 
  CalendarIcon,
  PlusIcon,
  MicIcon
} from 'lucide-react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState(null)
  const [loading, setLoading] = useState(true)
  const { showError } = useNotification()
  const navigate = useNavigate()

  // 🔧 FIXED: Check for expenses using direct properties (not nested)
  const hasExpenses = dashboardData && (
    (dashboardData.todayExpenses?.total || 0) > 0 || 
    (dashboardData.recentTransactions?.length || 0) > 0 ||
    (dashboardData.monthExpenses?.total || 0) > 0
  )

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const data = await analyticsService.getDashboardData()
      console.log('📊 Frontend received dashboard data:', data)
      setDashboardData(data)
    } catch (error) {
      console.error('❌ Dashboard data error:', error)
      setDashboardData(null)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
      </div>
    )
  }

  console.log("📊 Dashboard Debug:", {
    todayExpenses: dashboardData?.todayExpenses,
    recentTransactions: dashboardData?.recentTransactions?.length,
    monthExpenses: dashboardData?.monthExpenses,
    hasExpenses
  })

  if (!hasExpenses) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col space-y-4 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
            <p className="mt-1 text-gray-600 dark:text-gray-400">
              Welcome to SmartExpense! Let's get you started.
            </p>
          </div>
        </motion.div>

        {/* Getting Started Guide */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="p-8">
            <EmptyState
              icon={WalletIcon}
              title="Start Your Expense Journey"
              description="Track your daily expenses with AI-powered voice input and smart categorization. Add your first expense to get started!"
              actionLabel="Add Your First Expense"
              actionLink="/expenses/add"
            />
          </Card>
        </motion.div>

        {/* Quick Start Guide */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Quick Start Guide</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              
              {/* Voice Input */}
              <div className="text-center p-4 bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-800/20 rounded-xl">
                <MicIcon size={32} className="mx-auto mb-3 text-emerald-600" />
                <h4 className="font-semibold mb-2">Voice Input</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Simply say "I spent 250 rupees on lunch" and we'll handle the rest!
                </p>
                <Link to="/expenses/add?voice=true">
                  <Button variant="outline" size="sm" className="w-full">
                    Try Voice Input
                  </Button>
                </Link>
              </div>

              {/* Manual Entry */}
              <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl">
                <PlusIcon size={32} className="mx-auto mb-3 text-blue-600" />
                <h4 className="font-semibold mb-2">Manual Entry</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Add expenses manually with our easy-to-use form
                </p>
                <Link to="/expenses/add">
                  <Button variant="outline" size="sm" className="w-full">
                    Add Manually
                  </Button>
                </Link>
              </div>

              {/* Quick Actions */}
              <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-xl">
                <CalendarIcon size={32} className="mx-auto mb-3 text-purple-600" />
                <h4 className="font-semibold mb-2">Track Daily</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Build a habit of tracking expenses every day
                </p>
                <Link to="/expenses">
                  <Button variant="outline" size="sm" className="w-full">
                    View Expenses
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    )
  }

  // Show dashboard with data (when user has expenses)
  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header with actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col space-y-4 sm:space-y-0 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="mt-1 text-gray-600 dark:text-gray-400">
            Welcome back! Here's your spending overview.
          </p>
        </div>
        <div className="flex flex-col xs:flex-row space-y-2 xs:space-y-0 xs:space-x-3">
          <Button
            as={Link}
            to="/expenses/add?voice=true"
            variant="outline"
            size="sm"
            icon={<MicIcon size={18} />}
            className="w-full xs:w-auto"
          >
            Voice Add
          </Button>
          <Button
            as={Link}
            to="/expenses/add"
            variant="primary"
            size="sm"
            icon={<PlusIcon size={18} />}
            className="w-full xs:w-auto"
          >
            Add Expense
          </Button>
        </div>
      </motion.div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Today's Spending */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="p-4 sm:p-6 bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-800/20 border-emerald-200 dark:border-emerald-700" hover>
            <div className="flex items-center">
              <div className="p-3 rounded-xl bg-emerald-500 text-white flex-shrink-0">
                <WalletIcon size={20} />
              </div>
              <div className="ml-4 min-w-0">
                <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300 truncate">Today's Spending</p>
                <p className="text-lg sm:text-2xl font-bold text-emerald-900 dark:text-emerald-100">
                  ₹{dashboardData?.todayExpenses?.total?.toLocaleString('en-IN') || '0'}
                </p>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Week's Spending */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="p-4 sm:p-6 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-700" hover>
            <div className="flex items-center">
              <div className="p-3 rounded-xl bg-blue-500 text-white flex-shrink-0">
                <CalendarIcon size={20} />
              </div>
              <div className="ml-4 min-w-0">
                <p className="text-sm font-medium text-blue-700 dark:text-blue-300 truncate">This Week</p>
                <p className="text-lg sm:text-2xl font-bold text-blue-900 dark:text-blue-100">
                  ₹{dashboardData?.weekExpenses?.total?.toLocaleString('en-IN') || '0'}
                </p>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Month's Spending */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="p-4 sm:p-6 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-purple-200 dark:border-purple-700" hover>
            <div className="flex items-center">
              <div className="p-3 rounded-xl bg-purple-500 text-white flex-shrink-0">
                <TrendingUpIcon size={20} />
              </div>
              <div className="ml-4 min-w-0">
                <p className="text-sm font-medium text-purple-700 dark:text-purple-300 truncate">This Month</p>
                <p className="text-lg sm:text-2xl font-bold text-purple-900 dark:text-purple-100">
                  ₹{dashboardData?.monthExpenses?.total?.toLocaleString('en-IN') || '0'}
                </p>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Total Transactions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="p-4 sm:p-6 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200 dark:border-green-700" hover>
            <div className="flex items-center">
              <div className="p-3 rounded-xl bg-green-500 text-white flex-shrink-0">
                <PieChartIcon size={20} />
              </div>
              <div className="ml-4 min-w-0">
                <p className="text-sm font-medium text-green-700 dark:text-green-300 truncate">Transactions</p>
                <p className="text-lg sm:text-2xl font-bold text-green-900 dark:text-green-100">
                  {dashboardData?.monthExpenses?.count || '0'}
                </p>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Recent Transactions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
      >
        <Card className="p-6" hover>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold">Recent Transactions</h3>
            <Button
              as={Link}
              to="/expenses"
              variant="outline"
              size="sm"
            >
              View All
            </Button>
          </div>
          
          {dashboardData?.recentTransactions?.length > 0 ? (
            <div className="space-y-4">
              {dashboardData.recentTransactions.slice(0, 5).map((expense, index) => (
                <motion.div
                  key={expense._id || index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.8 + index * 0.1 }}
                  className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-semibold text-sm">
                      {expense.category?.charAt(0) || 'E'}
                    </div>
                    <div className="ml-4">
                      <p className="font-medium text-gray-900 dark:text-white">
                        {expense.description}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {expense.category} • {new Date(expense.date).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900 dark:text-white">
                      ₹{expense.amount?.toLocaleString('en-IN')}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {expense.paymentMethod}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={WalletIcon}
              title="No transactions yet"
              description="Your recent transactions will appear here once you start adding expenses"
              actionLabel="Add Your First Expense"
              actionLink="/expenses/add"
            />
          )}
        </Card>
      </motion.div>
    </div>
  )
}

export default Dashboard
