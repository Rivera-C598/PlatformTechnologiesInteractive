/**
 * Application entry point
 */
(function() {
  'use strict';

  function init() {
    Tabs.init();
    Overlays.init();
    Animations.init();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
