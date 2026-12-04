// Element SDK - Mock Implementation
window.elementSdk = {
  init: async function(config) {
    console.log('Element SDK initialized', config);
    return Promise.resolve();
  }
};
