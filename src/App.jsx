import React, { useState } from 'react'
import Header from './components/Header'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import Products from './components/Products'
import Categories from './components/Categories'
import Sales from './components/Sales'
import Purchases from './components/Purchases'
import Reports from './components/Reports'
import Stock from './components/Stock'
import Settings from './components/Settings'

function App() {
  const [activePage, setActivePage] = useState('dashboard')

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard />
      case 'products':
        return <Products />
      case 'categories':
        return <Categories />
      case 'sales':
        return <Sales />
      case 'purchases':
        return <Purchases />
      case 'reports':
        return <Reports />
      case 'stock':
        return <Stock />
      case 'settings':
        return <Settings />
      default:
        return <Dashboard />
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="flex">
        <Sidebar activePage={activePage} setActivePage={setActivePage} />
        <main className="flex-1 p-6">
          {renderPage()}
        </main>
      </div>
    </div>
  )
}

export default App