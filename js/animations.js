/**
 * Animation module - Full Flow timeline sequencer
 */
var Animations = (function() {
  'use strict';

  var timelines = {
    simple: [
    {
      step: 1,
      subsystem: 'Input',
      label: 'You double-click the Chrome icon. The mouse sends an electrical signal.',
      watch: 'Watch the mouse and click ring. This is only the hardware input event, not Chrome itself yet.',
      tracked: 'Signal: double-click on Chrome icon',
      kid: 'You tapped the Chrome picture, so the computer notices your hand told it to do something.',
      focus: 'Mouse and click signal',
      focusSelectors: ['#mouse', '#click-ring'],
      highlight: ['#click-ring', '#mouse'],
      duration: 3800
    },
    {
      step: 2,
      subsystem: 'Device Manager',
      label: 'The Device Manager turns that hardware click into an OS event.',
      watch: 'Watch the mouse path into the operating system. The click becomes a software event the OS can route.',
      tracked: 'Event: mouse interrupt -> desktop click event',
      kid: 'The computer changes your click into a message it can understand.',
      focus: 'Mouse, cable, and operating system',
      focusSelectors: ['#mouse', '#mouse-cable', '#os-layer'],
      highlight: ['#mouse', '#os-layer'],
      arrow: 'flow-path-1',
      duration: 4400,
      onStart: function() {
        Overlays.setStep('device', 2);
      }
    },
    {
      step: 3,
      subsystem: 'File Manager',
      label: 'The File Manager locates chrome.exe and prepares it for loading.',
      watch: 'Watch the SSD and OS layer. The system is finding the executable and reading its metadata.',
      tracked: 'File: chrome.exe located on SSD',
      kid: 'Now the computer looks in its storage box to find Chrome’s program file.',
      focus: 'Operating system and SSD',
      focusSelectors: ['#os-layer', '#ssd'],
      highlight: ['#ssd', '#os-layer'],
      arrow: 'flow-path-2',
      duration: 4400,
      onStart: function() {
        Overlays.setStep('file', 2);
      }
    },
    {
      step: 4,
      subsystem: 'Memory Manager',
      label: 'The Memory Manager translates Chrome\'s virtual address into a physical RAM address.',
      watch: 'Watch RAM and the memory helper. This is where the virtual address becomes a physical fetch address.',
      tracked: 'VA 0x00403A2C -> PA 0x1C7A2C',
      kid: 'The computer puts Chrome’s pieces into working memory so it can use them fast.',
      focus: 'SSD, RAM, and memory manager',
      focusSelectors: ['#ssd', '#ram', '#os-layer'],
      highlight: ['#ssd', '#ram'],
      arrow: 'flow-path-3',
      duration: 5600,
      onStart: function() {
        Overlays.playMemorySequence('hit');
      }
    },
    {
      step: 5,
      subsystem: 'Process Manager',
      label: 'The Process Manager marks Chrome ready and dispatches it for CPU time.',
      watch: 'Watch the OS layer. Chrome is now a runnable process that can be scheduled on the CPU.',
      tracked: 'State: Ready -> Running',
      kid: 'The computer says, “Chrome is ready, let’s give it a turn.”',
      focus: 'Operating system, RAM, and process setup',
      focusSelectors: ['#os-layer', '#ram'],
      highlight: ['#os-layer', '#ram'],
      arrow: 'flow-path-5',
      duration: 4400,
      onStart: function() {
        Overlays.setStep('process', 2);
      }
    },
    {
      step: 6,
      subsystem: 'Processor',
      label: 'The translated instruction address reaches the CPU, and the processor begins fetch-decode-execute.',
      watch: 'Watch the RAM-to-CPU path and the processor helper. The CPU is now consuming the translated instruction stream.',
      tracked: 'Fetch target: 0x1C7A2C',
      kid: 'Now the brain of the computer starts reading Chrome’s instructions one by one.',
      focus: 'RAM-to-CPU path and CPU',
      focusSelectors: ['#ram', '#cpu'],
      highlight: ['#ram', '#cpu'],
      arrow: 'flow-path-6',
      duration: 5200,
      onStart: function() {
        Overlays.playProcessorSequence({ delay: getSpeedProfile().processorDelay });
      }
    },
    {
      step: 7,
      subsystem: 'Chrome Running',
      label: 'Chrome keeps executing instructions and the browser window appears on screen.',
      watch: 'Watch the CPU and the right monitor. The execution loop is producing visible output now.',
      tracked: 'Visible result: Chrome window on screen',
      kid: 'All the little steps worked together, and now Chrome shows up on the screen.',
      focus: 'CPU and Chrome window',
      focusSelectors: ['#cpu', '#chrome-window', '#right-monitor'],
      highlight: ['#cpu', '#chrome-window'],
      arrow: 'flow-path-7',
      duration: 4200,
      onStart: function() {
        Overlays.setStep('processor', 4);
      }
    }
  ],
    detailed: [
      {
        step: 1,
        subsystem: 'Device Manager',
        label: 'Detailed Step 1: you click the Chrome icon.',
        watch: 'Start with the mouse only.',
        tracked: 'Input: double-click',
        kid: 'Your finger says “open Chrome.”',
        focus: 'Mouse and icon',
        focusSelectors: ['#mouse', '#click-ring', '#left-monitor'],
        highlight: ['#mouse', '#click-ring'],
        duration: 3200,
        onStart: function() { Overlays.setStep('device', 0); }
      },
      {
        step: 2,
        subsystem: 'Device Manager',
        label: 'Detailed Step 2: the driver reads the mouse signal.',
        watch: 'The click is being translated by the input driver.',
        tracked: 'Driver: HID mouse event',
        kid: 'The computer is reading what the mouse meant.',
        focus: 'Mouse, cable, and OS input path',
        focusSelectors: ['#mouse', '#mouse-cable', '#os-layer'],
        highlight: ['#mouse', '#os-layer'],
        arrow: 'flow-path-1',
        duration: 3600,
        onStart: function() { Overlays.setStep('device', 1); }
      },
      {
        step: 3,
        subsystem: 'Device Manager',
        label: 'Detailed Step 3: the operating system receives the interrupt.',
        watch: 'The OS now knows the desktop asked to open Chrome.',
        tracked: 'Interrupt -> launch request',
        kid: 'The message reaches the computer’s helper desk.',
        focus: 'Operating system and desktop target',
        focusSelectors: ['#os-layer', '#left-monitor'],
        highlight: ['#os-layer', '#left-monitor'],
        duration: 3600,
        onStart: function() { Overlays.setStep('device', 2); }
      },
      {
        step: 4,
        subsystem: 'File Manager',
        label: 'Detailed Step 4: the file manager walks the Chrome path.',
        watch: 'The system locates the folder path to the Chrome executable.',
        tracked: 'Path: C:\\Program Files\\Google\\Chrome\\Application',
        kid: 'The computer is opening drawers until it finds Chrome.',
        focus: 'SSD and file lookup',
        focusSelectors: ['#ssd', '#os-layer'],
        highlight: ['#ssd', '#os-layer'],
        arrow: 'flow-path-2',
        duration: 3800,
        onStart: function() { Overlays.setStep('file', 0); }
      },
      {
        step: 5,
        subsystem: 'File Manager',
        label: 'Detailed Step 5: the system reads chrome.exe metadata.',
        watch: 'This tells the loader where the executable bytes live on storage.',
        tracked: 'File: chrome.exe',
        kid: 'The computer found the Chrome box and reads its label.',
        focus: 'SSD metadata lookup',
        focusSelectors: ['#ssd'],
        highlight: ['#ssd'],
        duration: 3600,
        onStart: function() { Overlays.setStep('file', 1); }
      },
      {
        step: 6,
        subsystem: 'Memory Manager',
        label: 'Detailed Step 6: Chrome pages are loaded toward RAM.',
        watch: 'The executable is being prepared for active memory use.',
        tracked: 'Source: SSD -> RAM',
        kid: 'The computer moves Chrome from storage to its work table.',
        focus: 'SSD, RAM, and OS loader path',
        focusSelectors: ['#ssd', '#ram', '#os-layer'],
        highlight: ['#ssd', '#ram'],
        arrow: 'flow-path-3',
        duration: 4200,
        onStart: function() { Overlays.setStep('memory', 0); }
      },
      {
        step: 7,
        subsystem: 'Memory Manager',
        label: 'Detailed Step 7: the MMU checks the virtual address mapping.',
        watch: 'This is where the virtual page is matched to a real RAM frame.',
        tracked: 'VA 0x00403A2C',
        kid: 'The computer asks, “Where is this piece in memory?”',
        focus: 'RAM translation and memory helper',
        focusSelectors: ['#ram', '#os-layer'],
        highlight: ['#ram'],
        duration: 4600,
        onStart: function() { Overlays.playMemorySequence('hit'); }
      },
      {
        step: 8,
        subsystem: 'Process Manager',
        label: 'Detailed Step 8: Chrome becomes a real process.',
        watch: 'The OS creates Chrome’s process record and marks it ready.',
        tracked: 'State: New -> Ready',
        kid: 'Chrome gets its own turn card in the computer line.',
        focus: 'OS process setup',
        focusSelectors: ['#os-layer', '#ram'],
        highlight: ['#os-layer', '#ram'],
        arrow: 'flow-path-4',
        duration: 3800,
        onStart: function() { Overlays.setStep('process', 1); }
      },
      {
        step: 9,
        subsystem: 'Process Manager',
        label: 'Detailed Step 9: the scheduler dispatches Chrome to run.',
        watch: 'Chrome moves from ready to running and the CPU can now execute it.',
        tracked: 'State: Running',
        kid: 'Now it is Chrome’s turn to use the computer brain.',
        focus: 'OS, RAM, and CPU handoff',
        focusSelectors: ['#os-layer', '#ram', '#cpu'],
        highlight: ['#os-layer', '#cpu'],
        duration: 3800,
        onStart: function() { Overlays.setStep('process', 2); }
      },
      {
        step: 10,
        subsystem: 'Processor',
        label: 'Detailed Step 10: the CPU fetches the instruction.',
        watch: 'The CPU uses the translated physical address to fetch Chrome’s next instruction.',
        tracked: 'Fetch: PA 0x1C7A2C',
        kid: 'The brain reads the next tiny Chrome command.',
        focus: 'RAM to CPU fetch path',
        focusSelectors: ['#ram', '#cpu'],
        highlight: ['#ram', '#cpu'],
        arrow: 'flow-path-6',
        duration: 4200,
        onStart: function() { Overlays.setStep('processor', 0); }
      },
      {
        step: 11,
        subsystem: 'Processor',
        label: 'Detailed Step 11: decode decides what the instruction means.',
        watch: 'The CPU front end interprets the instruction fields and dispatches work.',
        tracked: 'IR: MOV R1, [TAB_PTR]',
        kid: 'The brain figures out what the tiny command is asking for.',
        focus: 'CPU decode components',
        focusSelectors: ['#cpu'],
        highlight: ['#cpu'],
        duration: 3600,
        onStart: function() { Overlays.setStep('processor', 1); }
      },
      {
        step: 12,
        subsystem: 'Processor',
        label: 'Detailed Step 12: execute and memory stages do the work.',
        watch: 'The ALU and LSU compute the result and access any needed data.',
        tracked: 'Execution path: ALU / LSU',
        kid: 'The brain does the work the tiny command asked for.',
        focus: 'CPU and RAM working together',
        focusSelectors: ['#cpu', '#ram'],
        highlight: ['#cpu', '#ram'],
        duration: 4000,
        onStart: function() { Overlays.setStep('processor', 3); }
      },
      {
        step: 13,
        subsystem: 'Processor',
        label: 'Detailed Step 13: writeback finishes the instruction.',
        watch: 'The result is saved and the CPU gets ready for the next instruction.',
        tracked: 'Next PC: 0x00403A30',
        kid: 'The brain finishes one job and gets ready for the next one.',
        focus: 'CPU writeback and next instruction loop',
        focusSelectors: ['#cpu'],
        highlight: ['#cpu'],
        duration: 3600,
        onStart: function() { Overlays.setStep('processor', 4); }
      },
      {
        step: 14,
        subsystem: 'Chrome Running',
        label: 'Detailed Step 14: enough instructions have run, so Chrome appears.',
        watch: 'The work of all the subsystems becomes visible as the browser window opens.',
        tracked: 'Result: Chrome window visible',
        kid: 'All the little helpers finished their jobs, so Chrome shows up.',
        focus: 'CPU output and Chrome window',
        focusSelectors: ['#cpu', '#chrome-window', '#right-monitor'],
        highlight: ['#cpu', '#chrome-window'],
        arrow: 'flow-path-7',
        duration: 4200
      }
    ]
  };

  var mode = 'simple';
  var memoryScenario = null;
  var speedMode = 'slow';
  var speedProfiles = {
    slow: { label: 'Slow', timelineMultiplier: 1, memoryDelay: 1600, processorDelay: 900 },
    normal: { label: 'Normal', timelineMultiplier: 0.72, memoryDelay: 1100, processorDelay: 650 },
    fast: { label: 'Fast', timelineMultiplier: 0.48, memoryDelay: 750, processorDelay: 420 }
  };

  var currentStep = -1;
  var isPlaying = false;
  var isPaused = false;
  var timeoutId = null;
  var waitingForAsyncStep = false;
  var asyncFallbackId = null;
  var flowHighlighted = [];
  var flowDimmed = [];

  function init() {
    var playBtn = document.getElementById('flow-play');
    var pauseBtn = document.getElementById('flow-pause');
    var prevBtn = document.getElementById('flow-prev');
    var nextBtn = document.getElementById('flow-next');
    var resetBtn = document.getElementById('flow-reset');
    var simpleBtn = document.getElementById('flow-mode-simple');
    var detailedBtn = document.getElementById('flow-mode-detailed');
    var hitBtn = document.getElementById('flow-memory-hit');
    var missBtn = document.getElementById('flow-memory-miss');
    var slowBtn = document.getElementById('flow-speed-slow');
    var normalBtn = document.getElementById('flow-speed-normal');
    var fastBtn = document.getElementById('flow-speed-fast');
    var desktopIcon = document.getElementById('desktop-chrome-icon');

    if (playBtn) playBtn.addEventListener('click', play);
    if (pauseBtn) pauseBtn.addEventListener('click', pause);
    if (prevBtn) prevBtn.addEventListener('click', prevStep);
    if (nextBtn) nextBtn.addEventListener('click', nextStep);
    if (resetBtn) resetBtn.addEventListener('click', reset);
    if (simpleBtn) simpleBtn.addEventListener('click', function() { setMode('simple'); });
    if (detailedBtn) detailedBtn.addEventListener('click', function() { setMode('detailed'); });
    if (hitBtn) hitBtn.addEventListener('click', function() { setMemoryScenario('hit'); });
    if (missBtn) missBtn.addEventListener('click', function() { setMemoryScenario('miss'); });
    if (slowBtn) slowBtn.addEventListener('click', function() { setSpeed('slow'); });
    if (normalBtn) normalBtn.addEventListener('click', function() { setSpeed('normal'); });
    if (fastBtn) fastBtn.addEventListener('click', function() { setSpeed('fast'); });

    if (desktopIcon) {
      desktopIcon.addEventListener('click', startFromDesktopIcon);
      desktopIcon.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startFromDesktopIcon();
        }
      });
    }

    Tabs.onChange(function(tabName) {
      if (tabName !== 'flow') {
        reset();
      }
    });

    setMode(mode);
    updateSpeedControls();
  }

  function play() {
    if (!ensureMemoryScenarioSelected()) return;
    if (isPlaying && !isPaused) return;

    if (isPaused) {
      isPaused = false;
      focusFlowViewport();
      advanceStep();
      return;
    }

    isPlaying = true;
    isPaused = false;
    focusFlowViewport();
    if (currentStep < 0) {
      currentStep = -1;
      clearHighlights();
      advanceStep();
      return;
    }
    advanceStep();
  }

  function pause() {
    if (!isPlaying) return;
    isPaused = true;
    waitingForAsyncStep = false;
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    if (asyncFallbackId) {
      clearTimeout(asyncFallbackId);
      asyncFallbackId = null;
    }
  }

  function reset() {
    isPlaying = false;
    isPaused = false;
    currentStep = -1;
    waitingForAsyncStep = false;
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    if (asyncFallbackId) {
      clearTimeout(asyncFallbackId);
      asyncFallbackId = null;
    }
    clearHighlights();
    clearStepIndicators();
    renderStepChips();
    if (Overlays.clearFlowPreview) {
      Overlays.clearFlowPreview();
    }
    updateDescription('Press Play to start the animation.');
    updateGuide({
      subsystem: 'Waiting',
      watch: 'Press Play to start the walkthrough.',
      tracked: 'No active value yet.',
      kid: 'We are waiting to start.',
      focus: 'Nothing highlighted yet.'
    });
    updateMemoryControls();
  }

  function setMode(nextMode) {
    mode = nextMode;
    var simpleBtn = document.getElementById('flow-mode-simple');
    var detailedBtn = document.getElementById('flow-mode-detailed');
    if (simpleBtn) simpleBtn.classList.toggle('active', mode === 'simple');
    if (detailedBtn) detailedBtn.classList.toggle('active', mode === 'detailed');
    reset();
  }

  function startFromDesktopIcon() {
    Tabs.activate('flow');
    reset();
    if (!ensureMemoryScenarioSelected()) return;
    focusFlowViewport();
    play();
  }

  function advanceStep() {
    if (!isPlaying || isPaused) return;

    currentStep += 1;
    if (currentStep >= getTimeline().length) {
      isPlaying = false;
      updateDescription('Animation complete! Chrome is now running and the CPU continues executing translated instructions.');
      return;
    }

    var step = prepareStep(getTimeline()[currentStep]);
    applyStep(step);

    if (step.waitForCompletion) {
      waitingForAsyncStep = true;
      scheduleAsyncFallback(step);
      return;
    }

    timeoutId = setTimeout(function() {
      advanceStep();
    }, getStepDuration(step));
  }

  function prevStep() {
    pause();
    if (!getTimeline().length) return;
    if (currentStep < 0) {
      currentStep = 0;
    } else if (currentStep > 0) {
      currentStep -= 1;
    }
    applyStep(prepareStep(getTimeline()[currentStep]));
  }

  function nextStep() {
    pause();
    if (currentStep < 0) {
      currentStep = 0;
      applyStep(prepareStep(getTimeline()[currentStep]));
      return;
    }
    if (currentStep >= getTimeline().length - 1) return;
    currentStep += 1;
    applyStep(prepareStep(getTimeline()[currentStep]));
  }

  function applyStep(step) {
    renderStepChips();
    Utils.$$('.flow-step').forEach(function(el, index) {
      el.classList.toggle('active', index === currentStep);
      el.classList.toggle('done', index < currentStep);
    });

    updateDescription(step.label);
    updateGuide(step);
    syncOverlayPreview(step);

    clearFlowArrows();
    if (step.arrow) {
      var arrowEl = document.getElementById(step.arrow);
      if (arrowEl) {
        arrowEl.classList.add('animate-in');
      }
    }

    clearHighlights();
    applyFocus(step);
    if (step.highlight) {
      step.highlight.forEach(function(selector) {
        var el = document.querySelector(selector);
        if (el) {
          el.style.opacity = '1';
          el.style.filter = 'drop-shadow(0 0 6px rgba(20, 184, 166, 0.5))';
          flowHighlighted.push(el);
        }
      });
    }

    if (typeof step.onStart === 'function') {
      step.onStart();
    }
  }

  function clearHighlights() {
    flowHighlighted.forEach(function(el) {
      el.style.opacity = '';
      el.style.filter = '';
    });
    flowHighlighted = [];
    flowDimmed.forEach(function(el) {
      el.style.opacity = '';
      el.style.filter = '';
    });
    flowDimmed = [];
  }


  function clearStepIndicators() {
    Utils.$$('.flow-step').forEach(function(el) {
      el.classList.remove('active', 'done');
    });

    clearFlowArrows();
  }

  function clearFlowArrows() {
    Utils.$$('.flow-arrow').forEach(function(el) {
      el.classList.remove('animate-in');
    });
  }

  function updateDescription(text) {
    var descEl = document.getElementById('flow-description');
    if (descEl) {
      descEl.textContent = text;
    }
  }

  function updateGuide(step) {
    var counter = document.getElementById('flow-step-counter');
    var badge = document.getElementById('flow-subsystem-badge');
    var watch = document.getElementById('flow-watch');
    var tracked = document.getElementById('flow-tracked');
    var kid = document.getElementById('flow-kid');
    var focus = document.getElementById('flow-focus');
    if (counter) counter.textContent = currentStep >= 0 ? ('Step ' + (currentStep + 1) + ' of ' + getTimeline().length) : 'Step 0 of ' + getTimeline().length;
    if (badge) badge.textContent = step.subsystem || 'Flow';
    if (watch) watch.textContent = step.watch || '';
    if (tracked) tracked.textContent = step.tracked || '';
    if (kid) kid.textContent = step.kid || '';
    if (focus) focus.textContent = step.focus || '';
  }

  function getTimeline() {
    return timelines[mode];
  }

  function renderStepChips() {
    var container = document.getElementById('flow-steps');
    if (!container) return;
    container.innerHTML = '';
    getTimeline().forEach(function(step, index) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'flow-step';
      chip.dataset.step = step.step;
      chip.textContent = (index + 1) + '. ' + step.subsystem;
      chip.setAttribute('aria-label', 'Go to step ' + (index + 1) + ': ' + step.subsystem);
      chip.addEventListener('click', function() {
        goToStep(index);
      });
      container.appendChild(chip);
    });
  }

  function applyFocus(step) {
    var sceneNodes = Utils.$$('#scene [data-subsystem]');
    var focusSelectors = step.focusSelectors || [];
    var focusSet = new Set();
    focusSelectors.forEach(function(selector) {
      document.querySelectorAll(selector).forEach(function(el) {
        focusSet.add(el);
      });
    });

    sceneNodes.forEach(function(node) {
      if (focusSet.has(node)) return;
      node.style.opacity = '0.18';
      node.style.filter = 'saturate(0.5)';
      flowDimmed.push(node);
    });

    focusSet.forEach(function(node) {
      node.style.opacity = '1';
      node.style.filter = 'drop-shadow(0 0 10px rgba(20, 184, 166, 0.18))';
      flowHighlighted.push(node);
    });
  }

  function goToStep(index) {
    pause();
    if (index < 0 || index >= getTimeline().length) return;
    currentStep = index;
    applyStep(prepareStep(getTimeline()[currentStep]));
  }

  function setMemoryScenario(nextScenario) {
    memoryScenario = nextScenario === 'miss' ? 'miss' : 'hit';
    updateMemoryControls();
    if (Overlays.setMemoryScenario) {
      Overlays.setMemoryScenario(memoryScenario);
    }
    if (currentStep >= 0) {
      applyStep(prepareStep(getTimeline()[currentStep]));
    }
  }

  function setSpeed(nextSpeed) {
    if (!speedProfiles[nextSpeed]) return;
    speedMode = nextSpeed;
    updateSpeedControls();
  }

  function updateSpeedControls() {
    var slowBtn = document.getElementById('flow-speed-slow');
    var normalBtn = document.getElementById('flow-speed-normal');
    var fastBtn = document.getElementById('flow-speed-fast');
    var status = document.getElementById('flow-speed-status');
    var profile = getSpeedProfile();

    if (slowBtn) slowBtn.classList.toggle('active', speedMode === 'slow');
    if (normalBtn) normalBtn.classList.toggle('active', speedMode === 'normal');
    if (fastBtn) fastBtn.classList.toggle('active', speedMode === 'fast');
    if (status) status.textContent = 'Current speed: ' + profile.label;
  }

  function updateMemoryControls() {
    var hitBtn = document.getElementById('flow-memory-hit');
    var missBtn = document.getElementById('flow-memory-miss');
    var playBtn = document.getElementById('flow-play');
    var status = document.getElementById('flow-memory-status');

    if (hitBtn) hitBtn.classList.toggle('active', memoryScenario === 'hit');
    if (missBtn) missBtn.classList.toggle('active', memoryScenario === 'miss');
    if (playBtn) playBtn.disabled = !memoryScenario;
    if (status) {
      if (!memoryScenario) {
        status.textContent = 'Choose a memory path before pressing Play.';
      } else if (memoryScenario === 'hit') {
        status.textContent = 'Selected: TLB hit path. The MMU finds the cached translation and keeps moving.';
      } else {
        status.textContent = 'Selected: TLB miss path. The MMU consults the page table, the OS handles the fault, then retries.';
      }
    }
  }

  function ensureMemoryScenarioSelected() {
    if (memoryScenario) return true;
    updateDescription('Pick TLB Hit or TLB Miss first so Full Flow knows which memory path to show.');
    updateGuide({
      subsystem: 'Memory Path Needed',
      watch: 'Use the memory-path buttons above the controls before starting Full Flow.',
      tracked: 'No memory path selected yet.',
      kid: 'First tell the computer story whether memory finds the page right away or has to go look for it.',
      focus: 'Memory path selector'
    });
    return false;
  }

  function prepareStep(step) {
    if (!step || step.subsystem !== 'Memory Manager') return step;

    var isMiss = memoryScenario === 'miss';
    var nextStep = Object.assign({}, step);
    var shouldAnimateSequence = (mode === 'simple' && step.step === 4) || (mode === 'detailed' && step.step === 7);

    if (mode === 'simple') {
      nextStep.label = isMiss
        ? 'The Memory Manager misses in the TLB, asks the OS to repair the mapping, then retries the instruction fetch.'
        : 'The Memory Manager finds the translation in the TLB and turns Chrome\'s virtual address into a physical fetch address.';
      nextStep.watch = isMiss
        ? 'Watch RAM and the memory helper. The miss path checks the page table, triggers the OS page-fault path, updates the mapping, then retries.'
        : 'Watch RAM and the memory helper. The hit path uses the cached translation right away.';
      nextStep.tracked = isMiss
        ? 'TLB miss: VA 0x00403A2C -> page table / page fault -> PA 0x1C7A2C'
        : 'TLB hit: VA 0x00403A2C -> PA 0x1C7A2C';
      nextStep.kid = isMiss
        ? 'The computer looked in its quick memory notebook, did not find the answer, asked the bigger helper, then came back with the right spot.'
        : 'The computer looked in its quick memory notebook and found the answer immediately.';
      nextStep.focus = isMiss ? 'RAM, memory manager, and OS fault handling' : 'RAM and memory manager translation';
    } else if (step.step === 7) {
      nextStep.label = isMiss
        ? 'Detailed Step 7: the MMU misses in the TLB, the OS repairs the mapping, and the CPU retries the fetch.'
        : 'Detailed Step 7: the MMU checks the TLB and finds the virtual page mapping immediately.';
      nextStep.watch = isMiss
        ? 'This is the slow path: TLB miss, page-table lookup, page-fault handling, mapping update, then retry.'
        : 'This is the fast path: the TLB already knows which RAM frame holds the page.';
      nextStep.tracked = isMiss ? 'TLB miss on VA 0x00403A2C' : 'TLB hit on VA 0x00403A2C';
      nextStep.kid = isMiss
        ? 'The computer did not remember where the piece was, so it asked its bigger helpers and then tried again.'
        : 'The computer remembered exactly where the piece was and kept going.';
      nextStep.focus = isMiss ? 'RAM translation plus OS page-fault help' : 'RAM translation from cached TLB entry';
    }

    if (shouldAnimateSequence) {
      nextStep.waitForCompletion = true;
      nextStep.onStart = function() {
        Overlays.playMemorySequence(memoryScenario || 'hit', {
          delay: getSpeedProfile().memoryDelay,
          onComplete: function() {
            continueAfterAsyncStep(nextStep.step);
          }
        });
      };
    }

    return nextStep;
  }

  function getSpeedProfile() {
    return speedProfiles[speedMode] || speedProfiles.slow;
  }

  function getStepDuration(step) {
    return Math.max(500, Math.round(step.duration * getSpeedProfile().timelineMultiplier));
  }

  function continueAfterAsyncStep(stepNumber) {
    if (!isPlaying || isPaused || !waitingForAsyncStep) return;
    var active = getTimeline()[currentStep];
    if (!active || active.step !== stepNumber) return;

    waitingForAsyncStep = false;
    if (asyncFallbackId) {
      clearTimeout(asyncFallbackId);
      asyncFallbackId = null;
    }
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }

    timeoutId = setTimeout(function() {
      advanceStep();
    }, 500);
  }

  function scheduleAsyncFallback(step) {
    if (asyncFallbackId) {
      clearTimeout(asyncFallbackId);
    }

    var profile = getSpeedProfile();
    var fallbackMs = Math.max(1800, (profile.memoryDelay * 4) + 800);
    asyncFallbackId = setTimeout(function() {
      continueAfterAsyncStep(step.step);
    }, fallbackMs);
  }

  function focusFlowViewport() {
    var sceneWrapper = document.querySelector('.scene-wrapper');
    if (!sceneWrapper) return;

    sceneWrapper.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  function syncOverlayPreview(step) {
    if (!Overlays.previewFlowPanel || !Overlays.clearFlowPreview) return;

    if (mode !== 'detailed') {
      Overlays.clearFlowPreview();
      return;
    }

    var overlayName = getOverlayForStep(step.subsystem);
    if (overlayName) {
      Overlays.previewFlowPanel(overlayName);
    } else {
      Overlays.clearFlowPreview();
    }
  }

  function getOverlayForStep(subsystem) {
    var map = {
      'Device Manager': 'device',
      'File Manager': 'file',
      'Memory Manager': 'memory',
      'Process Manager': 'process',
      'Processor': 'processor'
    };
    return map[subsystem] || null;
  }

  return {
    init: init,
    play: play,
    pause: pause,
    reset: reset
  };
})();
