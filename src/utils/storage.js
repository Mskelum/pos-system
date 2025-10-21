// Storage utility functions
export const getItems = () => {
  const items = localStorage.getItem('inventoryItems')
  if (!items) {
    // Initialize with sample data
    const sampleItems = [
      {
        id: 1,
        name: "Sugar",
        category: "Cooking Essentials",
        subcategory: "Sweeteners",
        purchasePrice: 80,
        sellingPrice: 100,
        quantity: 1,
        stock: 50,
        minStockLevel: 20,
        unit: "kg"
      },
      {
        id: 2,
        name: "Maliban Biscuits",
        category: "Snacks & Confectionery",
        subcategory: "Biscuits",
        purchasePrice: 300,
        sellingPrice: 400,
        quantity: 1,
        stock: 30,
        minStockLevel: 15,
        unit: "pack"
      },
      {
        id: 3,
        name: "Milk",
        category: "Dairy",
        subcategory: "Milk",
        purchasePrice: 120,
        sellingPrice: 150,
        quantity: 1,
        stock: 25,
        minStockLevel: 10,
        unit: "l"
      },
      {
        id: 4,
        name: "Rice",
        category: "Rice",
        subcategory: "White Rice",
        purchasePrice: 120,
        sellingPrice: 150,
        quantity: 1,
        stock: 5,
        minStockLevel: 20,
        unit: "kg"
      }
    ]
    localStorage.setItem('inventoryItems', JSON.stringify(sampleItems))
    return sampleItems
  }
  return JSON.parse(items)
}

export const saveItems = (items) => {
  localStorage.setItem('inventoryItems', JSON.stringify(items))
}

export const getCategories = () => {
  const categories = localStorage.getItem('inventoryCategories')
  if (!categories) {
    const defaultCategories = [
      "Vegetables", "Fruits", "Baby Products", "Dairy", "Beverages",
      "Food Cupboard", "Household", "Cooking Essentials", "Bakery", "Frozen Food",
      "Meats", "Seafood", "Snacks & Confectionery", "Rice", "Seeds & Spices",
      "Desserts & Ingredients", "Tea & Coffee", "Pet Products", "Gifting", "Party Shop",
      "Auto Care", "Health & Beauty", "Fashion", "Stationery"
    ]
    localStorage.setItem('inventoryCategories', JSON.stringify(defaultCategories))
    return defaultCategories
  }
  return JSON.parse(categories)
}

export const saveCategories = (categories) => {
  localStorage.setItem('inventoryCategories', JSON.stringify(categories))
}

export const getSales = () => {
  const sales = localStorage.getItem('salesData')
  return sales ? JSON.parse(sales) : []
}

export const saveSales = (sales) => {
  localStorage.setItem('salesData', JSON.stringify(sales))
}

export const getExpenses = () => {
  const expenses = localStorage.getItem('expensesData')
  return expenses ? JSON.parse(expenses) : []
}

export const saveExpenses = (expenses) => {
  localStorage.setItem('expensesData', JSON.stringify(expenses))
}

export const getBulkOrders = () => {
  const orders = localStorage.getItem('bulkOrders')
  return orders ? JSON.parse(orders) : []
}

export const saveBulkOrders = (orders) => {
  localStorage.setItem('bulkOrders', JSON.stringify(orders))
}