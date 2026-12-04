// Data SDK - Mock Implementation with LocalStorage
window.dataSdk = {
  initialized: false,
  handler: null,

  init: async function(dataHandler) {
    console.log('Data SDK initialized');
    this.handler = dataHandler;
    this.initialized = true;
    
    // Load data from localStorage
    const savedData = localStorage.getItem('bankData');
    const data = savedData ? JSON.parse(savedData) : [];
    
    // Trigger the data handler with initial data
    if (this.handler && this.handler.onDataChanged) {
      this.handler.onDataChanged(data);
    }
    
    return Promise.resolve({ isOk: true });
  },

  create: async function(data) {
    if (!this.initialized) {
      return Promise.resolve({ isOk: false, error: 'SDK not initialized' });
    }

    try {
      // Add backend ID and timestamp
      const newRecord = {
        ...data,
        __backendId: 'ID' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9),
        __createdAt: new Date().toISOString()
      };

      // Get existing data
      const savedData = localStorage.getItem('bankData');
      const allData = savedData ? JSON.parse(savedData) : [];

      // Add new record
      allData.push(newRecord);

      // Save to localStorage
      localStorage.setItem('bankData', JSON.stringify(allData));

      // Notify handler of data change
      if (this.handler && this.handler.onDataChanged) {
        this.handler.onDataChanged(allData);
      }

      // Do not log user records or credentials.
      return Promise.resolve({ isOk: true, data: newRecord });
    } catch (error) {
      console.error('Error creating record:', error);
      return Promise.resolve({ isOk: false, error: error.message });
    }
  },

  update: async function(data) {
    if (!this.initialized) {
      return Promise.resolve({ isOk: false, error: 'SDK not initialized' });
    }

    try {
      // Get existing data
      const savedData = localStorage.getItem('bankData');
      const allData = savedData ? JSON.parse(savedData) : [];

      // Find and update the record
      const index = allData.findIndex(d => d.__backendId === data.__backendId);
      if (index !== -1) {
        allData[index] = data;
        localStorage.setItem('bankData', JSON.stringify(allData));

        // Notify handler of data change
        if (this.handler && this.handler.onDataChanged) {
          this.handler.onDataChanged(allData);
        }

        // Do not log user records or credentials.
        return Promise.resolve({ isOk: true, data: data });
      } else {
        return Promise.resolve({ isOk: false, error: 'Record not found' });
      }
    } catch (error) {
      console.error('Error updating record:', error);
      return Promise.resolve({ isOk: false, error: error.message });
    }
  },

  delete: async function(data) {
    if (!this.initialized) {
      return Promise.resolve({ isOk: false, error: 'SDK not initialized' });
    }

    try {
      const savedData = localStorage.getItem('bankData');
      let allData = savedData ? JSON.parse(savedData) : [];

      // Filter out the record
      allData = allData.filter(d => d.__backendId !== data.__backendId);
      localStorage.setItem('bankData', JSON.stringify(allData));

      // Notify handler of data change
      if (this.handler && this.handler.onDataChanged) {
        this.handler.onDataChanged(allData);
      }

      console.log('Record deleted:', data.__backendId);
      return Promise.resolve({ isOk: true });
    } catch (error) {
      console.error('Error deleting record:', error);
      return Promise.resolve({ isOk: false, error: error.message });
    }
  }
};
