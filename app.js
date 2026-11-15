// 8x8 Dot Matrix & Multi-Display Animation State
const ROWS = 8;
const COLS = 8;

// Display count: 1 (single 8x8) or 2 (stacked two 8x8 -> 8x16)
let displayCount = 2;

// Frames structure:
// frames = [
//   [ mat0, mat1 ], // frame 0: mat0 = MATRIX_A (top), mat1 = MATRIX_B (bottom)
//   [ mat0, mat1 ]  // frame 1
// ]
let frames = [createEmptyFrame()];
let currentFrameIndex = 0;

let isPlaying = false;
let playTimer = null;
let isDrawing = false;
let drawMode = true; // true = on, false = off

function createEmptyMatrix() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(false));
}

function createEmptyFrame() {
  return [createEmptyMatrix(), createEmptyMatrix()];
}

function cloneMatrix(mat) {
  return mat.map(row => [...row]);
}

function cloneFrame(frame) {
  return [cloneMatrix(frame[0]), cloneMatrix(frame[1])];
}

// DOM Elements
const matrixContainer = document.getElementById('matrixContainer');
const displayTopWrapper = document.getElementById('displayTopWrapper');
const displayAWrapper = document.getElementById('displayAWrapper');
const displayBWrapper = document.getElementById('displayBWrapper');
const matrix0Grid = document.getElementById('matrix0');
const matrix1Grid = document.getElementById('matrix1');

const codeOutput = document.getElementById('codeOutput');
const varNameInput = document.getElementById('varName');
const targetMatrixInput = document.getElementById('targetMatrix');
const rotationAngle = document.getElementById('rotationAngle');
const ledColor = document.getElementById('ledColor');
const displayCountSelect = document.getElementById('displayCount');
const jointModeSelect = document.getElementById('jointMode');
const statusMsg = document.getElementById('statusMsg');
const dimLedTone = document.getElementById('dimLedTone');
const dimToneVal = document.getElementById('dimToneVal');

// Matris Action Buttons
const btnClear = document.getElementById('btnClear');
const btnInvert = document.getElementById('btnInvert');
const btnFill = document.getElementById('btnFill');
const btnExportPng = document.getElementById('btnExportPng');
const shiftUp = document.getElementById('shiftUp');
const shiftDown = document.getElementById('shiftDown');
const shiftLeft = document.getElementById('shiftLeft');
const shiftRight = document.getElementById('shiftRight');

// Animation Controls
const btnPlayPause = document.getElementById('btnPlayPause');
const frameDelayInput = document.getElementById('frameDelay');
const chkLoop = document.getElementById('chkLoop');
const frameIndicator = document.getElementById('frameIndicator');
const framesList = document.getElementById('framesList');
const btnAddFrame = document.getElementById('btnAddFrame');
const btnCloneFrame = document.getElementById('btnCloneFrame');
const btnDeleteFrame = document.getElementById('btnDeleteFrame');
const btnPrevFrame = document.getElementById('btnPrevFrame');
const btnNextFrame = document.getElementById('btnNextFrame');

// Code Action Elements
const btnCopy = document.getElementById('btnCopy');
const btnImport = document.getElementById('btnImport');

// Initialize Matrix Grids in DOM
function initGrids() {
  [matrix0Grid, matrix1Grid].forEach((grid, dIdx) => {
    grid.innerHTML = '';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const led = document.createElement('div');
        led.className = 'led';
        led.dataset.display = dIdx;
        led.dataset.row = r;
        led.dataset.col = c;
        grid.appendChild(led);
      }
    }
  });
  updateDisplayVisibility();
}

function updateDisplayVisibility() {
  if (displayCount === 1) {
    displayBWrapper.style.display = 'none';
    matrixContainer.classList.add('single-display');
  } else {
    displayBWrapper.style.display = 'flex';
    matrixContainer.classList.remove('single-display');
  }
}

// Render active frame to DOM
function renderMatrix() {
  const currentFrame = frames[currentFrameIndex];

  // Render Display 0 (Top)
  const leds0 = matrix0Grid.children;
  for (let i = 0; i < leds0.length; i++) {
    const r = parseInt(leds0[i].dataset.row, 10);
    const c = parseInt(leds0[i].dataset.col, 10);
    if (currentFrame[0][r][c]) {
      leds0[i].classList.add('active');
    } else {
      leds0[i].classList.remove('active');
    }
  }

  // Render Display 1 (Bottom)
  const leds1 = matrix1Grid.children;
  for (let i = 0; i < leds1.length; i++) {
    const r = parseInt(leds1[i].dataset.row, 10);
    const c = parseInt(leds1[i].dataset.col, 10);
    if (currentFrame[1][r][c]) {
      leds1[i].classList.add('active');
    } else {
      leds1[i].classList.remove('active');
    }
  }

  updateTimelineUI();
  if (!isPlaying) {
    generateCode();
  }
}

// Update Timeline UI and Indicator
function updateTimelineUI() {
  frameIndicator.textContent = `Kare: ${currentFrameIndex + 1} / ${frames.length}`;
  framesList.innerHTML = '';
  for (let i = 0; i < frames.length; i++) {
    const pill = document.createElement('button');
    pill.className = 'frame-pill' + (i === currentFrameIndex ? ' active' : '');
    pill.textContent = `${i + 1}`;
    pill.title = `Kare ${i + 1}'e geç`;
    pill.addEventListener('click', () => {
      pauseAnimation();
      currentFrameIndex = i;
      renderMatrix();
    });
    framesList.appendChild(pill);
  }
}

// Generate C / Arduino Animation Code
function generateCode() {
  const baseVar = (varNameInput.value.trim() || 'animSteps').replace(/[^a-zA-Z0-9_]/g, '_');
  const targetMatrix = (targetMatrixInput.value.trim() || 'MATRIX_B').replace(/[^a-zA-Z0-9_]/g, '_');
  const delayVal = parseInt(frameDelayInput.value, 10) || 80;
  const count = frames.length;

  function matrixToRowBytes(mat) {
    const rowBytes = [];
    for (let r = 0; r < ROWS; r++) {
      let byteVal = 0;
      for (let c = 0; c < COLS; c++) {
        if (mat[r][c]) byteVal |= (1 << (7 - c));
      }
      rowBytes.push('0b' + byteVal.toString(2).padStart(8, '0'));
    }
    return rowBytes;
  }

  // Single 8x8 display mode
  if (displayCount === 1) {
    if (count === 1) {
      const lines = matrixToRowBytes(frames[0][0]).map(b => '  ' + b);
      codeOutput.value = `const byte ${baseVar}[8] = {\n` + lines.join(',\n') + '\n};';
      return;
    }
    const blocks = [];
    for (let f = 0; f < count; f++) {
      blocks.push('  { ' + matrixToRowBytes(frames[f][0]).join(', ') + ' }');
    }
    codeOutput.value = `const byte ${baseVar}[${count}][8] = {\n` +
      blocks.join(',\n') +
      `\n};\n\nfor (int step = 0; step < ${count}; step++) {\n` +
      `  matrisCiz(${targetMatrix}, ${baseVar}[step]);\n` +
      `  delay(${delayVal});\n` +
      `}`;
    return;
  }

  // 2 Display (Alt alta) mode
  const varA = `${baseVar}_A`;
  const varB = `${baseVar}_B`;

  if (count === 1) {
    const linesA = matrixToRowBytes(frames[0][0]).map(b => '  ' + b);
    const linesB = matrixToRowBytes(frames[0][1]).map(b => '  ' + b);
    codeOutput.value = `// Üst Display (MATRIX_A)\nconst byte ${varA}[8] = {\n` +
      linesA.join(',\n') +
      `\n};\n\n// Alt Display (MATRIX_B)\nconst byte ${varB}[8] = {\n` +
      linesB.join(',\n') +
      `\n};\n\nmatrisCiz(MATRIX_A, ${varA});\nmatrisCiz(MATRIX_B, ${varB});`;
    return;
  }

  const blocksA = [];
  const blocksB = [];
  for (let f = 0; f < count; f++) {
    blocksA.push('  { ' + matrixToRowBytes(frames[f][0]).join(', ') + ' }');
    blocksB.push('  { ' + matrixToRowBytes(frames[f][1]).join(', ') + ' }');
  }

  codeOutput.value = `// Üst Display (MATRIX_A)\nconst byte ${varA}[${count}][8] = {\n` +
    blocksA.join(',\n') +
    `\n};\n\n// Alt Display (MATRIX_B)\nconst byte ${varB}[${count}][8] = {\n` +
    blocksB.join(',\n') +
    `\n};\n\nfor (int step = 0; step < ${count}; step++) {\n` +
    `  matrisCiz(MATRIX_A, ${varA}[step]);\n` +
    `  matrisCiz(MATRIX_B, ${varB}[step]);\n` +
    `  delay(${delayVal});\n` +
    `}`;
}

// Parse imported text and populate frames
function importCode() {
  const rawText = codeOutput.value;
  if (!rawText.trim()) {
    showStatus('Metin kutusu boş!', true);
    return;
  }

  // Detect delay
  const delayMatch = rawText.match(/delay\s*\(\s*(\d+)\s*\)/i);
  if (delayMatch && delayMatch[1]) {
    frameDelayInput.value = delayMatch[1];
  }

  // Strip comments so numbers in comments do not pollute byte parsing
  const cleanText = rawText
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n\r]*/g, ' ');

  // Helper number parser
  function parseNumber(raw) {
    raw = raw.trim();
    if (/^0b[01]+$/i.test(raw)) return parseInt(raw.slice(2), 2);
    if (/^B[01]+$/i.test(raw)) return parseInt(raw.slice(1), 2);
    if (/^0x[0-9a-f]+$/i.test(raw)) return parseInt(raw, 16);
    return parseInt(raw, 10);
  }

  const numRegex = /(?:0b[01]{1,8}|B[01]{1,8}|0x[0-9a-fA-F]{1,2}|\b\d{1,3}\b)/gi;

  function bytesToMatrix(nums) {
    const mat = createEmptyMatrix();
    for (let r = 0; r < 8; r++) {
      const val = (nums[r] || 0) & 0xFF;
      for (let c = 0; c < 8; c++) {
        mat[r][c] = Boolean((val >> (7 - c)) & 1);
      }
    }
    return mat;
  }

  // Parse inner blocks or flat numbers
  function parseBlocksFromText(str) {
    const blockRegex = /\{([^{}]+)\}/g;
    const blocks = [];
    let m;
    while ((m = blockRegex.exec(str)) !== null) {
      blocks.push(m[1]);
    }
    const mats = [];
    if (blocks.length > 0) {
      for (const b of blocks) {
        const nums = (b.match(numRegex) || []).map(parseNumber).filter(n => !isNaN(n));
        if (nums.length >= 16) {
          mats.push({ a: bytesToMatrix(nums.slice(0, 8)), b: bytesToMatrix(nums.slice(8, 16)) });
        } else if (nums.length >= 8) {
          mats.push(bytesToMatrix(nums.slice(0, 8)));
        }
      }
    } else {
      const allNums = (str.match(numRegex) || []).map(parseNumber).filter(n => !isNaN(n));
      if (allNums.length === 16) {
        mats.push({ a: bytesToMatrix(allNums.slice(0, 8)), b: bytesToMatrix(allNums.slice(8, 16)) });
      } else {
        const chunks = Math.floor(allNums.length / 8);
        for (let i = 0; i < chunks; i++) {
          mats.push(bytesToMatrix(allNums.slice(i * 8, (i + 1) * 8)));
        }
      }
    }
    return mats;
  }

  // Detect explicit target matrix from C loop or code mentions
  let codeTarget = null;
  const cizMatch = rawText.match(/matrisCiz\s*\(\s*([a-zA-Z0-9_]+)/i);
  if (cizMatch && cizMatch[1]) {
    const t = cizMatch[1].toUpperCase();
    if (t.includes('MATRIX_B') || t.endsWith('_B') || t === 'B') codeTarget = 'B';
    else if (t.includes('MATRIX_A') || t.endsWith('_A') || t === 'A') codeTarget = 'A';
  }

  // Find array declarations in cleanText
  const arrayDeclRegex = /(?:(?:const|static|unsigned|byte|uint8_t|char|int)\s+)*([a-zA-Z0-9_]+)\s*(?:\[[^\]]*\])*\s*(?:PROGMEM)?\s*=\s*\{([\s\S]*?)\};/gi;
  const foundArrays = [];
  let declMatch;
  while ((declMatch = arrayDeclRegex.exec(cleanText)) !== null) {
    foundArrays.push({
      name: declMatch[1],
      body: declMatch[2]
    });
  }

  let parsedFrames = [];

  if (foundArrays.length >= 2) {
    // Check which is A and which is B
    let arrA = foundArrays.find(a => /(_A|\bA\b|_TOP|UPPER)/i.test(a.name));
    let arrB = foundArrays.find(a => /(_B|\bB\b|_BOTTOM|LOWER)/i.test(a.name));

    if (!arrA || !arrB) {
      arrA = foundArrays[0];
      arrB = foundArrays[1];
    }

    const matsA = parseBlocksFromText(arrA.body);
    const matsB = parseBlocksFromText(arrB.body);
    const maxLen = Math.max(matsA.length, matsB.length);

    for (let f = 0; f < maxLen; f++) {
      const a = (matsA[f] && !matsA[f].a) ? matsA[f] : (matsA[f]?.a || createEmptyMatrix());
      const b = (matsB[f] && !matsB[f].b) ? matsB[f] : (matsB[f]?.b || createEmptyMatrix());
      parsedFrames.push([a, b]);
    }

    varNameInput.value = arrA.name.replace(/_[AB]$/i, '');
    displayCount = 2;
    displayCountSelect.value = '2';
    updateDisplayVisibility();
  } else {
    // Single array input or raw body
    let singleBody = cleanText;
    if (foundArrays.length === 1) {
      singleBody = foundArrays[0].body;
      varNameInput.value = foundArrays[0].name.replace(/_[AB]$/i, '');
    } else {
      const eqIdx = cleanText.indexOf('=');
      if (eqIdx !== -1) {
        singleBody = cleanText.slice(eqIdx + 1);
        const nameM = cleanText.slice(0, eqIdx).match(/([a-zA-Z0-9_]+)\s*(?:\[[^\]]*\])*\s*$/);
        if (nameM) varNameInput.value = nameM[1];
      }
    }

    const items = parseBlocksFromText(singleBody);
    if (items.length === 0) {
      showStatus('Hata: Geçerli 8x8 byte verisi bulunamadı!', true);
      return;
    }

    // Check if 16-row stacked frames were parsed
    if (items[0] && items[0].a && items[0].b) {
      parsedFrames = items.map(it => [it.a, it.b]);
      displayCount = 2;
      displayCountSelect.value = '2';
      updateDisplayVisibility();
    } else {
      // Determine target display (Display A or Display B)
      let target = codeTarget;
      if (!target) {
        const uiTarget = targetMatrixInput.value.trim();
        target = /(_B|\bB\b|2|BOTTOM|ALT)/i.test(uiTarget) ? 'B' : 'A';
      }

      if (displayCount === 2) {
        parsedFrames = items.map(mat => {
          if (target === 'B') {
            return [createEmptyMatrix(), mat];
          } else {
            return [mat, createEmptyMatrix()];
          }
        });
      } else {
        parsedFrames = items.map(mat => [mat, createEmptyMatrix()]);
      }
    }
  }

  if (parsedFrames.length === 0) {
    showStatus('Hata: Geçerli 8x8 byte verisi bulunamadı!', true);
    return;
  }

  pauseAnimation();
  frames = parsedFrames;
  currentFrameIndex = 0;
  applyMatrixContainerClasses();
  renderMatrix();
  showStatus(`${frames.length} kare başarıyla matrise aktarıldı!`);
}

function showStatus(msg, isError = false) {
  statusMsg.textContent = msg;
  statusMsg.className = 'status-msg' + (isError ? ' error' : '');
  setTimeout(() => {
    statusMsg.textContent = '';
  }, 3500);
}

// Animation Engine
function playAnimation() {
  if (isPlaying) return;
  isPlaying = true;
  btnPlayPause.textContent = '⏸ Durdur';
  btnPlayPause.classList.add('playing');
  stepAnimation();
}

function pauseAnimation() {
  if (!isPlaying) return;
  isPlaying = false;
  btnPlayPause.textContent = '▶ Oynat';
  btnPlayPause.classList.remove('playing');
  if (playTimer) {
    clearTimeout(playTimer);
    playTimer = null;
  }
}

function stepAnimation() {
  if (!isPlaying) return;
  const delay = Math.max(20, parseInt(frameDelayInput.value, 10) || 80);

  playTimer = setTimeout(() => {
    if (!isPlaying) return;
    if (currentFrameIndex + 1 < frames.length) {
      currentFrameIndex++;
    } else {
      if (chkLoop.checked) {
        currentFrameIndex = 0;
      } else {
        pauseAnimation();
        renderMatrix();
        return;
      }
    }
    renderMatrix();
    stepAnimation();
  }, delay);
}

// Play / Pause Toggle
btnPlayPause.addEventListener('click', () => {
  if (isPlaying) pauseAnimation();
  else playAnimation();
});

// Frame Management
btnAddFrame.addEventListener('click', () => {
  pauseAnimation();
  frames.splice(currentFrameIndex + 1, 0, createEmptyFrame());
  currentFrameIndex++;
  renderMatrix();
  showStatus(`Kare ${currentFrameIndex + 1} eklendi.`);
});

btnCloneFrame.addEventListener('click', () => {
  pauseAnimation();
  const copy = cloneFrame(frames[currentFrameIndex]);
  frames.splice(currentFrameIndex + 1, 0, copy);
  currentFrameIndex++;
  renderMatrix();
  showStatus(`Kare ${currentFrameIndex} klonlandı.`);
});

btnDeleteFrame.addEventListener('click', () => {
  if (frames.length <= 1) {
    showStatus('Tek kare varken silinemez!', true);
    return;
  }
  pauseAnimation();
  frames.splice(currentFrameIndex, 1);
  if (currentFrameIndex >= frames.length) {
    currentFrameIndex = frames.length - 1;
  }
  renderMatrix();
  showStatus('Kare silindi.');
});

btnPrevFrame.addEventListener('click', () => {
  pauseAnimation();
  currentFrameIndex = (currentFrameIndex > 0) ? currentFrameIndex - 1 : frames.length - 1;
  renderMatrix();
});

btnNextFrame.addEventListener('click', () => {
  pauseAnimation();
  currentFrameIndex = (currentFrameIndex + 1 < frames.length) ? currentFrameIndex + 1 : 0;
  renderMatrix();
});

// Touch and Mouse Interaction
function setLedState(target, forceMode) {
  if (!target || !target.classList.contains('led')) return;
  pauseAnimation();

  const d = parseInt(target.dataset.display, 10);
  const r = parseInt(target.dataset.row, 10);
  const c = parseInt(target.dataset.col, 10);
  const mat = frames[currentFrameIndex][d];

  const newState = forceMode !== undefined ? forceMode : !mat[r][c];
  if (mat[r][c] !== newState) {
    mat[r][c] = newState;
    if (newState) {
      target.classList.add('active');
    } else {
      target.classList.remove('active');
    }
    generateCode();
  }
}

[matrix0Grid, matrix1Grid].forEach(grid => {
  grid.addEventListener('pointerdown', (e) => {
    const target = e.target.closest('.led');
    if (!target) return;
    pauseAnimation();
    isDrawing = true;
    const d = parseInt(target.dataset.display, 10);
    const r = parseInt(target.dataset.row, 10);
    const c = parseInt(target.dataset.col, 10);
    drawMode = !frames[currentFrameIndex][d][r][c];
    setLedState(target, drawMode);
    grid.setPointerCapture?.(e.pointerId);
  });

  grid.addEventListener('pointermove', (e) => {
    if (!isDrawing) return;
    const element = document.elementFromPoint(e.clientX, e.clientY);
    if (element && element.classList.contains('led')) {
      setLedState(element, drawMode);
    }
  });
});

window.addEventListener('pointerup', () => { isDrawing = false; });
window.addEventListener('pointercancel', () => { isDrawing = false; });

// Clear, Fill, Invert
btnClear.addEventListener('click', () => {
  pauseAnimation();
  frames[currentFrameIndex] = createEmptyFrame();
  renderMatrix();
});

btnFill.addEventListener('click', () => {
  pauseAnimation();
  frames[currentFrameIndex] = [
    Array.from({ length: ROWS }, () => Array(COLS).fill(true)),
    Array.from({ length: ROWS }, () => Array(COLS).fill(true))
  ];
  renderMatrix();
});

btnInvert.addEventListener('click', () => {
  pauseAnimation();
  const cur = frames[currentFrameIndex];
  for (let d = 0; d < 2; d++) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        cur[d][r][c] = !cur[d][r][c];
      }
    }
  }
  renderMatrix();
});

// Shift Operations across full stacked height
shiftUp.addEventListener('click', () => {
  pauseAnimation();
  const cur = frames[currentFrameIndex];
  if (displayCount === 1) {
    cur[0].shift();
    cur[0].push(new Array(COLS).fill(false));
  } else {
    // Stacked 16 rows: row 0 of display 1 moves to row 7 of display 0
    cur[0].shift();
    cur[0].push(cur[1].shift());
    cur[1].push(new Array(COLS).fill(false));
  }
  renderMatrix();
});

shiftDown.addEventListener('click', () => {
  pauseAnimation();
  const cur = frames[currentFrameIndex];
  if (displayCount === 1) {
    cur[0].pop();
    cur[0].unshift(new Array(COLS).fill(false));
  } else {
    // Row 7 of display 0 moves to row 0 of display 1
    cur[1].pop();
    cur[1].unshift(cur[0].pop());
    cur[0].unshift(new Array(COLS).fill(false));
  }
  renderMatrix();
});

shiftLeft.addEventListener('click', () => {
  pauseAnimation();
  const cur = frames[currentFrameIndex];
  for (let d = 0; d < 2; d++) {
    for (let r = 0; r < ROWS; r++) {
      cur[d][r].shift();
      cur[d][r].push(false);
    }
  }
  renderMatrix();
});

shiftRight.addEventListener('click', () => {
  pauseAnimation();
  const cur = frames[currentFrameIndex];
  for (let d = 0; d < 2; d++) {
    for (let r = 0; r < ROWS; r++) {
      cur[d][r].pop();
      cur[d][r].unshift(false);
    }
  }
  renderMatrix();
});

// Display Count & Joint Mode Selector
displayCountSelect.addEventListener('change', (e) => {
  displayCount = parseInt(e.target.value, 10);
  updateDisplayVisibility();
  applyMatrixContainerClasses();
  renderMatrix();
});

if (jointModeSelect) {
  jointModeSelect.addEventListener('change', () => {
    applyMatrixContainerClasses();
  });
}

// Matrix Container Class Applier (angle, single, joint)
function applyMatrixContainerClasses() {
  const angle = rotationAngle.value;
  const single = displayCount === 1 ? ' single-display' : '';
  const joint = displayCount === 2 ? (jointModeSelect ? ` joint-${jointModeSelect.value}` : ' joint-diag') : '';
  matrixContainer.className = `matrix-container rot-${angle}${single}${joint}`;
}

rotationAngle.addEventListener('change', applyMatrixContainerClasses);

// LED Color Selector
ledColor.addEventListener('change', (e) => {
  document.body.setAttribute('data-color', e.target.value);
});

// Sönük LED Ton Slider Dinleyicisi
function updateDimLedTone() {
  if (!dimLedTone) return;
  const lightness = parseInt(dimLedTone.value, 10);
  if (dimToneVal) dimToneVal.textContent = `${lightness}%`;

  const offColor = `hsl(215, 16%, ${lightness}%)`;
  const borderLightness = Math.max(8, Math.round(lightness * 0.6));
  const borderColor = `hsl(215, 20%, ${borderLightness}%)`;

  document.documentElement.style.setProperty('--led-off', offColor);
  document.documentElement.style.setProperty('--led-border', borderColor);
}

if (dimLedTone) {
  dimLedTone.addEventListener('input', updateDimLedTone);
}

// Config Inputs
varNameInput.addEventListener('input', generateCode);
targetMatrixInput.addEventListener('input', generateCode);
frameDelayInput.addEventListener('input', generateCode);

// Copy Button
btnCopy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(codeOutput.value);
    showStatus('Kod panoya kopyalandı!');
  } catch (err) {
    codeOutput.select();
    document.execCommand('copy');
    showStatus('Kod seçildi ve kopyalandı!');
  }
});

// Import Button
btnImport.addEventListener('click', importCode);

// Export Transparent PNG Button
if (btnExportPng) {
  btnExportPng.addEventListener('click', exportTransparentPng);
}

// Export Displays as Transparent PNG
function exportTransparentPng() {
  const angle = parseInt(rotationAngle.value, 10) || 0;
  const count = displayCount;
  const jointMode = count === 2 ? (jointModeSelect ? jointModeSelect.value : 'diag') : 'diag';
  const curFrame = frames[currentFrameIndex];

  const computedRoot = getComputedStyle(document.body);
  const ledOn = computedRoot.getPropertyValue('--led-on').trim() || '#ef4444';
  const ledGlow = computedRoot.getPropertyValue('--led-glow').trim() || 'rgba(239, 68, 68, 0.75)';
  const ledCore = computedRoot.getPropertyValue('--led-core').trim() || '#fee2e2';
  const ledOff = computedRoot.getPropertyValue('--led-off').trim() || '#64748b';
  const ledBorder = computedRoot.getPropertyValue('--led-border').trim() || '#334155';

  const unitW = 278;
  const unitH = 278;
  const gridW = 252;
  const gridH = 252;
  const padding = 20;

  let displays = [];
  let boundsW = unitW;
  let boundsH = unitH;
  let centerX = unitW / 2;
  let centerY = unitH / 2;

  if (count === 1) {
    displays = [{ idx: 0, x: 0, y: 0 }];
  } else if (jointMode === 'diag') {
    boundsW = 553;
    boundsH = 553;
    centerX = boundsW / 2;
    centerY = boundsH / 2;
    if (angle === 225) {
      displays = [
        { idx: 0, x: 275, y: 275 },
        { idx: 1, x: 0, y: 0 }
      ];
    } else {
      displays = [
        { idx: 0, x: 0, y: 0 },
        { idx: 1, x: 275, y: 275 }
      ];
    }
  } else if (jointMode === 'corner') {
    boundsW = unitW;
    boundsH = 553;
    centerX = boundsW / 2;
    centerY = boundsH / 2;
    if (angle === 225) {
      displays = [
        { idx: 0, x: 0, y: 275 },
        { idx: 1, x: 0, y: 0 }
      ];
    } else {
      displays = [
        { idx: 0, x: 0, y: 0 },
        { idx: 1, x: 0, y: 275 }
      ];
    }
  } else if (jointMode === 'edge') {
    const edgeOuterW = 312;
    const edgeOuterH = 598;
    boundsW = edgeOuterW;
    boundsH = edgeOuterH;
    centerX = boundsW / 2;
    centerY = boundsH / 2;
    displays = [
      { idx: 0, x: 17, y: 17 },
      { idx: 1, x: 17, y: 17 + 278 + 10 }
    ];
  }

  const rad = (angle * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const rotW = Math.ceil(boundsW * cos + boundsH * sin);
  const rotH = Math.ceil(boundsW * sin + boundsH * cos);

  const canvas = document.createElement('canvas');
  canvas.width = rotW + padding * 2;
  canvas.height = rotH + padding * 2;
  const ctx = canvas.getContext('2d');

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(rad);
  ctx.translate(-centerX, -centerY);

  if (jointMode === 'edge' && count === 2) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    roundRect(ctx, 0, 0, boundsW, boundsH, 14);
    ctx.fillStyle = '#090d13';
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, 0, 0, boundsW, boundsH, 14);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1f2937';
    ctx.stroke();
    ctx.restore();
  }

  displays.forEach(({ idx, x, y }) => {
    ctx.save();
    if (jointMode !== 'edge') {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
    }
    roundRect(ctx, x, y, unitW, unitH, 12);
    ctx.fillStyle = '#090d13';
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, x, y, unitW, unitH, 12);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1f2937';
    ctx.stroke();
    ctx.restore();

    const gx = x + (unitW - gridW) / 2;
    const gy = y + (unitH - gridH) / 2;
    ctx.save();
    roundRect(ctx, gx, gy, gridW, gridH, 8);
    ctx.fillStyle = '#05080c';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#161e2b';
    ctx.stroke();
    ctx.restore();

    const matrixData = curFrame[idx];
    const startX = gx + 9 + 12;
    const startY = gy + 9 + 12;
    const pitch = 30;
    const ledRadius = 12;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cx = startX + c * pitch;
        const cy = startY + r * pitch;
        const isActive = matrixData && matrixData[r] && matrixData[r][c];

        ctx.save();
        if (isActive) {
          ctx.shadowColor = ledGlow;
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.arc(cx, cy, ledRadius, 0, Math.PI * 2);

          const grad = ctx.createRadialGradient(
            cx - ledRadius * 0.35,
            cy - ledRadius * 0.35,
            0,
            cx,
            cy,
            ledRadius
          );
          grad.addColorStop(0, ledCore);
          grad.addColorStop(0.6, ledOn);
          grad.addColorStop(1, ledOn);
          ctx.fillStyle = grad;
          ctx.fill();

          ctx.lineWidth = 2;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(cx, cy, ledRadius, 0, Math.PI * 2);
          ctx.fillStyle = ledOff;
          ctx.fill();

          ctx.lineWidth = 2;
          ctx.strokeStyle = ledBorder;
          ctx.stroke();

          const inGrad = ctx.createRadialGradient(
            cx - ledRadius * 0.2,
            cy - ledRadius * 0.2,
            ledRadius * 0.5,
            cx,
            cy,
            ledRadius
          );
          inGrad.addColorStop(0, 'rgba(0,0,0,0)');
          inGrad.addColorStop(1, 'rgba(0,0,0,0.5)');
          ctx.fillStyle = inGrad;
          ctx.fill();
        }
        ctx.restore();
      }
    }
  });

  ctx.restore();

  try {
    const filename = `dotmatrix_kare_${currentFrameIndex + 1}_${angle}deg.png`;
    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (!blob) {
          showStatus('PNG oluşturulamadı!', true);
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showStatus(`Saydam PNG kaydedildi (${filename})`);
      }, 'image/png');
    } else {
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showStatus(`Saydam PNG kaydedildi (${filename})`);
    }
  } catch (err) {
    showStatus('PNG kaydetme hatası: ' + err.message, true);
  }
}

// Preset Examples
const PRESETS = {
  firework: {
    varName: 'animFirework',
    targetMatrix: 'MATRIX_B',
    delay: 80,
    displayCount: 2,
    rotationAngle: 225,
    jointMode: 'diag',
    frames: [
      // Frame 0: Fırlatma başlangıcı (B en alt köşe)
      {
        a: [0, 0, 0, 0, 0, 0, 0, 0],
        b: [0b10000000, 0, 0, 0, 0, 0, 0, 0]
      },
      // Frame 1: Roket yükselişi
      {
        a: [0, 0, 0, 0, 0, 0, 0, 0],
        b: [0b10000000, 0b01000000, 0, 0, 0, 0, 0, 0]
      },
      // Frame 2: B matrisinde yükseliş
      {
        a: [0, 0, 0, 0, 0, 0, 0, 0],
        b: [0, 0b01000000, 0b00100000, 0b00010000, 0, 0, 0, 0]
      },
      // Frame 3: Hızlanma ve kıvılcım izi
      {
        a: [0, 0, 0, 0, 0, 0, 0, 0],
        b: [0, 0, 0, 0b00010000, 0b00001000, 0b00000100, 0, 0]
      },
      // Frame 4: B matrisi zirve ucu
      {
        a: [0, 0, 0, 0, 0, 0, 0, 0],
        b: [0, 0, 0, 0, 0, 0b00000110, 0b00000110, 0b00000001]
      },
      // Frame 5: B den A ya geçiş noktası
      {
        a: [0b10000000, 0b01000000, 0, 0, 0, 0, 0, 0],
        b: [0, 0, 0, 0, 0, 0, 0b00000001, 0b00000011]
      },
      // Frame 6: A matrisinde patlama irtifası
      {
        a: [0, 0, 0b00100000, 0b00010000, 0b00001000, 0, 0, 0],
        b: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      // Frame 7: Patlama başlangıcı - Merkez çekirdek parlaması (2x2)
      {
        a: [0, 0, 0, 0b00011000, 0b00011000, 0, 0, 0],
        b: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      // Frame 8: Şok dalgası genişlemesi (4x4 dolu baklava)
      {
        a: [0, 0, 0b00111100, 0b00111100, 0b00111100, 0b00111100, 0, 0],
        b: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      // Frame 9: Genişleyen halka patlaması (6x6 içi boş çember)
      {
        a: [0, 0b01111110, 0b01000010, 0b01000010, 0b01000010, 0b01000010, 0b01111110, 0],
        b: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      // Frame 10: Maksimum saçılma - Dış çeper yıldız patlaması (8x8)
      {
        a: [0b11111111, 0b10000001, 0b10000001, 0b10000001, 0b10000001, 0b10000001, 0b10000001, 0b11111111],
        b: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      // Frame 11: Kıvılcımların çözülmesi ve aşağı süzülme başlangıcı
      {
        a: [0b10000001, 0b01000010, 0b00100100, 0b01011010, 0b00100100, 0b00011000, 0, 0],
        b: [0, 0, 0, 0, 0, 0, 0b00000010, 0b00000001]
      },
      // Frame 12: B matrisine yağan kıvılcım yağmuru
      {
        a: [0b10000000, 0b00100000, 0b01000000, 0, 0, 0, 0, 0],
        b: [0, 0, 0, 0, 0b00000101, 0b00001110, 0b00000110, 0b00001000]
      },
      // Frame 13: B matrisinde süzülen korlar
      {
        a: [0, 0, 0, 0, 0, 0, 0, 0],
        b: [0, 0, 0b00010000, 0b00111100, 0b00011000, 0b00010000, 0, 0]
      },
      // Frame 14: B matrisi alt kısmında sönen kıvılcımlar
      {
        a: [0, 0, 0, 0, 0, 0, 0, 0],
        b: [0b00100000, 0b01100000, 0b11100000, 0, 0, 0, 0, 0]
      },
      // Frame 15: En alt uçta son parıltı
      {
        a: [0, 0, 0, 0, 0, 0, 0, 0],
        b: [0b11000000, 0b10000000, 0, 0, 0, 0, 0, 0]
      },
      // Frame 16: Kısa karartma (gece gökyüzü boşluğu)
      {
        a: [0, 0, 0, 0, 0, 0, 0, 0],
        b: [0, 0, 0, 0, 0, 0, 0, 0]
      }
    ]
  },
  userAnim: {
    varName: 'animSteps',
    targetMatrix: 'MATRIX_B',
    delay: 80,
    displayCount: 2,
    frames: [
      {
        a: [0, 0, 0, 0, 0, 0, 0, 0],
        b: [0, 0, 0, 0, 0, 0, 0b00011000, 0b00011000]
      },
      {
        a: [0, 0, 0, 0, 0, 0, 0, 0],
        b: [0, 0, 0, 0, 0b00011000, 0b00011000, 0b00011000, 0b00011000]
      },
      {
        a: [0, 0, 0, 0, 0, 0, 0, 0],
        b: [0, 0, 0, 0b00011110, 0b00011000, 0b00011000, 0b00011000, 0b00011000]
      },
      {
        a: [0, 0, 0, 0, 0, 0, 0, 0],
        b: [0, 0, 0b00011100, 0b00011110, 0b00011000, 0b00011000, 0b00011000, 0b00011000]
      }
    ]
  },
  heartbeat: {
    varName: 'animHeart',
    targetMatrix: 'MATRIX_B',
    delay: 140,
    displayCount: 2,
    frames: [
      {
        a: [0, 0, 0, 0, 0, 0, 0b00100100, 0b01111110],
        b: [0b01111110, 0b00111100, 0b00011000, 0, 0, 0, 0, 0]
      },
      {
        a: [0, 0, 0, 0b01100110, 0b11111111, 0b11111111, 0b11111111, 0b01111110],
        b: [0b01111110, 0b00111100, 0b00011000, 0, 0, 0, 0, 0]
      },
      {
        a: [0, 0b01100110, 0b11111111, 0b11111111, 0b11111111, 0b11111111, 0b01111110, 0b00111100],
        b: [0b00111100, 0b00011000, 0, 0, 0, 0, 0, 0]
      }
    ]
  },
  wifi: {
    varName: 'WIFI_FRAME_2',
    targetMatrix: 'MATRIX_B',
    delay: 80,
    displayCount: 1,
    frames: [
      {
        a: [0b00001000, 0b01101000, 0b01110000, 0b00100000, 0b11000000, 0, 0, 0],
        b: [0, 0, 0, 0, 0, 0, 0, 0]
      }
    ]
  },
  smile: {
    varName: 'SMILE_ICON',
    targetMatrix: 'MATRIX_B',
    delay: 80,
    displayCount: 1,
    frames: [
      {
        a: [0b00111100, 0b01000010, 0b10100101, 0b10000001, 0b10100101, 0b10011001, 0b01000010, 0b00111100],
        b: [0, 0, 0, 0, 0, 0, 0, 0]
      }
    ]
  }
};

function loadPreset(preset) {
  pauseAnimation();
  varNameInput.value = preset.varName;
  targetMatrixInput.value = preset.targetMatrix;
  frameDelayInput.value = preset.delay;

  if (preset.rotationAngle && rotationAngle) {
    rotationAngle.value = String(preset.rotationAngle);
  }
  if (preset.jointMode && jointModeSelect) {
    jointModeSelect.value = preset.jointMode;
  }

  displayCount = preset.displayCount || 2;
  displayCountSelect.value = String(displayCount);
  updateDisplayVisibility();
  applyMatrixContainerClasses();

  frames = preset.frames.map(fObj => {
    const matA = createEmptyMatrix();
    const matB = createEmptyMatrix();
    for (let r = 0; r < 8; r++) {
      const valA = fObj.a ? fObj.a[r] : 0;
      const valB = fObj.b ? fObj.b[r] : 0;
      for (let c = 0; c < 8; c++) {
        matA[r][c] = Boolean((valA >> (7 - c)) & 1);
        matB[r][c] = Boolean((valB >> (7 - c)) & 1);
      }
    }
    return [matA, matB];
  });

  currentFrameIndex = 0;
  renderMatrix();
}

document.querySelectorAll('.btn-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    const key = chip.dataset.example;
    const preset = PRESETS[key];
    if (preset) {
      loadPreset(preset);
      showStatus(`"${preset.varName}" yüklendi!`);
    }
  });
});

// Boot
initGrids();
loadPreset(PRESETS.firework);
