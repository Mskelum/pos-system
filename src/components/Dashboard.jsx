import React, { useState, useEffect } from 'react'
import { getDashboardStats, getIncomeExpenseData } from '../utils/calculations'
import { getItems, getSales, getExpenses } from '../utils/storage'

const Dashboard = () => {
  const [stats, setStats] = useState({
    todayIncome: 0,
    totalProducts: 0,
    lowStockCount: 0,
    soldToday: 0,
    todayExpenses: 0,
    todayProfit: 0
  })
  
  const [periodData, setPeriodData] = useState({
    today: { income: 0, expenses: 0, profit: 0 },
    week: { income: 0, expenses: 0, profit: 0 },
    month: { income: 0, expenses: 0, profit: 0 }
  })

  const [stockData, setStockData] = useState({
    totalStockValue: 0,
    restockCostEstimate: 0,
    lowStockItems: []
  })

  const [recentStockExpenses, setRecentStockExpenses] = useState([])

  useEffect(() => {
    updateDashboard()
  }, [])

  const updateDashboard = () => {
    const items = getItems()
    const sales = getSales()
    const expenses = getExpenses()
    
    const dashboardStats = getDashboardStats(items, sales, expenses)
    const incomeExpenseData = getIncomeExpenseData(sales, expenses)
    
    // Calculate stock data
    const lowStockItems = items.filter(item => item.stock < item.minStockLevel)
    const totalStockValue = items.reduce((sum, item) => sum + (item.stock * item.purchasePrice), 0)
    const restockCostEstimate = lowStockItems.reduce((sum, item) => 
      sum + ((item.minStockLevel - item.stock) * item.purchasePrice), 0
    )

    // Get recent stock expenses
    const stockExpenses = expenses
      .filter(expense => expense.type.includes('stock'))
      .slice(-5)
      .reverse()

    setStats(dashboardStats)
    setPeriodData(incomeExpenseData)
    setStockData({
      totalStockValue,
      restockCostEstimate,
      lowStockItems
    })
    setRecentStockExpenses(stockExpenses)
  }

  const StatCard = ({ title, value, type, icon }) => (
    <div className={`bg-white rounded-lg shadow-sm p-6 border-l-4 ${
      type === 'income' ? 'border-green-500' :
      type === 'products' ? 'border-blue-500' :
      type === 'warning' ? 'border-yellow-500' :
      type === 'info' ? 'border-cyan-500' :
      type === 'danger' ? 'border-red-500' : 'border-gray-500'
    }`}>
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <span className="text-2xl">{icon}</span>
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-semibold text-gray-900">
            {type === 'income' || type === 'danger' || type === 'info' ? `Rs. ${value}` : value}
          </p>
        </div>
      </div>
    </div>
  )

  const PeriodCard = ({ title, data }) => (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-2 border-b">{title}</h3>
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Income:</span>
          <span className="font-semibold">Rs. {data.income.toFixed(2)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Expenses:</span>
          <span className="font-semibold">Rs. {data.expenses.toFixed(2)}</span>
        </div>
        <div className="flex justify-between items-center pt-2 border-t">
          <span className="text-gray-600">Profit:</span>
          <span className={`font-semibold ${data.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            Rs. {data.profit.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <button 
          onClick={updateDashboard}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
        >
          <span>🔄</span>
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Main Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard 
          title="Today's Income" 
          value={stats.todayIncome.toFixed(2)} 
          type="income"
          icon="💰"
        />
        <StatCard 
          title="Total Products" 
          value={stats.totalProducts} 
          type="products"
          icon="📦"
        />
        <StatCard 
          title="Low Stock Items" 
          value={stats.lowStockCount} 
          type="warning"
          icon="⚠️"
        />
        <StatCard 
          title="Sold Today" 
          value={stats.soldToday} 
          type="info"
          icon="🛒"
        />
        <StatCard 
          title="Today's Expenses" 
          value={stats.todayExpenses.toFixed(2)} 
          type="danger"
          icon="💸"
        />
        <StatCard 
          title="Today's Profit" 
          value={stats.todayProfit.toFixed(2)} 
          type={stats.todayProfit >= 0 ? 'income' : 'danger'}
          icon="📈"
        />
      </div>

      {/* Period Income/Expense Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <PeriodCard title="Today" data={periodData.today} />
        <PeriodCard title="This Week" data={periodData.week} />
        <PeriodCard title="This Month" data={periodData.month} />
      </div>

      {/* Stock and Expense Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Stock Expenses */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Recent Stock Expenses</h3>
            <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
              Last 5
            </span>
          </div>
          <div className="space-y-3">
            {recentStockExpenses.length > 0 ? (
              recentStockExpenses.map(expense => (
                <div key={expense.id} className="flex justify-between items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex-1">
                    <div className="font-medium text-gray-900 text-sm">{expense.description}</div>
                    <div className="text-xs text-gray-500 mt-1">
                      {new Date(expense.timestamp).toLocaleDateString()} • 
                      {new Date(expense.timestamp).toLocaleTimeString()}
                    </div>
                    {expense.supplier && expense.supplier.name && (
                      <div className="text-xs text-blue-600 mt-1">
                        Supplier: {expense.supplier.name}
                      </div>
                    )}
                  </div>
                  <div className="text-red-600 font-semibold text-lg">
                    Rs. {expense.amount.toFixed(2)}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <div className="text-4xl mb-2">💸</div>
                <p className="text-gray-500 text-sm">No stock expenses recorded yet</p>
                <p className="text-gray-400 text-xs mt-1">Stock purchases will appear here</p>
              </div>
            )}
          </div>
        </div>

        {/* Stock Overview */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Stock Overview</h3>
            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
              Live
            </span>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">📊</span>
                <span className="text-gray-700">Total Products</span>
              </div>
              <span className="font-semibold text-lg">{stats.totalProducts}</span>
            </div>

            <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">⚠️</span>
                <span className="text-gray-700">Low Stock Items</span>
              </div>
              <span className="text-red-600 font-semibold text-lg">{stockData.lowStockItems.length}</span>
            </div>

            <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">💰</span>
                <span className="text-gray-700">Total Stock Value</span>
              </div>
              <span className="font-semibold text-lg text-green-600">
                Rs. {stockData.totalStockValue.toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">🔄</span>
                <span className="text-gray-700">Restock Cost Estimate</span>
              </div>
              <span className="text-orange-600 font-semibold text-lg">
                Rs. {stockData.restockCostEstimate.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Quick Stock Actions */}
          {stockData.lowStockItems.length > 0 && (
            <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-yellow-800 text-sm">Action Required</h4>
                  <p className="text-yellow-600 text-xs">
                    {stockData.lowStockItems.length} items need restocking
                  </p>
                </div>
                <a 
                  href="#stock" 
                  className="bg-yellow-500 text-white px-3 py-1 rounded text-sm hover:bg-yellow-600 transition-colors"
                >
                  Manage Stock
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Summary */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{stats.totalProducts}</div>
            <div className="text-sm text-gray-600">Total Products</div>
          </div>
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="text-2xl font-bold text-green-600">Rs. {periodData.month.income.toFixed(2)}</div>
            <div className="text-sm text-gray-600">Monthly Income</div>
          </div>
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="text-2xl font-bold text-red-600">Rs. {periodData.month.expenses.toFixed(2)}</div>
            <div className="text-sm text-gray-600">Monthly Expenses</div>
          </div>
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className={`text-2xl font-bold ${periodData.month.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              Rs. {periodData.month.profit.toFixed(2)}
            </div>
            <div className="text-sm text-gray-600">Monthly Profit</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard