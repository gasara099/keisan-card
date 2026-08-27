(() => {
  const homeScreen = document.querySelector('#home-screen');
  const cardScreen = document.querySelector('#card-screen');
  const completeScreen = document.querySelector('#complete-screen');
  const progress = document.querySelector('#progress');
  const card = document.querySelector('#card');
  const equation = document.querySelector('#equation');
  const answerButtons = document.querySelector('#answer-buttons');
  const confetti = document.querySelector('#confetti');

  let cards = [];
  let current = 0;
  let audioContext;
  let isAdvancing = false;

  const shuffle = (items) => {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [items[index], items[other]] = [items[other], items[index]];
    }
    return items;
  };

  const makeCards = (operation) => {
    const result = [];
    for (let first = 0; first <= 10; first += 1) {
      const maxSecond = operation === 'addition' ? 10 - first : first;
      for (let second = 0; second <= maxSecond; second += 1) {
        if (first === 0 && second === 0) continue;
        result.push({ first, second, operation });
      }
    }
    return shuffle(result);
  };

  const showOnly = (screen) => {
    [homeScreen, cardScreen, completeScreen].forEach((element) => element.classList.toggle('is-hidden', element !== screen));
  };

  const drawQuestion = () => {
    const problem = cards[current];
    const sign = problem.operation === 'addition' ? '+' : '−';
    equation.textContent = `${problem.first} ${sign} ${problem.second}`;
    progress.textContent = `${current + 1} / ${cards.length}`;
    answerButtons.replaceChildren();
    const answers = [1, 2, 3, 4, 5, 6, 7, 8, 9, null, 0, 10];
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
    const correctAnswer = problem.operation === 'addition'
      ? problem.first + problem.second
      : problem.first - problem.second;

    if (answer !== correctAnswer) {
      button.disabled = true;
      button.classList.add('is-incorrect');
      return;
    }

    isAdvancing = true;
    button.disabled = true;
    button.classList.add('is-correct');
    showStarBurst(button);
    window.setTimeout(() => {
      current += 1;
      isAdvancing = false;
      if (current === cards.length) {
        showOnly(completeScreen);
        makeConfetti();
        playChime();
        return;
      }
      drawQuestion();
    }, 300);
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

  const start = (operation) => {
    cards = makeCards(operation);
    current = 0;
    isAdvancing = false;
    showOnly(cardScreen);
    drawQuestion();
  };

  document.querySelectorAll('[data-operation]').forEach((button) => {
    button.addEventListener('click', () => start(button.dataset.operation));
  });

  document.querySelector('#back-home').addEventListener('click', () => {
    confetti.replaceChildren();
    showOnly(homeScreen);
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js'));
  }
})();
