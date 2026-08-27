(() => {
  const TOTAL = 66;
  const homeScreen = document.querySelector('#home-screen');
  const cardScreen = document.querySelector('#card-screen');
  const completeScreen = document.querySelector('#complete-screen');
  const progress = document.querySelector('#progress');
  const card = document.querySelector('#card');
  const equation = document.querySelector('#equation');
  const confetti = document.querySelector('#confetti');

  let cards = [];
  let current = 0;
  let audioContext;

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
    progress.textContent = `${current + 1} / ${TOTAL}`;
    card.setAttribute('aria-label', 'タップして次の問題へ');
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
    showOnly(cardScreen);
    drawQuestion();
  };

  document.querySelectorAll('[data-operation]').forEach((button) => {
    button.addEventListener('click', () => start(button.dataset.operation));
  });

  card.addEventListener('click', () => {
    current += 1;
    if (current === TOTAL) {
      showOnly(completeScreen);
      makeConfetti();
      playChime();
      return;
    }
    drawQuestion();
  });

  document.querySelector('#back-home').addEventListener('click', () => {
    confetti.replaceChildren();
    showOnly(homeScreen);
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js'));
  }
})();
