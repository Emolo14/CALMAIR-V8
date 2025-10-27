/*  Originalt layout:
    - Øverste 70%: to kolonner
      Venstre: farvet dB-gauge + viser + "dB"
      Højre : grøn smiley m. sort kant
    - Nederste 30%: grøn bar delt i to (Start | NNN ppm)
*/

let mic, aktiv = false, vol = 0;
let co2 = 600, co2Trend = 1, co2Speed = 0.5;
let alarmTimer = 0, alarmSpillet = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  angleMode(DEGREES);
  textFont('Arial');
  textAlign(CENTER, CENTER);
  mic = new p5.AudioIn();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  background('#F6D466'); // gul baggrund (varm)

  // Kræv landscape for designet
  if (height > width) {
    fill(30);
    textSize(min(width, height) * 0.05);
    text('Vend til landscape', width/2, height/2);
    return;
  }

  // Layoutmål
  const topH = height * 0.7;
  const bottomH = height - topH;

  // Midterlinjer (kun for at matche reference med tynd sort streg)
  stroke(0, 60);
  strokeWeight(3);
  line(width/2, 0, width/2, topH);
  line(0, topH, width, topH);
  noStroke();

  // DATA
  if (aktiv) vol = mic.getLevel();
  let dB = map(vol, 0, 0.2, 30, 100);
  dB = constrain(dB, 30, 100);

  co2 += random(-co2Speed, co2Speed) * co2Trend;
  if (frameCount % 200 === 0) { co2Trend = random([-1, 1]); co2Speed = random(0.3, 1.2); }
  co2 = constrain(co2, 300, 2000);

  // ----- VENSTRE: dB-gauge -----
  push();
  const leftCX = width * 0.25;
  const leftCY = topH * 0.53;
  const R = min(width/2, topH) * 0.8;

  drawGauge(leftCX, leftCY, R, dB);
  // "dB" label
  fill(255);
  textStyle(BOLD);
  textSize(R * 0.18);
  text('dB', leftCX, leftCY + R * 0.22);
  pop();

  // ----- HØJRE: Smiley -----
  push();
  const rightCX = width * 0.75;
  const rightCY = topH * 0.50;
  const dia = min(width/2, topH) * 0.85;
  drawSmiley(rightCX, rightCY, dia);
  pop();

  // ----- NEDERST: Grøn bar delt i to -----
  push();
  const barY = topH;
  noStroke();
  fill('#22A95B'); // grøn
  rect(0, barY, width/2, bottomH);      // venstre halvdel
  rect(width/2, barY, width/2, bottomH); // højre halvdel

  // Venstre tekst: Start/Stop
  fill(255);
  textStyle(BOLD);
  textSize(bottomH * 0.58);
  text(aktiv ? 'Stop' : 'Start', width * 0.25, barY + bottomH/2);

  // Højre tekst: ppm
  const ppm = int(co2);
  textSize(bottomH * 0.58);
  text(ppm + ' ppm', width * 0.75, barY + bottomH/2);
  pop();

  // Alarmblink hvis >85 dB
  if (dB > 85 && aktiv && !alarmSpillet) {
    alarmLyd();
    alarmSpillet = true;
    alarmTimer = millis();
  } else if (dB <= 85) {
    alarmSpillet = false;
  }
  if (millis() - alarmTimer < 1500) {
    fill(0,0,0,160);
    textSize(height * 0.055);
    text('Lyden er for høj!', width/2, topH * 0.12);
  }
}

// ---------- TEGNEFUNKTIONER ----------

function drawGauge(cx, cy, R, dB) {
  push();
  translate(cx, cy);

  // Baggrunds-”skiver” i 6 farver (grøn→rød), 180° til 0°
  const segs = [
    '#2EBF6B', '#6CD06A', '#B7DB5E',
    '#F4D046', '#F79A3A', '#F04A3A'
  ];
  const startA = -180;
  const endA = 0;
  const arcW = R * 0.18; // tykkelse
  strokeWeight(arcW);
  noFill();
  let a0 = startA;
  for (let i = 0; i < segs.length; i++) {
    const a1 = lerp(startA, endA, (i+1)/segs.length);
    stroke(segs[i]);
    arc(0, 0, R*2 - arcW, R*2 - arcW, a0, a1, OPEN);
    a0 = a1;
  }

  // Viser (sort)
  const theta = map(dB, 30, 100, -180, 0, true);
  stroke(0);
  strokeWeight(arcW * 0.35);
  line(0, 0, (R - arcW*0.9) * cos(theta), (R - arcW*0.9) * sin(theta));
  noStroke(); fill(0); circle(0, 0, arcW * 0.8);
  pop();
}

function drawSmiley(cx, cy, dia) {
  push();
  translate(cx, cy);

  stroke(0);
  strokeWeight(dia * 0.06);
  fill('#22A95B');
  circle(0, 0, dia);

  // øjne
  noStroke(); fill(0);
  const eye = dia * 0.10;
  const off = dia * 0.22;
  circle(-off, -off*0.6, eye);
  circle( off, -off*0.6, eye);

  // mund (sort streg)
  noFill(); stroke(0); strokeWeight(dia * 0.06);
  arc(0, dia * 0.02, dia * 0.42, dia * 0.30, 20, 160);
  pop();
}

// ---------- INTERAKTION ----------

function mousePressed() {
  // Klik/tryk i nederste venstre felt = Start/Stop
  const topH = height * 0.7;
  if (mouseY >= topH && mouseX < width/2) {
    getAudioContext().resume();
    if (!aktiv) { mic.start(); aktiv = true; }
    else { mic.stop(); aktiv = false; }
  }
}

function touchStarted() {
  getAudioContext().resume();
}

// ---------- ALARM ----------

function alarmLyd() {
  let osc = new p5.Oscillator();
  osc.setType('sine');
  osc.freq(880);
  osc.amp(0.18);
  osc.start();
  setTimeout(() => osc.stop(), 180);
}
