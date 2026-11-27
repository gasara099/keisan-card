(() => {
  const homeScreen = document.querySelector('#home-screen');
  const cardScreen = document.querySelector('#card-screen');
  const completeScreen = document.querySelector('#complete-screen');
  const historyScreen = document.querySelector('#history-screen');
  const progressBar = document.querySelector('#progress-bar');
  const progressFill = document.querySelector('#progress-fill');
  const progressLabel = document.querySelector('#progress-label');
  const card = document.querySelector('#card');
  const equation = document.querySelector('#equation');
  const answerButtons = document.querySelector('#answer-buttons');
  const confetti = document.querySelector('#confetti');
  const completionStars = document.querySelector('#completion-stars');
  const elapsedTime = document.querySelector('#elapsed-time');
  const historyList = document.querySelector('#history-list');

  const HISTORY_KEY = 'keisan-card-history';
  const MAX_HISTORY_ENTRIES = 100;
  const basicAnswers = [1, 2, 3, 4, 5, 6, 7, 8, 9, null, 0, 10];
  const modes = {
    addition: {
      label: 'たしざん', isAddition: true,
      firstRange: [0, 10], secondRange: [0, 10], answers: basicAnswers,
    },
    subtraction: {
      label: 'ひきざん', isAddition: false,
      firstRange: [0, 10], secondRange: [0, 10], answers: basicAnswers,
    },
    'addition-carry': {
      label: 'くりあがりの たしざん', isAddition: true,
      firstRange: [2, 9], secondRange: [2, 9], answers: [11, 12, 13, 14, 15, 16, 17, 18],
    },
    'subtraction-borrow': {
      label: 'くりさがりの ひきざん', isAddition: false,
      firstRange: [11, 18], secondRange: [2, 9], answers: [2, 3, 4, 5, 6, 7, 8, 9],
    },
  };

  let cards = [];
  let current = 0;
  let audioContext;
  let isAdvancing = false;
  let operation;
  let startedAt;
  let hadIncorrectAnswer = false;
  let firstTryCorrectCount = 0;

  const shuffle = (items) => {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [items[index], items[other]] = [items[other], items[index]];
    }
    return items;
  };

  const makeCards = (operation) => {
    const mode = modes[operation];
    const result = [];
    for (let first = mode.firstRange[0]; first <= mode.firstRange[1]; first += 1) {
      for (let second = mode.secondRange[0]; second <= mode.secondRange[1]; second += 1) {
        if (first === 0 && second === 0) continue;
        const answer = mode.isAddition ? first + second : first - second;
        if (!mode.answers.includes(answer)) continue;
        result.push({ first, second, operation });
      }
    }
    return shuffle(result);
  };

  const showOnly = (screen) => {
    [homeScreen, cardScreen, completeScreen, historyScreen].forEach((element) => element.classList.toggle('is-hidden', element !== screen));
  };

  const formatDuration = (milliseconds) => {
    const seconds = Math.floor(milliseconds / 1000);
    return `${Math.floor(seconds / 60)}分${seconds % 60}秒`;
  };

  const formatCompletedAt = (timestamp) => {
    const date = new Date(timestamp);
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  };

  const loadHistory = () => {
    try {
      const history = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
      return Array.isArray(history) ? history : [];
    } catch (_) {
      return [];
    }
  };

  const saveHistory = (entry) => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify([entry, ...loadHistory()].slice(0, MAX_HISTORY_ENTRIES)));
    } catch (_) { /* History is optional when storage is unavailable. */ }
  };

  const drawHistory = () => {
    const history = loadHistory();
    historyList.replaceChildren();
    if (history.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'history-empty';
      empty.textContent = 'まだきろくはありません';
      historyList.append(empty);
      return;
    }
    history.forEach((entry) => {
      const item = document.createElement('li');
      item.className = 'history-entry';
      const kind = document.createElement('strong');
      const mode = modes[entry.operation];
      kind.className = mode.isAddition ? 'history-addition' : 'history-subtraction';
      kind.textContent = mode.label;
      const details = document.createElement('span');
      details.textContent = `${formatCompletedAt(entry.completedAt)}　${formatDuration(entry.duration)}`;
      item.append(kind, details);
      historyList.append(item);
    });
  };

  const drawQuestion = () => {
    const problem = cards[current];
    const mode = modes[problem.operation];
    const sign = mode.isAddition ? '+' : '−';
    equation.textContent = `${problem.first} ${sign} ${problem.second}`;
    progressLabel.textContent = `${current + 1} / ${cards.length}`;
    progressBar.setAttribute('aria-valuemax', cards.length);
    progressBar.setAttribute('aria-valuenow', current);
    progressFill.style.transform = `scaleX(${current / cards.length})`;
    hadIncorrectAnswer = false;
    answerButtons.replaceChildren();
    const answers = mode.answers;
    answerButtons.classList.toggle('answer-buttons-four-columns', answers.length === 8);
    answers.forEach((answer) => {
      if (answer === null) {
        const spacer = document.createElement('span');
        spacer.className = 'answer-spacer';
        spacer.setAttribute('aria-hidden', 'true');
        answerButtons.append(spacer);
        return;
      }
      const button = document.createElement('button');
      button.className = 'answer-button';
      button.type = 'button';
      button.textContent = answer;
      button.setAttribute('aria-label', `${answer}`);
      button.addEventListener('click', () => selectAnswer(answer, button));
      answerButtons.append(button);
    });
  };

  const showStarBurst = (button) => {
    const burst = document.createElement('div');
    burst.className = 'star-burst';
    burst.setAttribute('aria-hidden', 'true');
    const colors = ['#ffe45c', '#ffbd3d', '#fff7bd', '#ff8d45'];
    for (let index = 0; index < 14; index += 1) {
      const star = document.createElement('span');
      star.style.setProperty('--angle', `${index * (360 / 14) + Math.random() * 14}deg`);
      star.style.setProperty('--distance', `${52 + Math.random() * 42}px`);
      star.style.setProperty('--size', `${12 + Math.random() * 16}px`);
      star.style.setProperty('--delay', `${Math.random() * 45}ms`);
      star.style.background = colors[index % colors.length];
      burst.append(star);
    }
    button.append(burst);
  };

  const selectAnswer = (answer, button) => {
    if (isAdvancing) return;

    const problem = cards[current];
    const correctAnswer = modes[problem.operation].isAddition
      ? problem.first + problem.second
      : problem.first - problem.second;

    if (answer !== correctAnswer) {
      hadIncorrectAnswer = true;
      button.disabled = true;
      button.classList.add('is-incorrect');
      return;
    }

    isAdvancing = true;
    if (!hadIncorrectAnswer) firstTryCorrectCount += 1;
    progressBar.setAttribute('aria-valuenow', current + 1);
    progressFill.style.transform = `scaleX(${(current + 1) / cards.length})`;
    button.disabled = true;
    button.classList.add('is-correct');
    showStarBurst(button);
    window.setTimeout(() => {
      current += 1;
      isAdvancing = false;
      if (current === cards.length) {
        finish();
        return;
      }
      drawQuestion();
    }, 300);
  };

  const makeCompletionStars = (count) => {
    completionStars.replaceChildren();
    const colors = ['#f5be10', '#ef7b24', '#ed4d7a'];
    for (let index = 0; index < count; index += 1) {
      const angle = (index * 137.5 + Math.random() * 18) * (Math.PI / 180);
      const radius = 125 + Math.floor(index / 12) * 44 + Math.random() * 34;
      const star = document.createElement('span');
      star.className = 'completion-star';
      star.style.setProperty('--x', `${Math.cos(angle) * radius}px`);
      star.style.setProperty('--y', `${Math.sin(angle) * radius}px`);
      star.style.setProperty('--size', `${24 + Math.random() * 20}px`);
      star.style.setProperty('--delay', `${Math.random() * 220}ms`);
      star.style.background = colors[index % colors.length];
      completionStars.append(star);
    }
  };

  const finish = () => {
    const completedAt = Date.now();
    const duration = completedAt - startedAt;
    elapsedTime.textContent = `かかったじかん ${formatDuration(duration)}`;
    saveHistory({ operation, completedAt, duration });
    showOnly(completeScreen);
    makeConfetti();
    makeCompletionStars(firstTryCorrectCount);
    playChime();
  };

  const playChime = () => {
    try {
      audioContext ??= new AudioContext();
      const now = audioContext.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, now + index * 0.075);
        gain.gain.exponentialRampToValueAtTime(0.16, now + index * 0.075 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.075 + 0.25);
        oscillator.connect(gain).connect(audioContext.destination);
        oscillator.start(now + index * 0.075);
        oscillator.stop(now + index * 0.075 + 0.26);
      });
    } catch (_) { /* Sound is optional. */ }
  };

  const makeConfetti = () => {
    confetti.replaceChildren();
    const colors = ['#2185d0', '#ec8a24', '#e94f70', '#3fae78', '#8d6bc4'];
    for (let index = 0; index < 180; index += 1) {
      const piece = document.createElement('span');
      piece.className = index % 9 === 0 ? 'piece star' : 'piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.top = `${-12 - Math.random() * 55}%`;
      piece.style.backgroundColor = colors[index % colors.length];
      piece.style.setProperty('--drift', `${-120 + Math.random() * 240}px`);
      piece.style.setProperty('--width', `${8 + Math.random() * 13}px`);
      piece.style.setProperty('--height', `${12 + Math.random() * 19}px`);
      piece.style.setProperty('--roundness', index % 4 === 0 ? '50%' : '2px');
      piece.style.setProperty('--turn', `${360 + Math.random() * 900}deg`);
      piece.style.setProperty('--duration', `${1.45 + Math.random() * 1.35}s`);
      piece.style.animationDelay = `${Math.random() * .75}s`;
      confetti.append(piece);
    }
  };

  const start = (selectedOperation) => {
    operation = selectedOperation;
    cards = makeCards(operation);
    current = 0;
    isAdvancing = false;
    firstTryCorrectCount = 0;
    startedAt = Date.now();
    showOnly(cardScreen);
    drawQuestion();
  };

  document.querySelectorAll('[data-operation]').forEach((button) => {
    button.addEventListener('click', () => start(button.dataset.operation));
  });

  document.querySelector('#show-history').addEventListener('click', () => {
    drawHistory();
    showOnly(historyScreen);
  });

  document.querySelector('#back-home').addEventListener('click', () => {
    confetti.replaceChildren();
    completionStars.replaceChildren();
    showOnly(homeScreen);
  });

  document.querySelector('#back-from-history').addEventListener('click', () => showOnly(homeScreen));

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js'));
  }
})();
