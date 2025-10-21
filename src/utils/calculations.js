// Calculation utility functions
export const getDashboardStats = (items, sales, expenses) => {
  const today = new Date().toDateString()
  
  const todaySales = sales.filter(sale => 
    new Date(sale.timestamp).toDateString() === today
  )
  
  const todayExpenses = expenses.filter(expense => 
    new Date(expense.timestamp).toDateString() === today
  )
  
  const todayIncome = todaySales.reduce((total, sale) => total + sale.total, 0)
  const todayExpensesTotal = todayExpenses.reduce((total, expense) => total + expense.amount, 0)
  const todayProfit = todayIncome - todayExpensesTotal
  
  const lowStockItems = items.filter(item => item.stock < item.minStockLevel)
  const soldToday = todaySales.reduce((total, sale) => 
    total + sale.items.reduce((sum, item) => sum + item.quantity, 0), 0
  )

  return {
    todayIncome,
    totalProducts: items.length,
    lowStockCount: lowStockItems.length,
    soldToday,
    todayExpenses: todayExpensesTotal,
    todayProfit
  }
}

export const getIncomeExpenseData = (sales, expenses) => {
  const now = new Date()
  const today = new Date().toDateString()
  
  // Today's data
  const todaySales = sales.filter(sale => 
    new Date(sale.timestamp).toDateString() === today
  )
  const todayExpensesData = expenses.filter(expense => 
    new Date(expense.timestamp).toDateString() === today
  )
  
  const todayIncome = todaySales.reduce((total, sale) => total + sale.total, 0)
  const todayExpenses = todayExpensesData.reduce((total, expense) => total + expense.amount, 0)
  
  // Week's data
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const weekSales = sales.filter(sale => new Date(sale.timestamp) >= weekAgo)
  const weekExpensesData = expenses.filter(expense => new Date(expense.timestamp) >= weekAgo)
  
  const weekIncome = weekSales.reduce((total, sale) => total + sale.total, 0)
  const weekExpenses = weekExpensesData.reduce((total, expense) => total + expense.amount, 0)
  
  // Month's data
  const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())
  const monthSales = sales.filter(sale => new Date(sale.timestamp) >= monthAgo)
  const monthExpensesData = expenses.filter(expense => new Date(expense.timestamp) >= monthAgo)
  
  const monthIncome = monthSales.reduce((total, sale) => total + sale.total, 0)
  const monthExpenses = monthExpensesData.reduce((total, expense) => total + expense.amount, 0)

  return {
    today: {
      income: todayIncome,
      expenses: todayExpenses,
      profit: todayIncome - todayExpenses
    },
    week: {
      income: weekIncome,
      expenses: weekExpenses,
      profit: weekIncome - weekExpenses
    },
    month: {
      income: monthIncome,
      expenses: monthExpenses,
      profit: monthIncome - monthExpenses
    }
  }
}