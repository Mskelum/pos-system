// Check if we're in Electron
const isElectron = () => {
  return window && window.process && window.process.type;
};

// Fallback to localStorage for web version
export const getItems = () => {
  const stored = localStorage.getItem('pos-items');
  return stored ? JSON.parse(stored) : [];
};

export const saveItems = (items) => {
  localStorage.setItem('pos-items', JSON.stringify(items));
};

export const getSales = () => {
  const stored = localStorage.getItem('pos-sales');
  return stored ? JSON.parse(stored) : [];
};

export const saveSales = (sales) => {
  localStorage.setItem('pos-sales', JSON.stringify(sales));
};