import React, { useState, useEffect } from 'react'
import { getItems, saveItems, getExpenses, saveExpenses, getBulkOrders, saveBulkOrders } from '../utils/storage'

const Stock = () => {
  const [items, setItems] = useState([])
  const [lowStockItems, setLowStockItems] = useState([])
  const [showReorderModal, setShowReorderModal] = useState(false)
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)
  const [reorderQuantity, setReorderQuantity] = useState(0)
  const [bulkOrders, setBulkOrders] = useState([])
  const [pendingOrders, setPendingOrders] = useState([])
  const [supplierInfo, setSupplierInfo] = useState({
    name: '',
    contact: '',
    deliveryDate: ''
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = () => {
    const itemsData = getItems()
    const savedBulkOrders = getBulkOrders()
    
    setItems(itemsData)
    const lowStock = itemsData.filter(item => item.stock < item.minStockLevel)
    setLowStockItems(lowStock)
    
    // Separate pending orders
    const pending = savedBulkOrders.filter(order => order.status === 'pending')
    setPendingOrders(pending)
    
    // Initialize bulk orders for low stock items (only if not already in pending orders)
    const initialBulkOrders = lowStock
      .filter(item => !pending.some(order => order.items.some(oi => oi.itemId === item.id)))
      .map(item => ({
        itemId: item.id,
        name: item.name,
        category: item.category,
        currentStock: item.stock,
        minStockLevel: item.minStockLevel,
        orderQuantity: item.minStockLevel - item.stock,
        unitCost: item.purchasePrice,
        totalCost: (item.minStockLevel - item.stock) * item.purchasePrice,
        unit: item.unit
      }))
    
    setBulkOrders(initialBulkOrders)
  }

  const openReorderModal = (item) => {
    setSelectedItem(item)
    setReorderQuantity(item.minStockLevel - item.stock)
    setShowReorderModal(true)
  }

  const openBulkModal = () => {
    setShowBulkModal(true)
  }

  const updateBulkOrder = (itemId, field, value) => {
    setBulkOrders(prev => prev.map(order => {
      if (order.itemId === itemId) {
        const updated = { ...order, [field]: value }
        if (field === 'orderQuantity' || field === 'unitCost') {
          updated.totalCost = updated.orderQuantity * updated.unitCost
        }
        return updated
      }
      return order
    }))
  }

  const processReorder = () => {
    if (!selectedItem || reorderQuantity <= 0) return

    const updatedItems = items.map(item => 
      item.id === selectedItem.id 
        ? { ...item, stock: item.stock + reorderQuantity }
        : item
    )

    const expense = {
      id: Date.now(),
      type: 'stock_purchase',
      description: `Stock purchase: ${reorderQuantity} ${selectedItem.unit} of ${selectedItem.name}`,
      amount: reorderQuantity * selectedItem.purchasePrice,
      timestamp: new Date().toISOString()
    }

    const expenses = getExpenses()
    saveExpenses([...expenses, expense])

    setItems(updatedItems)
    saveItems(updatedItems)
    setShowReorderModal(false)
    loadData()
    
    alert(`Added ${reorderQuantity} ${selectedItem.unit} of ${selectedItem.name} to stock. Expense recorded.`)
  }

  const processBulkOrder = () => {
    if (bulkOrders.length === 0) return

    const totalCost = bulkOrders.reduce((sum, order) => sum + order.totalCost, 0)

    // Create pending order
    const orderData = {
      id: Date.now(),
      items: bulkOrders.filter(order => order.orderQuantity > 0),
      totalCost: totalCost,
      supplier: supplierInfo,
      status: 'pending',
      orderDate: new Date().toISOString(),
      deliveryDate: supplierInfo.deliveryDate || null
    }

    // Save to bulk orders storage
    const existingOrders = getBulkOrders()
    saveBulkOrders([...existingOrders, orderData])

    // Record expense
    if (totalCost > 0) {
      const expense = {
        id: Date.now(),
        type: 'bulk_stock_purchase',
        description: `Bulk stock order from ${supplierInfo.name || 'supplier'} - Status: Pending`,
        amount: totalCost,
        timestamp: new Date().toISOString(),
        details: bulkOrders.filter(order => order.orderQuantity > 0).map(order => ({
          name: order.name,
          quantity: order.orderQuantity,
          unit: order.unit,
          cost: order.totalCost
        })),
        supplier: supplierInfo,
        status: 'pending'
      }

      const expenses = getExpenses()
      saveExpenses([...expenses, expense])
    }

    setShowBulkModal(false)
    loadData()

    alert(`Bulk order placed as pending! Total cost: Rs. ${totalCost.toFixed(2)}. Stock will be updated when marked as delivered.`)
  }

  const markOrderAsDelivered = (orderId) => {
    const existingOrders = getBulkOrders()
    const orderToUpdate = existingOrders.find(order => order.id === orderId)
    
    if (!orderToUpdate) return

    // Update stock levels
    const updatedItems = items.map(item => {
      const orderItem = orderToUpdate.items.find(oi => oi.itemId === item.id)
      if (orderItem && orderItem.orderQuantity > 0) {
        return {
          ...item,
          stock: item.stock + orderItem.orderQuantity
        }
      }
      return item
    })

    // Update order status
    const updatedOrders = existingOrders.map(order => 
      order.id === orderId 
        ? { ...order, status: 'delivered', deliveryDate: new Date().toISOString() }
        : order
    )

    setItems(updatedItems)
    saveItems(updatedItems)
    saveBulkOrders(updatedOrders)
    loadData()

    alert('Order marked as delivered! Stock has been updated.')
  }

  const deletePendingOrder = (orderId) => {
    if (window.confirm('Are you sure you want to delete this pending order?')) {
      const existingOrders = getBulkOrders()
      const updatedOrders = existingOrders.filter(order => order.id !== orderId)
      saveBulkOrders(updatedOrders)
      loadData()
      alert('Pending order deleted!')
    }
  }

  const printStockReport = () => {
    const printWindow = window.open('', '_blank')
    const today = new Date().toLocaleDateString()
    
    printWindow.document.write(`
      <html>
        <head>
          <title>Stock Management Report</title>
          <script src="https://cdn.tailwindcss.com"></script>
        </head>
        <body class="bg-gradient-to-br from-purple-400 to-purple-600 min-h-screen p-6">
          <div class="bg-white rounded-2xl shadow-2xl p-8 max-w-6xl mx-auto">
            <div class="text-center mb-8 border-b-2 border-purple-200 pb-6">
              <h1 class="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                📦 Stock Management Report
              </h1>
              <p class="text-xl text-gray-600 mt-2">Generated on: ${today}</p>
            </div>

            <div class="mb-8 bg-red-50 rounded-xl p-6 border-2 border-red-200">
              <h2 class="text-2xl font-bold text-red-800 flex items-center gap-3 mb-4">
                <span>🚨</span>
                Low Stock Alert (${lowStockItems.length} items)
              </h2>
              ${lowStockItems.length > 0 ? `
                <div class="overflow-x-auto">
                  <table class="w-full bg-white rounded-lg shadow-lg">
                    <thead class="bg-gradient-to-r from-red-500 to-red-600 text-white">
                      <tr>
                        <th class="p-4 text-left">Product Name</th>
                        <th class="p-4 text-left">Category</th>
                        <th class="p-4 text-left">Current Stock</th>
                        <th class="p-4 text-left">Minimum Required</th>
                        <th class="p-4 text-left">Need to Order</th>
                        <th class="p-4 text-left">Unit</th>
                        <th class="p-4 text-left">Restock Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${lowStockItems.map(item => {
                        const needToOrder = item.minStockLevel - item.stock
                        const restockCost = needToOrder * item.purchasePrice
                        return `
                          <tr class="border-b border-red-100 hover:bg-red-50">
                            <td class="p-4 font-semibold">${item.name}</td>
                            <td class="p-4">${item.category}</td>
                            <td class="p-4">
                              <span class="bg-red-100 text-red-800 px-3 py-1 rounded-full font-bold">${item.stock}</span>
                            </td>
                            <td class="p-4">${item.minStockLevel}</td>
                            <td class="p-4">
                              <span class="bg-red-500 text-white px-3 py-1 rounded-full font-bold">${needToOrder}</span>
                            </td>
                            <td class="p-4">${item.unit}</td>
                            <td class="p-4 font-bold text-orange-600">Rs. ${restockCost.toFixed(2)}</td>
                          </tr>
                        `
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              ` : `
                <div class="text-center py-8">
                  <div class="text-6xl mb-4">🎉</div>
                  <h3 class="text-2xl font-bold text-green-600 mb-2">All items are sufficiently stocked!</h3>
                  <p class="text-gray-600">No low stock items found.</p>
                </div>
              `}
            </div>

            ${pendingOrders.length > 0 ? `
              <div class="mb-8 bg-yellow-50 rounded-xl p-6 border-2 border-yellow-200">
                <h2 class="text-2xl font-bold text-yellow-800 flex items-center gap-3 mb-4">
                  <span>⏳</span>
                  Pending Orders (${pendingOrders.length} orders)
                </h2>
                <div class="overflow-x-auto">
                  <table class="w-full bg-white rounded-lg shadow-lg">
                    <thead class="bg-gradient-to-r from-yellow-500 to-yellow-600 text-white">
                      <tr>
                        <th class="p-4 text-left">Order ID</th>
                        <th class="p-4 text-left">Supplier</th>
                        <th class="p-4 text-left">Items Count</th>
                        <th class="p-4 text-left">Total Cost</th>
                        <th class="p-4 text-left">Order Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${pendingOrders.map(order => `
                        <tr class="border-b border-yellow-100 hover:bg-yellow-50">
                          <td class="p-4 font-semibold">#${order.id}</td>
                          <td class="p-4">${order.supplier?.name || 'Unknown'}</td>
                          <td class="p-4">
                            <span class="bg-blue-100 text-blue-800 px-3 py-1 rounded-full font-bold">${order.items.length}</span>
                          </td>
                          <td class="p-4 font-bold text-green-600">Rs. ${order.totalCost.toFixed(2)}</td>
                          <td class="p-4">${new Date(order.orderDate).toLocaleDateString()}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            ` : ''}

            <div class="mb-8 bg-green-50 rounded-xl p-6 border-2 border-green-200">
              <h2 class="text-2xl font-bold text-green-800 flex items-center gap-3 mb-4">
                <span>📊</span>
                Complete Stock Summary
              </h2>
              <div class="overflow-x-auto">
                <table class="w-full bg-white rounded-lg shadow-lg">
                  <thead class="bg-gradient-to-r from-green-500 to-green-600 text-white">
                    <tr>
                      <th class="p-4 text-left">Product Name</th>
                      <th class="p-4 text-left">Category</th>
                      <th class="p-4 text-left">Current Stock</th>
                      <th class="p-4 text-left">Minimum Stock</th>
                      <th class="p-4 text-left">Status</th>
                      <th class="p-4 text-left">Unit</th>
                      <th class="p-4 text-left">Stock Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${items.map(item => {
                      const stockValue = item.stock * item.purchasePrice
                      const isLowStock = item.stock < item.minStockLevel
                      return `
                        <tr class="border-b border-green-100 hover:bg-green-50">
                          <td class="p-4 font-semibold">${item.name}</td>
                          <td class="p-4">${item.category}</td>
                          <td class="p-4">
                            <span class="${isLowStock ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'} px-3 py-1 rounded-full font-bold">${item.stock}</span>
                          </td>
                          <td class="p-4">${item.minStockLevel}</td>
                          <td class="p-4">
                            <span class="${isLowStock ? 'bg-red-500 text-white' : 'bg-green-500 text-white'} px-3 py-1 rounded-full font-bold text-sm">${isLowStock ? 'LOW STOCK' : 'IN STOCK'}</span>
                          </td>
                          <td class="p-4">${item.unit}</td>
                          <td class="p-4 font-bold text-gray-800">Rs. ${stockValue.toFixed(2)}</td>
                        </tr>
                      `
                    }).join('')}
                  </tbody>
                </table>
              </div>
            </div>

            <div class="bg-blue-50 rounded-xl p-6 border-2 border-blue-200">
              <h2 class="text-2xl font-bold text-blue-800 flex items-center gap-3 mb-6">
                <span>📈</span>
                Stock Statistics
              </h2>
              <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div class="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl text-center shadow-lg">
                  <div class="text-3xl font-bold mb-2">${items.length}</div>
                  <div class="text-purple-100">Total Products</div>
                </div>
                <div class="bg-gradient-to-br from-red-500 to-red-600 text-white p-6 rounded-xl text-center shadow-lg">
                  <div class="text-3xl font-bold mb-2">${lowStockItems.length}</div>
                  <div class="text-red-100">Low Stock Items</div>
                </div>
                <div class="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl text-center shadow-lg">
                  <div class="text-3xl font-bold mb-2">Rs. ${items.reduce((sum, item) => sum + (item.stock * item.purchasePrice), 0).toFixed(2)}</div>
                  <div class="text-green-100">Total Stock Value</div>
                </div>
                <div class="bg-gradient-to-br from-orange-500 to-orange-600 text-white p-6 rounded-xl text-center shadow-lg">
                  <div class="text-3xl font-bold mb-2">Rs. ${lowStockItems.reduce((sum, item) => sum + ((item.minStockLevel - item.stock) * item.purchasePrice), 0).toFixed(2)}</div>
                  <div class="text-orange-100">Restock Cost Estimate</div>
                </div>
              </div>
            </div>

            <div class="mt-8 text-center border-t-2 border-gray-200 pt-6">
              <p class="text-gray-600"><strong>POS Inventory System</strong> - Stock Management Report</p>
              <p class="text-gray-500 text-sm">Generated automatically by the inventory management system</p>
            </div>
          </div>

          <div class="no-print text-center mt-6 space-x-4">
            <button onclick="window.print()" class="bg-gradient-to-r from-purple-500 to-purple-600 text-white px-8 py-3 rounded-xl shadow-lg hover:from-purple-600 hover:to-purple-700 transition-all font-semibold">
              🖨️ Print Report
            </button>
            <button onclick="window.close()" class="bg-gradient-to-r from-red-500 to-red-600 text-white px-8 py-3 rounded-xl shadow-lg hover:from-red-600 hover:to-red-700 transition-all font-semibold">
              ❌ Close Window
            </button>
          </div>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  const printBulkOrderForm = () => {
    const printWindow = window.open('', '_blank')
    const today = new Date().toLocaleDateString()
    
    printWindow.document.write(`
      <html>
        <head>
          <title>Bulk Order Form - ${supplierInfo.name || 'Supplier'}</title>
          <script src="https://cdn.tailwindcss.com"></script>
        </head>
        <body class="bg-gradient-to-br from-orange-400 to-red-500 min-h-screen p-6">
          <div class="bg-white rounded-2xl shadow-2xl p-8 max-w-6xl mx-auto">
            <div class="text-center mb-8 border-b-2 border-orange-200 pb-6">
              <h1 class="text-4xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
                📋 Bulk Stock Order Form
              </h1>
              <p class="text-xl text-gray-600 mt-2">Order Date: ${today}</p>
              <p class="text-lg font-semibold text-yellow-600">⏳ PENDING DELIVERY</p>
            </div>

            <div class="mb-8 bg-orange-50 rounded-xl p-6 border-2 border-orange-200 border-dashed">
              <h3 class="text-xl font-bold text-orange-800 mb-4">🏢 Supplier Information</h3>
              <div class="grid md:grid-cols-3 gap-4">
                <div>
                  <p class="text-sm text-orange-600 font-semibold">Name:</p>
                  <p class="text-lg">${supplierInfo.name || 'To be filled'}</p>
                </div>
                <div>
                  <p class="text-sm text-orange-600 font-semibold">Contact:</p>
                  <p class="text-lg">${supplierInfo.contact || 'To be filled'}</p>
                </div>
                <div>
                  <p class="text-sm text-orange-600 font-semibold">Delivery Date:</p>
                  <p class="text-lg">${supplierInfo.deliveryDate || 'To be filled'}</p>
                </div>
              </div>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full bg-white rounded-lg shadow-lg">
                <thead class="bg-gradient-to-r from-orange-500 to-red-500 text-white">
                  <tr>
                    <th class="p-4 text-left">Product</th>
                    <th class="p-4 text-left">Category</th>
                    <th class="p-4 text-left">Order Quantity</th>
                    <th class="p-4 text-left">Unit Cost (Rs.)</th>
                    <th class="p-4 text-left">Total Cost (Rs.)</th>
                    <th class="p-4 text-left">Unit</th>
                  </tr>
                </thead>
                <tbody>
                  ${bulkOrders.map(order => `
                    <tr class="border-b border-orange-100 hover:bg-orange-50">
                      <td class="p-4 font-semibold">${order.name}</td>
                      <td class="p-4">${order.category}</td>
                      <td class="p-4">
                        <span class="bg-blue-100 text-blue-800 px-3 py-1 rounded-full font-bold">${order.orderQuantity}</span>
                      </td>
                      <td class="p-4 font-semibold">${order.unitCost.toFixed(2)}</td>
                      <td class="p-4 font-bold text-green-600">${order.totalCost.toFixed(2)}</td>
                      <td class="p-4">${order.unit}</td>
                    </tr>
                  `).join('')}
                  <tr class="bg-gradient-to-r from-gray-100 to-gray-200 font-bold text-lg">
                    <td colspan="4" class="p-4 text-right">Grand Total:</td>
                    <td class="p-4 text-green-600">Rs. ${bulkOrders.reduce((sum, order) => sum + order.totalCost, 0).toFixed(2)}</td>
                    <td class="p-4"></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="mt-8 text-center border-t-2 border-gray-200 pt-6">
              <p class="text-gray-600"><strong>POS Inventory System</strong> - Bulk Order Form</p>
              <p class="text-sm text-yellow-600">Status: ⏳ PENDING - Stock will be updated upon delivery</p>
            </div>
          </div>

          <div class="no-print text-center mt-6 space-x-4">
            <button onclick="window.print()" class="bg-gradient-to-r from-green-500 to-green-600 text-white px-8 py-3 rounded-xl shadow-lg hover:from-green-600 hover:to-green-700 transition-all font-semibold">
              🖨️ Print Order Form
            </button>
            <button onclick="window.close()" class="bg-gradient-to-r from-gray-500 to-gray-600 text-white px-8 py-3 rounded-xl shadow-lg hover:from-gray-600 hover:to-gray-700 transition-all font-semibold">
              ❌ Close Window
            </button>
          </div>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  const totalBulkCost = bulkOrders.reduce((sum, order) => sum + order.totalCost, 0)

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
          📦 Stock Management
        </h1>
        <div className="flex space-x-3">
          <button
            onClick={printStockReport}
            className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-3 rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-300 shadow-lg hover:shadow-xl flex items-center space-x-2 font-semibold"
          >
            <span>📊</span>
            <span>Print Stock Report</span>
          </button>
          {lowStockItems.length > 0 && (
            <button
              onClick={openBulkModal}
              className="bg-gradient-to-r from-purple-500 to-purple-600 text-white px-6 py-3 rounded-xl hover:from-purple-600 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl flex items-center space-x-2 font-semibold"
            >
              <span>📦</span>
              <span>Bulk Reorder ({lowStockItems.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Pending Orders Alert */}
      {pendingOrders.length > 0 && (
        <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-200 rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <div className="text-3xl bg-yellow-500 text-white p-3 rounded-full">⏳</div>
              <div>
                <h3 className="text-2xl font-bold text-yellow-800">
                  Pending Orders
                </h3>
                <p className="text-yellow-600">
                  {pendingOrders.length} orders waiting for delivery
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-yellow-600">
                Total pending amount: <span className="font-bold text-yellow-800 text-lg">
                  Rs. {pendingOrders.reduce((sum, order) => sum + order.totalCost, 0).toFixed(2)}
                </span>
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {pendingOrders.map(order => (
              <div key={order.id} className="bg-white rounded-xl p-4 border-2 border-yellow-200 shadow-md">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="font-bold text-gray-900 text-lg">Order #{order.id}</h4>
                    <p className="text-sm text-gray-600">Supplier: {order.supplier?.name || 'Unknown'}</p>
                    <p className="text-sm text-gray-600">Order Date: {new Date(order.orderDate).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-green-600">Rs. {order.totalCost.toFixed(2)}</p>
                    <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-bold">
                      ⏳ Pending
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                  {order.items.map((item, index) => (
                    <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <span className="font-semibold">{item.name}</span>
                      <div className="flex items-center space-x-2">
                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-bold">
                          {item.orderQuantity} {item.unit}
                        </span>
                        <span className="text-green-600 font-bold">Rs. {item.totalCost.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end space-x-2 mt-3">
                  <button
                    onClick={() => deletePendingOrder(order.id)}
                    className="bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-2 rounded-lg hover:from-red-600 hover:to-red-700 transition-all duration-300 text-sm font-semibold"
                  >
                    Delete Order
                  </button>
                  <button
                    onClick={() => markOrderAsDelivered(order.id)}
                    className="bg-gradient-to-r from-green-500 to-green-600 text-white px-4 py-2 rounded-lg hover:from-green-600 hover:to-green-700 transition-all duration-300 text-sm font-semibold"
                  >
                    Mark as Delivered
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Low Stock Alert */}
      {lowStockItems.length > 0 && (
        <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-200 rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <div className="text-3xl bg-yellow-500 text-white p-3 rounded-full">⚠️</div>
              <div>
                <h3 className="text-2xl font-bold text-yellow-800">
                  Low Stock Alert
                </h3>
                <p className="text-yellow-600">
                  {lowStockItems.length} items need immediate attention
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-yellow-600">
                Total units needed: <span className="font-bold text-yellow-800 text-lg">
                  {lowStockItems.reduce((sum, item) => sum + (item.minStockLevel - item.stock), 0)}
                </span>
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lowStockItems.map(item => (
              <div key={item.id} className="bg-white rounded-xl p-4 border-2 border-yellow-200 shadow-md hover:shadow-lg transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <h4 className="font-bold text-gray-900 text-lg">{item.name}</h4>
                  <span className="bg-red-500 text-white text-xs px-3 py-1 rounded-full font-bold">
                    Need {item.minStockLevel - item.stock} {item.unit}
                  </span>
                </div>
                <div className="text-sm text-gray-600 space-y-2">
                  <div className="flex justify-between">
                    <span>Current:</span>
                    <span className="text-red-600 font-bold">{item.stock} {item.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Minimum:</span>
                    <span>{item.minStockLevel} {item.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cost to restock:</span>
                    <span className="font-bold text-orange-600">
                      Rs. {((item.minStockLevel - item.stock) * item.purchasePrice).toFixed(2)}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => openReorderModal(item)}
                  className="w-full mt-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white py-2 rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-300 shadow-md hover:shadow-lg font-semibold"
                >
                  Quick Reorder
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All Items Stock Table */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100">
          <h3 className="text-2xl font-bold text-gray-800">All Products Stock</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gradient-to-r from-gray-600 to-gray-700 text-white">
                <th className="text-left p-4">Product</th>
                <th className="text-left p-4">Category</th>
                <th className="text-left p-4">Current Stock</th>
                <th className="text-left p-4">Min Stock</th>
                <th className="text-left p-4">Status</th>
                <th className="text-left p-4">Reorder Cost</th>
                <th className="text-left p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => {
                const needToOrder = Math.max(0, item.minStockLevel - item.stock)
                const reorderCost = needToOrder * item.purchasePrice
                
                return (
                  <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-gray-900">{item.name}</div>
                      <div className="text-sm text-gray-600">{item.unit}</div>
                    </td>
                    <td className="p-4">{item.category}</td>
                    <td className="p-4">
                      <span className={`font-bold ${
                        item.stock < item.minStockLevel ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {item.stock}
                      </span>
                    </td>
                    <td className="p-4">{item.minStockLevel}</td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        item.stock < item.minStockLevel 
                          ? 'bg-red-100 text-red-800' 
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {item.stock < item.minStockLevel ? `Low Stock (Need ${needToOrder})` : 'In Stock'}
                      </span>
                    </td>
                    <td className="p-4">
                      {needToOrder > 0 ? (
                        <span className="text-orange-600 font-bold">
                          Rs. {reorderCost.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => openReorderModal(item)}
                        className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-4 py-2 rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-300 shadow-md hover:shadow-lg font-semibold text-sm"
                      >
                        Adjust Stock
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Single Item Reorder Modal */}
      {showReorderModal && selectedItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-blue-100 rounded-t-2xl">
              <h2 className="text-xl font-bold text-gray-800">
                Reorder Stock - {selectedItem.name}
              </h2>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Current Stock:</span>
                  <div className="font-bold">{selectedItem.stock} {selectedItem.unit}</div>
                </div>
                <div>
                  <span className="text-gray-600">Minimum Required:</span>
                  <div className="font-bold">{selectedItem.minStockLevel} {selectedItem.unit}</div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quantity to Add
                </label>
                <input
                  type="number"
                  min="1"
                  value={reorderQuantity}
                  onChange={(e) => setReorderQuantity(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
                <div className="text-sm text-blue-800 space-y-1">
                  <div>New stock: <span className="font-bold">{selectedItem.stock + reorderQuantity} {selectedItem.unit}</span></div>
                  <div>Cost: <span className="font-bold">Rs. {(reorderQuantity * selectedItem.purchasePrice).toFixed(2)}</span></div>
                  <div className="text-xs">This expense will be recorded in the dashboard</div>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => setShowReorderModal(false)}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={processReorder}
                className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-all duration-300 shadow-md hover:shadow-lg font-semibold"
              >
                Update Stock & Record Expense
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Reorder Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-purple-100 rounded-t-2xl">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-800">
                  Bulk Stock Reorder
                </h2>
                <div className="flex space-x-3">
                  <button
                    onClick={printBulkOrderForm}
                    className="bg-gradient-to-r from-green-500 to-green-600 text-white px-4 py-2 rounded-lg hover:from-green-600 hover:to-green-700 transition-all duration-300 shadow-md font-semibold"
                  >
                    Print Order Form
                  </button>
                  <button
                    onClick={() => setShowBulkModal(false)}
                    className="text-gray-500 hover:text-gray-700 text-2xl"
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Supplier Information */}
              <div className="bg-gradient-to-r from-orange-50 to-orange-100 p-6 rounded-xl border-2 border-orange-200">
                <h3 className="font-bold text-orange-800 text-lg mb-4">🏢 Supplier Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-orange-700 mb-1">
                      Supplier Name
                    </label>
                    <input
                      type="text"
                      value={supplierInfo.name}
                      onChange={(e) => setSupplierInfo(prev => ({...prev, name: e.target.value}))}
                      className="w-full px-3 py-2 border border-orange-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="Enter supplier name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-orange-700 mb-1">
                      Contact
                    </label>
                    <input
                      type="text"
                      value={supplierInfo.contact}
                      onChange={(e) => setSupplierInfo(prev => ({...prev, contact: e.target.value}))}
                      className="w-full px-3 py-2 border border-orange-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="Phone or email"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-orange-700 mb-1">
                      Delivery Date
                    </label>
                    <input
                      type="date"
                      value={supplierInfo.deliveryDate}
                      onChange={(e) => setSupplierInfo(prev => ({...prev, deliveryDate: e.target.value}))}
                      className="w-full px-3 py-2 border border-orange-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* Bulk Order Table */}
              <div>
                <h3 className="font-bold text-gray-800 text-lg mb-4">📋 Order Items</h3>
                <div className="overflow-x-auto">
                  <table className="w-full bg-gray-50 rounded-lg">
                    <thead>
                      <tr className="bg-gradient-to-r from-gray-600 to-gray-700 text-white">
                        <th className="text-left p-4">Product</th>
                        <th className="text-left p-4">Current Stock</th>
                        <th className="text-left p-4">Need</th>
                        <th className="text-left p-4">Order Qty</th>
                        <th className="text-left p-4">Unit Cost (Rs.)</th>
                        <th className="text-left p-4">Total Cost (Rs.)</th>
                        <th className="text-left p-4">Unit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bulkOrders.map(order => (
                        <tr key={order.itemId} className="border-b border-gray-200 hover:bg-white transition-colors">
                          <td className="p-4">
                            <div className="font-bold text-gray-900">{order.name}</div>
                            <div className="text-sm text-gray-600">{order.category}</div>
                          </td>
                          <td className="p-4">{order.currentStock}</td>
                          <td className="p-4">
                            <span className="bg-red-100 text-red-800 px-2 py-1 rounded-full font-bold text-sm">
                              {order.minStockLevel - order.currentStock}
                            </span>
                          </td>
                          <td className="p-4">
                            <input
                              type="number"
                              min="0"
                              value={order.orderQuantity}
                              onChange={(e) => updateBulkOrder(order.itemId, 'orderQuantity', parseInt(e.target.value) || 0)}
                              className="w-20 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </td>
                          <td className="p-4">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={order.unitCost}
                              onChange={(e) => updateBulkOrder(order.itemId, 'unitCost', parseFloat(e.target.value) || 0)}
                              className="w-24 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </td>
                          <td className="p-4 font-bold text-green-600">
                            Rs. {order.totalCost.toFixed(2)}
                          </td>
                          <td className="p-4">{order.unit}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-gradient-to-r from-gray-100 to-gray-200 font-bold text-gray-800">
                        <td colSpan="5" className="p-4 text-right text-lg">Grand Total:</td>
                        <td className="p-4 text-green-600 text-lg">Rs. {totalBulkCost.toFixed(2)}</td>
                        <td className="p-4"></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
                <div className="text-blue-800">
                  <p className="font-bold text-lg">Total Order Cost: Rs. {totalBulkCost.toFixed(2)}</p>
                  <p className="text-sm mt-1">This amount will be recorded as an expense in the dashboard</p>
                  <p className="text-sm font-semibold mt-2 text-yellow-600">
                    ⏳ Order will be saved as PENDING - Stock will update when marked as delivered
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end space-x-3 bg-gray-50 rounded-b-2xl">
              <button
                onClick={() => setShowBulkModal(false)}
                className="px-6 py-3 text-gray-700 border border-gray-300 rounded-xl hover:bg-gray-100 transition-colors font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={processBulkOrder}
                disabled={totalBulkCost === 0}
                className="px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl hover:from-purple-600 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl font-semibold disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed"
              >
                Save as Pending Order
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default Stock