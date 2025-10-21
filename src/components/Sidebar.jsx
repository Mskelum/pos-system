import React from 'react'

const Sidebar = ({ activePage, setActivePage }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'products', label: 'Products', icon: '📦' },
    { id: 'categories', label: 'Categories', icon: '📑' },
    { id: 'sales', label: 'Sales', icon: '💰' },
    { id: 'purchases', label: 'Purchases', icon: '🛒' },
    { id: 'reports', label: 'Reports', icon: '📈' },
    { id: 'stock', label: 'Stock Management', icon: '📋' },
    { id: 'settings', label: 'Settings', icon: '⚙️' }
  ]

  return (
    <div className="w-64 bg-white shadow-lg min-h-screen border-r border-gray-200">
      {/* Logo/Brand */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">POS</span>
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-800">Inventory Pro</h1>
            <p className="text-xs text-gray-500">Business Suite</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="mt-6">
        <ul className="space-y-1 px-4">
          {menuItems.map(item => (
            <li key={item.id}>
              <button
                onClick={() => setActivePage(item.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                  activePage === item.id
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 transform scale-[1.02]'
                    : 'text-gray-600 hover:bg-blue-50 hover:text-blue-600 hover:shadow-md'
                }`}
              >
                <span className={`text-lg transition-transform duration-200 ${
                  activePage === item.id ? 'transform scale-110' : 'group-hover:scale-110'
                }`}>
                  {item.icon}
                </span>
                <span className={`font-medium ${
                  activePage === item.id ? 'font-semibold' : 'group-hover:font-semibold'
                }`}>
                  {item.label}
                </span>
                
                {/* Active indicator */}
                {activePage === item.id && (
                  <div className="ml-auto w-2 h-2 bg-white rounded-full"></div>
                )}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* Quick Stats Section */}
      <div className="mt-8 px-4">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-4 text-white">
          <h3 className="font-semibold text-sm mb-2">Quick Stats</h3>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span>Today's Sales:</span>
              <span className="font-bold">Rs. 0</span>
            </div>
            <div className="flex justify-between">
              <span>Low Stock:</span>
              <span className="font-bold">0 items</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="absolute bottom-0 w-64 p-4 border-t border-gray-200">
        <div className="flex items-center space-x-3">
          
        </div>
      </div>
    </div>
  )
}

export default Sidebar