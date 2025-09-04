import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { analyticsService } from '../../services/analytics'
import { useNotification } from '../../context/NotificationContext'
import { DownloadIcon, CalendarIcon } from 'lucide-react'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import LineChart from '../../components/charts/LineChart'
import PieChart from '../../components/charts/PieChart'

const SpendingTrends = () => {
  const [analyticsData, setAnalyticsData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('month')
  const { showError, showSuccess } = useNotification()

  useEffect(() => {
    fetchAnalytics()
  }, [timeRange])

  const fetchAnalytics = async () => {
    try {
      setLoading(true)
      const data = await analyticsService.getSpendingTrends({ timeRange })
      setAnalyticsData(data)
    } catch (error) {
      showError('Failed to load analytics data')
    } finally {
      setLoading(false)
    }
  }

  const exportData = async (format) => {
    try {
      const blob = await analyticsService.exportData(format, { timeRange })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `spending-report.${format}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      showSuccess(`Report exported as ${format.toUpperCase()}`)
    } catch (error) {
      showError('Failed to export data')
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center md:justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Analytics</h1>
          <p className="mt-1 text-gray-600 dark:text-gray-400">
            Detailed insights into your spending patterns
          </p>
        </div>
        
        <div className="flex items-center space-x-4 mt-4 md:mt-0">
          {/* Time Range Selector */}
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:border-primary-500 focus:outline-none"
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">This Year</option>
          </select>
          
          {/* Export Buttons */}
          <Button
            variant="outline"
            size="sm"
            icon={<DownloadIcon size={16} />}
            onClick={() => exportData('csv')}
          >
            CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={<DownloadIcon size={16} />}
            onClick={() => exportData('pdf')}
          >
            PDF
          </Button>
        </div>
      </motion.div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending Trend Chart */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Spending Trend</h3>
            {analyticsData?.trendData ? (
              <LineChart
                data={analyticsData.trendData.amounts}
                labels={analyticsData.trendData.labels}
                height={300}
              />
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-500">
                No trend data available
              </div>
            )}
          </Card>
        </motion.div>

        {/* Category Breakdown */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Category Breakdown</h3>
            {analyticsData?.categoryData ? (
              <PieChart
                data={analyticsData.categoryData}
                height={300}
              />
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-500">
                No category data available
              </div>
            )}
          </Card>
        </motion.div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'Total Expenses', value: analyticsData?.totalExpenses || 0, color: 'blue' },
          { label: 'Average Daily', value: analyticsData?.averageDaily || 0, color: 'green' },
          { label: 'Highest Day', value: analyticsData?.highestDay || 0, color: 'purple' },
          { label: 'Categories Used', value: analyticsData?.categoriesCount || 0, color: 'orange' }
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + index * 0.1 }}
          >
            <Card className={`p-6 bg-gradient-to-br from-${stat.color}-50 to-${stat.color}-100 dark:from-${stat.color}-900/20 dark:to-${stat.color}-800/20 border-${stat.color}-200 dark:border-${stat.color}-700`}>
              <div className="text-center">
                <p className={`text-sm font-medium text-${stat.color}-700 dark:text-${stat.color}-300`}>
                  {stat.label}
                </p>
                <p className={`text-2xl font-bold text-${stat.color}-900 dark:text-${stat.color}-100`}>
                  {typeof stat.value === 'number' && stat.label !== 'Categories Used' 
                    ? `₹${stat.value.toLocaleString('en-IN')}`
                    : stat.value
                  }
                </p>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

export default SpendingTrends
