import React, { useState, useEffect } from 'react'
import { getItems, saveItems, getCategories } from '../utils/storage'

const Products = () => {
    const [items, setItems] = useState([])
    const [categories, setCategories] = useState([])
    const [filteredItems, setFilteredItems] = useState([])
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedCategory, setSelectedCategory] = useState('all')
    const [showModal, setShowModal] = useState(false)
    const [editingItem, setEditingItem] = useState(null)
    const [formData, setFormData] = useState({
        name: '',
        category: '',
        subcategory: '',
        purchasePrice: '',
        sellingPrice: '',
        quantity: '',
        stock: '',
        minStockLevel: '',
        unit: 'pcs'
    })

    useEffect(() => {
        loadData()
    }, [])

    useEffect(() => {
        filterItems()
    }, [items, searchTerm, selectedCategory])

    const loadData = () => {
        const itemsData = getItems()
        const categoriesData = getCategories()
        setItems(itemsData)
        setCategories(categoriesData)
    }

    const filterItems = () => {
        let filtered = items

        if (selectedCategory !== 'all') {
            filtered = filtered.filter(item => item.category === selectedCategory)
        }

        if (searchTerm) {
            filtered = filtered.filter(item =>
                item.name.toLowerCase().includes(searchTerm.toLowerCase())
            )
        }

        setFilteredItems(filtered)
    }

    const handleInputChange = (e) => {
        const { name, value } = e.target
        setFormData(prev => ({
            ...prev,
            [name]: value
        }))
    }

    const openAddModal = () => {
        setEditingItem(null)
        setFormData({
            name: '',
            category: '',
            subcategory: '',
            purchasePrice: '',
            sellingPrice: '',
            quantity: '',
            stock: '',
            minStockLevel: '10',
            unit: 'pcs'
        })
        setShowModal(true)
    }

    const openEditModal = (item) => {
        setEditingItem(item)
        setFormData({
            name: item.name,
            category: item.category,
            subcategory: item.subcategory || '',
            purchasePrice: item.purchasePrice,
            sellingPrice: item.sellingPrice,
            quantity: item.quantity || '',
            stock: item.stock,
            minStockLevel: item.minStockLevel,
            unit: item.unit || 'pcs'
        })
        setShowModal(true)
    }

    const saveItem = () => {
        if (!formData.name || !formData.category || !formData.purchasePrice || !formData.sellingPrice) {
            alert('Please fill in all required fields')
            return
        }

        const newItem = {
            id: editingItem ? editingItem.id : Date.now(),
            ...formData,
            purchasePrice: parseFloat(formData.purchasePrice),
            sellingPrice: parseFloat(formData.sellingPrice),
            quantity: parseInt(formData.quantity) || 0,
            stock: parseInt(formData.stock),
            minStockLevel: parseInt(formData.minStockLevel)
        }

        let updatedItems
        if (editingItem) {
            updatedItems = items.map(item =>
                item.id === editingItem.id ? newItem : item
            )
        } else {
            updatedItems = [...items, newItem]
        }

        setItems(updatedItems)
        saveItems(updatedItems)
        setShowModal(false)
        loadData()
    }

    const deleteItem = (id) => {
        if (window.confirm('Are you sure you want to delete this item?')) {
            const updatedItems = items.filter(item => item.id !== id)
            setItems(updatedItems)
            saveItems(updatedItems)
        }
    }

    const ProductCard = ({ item }) => (
        <div className={`bg-white rounded-lg shadow-sm border-l-4 ${item.stock < item.minStockLevel ? 'border-yellow-500' : 'border-green-500'
            }`}>
            <div className="p-4">
                <div className="flex justify-between items-start mb-3">
                    <h3 className="text-lg font-semibold text-gray-900">{item.name}</h3>
                    <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                        {item.category}
                    </span>
                </div>

                <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                        <span className="text-gray-600">Purchase Price:</span>
                        <span className="font-medium">Rs. {item.purchasePrice.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600">Selling Price:</span>
                        <span className="font-medium">Rs. {item.sellingPrice.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600">Stock:</span>
                        <span className={`font-medium ${item.stock < item.minStockLevel ? 'text-red-600' : 'text-green-600'
                            }`}>
                            {item.stock} {item.unit}
                        </span>
                    </div>
                    {item.stock < item.minStockLevel && (
                        <div className="flex justify-between">
                            <span className="text-gray-600">Min Stock:</span>
                            <span className="text-red-600 font-medium">
                                {item.minStockLevel} {item.unit}
                            </span>
                        </div>
                    )}
                </div>

                <div className="flex space-x-2 mt-4">
                    <button
                        onClick={() => openEditModal(item)}
                        className="flex-1 bg-yellow-500 text-white py-2 px-3 rounded hover:bg-yellow-600 transition-colors text-sm"
                    >
                        Edit
                    </button>
                    <button
                        onClick={() => deleteItem(item.id)}
                        className="flex-1 bg-red-500 text-white py-2 px-3 rounded hover:bg-red-600 transition-colors text-sm"
                    >
                        Delete
                    </button>
                </div>
            </div>
        </div>
    )

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-900">Products Management</h1>
                <button
                    onClick={openAddModal}
                    className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-2 rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all duration-300 flex items-center space-x-2 shadow-lg hover:shadow-xl"
                >
                    <span>+</span>
                    <span>Add New Product</span>
                </button>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-4">
                <div className="flex flex-col md:flex-row gap-4">
                    <input
                        type="text"
                        placeholder="Search products..."
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                        <option value="all">All Categories</option>
                        {categories.map(category => (
                            <option key={category} value={category}>{category}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredItems.map(item => (
                    <ProductCard key={item.id} item={item} />
                ))}
            </div>

            {filteredItems.length === 0 && (
                <div className="text-center py-12">
                    <div className="text-6xl mb-4">📦</div>
                    <h3 className="text-xl font-semibold text-gray-600 mb-2">No products found</h3>
                    <p className="text-gray-500">Try changing your search or add a new product</p>
                </div>
            )}

            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b">
                            <h2 className="text-xl font-semibold text-gray-900">
                                {editingItem ? 'Edit Product' : 'Add New Product'}
                            </h2>
                        </div>

                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Product Name *
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Category *
                                    </label>
                                    <select
                                        name="category"
                                        value={formData.category}
                                        onChange={handleInputChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        required
                                    >
                                        <option value="">Select Category</option>
                                        {categories.map(category => (
                                            <option key={category} value={category}>{category}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Subcategory
                                    </label>
                                    <input
                                        type="text"
                                        name="subcategory"
                                        value={formData.subcategory}
                                        onChange={handleInputChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Purchase Price (Rs.) *
                                    </label>
                                    <input
                                        type="number"
                                        name="purchasePrice"
                                        value={formData.purchasePrice}
                                        onChange={handleInputChange}
                                        step="0.01"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Selling Price (Rs.) *
                                    </label>
                                    <input
                                        type="number"
                                        name="sellingPrice"
                                        value={formData.sellingPrice}
                                        onChange={handleInputChange}
                                        step="0.01"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Quantity
                                    </label>
                                    <input
                                        type="number"
                                        name="quantity"
                                        value={formData.quantity}
                                        onChange={handleInputChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Stock *
                                    </label>
                                    <input
                                        type="number"
                                        name="stock"
                                        value={formData.stock}
                                        onChange={handleInputChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Unit
                                    </label>
                                    <select
                                        name="unit"
                                        value={formData.unit}
                                        onChange={handleInputChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    >
                                        <option value="pcs">Pieces</option>
                                        <option value="kg">Kilogram</option>
                                        <option value="g">Gram</option>
                                        <option value="l">Liter</option>
                                        <option value="ml">Milliliter</option>
                                        <option value="pack">Pack</option>
                                        <option value="box">Box</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Minimum Stock Level *
                                </label>
                                <input
                                    type="number"
                                    name="minStockLevel"
                                    value={formData.minStockLevel}
                                    onChange={handleInputChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                            </div>
                        </div>

                        <div className="p-6 border-t flex justify-end space-x-3">
                            <button
                                onClick={() => setShowModal(false)}
                                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={saveItem}
                                className="px-4 py-2 bg-gradient-to-r from-green-400 to-green-600 text-white rounded-lg hover:from-green-500 hover:to-green-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                            >
                                {editingItem ? 'Update' : 'Save'} Product
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Products