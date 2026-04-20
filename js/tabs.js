/**
 * Tab switching module
 */
var Tabs = (function() {
  'use strict';

  var currentTab = 'overview';
  var onChangeCallbacks = [];

  function init() {
    var tabBar = document.querySelector('.tab-bar');
    if (!tabBar) return;

    tabBar.addEventListener('click', function(e) {
      var btn = e.target.closest('.tab');
      if (!btn) return;
      activate(btn.dataset.tab);
    });

    // Keyboard navigation within tab bar
    tabBar.addEventListener('keydown', function(e) {
      var tabs = Utils.$$('.tab', tabBar);
      var idx = tabs.indexOf(document.activeElement);
      if (idx === -1) return;

      var newIdx = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        newIdx = (idx + 1) % tabs.length;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        newIdx = (idx - 1 + tabs.length) % tabs.length;
      } else if (e.key === 'Home') {
        newIdx = 0;
      } else if (e.key === 'End') {
        newIdx = tabs.length - 1;
      }

      if (newIdx !== -1) {
        e.preventDefault();
        tabs[newIdx].focus();
        activate(tabs[newIdx].dataset.tab);
      }
    });
  }

  function activate(tabName) {
    if (tabName === currentTab) return;
    var prevTab = currentTab;
    currentTab = tabName;

    // Update body class without discarding unrelated body classes
    Array.from(document.body.classList).forEach(function(className) {
      if (className.indexOf('tab-active-') === 0) {
        document.body.classList.remove(className);
      }
    });
    document.body.classList.add('tab-active-' + tabName);

    // Update tab buttons
    Utils.$$('.tab').forEach(function(btn) {
      var isActive = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      btn.setAttribute('tabindex', isActive ? '0' : '-1');
    });

    // Update explanation panels
    Utils.$$('.explanation-panel').forEach(function(panel) {
      var panelTab = panel.id.replace('panel-', '');
      var isActive = panelTab === tabName;
      panel.classList.toggle('active', isActive);
      panel.hidden = !isActive;
    });

    // Notify listeners
    onChangeCallbacks.forEach(function(cb) {
      cb(tabName, prevTab);
    });
  }

  function onChange(callback) {
    onChangeCallbacks.push(callback);
  }

  function getCurrent() {
    return currentTab;
  }

  return {
    init: init,
    activate: activate,
    onChange: onChange,
    getCurrent: getCurrent
  };
})();
