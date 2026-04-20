/**
 * Overlay panel management and guided helper steps
 */
var Overlays = (function() {
  'use strict';

  var panels = {};
  var detached = {};
  var closed = {};
  var minimized = {
    device: true,
    file: true,
    memory: true,
    process: true,
    processor: true
  };
  var defaultPositions = {};
  var panelZ = 20;
  var flowPreview = {
    name: null,
    previousMinimized: null
  };
  var memoryState = 'hit';
  var memoryTimer = null;
  var memorySequenceOrder = [0, 1, 2, 3];
  var memorySequencePosition = 0;
  var memorySequencePaused = false;
  var memorySequenceDelay = 1600;
  var memorySequenceOnComplete = null;
  var processorSequenceDelay = 900;
  var processorTimer = null;
  var currentSteps = {
    device: 0,
    file: 0,
    memory: 0,
    process: 0,
    processor: 0
  };

  var processorStages = [
    {
      key: 'fetch',
      title: 'Fetch from the translated address',
      summary: 'The control path uses the translated physical address to fetch the next Chrome instruction from the instruction cache or RAM.',
      tracks: [
        { label: 'PC', value: '0x00403A2C', code: true },
        { label: 'Physical', value: '0x1C7A2C', code: true },
        { label: 'Current focus', value: 'Fetch instruction bytes into the CPU front end' }
      ],
      targets: [
        '[data-pipeline-stage="fetch"]',
        '[data-cpu-block="control"]',
        '[data-cpu-block="l1i"]',
        '[data-cpu-block="registers"]',
        '#trace-row-pc',
        '#trace-row-physical'
      ],
      scene: ['#cpu', '#ram'],
      note: 'Fetch begins when the MMU has already supplied the physical address of the instruction.'
    },
    {
      key: 'decode',
      title: 'Decode and dispatch',
      summary: 'The decoder interprets the instruction bits and decides which registers and execution units are needed.',
      tracks: [
        { label: 'IR', value: 'MOV R1, [TAB_PTR]', code: true },
        { label: 'Control', value: 'Decode opcode and source/destination fields' },
        { label: 'Dispatch', value: 'Send work to the correct execution path' }
      ],
      targets: [
        '[data-pipeline-stage="decode"]',
        '[data-cpu-block="control"]',
        '[data-cpu-block="decode"]',
        '[data-cpu-block="registers"]',
        '#trace-row-ir'
      ],
      scene: ['#cpu'],
      note: 'Decode turns raw instruction bits into control signals for the datapath.'
    },
    {
      key: 'execute',
      title: 'Execute the instruction',
      summary: 'The ALU computes the effective address or arithmetic result the instruction needs.',
      tracks: [
        { label: 'Operation', value: 'Address generation for TAB_PTR' },
        { label: 'ALU input', value: 'Base register plus offset' },
        { label: 'IR', value: 'MOV R1, [TAB_PTR]', code: true }
      ],
      targets: [
        '[data-pipeline-stage="execute"]',
        '[data-cpu-block="alu"]',
        '[data-cpu-block="registers"]',
        '#trace-row-ir'
      ],
      scene: ['#cpu'],
      note: 'Execute is where the CPU performs the main datapath work for the instruction.'
    },
    {
      key: 'memory',
      title: 'Memory access through LSU',
      summary: 'If the instruction needs data, the load/store unit talks to the data cache and memory hierarchy.',
      tracks: [
        { label: 'LSU', value: 'Reads tab metadata or other data operands' },
        { label: 'Data path', value: 'L1 D-Cache -> RAM if needed' },
        { label: 'Physical', value: 'Uses translated addresses for data access too', code: false }
      ],
      targets: [
        '[data-pipeline-stage="memory"]',
        '[data-cpu-block="lsu"]',
        '[data-cpu-block="l1d"]',
        '#trace-row-physical',
        '#trace-row-ir'
      ],
      scene: ['#cpu', '#ram'],
      note: 'The LSU is the part of the CPU that handles loads and stores.'
    },
    {
      key: 'writeback',
      title: 'Write back and retire',
      summary: 'Results are committed, architectural state is updated, and the PC advances to the next virtual address.',
      tracks: [
        { label: 'Next PC', value: '0x00403A30', code: true },
        { label: 'Next physical', value: '0x1C7A30', code: true },
        { label: 'Effect', value: 'Result stored and next fetch can begin' }
      ],
      targets: [
        '[data-pipeline-stage="writeback"]',
        '[data-cpu-block="retire"]',
        '[data-cpu-block="registers"]',
        '[data-cpu-block="control"]',
        '#trace-row-pc',
        '#trace-row-ir'
      ],
      scene: ['#cpu'],
      note: 'After writeback, the cycle repeats for the next instruction.'
    }
  ];

  function init() {
    Utils.$$('.overlay-panel').forEach(function(panel) {
      panels[panel.dataset.overlay] = panel;
      captureDefaultPosition(panel);
      bindPanelControls(panel);
    });

    renderAllSteppers();

    Utils.$$('.memory-scenario-btn[data-memory-scenario]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        setMemoryScenario(btn.dataset.memoryScenario);
      });
    });

    var memoryPlay = document.getElementById('memory-play-sequence');
    if (memoryPlay) {
      memoryPlay.addEventListener('click', function() {
        playMemorySequence(memoryState);
      });
    }

    var memoryPause = document.getElementById('memory-pause-sequence');
    if (memoryPause) {
      memoryPause.addEventListener('click', toggleMemoryPause);
    }

    var memoryNext = document.getElementById('memory-next-step');
    if (memoryNext) {
      memoryNext.addEventListener('click', function() {
        stepMemorySequence(1);
      });
    }

    var memoryPrev = document.getElementById('memory-prev-step');
    if (memoryPrev) {
      memoryPrev.addEventListener('click', function() {
        stepMemorySequence(-1);
      });
    }

    Utils.$$('.sequence-pill').forEach(function(pill, index) {
      pill.addEventListener('click', function() {
        stopSubsystemAnimations('memory');
        memorySequencePaused = true;
        memorySequencePosition = index;
        applyMemorySequenceStep(index);
        updateMemoryPauseButton();
      });
    });

    Tabs.onChange(function(tabName) {
      syncPanelsForTab(tabName);
    });

    applyStep('device', 0);
    applyStep('file', 0);
    applyStep('memory', 0);
    applyStep('process', 0);
    applyStep('processor', 0);
  }

  function getStepConfigs(name) {
    if (name === 'device') {
      return [
        {
          button: '1. Click',
          title: 'Mouse hardware generates a click',
          summary: 'The mouse button press turns into a hardware signal that travels from the device into the system.',
          tracks: [
            { label: 'Action', value: 'Double-click Chrome icon' },
            { label: 'Hardware', value: 'Mouse button and USB controller' },
            { label: 'Signal', value: 'Input interrupt pending' }
          ],
          targets: ['[data-device-node="click"]', '[data-device-node="usb"]'],
          scene: ['#mouse', '#click-ring', '#mouse-cable']
        },
        {
          button: '2. Driver',
          title: 'Device driver interprets the signal',
          summary: 'The OS driver knows how to read the mouse event format and translate it into a standard input event.',
          tracks: [
            { label: 'Driver', value: 'Mouse / HID driver' },
            { label: 'Decoded event', value: 'Double-click at desktop icon position' },
            { label: 'Kernel work', value: 'Queue event for OS input subsystem' }
          ],
          targets: ['[data-device-node="usb"]', '[data-device-node="driver"]'],
          scene: ['#mouse', '#os-layer']
        },
        {
          button: '3. Interrupt',
          title: 'OS dispatches the click to Chrome launch',
          summary: 'The interrupt and input stack deliver the final software event that triggers the Chrome launch request.',
          tracks: [
            { label: 'Interrupt', value: 'OS wakes input handling path' },
            { label: 'Desktop target', value: 'Chrome shortcut or executable association' },
            { label: 'Result', value: 'Launch request sent to the rest of the OS' }
          ],
          targets: ['[data-device-node="interrupt"]', '[data-device-node="dispatch"]'],
          scene: ['#mouse', '#left-monitor', '#os-layer']
        }
      ];
    }

    if (name === 'file') {
      return [
        {
          button: '1. Path',
          title: 'Walk the Chrome path',
          summary: 'The file manager navigates the directory tree until it reaches the Chrome application folder.',
          tracks: [
            { label: 'Root', value: 'C:\\', code: true },
            { label: 'Traversal', value: 'Program Files -> Google -> Chrome -> Application' },
            { label: 'Goal', value: 'Find the executable entry' }
          ],
          targets: [
            '[data-file-node="root"]',
            '[data-file-node="program-files"]',
            '[data-file-node="google"]',
            '[data-file-node="chrome"]',
            '[data-file-node="application"]'
          ],
          scene: ['#ssd', '#os-layer']
        },
        {
          button: '2. Metadata',
          title: 'Resolve the executable metadata',
          summary: 'The file system looks up the metadata for chrome.exe so the loader knows where the bytes are stored.',
          tracks: [
            { label: 'File', value: 'chrome.exe', code: true },
            { label: 'Needs', value: 'Size, permissions, storage blocks' },
            { label: 'Output', value: 'Executable is ready to be read from disk' }
          ],
          targets: ['[data-file-node="exe"]'],
          scene: ['#ssd', '#os-layer']
        },
        {
          button: '3. Loader',
          title: 'Hand the executable to the loader',
          summary: 'The file manager provides the executable image so the memory manager and process manager can begin loading Chrome.',
          tracks: [
            { label: 'Input to loader', value: 'Executable bytes and metadata' },
            { label: 'Next subsystem', value: 'Memory manager' },
            { label: 'Purpose', value: 'Prepare pages that will be mapped into RAM' }
          ],
          targets: ['[data-file-node="application"]', '[data-file-node="exe"]'],
          scene: ['#ssd', '#ram', '#os-layer']
        }
      ];
    }

    if (name === 'memory') {
      var miss = memoryState === 'miss';
      return [
        {
          button: '1. Split VA',
          title: 'Split the virtual address',
          summary: 'The MMU separates the virtual page number from the offset. The offset will stay the same all the way to RAM.',
          tracks: [
            { label: 'Virtual address', value: '0x00403A2C', code: true },
            { label: 'Page', value: '0x00403', code: true },
            { label: 'Offset', value: '0xA2C', code: true }
          ],
          targets: ['#memory-virtual-page-box', '[data-route-step="split"]', '[data-sequence-step="0"]'],
          scene: ['#ram', '#os-layer']
        },
        {
          button: '2. Check TLB',
          title: 'Look for a cached translation',
          summary: miss
            ? 'The TLB lookup misses, so the MMU has to fall back to the page table path.'
            : 'The TLB already knows where page 0x00403 lives, so translation can continue immediately.',
          tracks: [
            { label: 'TLB state', value: miss ? 'Miss' : 'Hit' },
            { label: 'Lookup key', value: 'Page 0x00403', code: true },
            { label: 'Fast path', value: miss ? 'Unavailable' : 'Frame 0x1C7 cached' }
          ],
          targets: ['[data-route-step="tlb"]', '[data-sequence-step="1"]'],
          scene: ['#ram', '#os-layer']
        },
        {
          button: '3. Translate',
          title: miss ? 'Handle page fault and update mappings' : 'Confirm the frame mapping',
          summary: miss
            ? 'Because the page is missing, the OS handles a page fault, reloads the page into RAM, updates the page table and the TLB, and then retries.'
            : 'The page table confirms that virtual page 0x00403 maps to frame 0x1C7, so the MMU can build the final physical address.',
          tracks: [
            { label: 'Path', value: miss ? 'Page table -> page fault handler -> retry' : 'TLB / page table confirmation' },
            { label: 'Frame', value: '0x1C7', code: true },
            { label: 'OS role', value: miss ? 'Reload missing page and patch mappings' : 'No page fault needed' }
          ],
          targets: miss
            ? ['[data-route-step="pf"]', '[data-route-step="retry"]', '[data-sequence-step="2"]']
            : ['[data-route-step="pt"]', '[data-sequence-step="2"]'],
          scene: ['#ram', '#os-layer']
        },
        {
          button: '4. Fetch Ready',
          title: 'Produce the physical fetch address',
          summary: 'The MMU keeps the offset and combines it with frame 0x1C7, producing physical address 0x1C7A2C for the CPU fetch stage.',
          tracks: [
            { label: 'Physical address', value: '0x1C7A2C', code: true },
            { label: 'Frame + offset', value: '0x1C7 + 0xA2C', code: true },
            { label: 'Next subsystem', value: 'Processor fetch stage' }
          ],
          targets: ['#memory-physical-frame-box', '[data-route-step="ready"]', '[data-sequence-step="3"]'],
          scene: ['#ram', '#cpu']
        }
      ];
    }

    if (name === 'process') {
      return [
        {
          button: '1. New',
          title: 'Create the Chrome process',
          summary: 'The process manager allocates a new process entry for Chrome and starts building its control structures.',
          tracks: [
            { label: 'State', value: 'New' },
            { label: 'Object', value: 'Process control block (PCB)' },
            { label: 'Purpose', value: 'Represent Chrome as a schedulable process' }
          ],
          targets: ['[data-process-state="new"]'],
          scene: ['#os-layer']
        },
        {
          button: '2. Ready',
          title: 'Place Chrome in the ready queue',
          summary: 'After memory and loader setup are sufficient, Chrome becomes ready for CPU time.',
          tracks: [
            { label: 'State', value: 'Ready' },
            { label: 'Queue', value: 'Ready queue' },
            { label: 'Waiting on', value: 'CPU scheduling decision' }
          ],
          targets: ['[data-process-state="ready"]'],
          scene: ['#os-layer', '#ram']
        },
        {
          button: '3. Running',
          title: 'Scheduler gives Chrome CPU time',
          summary: 'The scheduler dispatches Chrome so the processor can start executing translated instructions.',
          tracks: [
            { label: 'State', value: 'Running' },
            { label: 'CPU', value: 'Chrome now owns a time slice' },
            { label: 'Next', value: 'Processor loop begins' }
          ],
          targets: ['[data-process-state="running"]'],
          scene: ['#os-layer', '#cpu']
        }
      ];
    }

    if (name === 'processor') {
      return processorStages.map(function(step, index) {
        return {
          button: (index + 1) + '. ' + step.key,
          title: step.title,
          summary: step.summary,
          tracks: step.tracks,
          targets: step.targets,
          scene: step.scene,
          note: step.note
        };
      });
    }

    return [];
  }

  function renderAllSteppers() {
    ['device', 'file', 'memory', 'process', 'processor'].forEach(function(name) {
      renderStepper(name);
    });
  }

  function renderStepper(name) {
    var container = document.getElementById('steps-' + name);
    if (!container) return;
    container.innerHTML = '';

    getStepConfigs(name).forEach(function(step, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'overlay-step-btn';
      button.textContent = step.button;
      button.addEventListener('click', function() {
        stopSubsystemAnimations(name);
        applyStep(name, index);
      });
      container.appendChild(button);
    });
  }

  function bindPanelControls(panel) {
    ensurePanelAction(panel, 'minimize', 'Minimize');
    ensurePanelAction(panel, 'close', 'Close');

    var dragHandle = panel.querySelector('.overlay-drag-handle');
    if (dragHandle) {
      dragHandle.addEventListener('pointerdown', function(e) {
        startDrag(e, panel);
      });
    }

    panel.querySelectorAll('.overlay-action-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var action = btn.dataset.overlayAction;
        if (action === 'detach') {
          toggleDetach(panel);
        } else if (action === 'minimize') {
          toggleMinimize(panel);
        } else if (action === 'close') {
          closePanel(panel);
        } else if (action === 'reset') {
          stopSubsystemAnimations(panel.dataset.overlay);
          resetPanel(panel);
          applyStep(panel.dataset.overlay, 0);
        }
      });
    });
  }

  function captureDefaultPosition(panel) {
    var style = window.getComputedStyle(panel);
    defaultPositions[panel.id] = {
      top: style.top,
      left: style.left,
      right: style.right
    };
  }

  function syncPanelsForTab(tabName) {
    hideAll();
    if (panels[tabName]) {
      closed[tabName] = false;
      show(tabName);
    }
    Object.keys(detached).forEach(function(name) {
      if (detached[name] && panels[name]) {
        panels[name].classList.add('visible', 'detached');
        panels[name].setAttribute('aria-hidden', 'false');
      }
    });
    updateSceneHighlights();
  }

  function show(name) {
    var panel = panels[name];
    if (!panel || closed[name]) return;
    panel.classList.add('visible');
    panel.setAttribute('aria-hidden', 'false');
    syncMinimizeState(panel, name);
    applyStep(name, currentSteps[name] || 0);
  }

  function hide(name) {
    var panel = panels[name];
    if (!panel || detached[name]) return;
    panel.classList.remove('visible');
    panel.setAttribute('aria-hidden', 'true');
  }

  function ensurePanelAction(panel, action, label) {
    var actions = panel.querySelector('.overlay-actions');
    if (!actions || actions.querySelector('[data-overlay-action="' + action + '"]')) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'overlay-action-btn';
    button.dataset.overlayAction = action;
    button.textContent = label;
    actions.appendChild(button);
  }

  function hideAll() {
    Object.keys(panels).forEach(function(key) {
      hide(key);
    });
    clearFlowPreview();
    stopSubsystemAnimations('memory');
    stopSubsystemAnimations('processor');
  }

  function toggleDetach(panel) {
    var key = panel.dataset.overlay;
    detached[key] = !detached[key];
    panel.classList.toggle('detached', detached[key]);
    var btn = panel.querySelector('[data-overlay-action="detach"]');
    if (btn) {
      btn.textContent = detached[key] ? 'Dock' : 'Detach';
      btn.classList.toggle('active', detached[key]);
    }

    if (detached[key]) {
      panel.classList.add('visible');
      panel.setAttribute('aria-hidden', 'false');
      bringToFront(panel);
    } else {
      resetPanel(panel);
      syncPanelsForTab(Tabs.getCurrent());
    }
    updateSceneHighlights();
  }

  function toggleMinimize(panel) {
    var key = panel.dataset.overlay;
    minimized[key] = !minimized[key];
    syncMinimizeState(panel, key);
  }

  function closePanel(panel) {
    var key = panel.dataset.overlay;
    stopSubsystemAnimations(key);
    if (flowPreview.name === key) {
      flowPreview.name = null;
      flowPreview.previousMinimized = null;
    }
    closed[key] = true;
    detached[key] = false;
    panel.classList.remove('visible', 'detached', 'minimized', 'dragging');
    panel.setAttribute('aria-hidden', 'true');

    var detachBtn = panel.querySelector('[data-overlay-action="detach"]');
    if (detachBtn) {
      detachBtn.textContent = 'Detach';
      detachBtn.classList.remove('active');
    }

    var minimizeBtn = panel.querySelector('[data-overlay-action="minimize"]');
    if (minimizeBtn) {
      minimized[key] = true;
      minimizeBtn.textContent = 'Expand';
      minimizeBtn.classList.remove('active');
    }

    updateSceneHighlights();
  }

  function syncMinimizeState(panel, key) {
    panel.classList.toggle('minimized', !!minimized[key]);
    var btn = panel.querySelector('[data-overlay-action="minimize"]');
    if (btn) {
      btn.textContent = minimized[key] ? 'Expand' : 'Minimize';
      btn.classList.toggle('active', minimized[key]);
    }
  }

  function resetPanel(panel) {
    var defaults = defaultPositions[panel.id];
    if (!defaults) return;
    panel.style.top = defaults.top;
    panel.style.left = defaults.left;
    panel.style.right = defaults.right;
    panel.style.zIndex = '';
    panel.classList.remove('dragging');
  }

  function bringToFront(panel) {
    panelZ += 1;
    panel.style.zIndex = String(panelZ);
  }

  function startDrag(e, panel) {
    if (window.innerWidth <= 768) return;
    e.preventDefault();
    bringToFront(panel);
    panel.classList.add('dragging');

    var rect = panel.getBoundingClientRect();
    var wrapperRect = panel.parentElement.getBoundingClientRect();
    var offsetX = e.clientX - rect.left;
    var offsetY = e.clientY - rect.top;

    detached[panel.dataset.overlay] = true;
    panel.classList.add('detached', 'visible');
    panel.setAttribute('aria-hidden', 'false');
    var detachBtn = panel.querySelector('[data-overlay-action="detach"]');
    if (detachBtn) {
      detachBtn.textContent = 'Dock';
      detachBtn.classList.add('active');
    }

    function onMove(moveEvent) {
      var nextLeft = moveEvent.clientX - wrapperRect.left - offsetX;
      var nextTop = moveEvent.clientY - wrapperRect.top - offsetY;
      nextLeft = Math.max(0, Math.min(nextLeft, wrapperRect.width - rect.width));
      nextTop = Math.max(0, Math.min(nextTop, wrapperRect.height - rect.height));
      panel.style.left = nextLeft + 'px';
      panel.style.top = nextTop + 'px';
      panel.style.right = 'auto';
    }

    function onUp() {
      panel.classList.remove('dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      updateSceneHighlights();
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function applyStep(name, index) {
    var steps = getStepConfigs(name);
    if (!steps.length) return;

    index = Math.max(0, Math.min(index, steps.length - 1));
    currentSteps[name] = index;
    var step = steps[index];

    updateStepperButtons(name, index);
    setText(name + '-step-title', step.title);
    setText(name + '-step-summary', step.summary);
    renderTracks(name + '-step-tracks', step.tracks);
    applyInternalTargets(name, step.targets || []);

    if (name === 'processor') {
      setText('cpu-closeup-note', step.note || step.summary);
    }

    updateSceneHighlights();
  }

  function updateStepperButtons(name, activeIndex) {
    var container = document.getElementById('steps-' + name);
    if (!container) return;
    Array.from(container.children).forEach(function(btn, index) {
      btn.classList.toggle('active', index === activeIndex);
    });
  }

  function renderTracks(id, tracks) {
    var container = document.getElementById(id);
    if (!container) return;
    container.innerHTML = '';
    tracks.forEach(function(track) {
      var item = document.createElement('div');
      item.className = 'overlay-track-item';
      item.innerHTML =
        '<div class="overlay-track-label">' + escapeHtml(track.label) + '</div>' +
        '<div class="overlay-track-value">' + (track.code ? '<code>' + escapeHtml(track.value) + '</code>' : escapeHtml(track.value)) + '</div>';
      container.appendChild(item);
    });
  }

  function applyInternalTargets(name, selectors) {
    var panel = panels[name];
    if (!panel) return;
    panel.querySelectorAll('.overlay-target-active').forEach(function(el) {
      el.classList.remove('overlay-target-active');
    });
    selectors.forEach(function(selector) {
      panel.querySelectorAll(selector).forEach(function(el) {
        el.classList.add('overlay-target-active');
      });
    });
  }

  function updateSceneHighlights() {
    document.querySelectorAll('#scene .overlay-scene-focus').forEach(function(el) {
      el.classList.remove('overlay-scene-focus');
    });

    var focusSelectors = [];
    Object.keys(panels).forEach(function(name) {
      var panel = panels[name];
      if (!panel.classList.contains('visible') && !detached[name]) return;
      var steps = getStepConfigs(name);
      var step = steps[currentSteps[name] || 0];
      if (step && step.scene) {
        focusSelectors = focusSelectors.concat(step.scene);
      }
    });

    focusSelectors.forEach(function(selector) {
      document.querySelectorAll(selector).forEach(function(el) {
        el.classList.add('overlay-scene-focus');
      });
    });
  }

  function setMemoryScenario(mode) {
    memoryState = mode === 'miss' ? 'miss' : 'hit';
    renderStepper('memory');
    applyStep('memory', currentSteps.memory || 0);
    Utils.$$('.memory-scenario-btn[data-memory-scenario]').forEach(function(btn) {
      btn.classList.toggle('active', btn.dataset.memoryScenario === memoryState);
    });
    setText('tlb-status-line', memoryState === 'miss'
      ? 'TLB miss: the MMU has to consult the page table and may trigger a page fault.'
      : 'TLB hit: the MMU already has a cached translation for page 0x00403.'
    );
    setText('page-table-status-line', memoryState === 'miss'
      ? 'The OS reloads the page into RAM, updates the page table and TLB, then retries.'
      : 'The page table confirms frame 0x1C7 for this virtual page.'
    );
    setText('physical-address-line', 'Physical address used for fetch: 0x1C7A2C.');
  }

  function playMemorySequence(mode, options) {
    stopSubsystemAnimations('memory');
    setMemoryScenario(mode || memoryState);
    memorySequenceDelay = options && options.delay ? options.delay : 1600;
    memorySequenceOnComplete = options && typeof options.onComplete === 'function' ? options.onComplete : null;
    memorySequenceOrder = [0, 1, 2, 3];
    memorySequencePosition = 0;
    memorySequencePaused = false;
    updateMemoryPauseButton();
    scrollPanelToTop(panels.memory);
    runMemorySequenceStep();
  }

  function playProcessorSequence(options) {
    stopSubsystemAnimations('processor');
    processorSequenceDelay = options && options.delay ? options.delay : 900;
    runSequence([0, 1, 2, 3, 4], 0, 'processor', processorSequenceDelay);
  }

  function runSequence(order, index, subsystem, delay, afterStep) {
    applyStep(subsystem, order[index]);
    if (typeof afterStep === 'function') {
      afterStep(index);
    }
    if (index >= order.length - 1) return;

    var timer = setTimeout(function() {
      runSequence(order, index + 1, subsystem, delay, afterStep);
    }, delay);

    if (subsystem === 'memory') {
      memoryTimer = timer;
    } else if (subsystem === 'processor') {
      processorTimer = timer;
    }
  }

  function runMemorySequenceStep() {
    applyMemorySequenceStep(memorySequencePosition);
    if (memorySequencePaused) return;
    if (memorySequencePosition >= memorySequenceOrder.length - 1) {
      if (memorySequenceOnComplete) {
        var complete = memorySequenceOnComplete;
        memorySequenceOnComplete = null;
        complete();
      }
      return;
    }

    memoryTimer = setTimeout(function() {
      memorySequencePosition += 1;
      runMemorySequenceStep();
    }, memorySequenceDelay);
  }

  function applyMemorySequenceStep(position) {
    var clamped = Math.max(0, Math.min(position, memorySequenceOrder.length - 1));
    applyStep('memory', memorySequenceOrder[clamped]);
    activateSequenceStep(clamped);
    if (clamped === 0) flashBox('memory-virtual-page-box');
    if (clamped === memorySequenceOrder.length - 1) flashBox('memory-physical-frame-box');
  }

  function activateSequenceStep(index) {
    Utils.$$('.sequence-pill').forEach(function(pill, pillIndex) {
      pill.classList.toggle('active-sequence-step', pillIndex === index);
    });
  }

  function toggleMemoryPause() {
    if (memorySequencePaused) {
      memorySequencePaused = false;
      updateMemoryPauseButton();
      if (!memoryTimer && memorySequencePosition < memorySequenceOrder.length - 1) {
        runMemorySequenceStep();
      }
      return;
    }
    memorySequencePaused = true;
    stopSubsystemAnimations('memory');
    updateMemoryPauseButton();
  }

  function stepMemorySequence(direction) {
    stopSubsystemAnimations('memory');
    memorySequencePaused = true;
    memorySequencePosition = Math.max(0, Math.min(memorySequencePosition + direction, memorySequenceOrder.length - 1));
    applyMemorySequenceStep(memorySequencePosition);
    updateMemoryPauseButton();
  }

  function updateMemoryPauseButton() {
    var button = document.getElementById('memory-pause-sequence');
    if (button) {
      button.textContent = memorySequencePaused ? 'Resume' : 'Pause';
    }
  }

  function stopSubsystemAnimations(name) {
    if (name === 'memory' && memoryTimer) {
      clearTimeout(memoryTimer);
      memoryTimer = null;
      memorySequenceOnComplete = null;
    }
    if (name === 'processor' && processorTimer) {
      clearTimeout(processorTimer);
      processorTimer = null;
    }
  }

  function previewFlowPanel(name) {
    if (!name || !panels[name]) {
      clearFlowPreview();
      return;
    }

    if (detached[name] || closed[name]) return;

    if (flowPreview.name && flowPreview.name !== name) {
      clearFlowPreview();
    }

    var panel = panels[name];

    if (flowPreview.name !== name) {
      flowPreview.name = name;
      flowPreview.previousMinimized = minimized[name];
    }

    minimized[name] = false;
    panel.classList.add('visible');
    panel.setAttribute('aria-hidden', 'false');
    syncMinimizeState(panel, name);
    scrollPanelToTop(panel);
    applyStep(name, currentSteps[name] || 0);
  }

  function scrollPanelToTop(panel) {
    if (!panel) return;
    var body = panel.querySelector('.overlay-body');
    if (body) {
      body.scrollTop = 0;
    }
  }

  function clearFlowPreview() {
    if (!flowPreview.name || !panels[flowPreview.name]) return;

    var name = flowPreview.name;
    var panel = panels[name];

    minimized[name] = flowPreview.previousMinimized == null ? minimized[name] : flowPreview.previousMinimized;
    syncMinimizeState(panel, name);

    if (!detached[name] && Tabs.getCurrent() !== name) {
      panel.classList.remove('visible');
      panel.setAttribute('aria-hidden', 'true');
    }

    flowPreview.name = null;
    flowPreview.previousMinimized = null;
  }

  function flashBox(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('flash-box');
    void el.offsetWidth;
    el.classList.add('flash-box');
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) {
      el.textContent = text;
    }
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  return {
    init: init,
    show: show,
    hide: hide,
    hideAll: hideAll,
    previewFlowPanel: previewFlowPanel,
    clearFlowPreview: clearFlowPreview,
    setStep: applyStep,
    playMemorySequence: playMemorySequence,
    playProcessorSequence: playProcessorSequence,
    setMemoryScenario: setMemoryScenario
  };
})();
