/* External ───────────────────────────────────────── */

const X = {json_X};
const steps = {json_steps};
const bbox = {json_bbox};

/* Constant ───────────────────────────────────────── */

const total = steps.length;
const palette = ['#e41a1c','#377eb8','#4daf4a','#984ea3','#ff7f00'];

/* Arias ──────────────────────────────────────────── */

const canvas = document.getElementById('canvas-{uid}');
const context = canvas.getContext('2d');
const dpr = window.devicePixelRatio || 1;
const margin = { top: 44, right: 20, bottom: 50, left: 20 };
const interval = 500;

let width, height, field_x, field_y;

const button = {
    reset: document.getElementById('button-reset-{uid}'),
    back: document.getElementById('button-back-{uid}'),
    next: document.getElementById('button-next-{uid}'),
    play: document.getElementById('button-play-{uid}'),
};

const slider = {
    interval: document.getElementById('slider-interval-{uid}'),
};

const display = {
    step: document.getElementById('display-step-{uid}'),
    timer: document.getElementById('display-interval-{uid}'),
};

/* Initialisation ─────────────────────────────────── */

function resize() {
    [width, height] = [canvas.clientWidth, canvas.clientHeight];
    [field_x, field_y] = [width - (margin.left + margin.right), height - (margin.top + margin.bottom)];
    [canvas.width, canvas.height] = [width * dpr, height * dpr];
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/* Shape ──────────────────────────────────────────── */

function circle(x, y) {
    const r = 4
    context.beginPath(); context.arc(x, y, r, 0, 2 * Math.PI); context.fill();
}

function line(x1, y1, x2, y2) {
    context.beginPath(); context.moveTo(x1, y1); context.lineTo(x2, y2); context.stroke();
}

function cross(x, y) {
    const r = 4
    context.strokeStyle = '#000000'; context.lineWidth = 2;
    line(x - r, y - r, x + r, y + r); 
    line(x + r, y - r, x - r, y + r);
}

function grid() {
    const division = 5
    context.strokeStyle = '#e0e0e0'; context.lineWidth = 1;
    for (let i = 0; i <= division; i++) {
        const x = margin.left + field_x * (i / division);
        line(x, margin.top, x, height - margin.bottom);
    }
    for (let i = 0; i <= division; i++) {
        const y = margin.top + field_y * (i / division);
        line(margin.left, y, width - margin.right, y);
    }
}

/* Function ───────────────────────────────────────── */

const lerp = (from, to, time) => from + (to - from) * time;
const qerp = (time) => time < 0.5 ? Math.pow(time, 2) : -1 + (4 - 2 * time) * time;

function pixel(dx, dy) {
    const px = margin.left + field_x * ((dx - bbox.x_min) / (bbox.x_max - bbox.x_min));
    const py = margin.top + field_y * (1 - (dy - bbox.y_min) / (bbox.y_max - bbox.y_min));
    return [px, py];
}

/* Main ───────────────────────────────────────────── */

let now = 0;
let frame = null;
let playing = false;

function build(step, centroids, animation = null) {
    context.clearRect(0, 0, width, height);
    context.fillStyle = '#fafafa';
    context.fillRect(0, 0, width, height);
    grid();
    if (step.phase !== 'initialised') X.forEach(([x, y], i) => {
        const to = step.labels[i];
        if (to < 0) return;
        const [px, py] = pixel(x, y);
        const connect = (label, ratio = 0x40) => {
            const colour = palette[label % palette.length];
            const alpha = ratio.toString(16).padStart(2, '0')
            const [cpx, cpy] = pixel(centroids[label][0], centroids[label][1]);
            context.strokeStyle = `${colour}${alpha}`; context.lineWidth = 0.9;
            line(cpx, cpy, px, py);
        };
        const from = animation?.labels[i];
        if (animation && from !== to) {
            if (from >= 0) connect(from, Math.round((1 - animation.time) * 0x44));
            connect(to, Math.round(animation.time * 0x44));
        } else {
            connect(to);
        }
    });  // end lines
    const draw = (px, py, label, ratio = 1) => {
        const colour = label < 0 ? '#cccccc' : palette[label % palette.length];
        const alpha = Math.round(0xbb * ratio).toString(16).padStart(2, '0');
        context.fillStyle = `${colour}${alpha}`;
        circle(px, py);
    };
    X.forEach(([x, y], i) => {
        const [px, py] = pixel(x, y);
        const from = animation?.labels[i], to = step.labels[i];
        if (animation && from !== to) {
            if (from >= 0) { draw(px, py, from, 1 - animation.time); }
            draw(px, py, to, animation.time);
        }
        else {
            draw(px, py, to);
        }
    });
    centroids.forEach(([cx, cy]) => {
        const [px, py] = pixel(cx, cy);
        cross(px, py);
    });
    Object.assign(context, { fillStyle: '#222222', font: 'bold 16px system-ui', textAlign: 'center' });
    context.fillText('k-means Demonstration (k = 5)', width / 2, 26);
}

function update() {
    display.step.innerHTML = `${now < 9 ? '<span style="color:transparent">0</span>' : ''}${now + 1} / ${total}`;
    button.back.disabled = now === 0
    button.next.disabled = now === total - 1;
    button.play.disabled = now === total - 1 && !playing;
}

function render() {
    build(steps[now], steps[now].centroids); update();
}

function cancel() {
    if (frame) { cancelAnimationFrame(frame); frame = null; }
}

function next(index, done) {
    cancel(); const from = steps[now];
    now = index; update(); const to = steps[now]; const time = performance.now();
    const moved = from.centroids.some(([fx, fy], j) => { const [tx, ty] = to.centroids[j]; return fx !== tx || fy !== ty; });
    const changed = from.labels.some((l, i) => l !== to.labels[i]);
    if (!moved && !changed) { render(); done?.(); return; }
    const make = moved
        ? (time) => {
            const interpolated = to.centroids.map(([cx, cy], j) => {
                const [fx, fy] = from.centroids[j];
                return [lerp(fx, cx, time), lerp(fy, cy, time)];
            });
            build(to, interpolated);
        }
        : (time) => {
            build(to, to.centroids, { labels: from.labels, time });
        }
    function state(now) {
        const raw = Math.min((now - time) / interval, 1); make(qerp(raw));
        if (raw < 1) { frame = requestAnimationFrame(state); return; }
        frame = null; done?.();
    }
    frame = requestAnimationFrame(state);
}

function play() {
    playing = true; button.play.textContent = '\u23f8 Pause'; animate();
}

function pause() {
    playing = false; button.play.textContent = '\u25b6 Play'; cancel(); update();
}

function animate() {
    if (!playing || now > total) {
        playing = false; button.play.textContent = '\u25b6 Play'; return;
    }
    next(now + 1, () => {
        if (!playing) return;
        if (now >= total - 1) { pause(); return; }
        setTimeout(animate, parseFloat(slider.interval.value) * 1000);
    });
}

/* Action ─────────────────────────────────────────── */

button.reset.onclick = () => { pause(); now = 0; render(); };
button.back.onclick = () => { pause(); if (now > 0) next(now - 1); };
button.next.onclick = () => { pause(); if (now < total - 1) next(now + 1); };
button.play.onclick = () => { !playing ? play() : pause(); }
slider.interval.oninput = () => { display.timer.textContent = parseFloat(slider.interval.value).toFixed(1) + 's'; };

/* Execution ──────────────────────────────────────── */

canvas.style.width = Math.round(window.screen.width * 0.5) + 'px';
resize(); render();
