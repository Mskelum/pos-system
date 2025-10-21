import React, { useState, useEffect } from 'react'
import { getCategories, saveCategories, getItems } from '../utils/storage'

const Categories = () => {
    const [categories, setCategories] = useState([])
    const [newCategory, setNewCategory] = useState('')
    const [items, setItems] = useState([])

    useEffect(() => {
        loadData()
    }, [])

    const loadData = () => {
        setCategories(getCategories())
        setItems(getItems())
    }

    const addCategory = () => {
        if (newCategory.trim() && !categories.includes(newCategory.trim())) {
            const updatedCategories = [...categories, newCategory.trim()]
            setCategories(updatedCategories)
            saveCategories(updatedCategories)
            setNewCategory('')
        }
    }

    const deleteCategory = (category) => {
        if (window.confirm(`Delete category "${category}"?`)) {
            const updatedCategories = categories.filter(c => c !== category)
            setCategories(updatedCategories)
            saveCategories(updatedCategories)
        }
    }

    const getCategoryStats = (category) => {
        const categoryItems = items.filter(item => item.category === category)
        const lowStock = categoryItems.filter(item => item.stock < item.minStockLevel).length
        const totalValue = categoryItems.reduce((sum, item) => sum + (item.stock * item.purchasePrice), 0)

        return {
            itemCount: categoryItems.length,
            lowStock,
            totalValue
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-900">Categories</h1>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold mb-4">Add New Category</h3>
                <div className="flex space-x-4">
                    <input
                        type="text"
                        placeholder="Enter category name"
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && addCategory()}
                    />
                    <button
                        onClick={addCategory}
                        className="bg-gradient-to-r from-green-400 to-green-600 text-white px-6 py-2 rounded-lg hover:from-green-500 hover:to-green-700 transition-all duration-300 shadow-lg hover:shadow-xl flex items-center space-x-2"
                    >
                        <span className="text-lg">➕</span>
                        <span>Add Category</span>
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {categories.map(category => {
                    const stats = getCategoryStats(category)
                    return (
                        <div key={category} className="bg-white rounded-lg shadow-sm p-6 border-l-4 border-blue-500">
                            <div className="flex justify-between items-start mb-4">
                                <h3 className="text-xl font-semibold text-gray-900">{category}</h3>
                                <button
                                    onClick={() => deleteCategory(category)}
                                    className="text-red-600 hover:text-red-800"
                                >
                                    🗑️
                                </button>
                            </div>

                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Products:</span>
                                    <span className="font-semibold">{stats.itemCount}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Low Stock:</span>
                                    <span className={`font-semibold ${stats.lowStock > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                        {stats.lowStock}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Total Value:</span>
                                    <span className="font-semibold">Rs. {stats.totalValue.toFixed(2)}</span>
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            {categories.length === 0 && (
                <div className="text-center py-12">
                    <div className="text-6xl mb-4">📑</div>
                    <h3 className="text-xl font-semibold text-gray-600 mb-2">No categories yet</h3>
                    <p className="text-gray-500">Add your first category to get started</p>
                </div>
            )}
        </div>
    )
}

export default Categories