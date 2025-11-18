/* script.js
 - music player + visualizer (Web Audio API)
 - neon bg lines are CSS/HTML only
*/

// ======== neon lines small random offsets (already in HTML); nothing to init there ========

/* ======= Audio player & visualizer ======= */
let audioCtx, analyser, sourceNode;
let audioEl = new Audio();
audioEl.crossOrigin = "anonymous";
audioEl.preload = "auto";

const playBtn = document.getElementById("playBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const nowTitle = document.getElementById("now-title");
const playlistEl = document.getElementById("playlist");
const canvas = document.getElementById("vis");
const ctx = canvas.getContext("2d");

let tracks = Array.from(document.querySelectorAll(".track")).map(t => ({
  src: t.dataset.src,
  title: t.dataset.title
}));
let current = 0;
let isPlaying = false;

// set canvas size
function resizeCanvas(){
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function setupAudio(){
  if(audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256;
  sourceNode = audioCtx.createMediaElementSource(audioEl);
  sourceNode.connect(analyser);
  analyser.connect(audioCtx.destination);
  startVisualizer();
}

function loadTrack(index){
  if(!tracks[index]) return;
  current = index;
  audioEl.src = tracks[index].src;
  nowTitle.textContent = tracks[index].title;
  // update active track UI
  document.querySelectorAll(".track").forEach((el,i)=>{
    el.classList.toggle("active", i===index);
  });
}

function playPause(){
  if(!audioCtx) setupAudio();
  if(audioCtx.state === 'suspended') audioCtx.resume();
  if(isPlaying){
    audioEl.pause();
    playBtn.textContent = "Play";
  } else {
    audioEl.play().catch(()=>{ /* mobile gesture needed */ });
    playBtn.textContent = "Pause";
  }
  isPlaying = !isPlaying;
}

function prevTrack(){
  let i = (current - 1 + tracks.length) % tracks.length;
  loadTrack(i);
  if(isPlaying) audioEl.play();
}

function nextTrack(){
  let i = (current + 1) % tracks.length;
  loadTrack(i);
  if(isPlaying) audioEl.play();
}

// playlist click
document.querySelectorAll(".track").forEach((el, idx)=>{
  el.addEventListener("click", ()=> {
    loadTrack(idx);
    playBtn.textContent = "Pause";
    isPlaying = true;
    if(!audioCtx) setupAudio();
    audioEl.play();
  });
});

// attach controls
playBtn.addEventListener("click", playPause);
prevBtn.addEventListener("click", prevTrack);
nextBtn.addEventListener("click", nextTrack);

// auto next
audioEl.addEventListener("ended", nextTrack);

// start with first track loaded
loadTrack(0);

// ===== Visualizer =====
function startVisualizer(){
  const bufferLength = analyser.frequencyBinCount;
  const dataArray = new Uint8Array(bufferLength);

  function draw(){
    requestAnimationFrame(draw);
    analyser.getByteFrequencyData(dataArray);
    ctx.clearRect(0,0,canvas.width,canvas.height);

    // neon gradient
    const grad = ctx.createLinearGradient(0,0,canvas.width,0);
    grad.addColorStop(0, 'rgba(0,255,224,0.9)');
    grad.addColorStop(0.5, 'rgba(0,150,255,0.8)');
    grad.addColorStop(1, 'rgba(100,0,255,0.7)');
    const barWidth = Math.max(2, Math.floor(canvas.width / (bufferLength/2)));
    let x = 0;
    for(let i = 0; i < bufferLength/2; i++){
      const v = dataArray[i] / 255;
      const barHeight = v * canvas.height * 1.1;
      ctx.fillStyle = grad;
      // rounded bars
      const radius = 6;
      ctx.beginPath();
      ctx.moveTo(x, canvas.height);
      ctx.lineTo(x, canvas.height - barHeight + radius);
      ctx.quadraticCurveTo(x, canvas.height - barHeight, x + radius, canvas.height - barHeight);
      ctx.lineTo(x + barWidth - radius, canvas.height - barHeight);
      ctx.quadraticCurveTo(x + barWidth, canvas.height - barHeight, x + barWidth, canvas.height - barHeight + radius);
      ctx.lineTo(x + barWidth, canvas.height);
      ctx.closePath();
      ctx.fill();
      x += barWidth + 2;
      if(x > canvas.width) break;
    }
  }
  draw();
}

// small UX: resume audio context on first user gesture (some mobile browsers require)
['click','touchstart'].forEach(evt=>{
  window.addEventListener(evt, function resume(){
    if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    window.removeEventListener(evt, resume);
  }, {once:true});
});