import axios from 'axios'
import { STORAGE_KEYS } from '../utils/constants'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

// Create axios instance
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    // Add request timestamp for debugging
    config.metadata = { startTime: new Date() }
    
    return config
  },
  (error) => {
    console.error('Request interceptor error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    // Calculate request duration
    const endTime = new Date()
    const duration = endTime - response.config.metadata.startTime
    console.log(
      `API Request took ${duration}ms: ${response.config.method?.toUpperCase()} ${response.config.url}`
    )
    
    return response
  },
  (error) => {
    if (error.response) {
      const { status } = error.response
      
      switch (status) {
        case 401:
          // Unauthorized - clear storage, let AuthContext handle redirect
          localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN)
          localStorage.removeItem(STORAGE_KEYS.USER_PREFERENCES)
          break
          
        case 403:
          console.warn('Premium feature access denied')
          break
          
        case 429:
          console.warn('Rate limit exceeded. Please try again later.')
          break
          
        case 500:
          console.error('Server error occurred')
          break
          
        default:
          console.error(`API Error ${status}:`, error.response.data)
      }
    } else if (error.request) {
      console.error('Network error:', error.message)
    } else {
      console.error('Request setup error:', error.message)
    }
    
    return Promise.reject(error)
  }
)

export default api
