import React from 'react'

const Header = () => {
  return (
    <header className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          <h1 className="text-2xl font-bold text-gray-900">POS Inventory System</h1>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">Admin User</span>
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white">
              A
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header