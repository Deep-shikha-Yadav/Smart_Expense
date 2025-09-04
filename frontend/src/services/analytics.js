import api from './api'

export const analyticsService = {
  // Get dashboard data
  getDashboardData: async () => {
    const response = await api.get('/analytics/dashboard')
    console.log('📊 Dashboard API response:', response.data)
    return response.data
  },

  // Get spending trends
  getSpendingTrends: async (params = {}) => {
    try {
      const response = await api.get('/analytics/trends', { params })
      const data = response.data.success ? response.data.data : response.data
      
      if (data.trends) {
        return {
          trendData: {
            labels: data.trends.map(t => t._id),
            amounts: data.trends.map(t => t.totalAmount)
          },
          totalExpenses: data.totalAmount || 0,
          averageDaily: data.totalAmount ? Math.round(data.totalAmount / (data.trends.length || 1)) : 0,
          highestDay: Math.max(...data.trends.map(t => t.totalAmount), 0),
          categoriesCount: data.trends.length
        }
      }
      
      return data
    } catch (error) {
      console.error('Analytics trends error:', error)
      throw error
    }
  },

  // ✅ FIXED: Get category analysis with proper formatting
  getCategoryAnalysis: async (params = {}) => {
    try {
      console.log('🔍 Calling category analysis API with params:', params)
      const response = await api.get('/analytics/categories', { params })
      console.log('📊 Category analysis raw response:', response.data)
      
      const data = response.data.success ? response.data.data : response.data
      console.log('📊 Category analysis data:', data)
      
      return data
    } catch (error) {
      console.error('❌ Category analysis error:', error)
      throw error
    }
  },

  // Export data functionality
  exportData: async (format, params = {}) => {
    try {
      const response = await api.get('/analytics/export', {
        params: { format, ...params },
        responseType: 'blob'
      })
      return response.data
    } catch (error) {
      console.error('Export error:', error)
      throw error
    }
  }
}
