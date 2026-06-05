const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreElement = document.getElementById('score');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayText = document.getElementById('overlayText');
const restartButton = document.getElementById('restartButton');
const soundButton = document.getElementById('soundButton');

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const GROUND_HEIGHT = 78;
const PIPE_WIDTH = 74;
const PIPE_GAP = 168;

let bird;
let pipes;
let score;
let frame;
let gameState = 'ready';
let soundEnabled = true;
let animationId = null;

const audio = {
  context: null,
  play(type) {
    if (!soundEnabled) return;

    if (!this.context) {
      this.context = new (window.AudioContext || window.webkitAudioContext)();
    }

    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.connect(gain);
    gain.connect(this.context.destination);

    if (type === 'jump') {
      oscillator.frequency.setValueAtTime(540, now);
      oscillator.frequency.exponentialRampToValueAtTime(760, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      oscillator.type = 'sine';
      oscillator.start(now);
      oscillator.stop(now + 0.13);
    }

    if (type === 'score') {
      oscillator.frequency.setValueAtTime(840, now);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      oscillator.type = 'triangle';
      oscillator.start(now);
      oscillator.stop(now + 0.17);
    }

    if (type === 'hit') {
      oscillator.frequency.setValueAtTime(170, now);
      oscillator.frequency.exponentialRampToValueAtTime(70, now + 0.2);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      oscillator.type = 'sawtooth';
      oscillator.start(now);
      oscillator.stop(now + 0.24);
    }
  }
};

function resetGame() {
  bird = {
    x: 96,
    y: HEIGHT / 2 - 30,
    radius: 18,
    velocity: 0,
    gravity: 0.43,
    jumpForce: -7.4,
    rotation: 0
  };

  pipes = [];
  score = 0;
  frame = 0;
  scoreElement.textContent = '0';
}

function startGame() {
  resetGame();
  gameState = 'playing';
  overlay.classList.add('hidden');

  if (animationId) cancelAnimationFrame(animationId);
  gameLoop();
}

function endGame() {
  if (gameState !== 'playing') return;
  gameState = 'gameover';
  audio.play('hit');
  overlayTitle.textContent = 'Игра окончена';
  overlayText.textContent = `Твой счёт: ${score}. Нажми пробел или кнопку, чтобы начать заново.`;
  restartButton.textContent = 'Играть снова';
  overlay.classList.remove('hidden');
}

function jump() {
  if (gameState === 'ready' || gameState === 'gameover') {
    startGame();
    return;
  }

  bird.velocity = bird.jumpForce;
  audio.play('jump');
}

function createPipe() {
  const minTop = 70;
  const maxTop = HEIGHT - GROUND_HEIGHT - PIPE_GAP - 80;
  const topHeight = minTop + Math.random() * (maxTop - minTop);

  pipes.push({
    x: WIDTH + 12,
    topHeight,
    passed: false
  });
}

function update() {
  frame += 1;

  bird.velocity += bird.gravity;
  bird.y += bird.velocity;
  bird.rotation = Math.max(-0.45, Math.min(0.9, bird.velocity / 10));

  if (frame % 108 === 0) {
    createPipe();
  }

  for (const pipe of pipes) {
    pipe.x -= 2.45;

    if (!pipe.passed && pipe.x + PIPE_WIDTH < bird.x) {
      pipe.passed = true;
      score += 1;
      scoreElement.textContent = score;
      audio.play('score');
    }
  }

  pipes = pipes.filter(pipe => pipe.x + PIPE_WIDTH > -30);

  if (bird.y + bird.radius >= HEIGHT - GROUND_HEIGHT || bird.y - bird.radius <= 0) {
    endGame();
  }

  for (const pipe of pipes) {
    const bottomPipeY = pipe.topHeight + PIPE_GAP;
    const birdLeft = bird.x - bird.radius;
    const birdRight = bird.x + bird.radius;
    const birdTop = bird.y - bird.radius;
    const birdBottom = bird.y + bird.radius;

    const overlapsX = birdRight > pipe.x && birdLeft < pipe.x + PIPE_WIDTH;
    const hitsTopPipe = birdTop < pipe.topHeight;
    const hitsBottomPipe = birdBottom > bottomPipeY;

    if (overlapsX && (hitsTopPipe || hitsBottomPipe)) {
      endGame();
    }
  }
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#7bdcff');
  sky.addColorStop(1, '#d7f7ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  drawCloud(70, 90, 1);
  drawCloud(260, 150, 0.8);
  drawCloud(360, 70, 0.65);

  ctx.fillStyle = '#7ed957';
  ctx.fillRect(0, HEIGHT - GROUND_HEIGHT, WIDTH, GROUND_HEIGHT);

  ctx.fillStyle = '#66bd49';
  for (let x = -40 + (frame % 40); x < WIDTH; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, HEIGHT - GROUND_HEIGHT);
    ctx.lineTo(x + 22, HEIGHT - GROUND_HEIGHT - 18);
    ctx.lineTo(x + 44, HEIGHT - GROUND_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#c28a3a';
  ctx.fillRect(0, HEIGHT - 34, WIDTH, 34);
}

function drawCloud(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.arc(24, -10, 30, 0, Math.PI * 2);
  ctx.arc(55, 0, 24, 0, Math.PI * 2);
  ctx.arc(28, 14, 25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPipes() {
  for (const pipe of pipes) {
    const bottomPipeY = pipe.topHeight + PIPE_GAP;
    drawPipe(pipe.x, 0, PIPE_WIDTH, pipe.topHeight, true);
    drawPipe(pipe.x, bottomPipeY, PIPE_WIDTH, HEIGHT - GROUND_HEIGHT - bottomPipeY, false);
  }
}

function drawPipe(x, y, width, height, isTop) {
  const pipeGradient = ctx.createLinearGradient(x, 0, x + width, 0);
  pipeGradient.addColorStop(0, '#4ab344');
  pipeGradient.addColorStop(0.5, '#7ee35f');
  pipeGradient.addColorStop(1, '#328c36');
  ctx.fillStyle = pipeGradient;
  ctx.fillRect(x, y, width, height);

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);

  const capHeight = 26;
  const capY = isTop ? y + height - capHeight : y;
  ctx.fillStyle = '#63cf51';
  ctx.fillRect(x - 7, capY, width + 14, capHeight);
  ctx.strokeRect(x - 7, capY, width + 14, capHeight);
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(bird.rotation);

  ctx.fillStyle = '#ffcc33';
  ctx.beginPath();
  ctx.arc(0, 0, bird.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffa726';
  ctx.beginPath();
  ctx.ellipse(-8, 5, 10, 7, -0.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ff7043';
  ctx.beginPath();
  ctx.moveTo(16, -2);
  ctx.lineTo(32, 4);
  ctx.lineTo(16, 10);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(7, -7, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#263238';
  ctx.beginPath();
  ctx.arc(9, -7, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function draw() {
  drawBackground();
  drawPipes();
  drawBird();

  if (gameState === 'ready') {
    ctx.fillStyle = 'rgba(38, 50, 56, 0.75)';
    ctx.font = '700 22px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Пробел / клик — старт', WIDTH / 2, HEIGHT / 2 + 70);
  }
}

function gameLoop() {
  if (gameState === 'playing') {
    update();
  }

  draw();
  animationId = requestAnimationFrame(gameLoop);
}

restartButton.addEventListener('click', startGame);
soundButton.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundButton.textContent = soundEnabled ? 'Звук: включён' : 'Звук: выключен';
});

canvas.addEventListener('mousedown', event => {
  if (event.button === 0) jump();
});

document.addEventListener('keydown', event => {
  if (event.code === 'Space') {
    event.preventDefault();
    jump();
  }
});

resetGame();
draw();
