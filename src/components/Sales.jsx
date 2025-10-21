import React, { useState, useEffect } from 'react'
import { getItems, getSales, saveSales, saveItems } from '../utils/storage'

const Sales = () => {
    const [items, setItems] = useState([])
    const [sales, setSales] = useState([])
    const [cart, setCart] = useState([])
    const [selectedItem, setSelectedItem] = useState('')
    const [quantity, setQuantity] = useState(1)
    const [quantityType, setQuantityType] = useState('whole') // 'whole' or 'decimal'
    const [customerName, setCustomerName] = useState('')
    const [customerPhone, setCustomerPhone] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [suggestions, setSuggestions] = useState([])

    useEffect(() => {
        loadData()
    }, [])

    useEffect(() => {
        if (searchTerm) {
            const filtered = items
                .filter(item => item.stock > 0)
                .filter(item => 
                    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    item.category.toLowerCase().includes(searchTerm.toLowerCase())
                )
                .slice(0, 5)
            setSuggestions(filtered)
        } else {
            setSuggestions([])
        }
    }, [searchTerm, items])

    const loadData = () => {
        setItems(getItems())
        setSales(getSales())
    }

    const handleProductSelect = (item) => {
        setSelectedItem(item.id.toString())
        setSearchTerm(item.name)
        setSuggestions([])
        
        // Auto-detect quantity type based on product unit
        const shouldUseDecimal = ['kg', 'g', 'l', 'ml'].includes(item.unit)
        setQuantityType(shouldUseDecimal ? 'decimal' : 'whole')
        setQuantity(shouldUseDecimal ? 0.5 : 1)
    }

    const addToCart = () => {
        if (!selectedItem) {
            alert('Please select a product')
            return
        }

        const item = items.find(i => i.id === parseInt(selectedItem))
        if (!item) {
            alert('Please select a valid product')
            return
        }

        // Convert quantity based on unit if needed
        let finalQuantity = quantity
        if (item.unit === 'g' && quantityType === 'decimal') {
            // Convert kg to grams (0.5kg = 500g)
            finalQuantity = quantity * 1000
        } else if (item.unit === 'ml' && quantityType === 'decimal') {
            // Convert liters to ml (0.5l = 500ml)
            finalQuantity = quantity * 1000
        }

        if (finalQuantity > item.stock) {
            alert(`Only ${item.stock} ${item.unit} available`)
            return
        }

        const existingItem = cart.find(cartItem => cartItem.id === item.id)

        if (existingItem) {
            const newQuantity = existingItem.quantity + finalQuantity
            if (newQuantity > item.stock) {
                alert(`Only ${item.stock} ${item.unit} available`)
                return
            }
            setCart(cart.map(cartItem =>
                cartItem.id === item.id
                    ? {
                        ...cartItem,
                        quantity: newQuantity,
                        total: item.sellingPrice * newQuantity
                    }
                    : cartItem
            ))
        } else {
            setCart([...cart, {
                ...item,
                quantity: finalQuantity,
                total: item.sellingPrice * finalQuantity
            }])
        }

        setQuantity(1)
        setSelectedItem('')
        setSearchTerm('')
        setSuggestions([])
        setQuantityType('whole')
    }

    const removeFromCart = (id) => {
        setCart(cart.filter(item => item.id !== id))
    }

    const updateQuantity = (id, newQuantity) => {
        if (newQuantity < 0) return

        const item = items.find(i => i.id === id)
        if (newQuantity > item.stock) {
            alert(`Only ${item.stock} ${item.unit} available`)
            return
        }

        setCart(cart.map(item =>
            item.id === id
                ? {
                    ...item,
                    quantity: newQuantity,
                    total: item.sellingPrice * newQuantity
                }
                : item
        ))
    }

    const getCartTotal = () => {
        return cart.reduce((total, item) => total + item.total, 0)
    }

    const processSale = () => {
        if (cart.length === 0) {
            alert('Please add items to cart')
            return
        }

        // Update stock levels
        const updatedItems = items.map(item => {
            const cartItem = cart.find(ci => ci.id === item.id)
            if (cartItem) {
                return {
                    ...item,
                    stock: item.stock - cartItem.quantity
                }
            }
            return item
        })

        // Create sale record
        const sale = {
            id: Date.now(),
            items: cart.map(item => ({
                id: item.id,
                name: item.name,
                quantity: item.quantity,
                price: item.sellingPrice,
                total: item.total,
                unit: item.unit
            })),
            total: getCartTotal(),
            customerName: customerName || 'Walk-in Customer',
            customerPhone: customerPhone || '',
            timestamp: new Date().toISOString()
        }

        // Save data
        saveItems(updatedItems)
        const updatedSales = [...sales, sale]
        saveSales(updatedSales)

        // Print receipt (simulated)
        printReceipt(sale)

        // Reset state
        setCart([])
        setCustomerName('')
        setCustomerPhone('')
        setItems(updatedItems)
        setSales(updatedSales)

        alert('Sale completed successfully! Receipt printed.')
    }

    const printReceipt = (sale) => {
        const receiptWindow = window.open('', '_blank')
        receiptWindow.document.write(`
      <html>
        <head>
          <title>Receipt</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 20px; }
            .item { margin: 10px 0; }
            .total { font-weight: bold; margin-top: 10px; }
            .footer { margin-top: 20px; text-align: center; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>POS Store</h2>
            <p>Receipt #${sale.id}</p>
            <p>${new Date(sale.timestamp).toLocaleString()}</p>
          </div>
          <div class="customer">
            <p><strong>Customer:</strong> ${sale.customerName}</p>
            ${sale.customerPhone ? `<p><strong>Phone:</strong> ${sale.customerPhone}</p>` : ''}
          </div>
          <hr>
          ${sale.items.map(item => `
            <div class="item">
              <p><strong>${item.name}</strong></p>
              <p>${item.quantity} ${item.unit} x Rs. ${item.price} = Rs. ${item.total.toFixed(2)}</p>
            </div>
          `).join('')}
          <hr>
          <div class="total">
            <p>Total: Rs. ${sale.total.toFixed(2)}</p>
          </div>
          <div class="footer">
            <p>Thank you for your business!</p>
          </div>
        </body>
      </html>
    `)
        receiptWindow.document.close()
        receiptWindow.print()
    }

    const getDisplayQuantity = (item) => {
        if (item.unit === 'g' && item.quantity >= 1000) {
            return `${(item.quantity / 1000).toFixed(3)} kg`
        } else if (item.unit === 'ml' && item.quantity >= 1000) {
            return `${(item.quantity / 1000).toFixed(3)} l`
        }
        return `${item.quantity} ${item.unit}`
    }

    const getQuantityLabel = () => {
        if (!selectedItem) return 'Quantity'
        const item = items.find(i => i.id === parseInt(selectedItem))
        if (!item) return 'Quantity'
        
        if (quantityType === 'decimal') {
            if (item.unit === 'g') return 'Quantity (kg)'
            if (item.unit === 'ml') return 'Quantity (l)'
            return 'Quantity'
        }
        return 'Quantity'
    }

    const getQuantityStep = () => {
        return quantityType === 'decimal' ? 0.001 : 1
    }

    const getQuantityMin = () => {
        return quantityType === 'decimal' ? 0.001 : 1
    }

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                💰 Point of Sale
            </h1>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Product Selection */}
                <div className="lg:col-span-1 bg-white rounded-2xl shadow-lg p-6">
                    <h3 className="text-lg font-semibold mb-4 text-gray-800">Add Products</h3>

                    <div className="space-y-4">
                        {/* Search and Suggestions */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Search Products
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Type product name or category..."
                                />
                                {suggestions.length > 0 && (
                                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                        {suggestions.map(item => (
                                            <div
                                                key={item.id}
                                                className="px-3 py-2 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                                                onClick={() => handleProductSelect(item)}
                                            >
                                                <div className="font-medium text-gray-900">{item.name}</div>
                                                <div className="text-sm text-gray-600">
                                                    {item.category} • Rs. {item.sellingPrice} • Stock: {item.stock} {item.unit}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Selected Product Info */}
                        {selectedItem && (
                            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                                <div className="font-medium text-blue-800">
                                    Selected: {items.find(i => i.id === parseInt(selectedItem))?.name}
                                </div>
                                <div className="text-sm text-blue-600">
                                    Unit: {items.find(i => i.id === parseInt(selectedItem))?.unit}
                                </div>
                            </div>
                        )}

                        {/* Quantity Type Selection */}
                        {selectedItem && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Quantity Type
                                </label>
                                <div className="flex space-x-4">
                                    <label className="flex items-center">
                                        <input
                                            type="radio"
                                            name="quantityType"
                                            value="whole"
                                            checked={quantityType === 'whole'}
                                            onChange={(e) => setQuantityType(e.target.value)}
                                            className="text-blue-500 focus:ring-blue-500"
                                        />
                                        <span className="ml-2 text-sm">Whole Units</span>
                                    </label>
                                    <label className="flex items-center">
                                        <input
                                            type="radio"
                                            name="quantityType"
                                            value="decimal"
                                            checked={quantityType === 'decimal'}
                                            onChange={(e) => setQuantityType(e.target.value)}
                                            className="text-blue-500 focus:ring-blue-500"
                                        />
                                        <span className="ml-2 text-sm">Decimal Units</span>
                                    </label>
                                </div>
                            </div>
                        )}

                        {/* Quantity Input */}
                        {selectedItem && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    {getQuantityLabel()}
                                </label>
                                <input
                                    type="number"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    value={quantity}
                                    onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                                    min={getQuantityMin()}
                                    step={getQuantityStep()}
                                />
                                {quantityType === 'decimal' && (
                                    <div className="text-xs text-gray-500 mt-1">
                                        {quantity} {getQuantityLabel().includes('kg') ? 'kg' : getQuantityLabel().includes('l') ? 'l' : ''} = 
                                        {getQuantityLabel().includes('kg') ? ` ${(quantity * 1000).toFixed(0)}g` : ''}
                                        {getQuantityLabel().includes('l') ? ` ${(quantity * 1000).toFixed(0)}ml` : ''}
                                    </div>
                                )}
                            </div>
                        )}

                        <button
                            onClick={addToCart}
                            className="w-full bg-gradient-to-r from-green-500 to-green-600 text-white py-3 rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 font-semibold flex items-center justify-center space-x-2"
                        >
                            <span>🛒</span>
                            <span>Add to Cart</span>
                        </button>
                    </div>
                </div>

                {/* Cart Section */}
                <div className="lg:col-span-2 bg-white rounded-2xl shadow-lg p-6">
                    <h3 className="text-lg font-semibold mb-4 text-gray-800">Current Sale</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Customer Name
                            </label>
                            <input
                                type="text"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                value={customerName}
                                onChange={(e) => setCustomerName(e.target.value)}
                                placeholder="Walk-in Customer"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Phone Number
                            </label>
                            <input
                                type="text"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                value={customerPhone}
                                onChange={(e) => setCustomerPhone(e.target.value)}
                                placeholder="Optional"
                            />
                        </div>
                    </div>

                    <div className="space-y-3 mb-6 max-h-96 overflow-y-auto">
                        {cart.map(item => (
                            <div key={item.id} className="flex items-center justify-between p-4 border-2 border-gray-100 rounded-xl hover:border-blue-200 transition-colors">
                                <div className="flex-1">
                                    <div className="font-bold text-gray-900">{item.name}</div>
                                    <div className="text-sm text-gray-600">
                                        Rs. {item.sellingPrice} per {item.unit}
                                    </div>
                                    <div className="text-xs text-blue-600 font-semibold">
                                        {item.category}
                                    </div>
                                </div>

                                <div className="flex items-center space-x-3">
                                    <button
                                        onClick={() => updateQuantity(item.id, item.quantity - (item.unit === 'g' || item.unit === 'ml' ? 1 : 1))}
                                        className="w-8 h-8 bg-gradient-to-r from-red-400 to-red-500 text-white rounded-full flex items-center justify-center hover:from-red-500 hover:to-red-600 transition-all shadow-md"
                                    >
                                        -
                                    </button>
                                    <span className="font-bold text-gray-800 w-16 text-center">
                                        {getDisplayQuantity(item)}
                                    </span>
                                    <button
                                        onClick={() => updateQuantity(item.id, item.quantity + (item.unit === 'g' || item.unit === 'ml' ? 1 : 1))}
                                        className="w-8 h-8 bg-gradient-to-r from-green-400 to-green-500 text-white rounded-full flex items-center justify-center hover:from-green-500 hover:to-green-600 transition-all shadow-md"
                                    >
                                        +
                                    </button>
                                    <button
                                        onClick={() => removeFromCart(item.id)}
                                        className="ml-4 text-red-500 hover:text-red-700 transition-colors"
                                    >
                                        🗑️
                                    </button>
                                </div>

                                <div className="text-right font-bold text-green-600 ml-4 min-w-20">
                                    Rs. {item.total.toFixed(2)}
                                </div>
                            </div>
                        ))}
                    </div>

                    {cart.length > 0 && (
                        <div className="border-t-2 border-gray-200 pt-4">
                            <div className="flex justify-between items-center text-2xl font-bold mb-4">
                                <span className="text-gray-800">Total:</span>
                                <span className="text-green-600">Rs. {getCartTotal().toFixed(2)}</span>
                            </div>

                            <button
                                onClick={processSale}
                                className="w-full bg-gradient-to-r from-green-500 to-green-600 text-white py-4 rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-300 shadow-xl hover:shadow-2xl font-bold text-lg flex items-center justify-center space-x-2"
                            >
                                <span>💰</span>
                                <span>Complete Sale & Print Receipt</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Recent Sales */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-gray-800">Recent Sales</h3>
                    <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">
                        Last 10 Sales
                    </span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gradient-to-r from-gray-600 to-gray-700 text-white">
                                <th className="text-left p-4">Date & Time</th>
                                <th className="text-left p-4">Customer</th>
                                <th className="text-left p-4">Items</th>
                                <th className="text-left p-4">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sales.slice(-10).reverse().map(sale => (
                                <tr key={sale.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                                    <td className="p-4">{new Date(sale.timestamp).toLocaleString()}</td>
                                    <td className="p-4">
                                        <div className="font-semibold">{sale.customerName}</div>
                                        {sale.customerPhone && (
                                            <div className="text-sm text-gray-600">{sale.customerPhone}</div>
                                        )}
                                    </td>
                                    <td className="p-4">
                                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm font-semibold">
                                            {sale.items.reduce((sum, item) => sum + item.quantity, 0)} items
                                        </span>
                                    </td>
                                    <td className="p-4 font-bold text-green-600">Rs. {sale.total.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}

export default Sales