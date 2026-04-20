/**
 * Shared utility helpers
 */
var Utils = (function() {
  'use strict';

  /**
   * Toggle a class on an element
   */
  function toggleClass(el, className, force) {
    if (force !== undefined) {
      el.classList.toggle(className, force);
    } else {
      el.classList.toggle(className);
    }
  }

  /**
   * Remove a class from all elements matching selector, add to target
   */
  function switchActive(selector, target, activeClass) {
    activeClass = activeClass || 'active';
    document.querySelectorAll(selector).forEach(function(el) {
      el.classList.remove(activeClass);
    });
    if (target) {
      target.classList.add(activeClass);
    }
  }

  /**
   * Promise-based delay
   */
  function delay(ms) {
    return new Promise(function(resolve) {
      setTimeout(resolve, ms);
    });
  }

  /**
   * Query shorthand
   */
  function $(selector, context) {
    return (context || document).querySelector(selector);
  }

  function $$(selector, context) {
    return Array.from((context || document).querySelectorAll(selector));
  }

  return {
    toggleClass: toggleClass,
    switchActive: switchActive,
    delay: delay,
    $: $,
    $$: $$
  };
})();
