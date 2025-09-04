import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { budgetService } from '../../services/budget'
import { useNotification } from '../../context/NotificationContext'
import { SaveIcon, PlusIcon } from 'lucide-react'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Card from '../../components/ui/Card'
import { EXPENSE_CATEGORIES, CURRENCY_SYMBOL } from '../../utils/constants'

// ✅ Month names for dropdown
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const SetBudget = () => {
  const navigate = useNavigate()
  const { showSuccess, showError } = useNotification()
  const [loading, setLoading] = useState(false)
  
  // ✅ NEW: Added budget name and month/year selection
  const [budgetName, setBudgetName] = useState('')
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1) // 1-12
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  
  const [budgetData, setBudgetData] = useState({
    totalBudget: '',
    period: 'monthly',
    categories: EXPENSE_CATEGORIES.reduce((acc, category) => ({
      ...acc,
      [category]: ''
    }), {}),
    rollover: true,
    alertAt80: true,
    alertAtLimit: true
  })

  const [errors, setErrors] = useState({})

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setBudgetData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
    
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }))
    }
  }

  const handleCategoryBudget = (category, value) => {
    setBudgetData(prev => ({
      ...prev,
      categories: {
        ...prev.categories,
        [category]: value
      }
    }))
    
    if (errors.categories) {
      setErrors(prev => ({ ...prev, categories: null }))
    }
  }

  const calculateTotalFromCategories = () => {
    return Object.values(budgetData.categories)
      .reduce((total, amount) => total + (parseFloat(amount) || 0), 0)
  }

  // ✅ FIXED: Distribute equally function
  const distributeBudgetEqually = () => {
    const totalBudget = parseFloat(budgetData.totalBudget) || 0
    
    if (totalBudget === 0) {
      showError('Please enter a total budget amount first')
      return
    }
    
    // ✅ FIXED: Distribute among ALL categories
    const numberOfCategories = EXPENSE_CATEGORIES.length
    const amountPerCategory = Math.floor(totalBudget / numberOfCategories)
    const remainder = totalBudget - (amountPerCategory * numberOfCategories)
    
    setBudgetData(prev => {
      const newCategories = {}
      EXPENSE_CATEGORIES.forEach((category, index) => {
        // Add remainder to first category to account for rounding
        newCategories[category] = (amountPerCategory + (index === 0 ? remainder : 0)).toString()
      })
      
      return {
        ...prev,
        categories: newCategories
      }
    })
    
    showSuccess(`Budget distributed equally: ${CURRENCY_SYMBOL}${amountPerCategory.toLocaleString('en-IN')} per category${remainder > 0 ? ` (${CURRENCY_SYMBOL}${remainder} extra to ${EXPENSE_CATEGORIES[0]})` : ''}`)
  }

  const validateForm = () => {
    const newErrors = {}

    if (!budgetData.totalBudget || parseFloat(budgetData.totalBudget) <= 0) {
      newErrors.totalBudget = 'Please enter a valid total budget amount'
    }

    const categoryTotal = calculateTotalFromCategories()
    const totalBudget = parseFloat(budgetData.totalBudget) || 0
    
    if (categoryTotal > totalBudget) {
      newErrors.categories = `Category budgets (${CURRENCY_SYMBOL}${categoryTotal.toLocaleString('en-IN')}) exceed total budget (${CURRENCY_SYMBOL}${totalBudget.toLocaleString('en-IN')})`
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validateForm()) {
      showError('Please fix the errors and try again')
      return
    }

    try {
      setLoading(true)
      
      // ✅ FIXED: Match backend Budget model structure exactly
      const budgetPayload = {
        budgetName: budgetName || undefined, // ✅ NEW: Optional budget name
        budgetType: 'monthly',
        month: selectedMonth, // ✅ NEW: Use selected month
        year: selectedYear,   // ✅ NEW: Use selected year
        totalBudgetLimit: parseFloat(budgetData.totalBudget), // ✅ Matches backend field
        categoryBudgets: Object.entries(budgetData.categories)
          .filter(([_, amount]) => amount && parseFloat(amount) > 0)
          .map(([category, amount]) => ({
            category,
            budgetLimit: parseFloat(amount),
            spent: 0,
            remaining: parseFloat(amount)
          })),
        enableRollover: budgetData.rollover,
        enableAlerts: true,
        alertThresholds: {
          warning: budgetData.alertAt80 ? 80 : 100,
          critical: budgetData.alertAtLimit ? 95 : 100
        },
        notes: budgetName ? `${budgetName} - Created on ${new Date().toLocaleDateString()}` : `Budget created on ${new Date().toLocaleDateString()}`
      }

      console.log('🚀 Creating budget with payload:', budgetPayload) // Debug log

      await budgetService.createBudget(budgetPayload)
      
      showSuccess('Budget set successfully!')
      navigate('/budget')
    } catch (error) {
      console.error('Budget creation error:', error)
      
      // ✅ IMPROVED: Better error handling for different error types
      let errorMessage = 'Failed to set budget'
      
      if (error.response?.status === 409) {
        errorMessage = 'A budget already exists for this month and year. Please edit the existing budget instead.'
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message
      } else if (error.response?.data?.error?.message) {
        errorMessage = error.response.data.error.message
      }
      
      showError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const categoryTotal = calculateTotalFromCategories()
  const totalBudget = parseFloat(budgetData.totalBudget) || 0
  const remaining = totalBudget - categoryTotal

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-4xl mx-auto space-y-6 md:space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Set Budget</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Plan your monthly spending and set category-wise limits
          </p>
        </motion.div>

        <form onSubmit={handleSubmit} className="space-y-6 md:space-y-8">
          {/* ✅ NEW: Budget Name and Period Selection */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <Card className="p-4 md:p-6">
              <h3 className="text-lg font-semibold mb-4">Budget Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Budget Name */}
                <div className="md:col-span-1">
                  <Input
                    label="Budget Name (Optional)"
                    name="budgetName"
                    value={budgetName}
                    onChange={(e) => setBudgetName(e.target.value)}
                    placeholder="e.g., Family Budget"
                  />
                </div>
                
                {/* Month Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Month
                  </label>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                    className="w-full px-4 py-3 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-100 dark:focus:ring-primary-800 transition-all duration-200"
                  >
                    {MONTH_NAMES.map((month, index) => (
                      <option key={month} value={index + 1}>
                        {month}
                      </option>
                    ))}
                  </select>
                </div>
                
                {/* Year Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Year
                  </label>
                  <input
                    type="number"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                    min="2020"
                    max="2050"
                    className="w-full px-4 py-3 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-100 dark:focus:ring-primary-800 transition-all duration-200"
                  />
                </div>
              </div>
              
              {/* Display selected period */}
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  <strong>Budget Period:</strong> {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
                  {budgetName && <span> ({budgetName})</span>}
                </p>
              </div>
            </Card>
          </motion.div>

          {/* Total Budget */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="p-4 md:p-6">
              <h3 className="text-lg font-semibold mb-4">Total Budget</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input
                  label="Total Monthly Budget"
                  name="totalBudget"
                  type="number"
                  step="0.01"
                  min="0"
                  value={budgetData.totalBudget}
                  onChange={handleInputChange}
                  placeholder="10000"
                  icon={<span className="font-bold">{CURRENCY_SYMBOL}</span>}
                  error={errors.totalBudget}
                  required
                />
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Budget Period
                  </label>
                  <select
                    name="period"
                    value={budgetData.period}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-100 dark:focus:ring-primary-800 transition-all duration-200"
                  >
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                  </select>
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Category Budgets */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="p-4 md:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
                <div>
                  <h3 className="text-lg font-semibold">Category Budgets</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Allocate your budget across different spending categories
                  </p>
                </div>
                
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={distributeBudgetEqually}
                  icon={<PlusIcon size={16} />}
                  disabled={!budgetData.totalBudget}
                >
                  Distribute Equally
                </Button>
              </div>

              {/* Budget Summary */}
              <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Total Budget</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {CURRENCY_SYMBOL}{totalBudget.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Allocated</p>
                    <p className="text-lg font-semibold text-blue-600">
                      {CURRENCY_SYMBOL}{categoryTotal.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Remaining</p>
                    <p className={`text-lg font-semibold ${remaining >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {remaining >= 0 ? '+' : ''}{CURRENCY_SYMBOL}{Math.abs(remaining).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              </div>

              {errors.categories && (
                <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.categories}</p>
                </div>
              )}

              {/* Category Inputs */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {EXPENSE_CATEGORIES.map((category) => (
                  <div key={category} className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      {category}
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">
                        {CURRENCY_SYMBOL}
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={budgetData.categories[category]}
                        onChange={(e) => handleCategoryBudget(category, e.target.value)}
                        className="w-full pl-8 pr-4 py-2 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 dark:focus:ring-primary-800 transition-all duration-200"
                        placeholder="0"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </motion.div>

          {/* Budget Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="p-4 md:p-6">
              <h3 className="text-lg font-semibold mb-4">Budget Settings</h3>
              
              <div className="space-y-4">
                {[
                  { 
                    key: 'rollover', 
                    label: 'Budget Rollover', 
                    description: 'Carry unused budget to next period' 
                  },
                  { 
                    key: 'alertAt80', 
                    label: '80% Alert', 
                    description: 'Alert when reaching 80% of budget' 
                  },
                  { 
                    key: 'alertAtLimit', 
                    label: 'Limit Alert', 
                    description: 'Alert when budget limit is exceeded' 
                  }
                ].map((setting) => (
                  <div key={setting.key} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">
                        {setting.label}
                      </h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {setting.description}
                      </p>
                    </div>
                    
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        name={setting.key}
                        checked={budgetData[setting.key]}
                        onChange={handleInputChange}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            </Card>
          </motion.div>

          {/* Submit Button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4"
          >
            <Button
              type="button"
              variant="outline"
              fullWidth
              onClick={() => navigate('/budget')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={loading}
              icon={<SaveIcon size={20} />}
            >
              Save Budget
            </Button>
          </motion.div>
        </form>
      </div>
    </div>
  )
}

export default SetBudget
