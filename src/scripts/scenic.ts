/**
 * "Scenic" motion mode: WebGL aurora background, ice particles, cursor glow.
 * Loaded on demand only when the visitor turns it on.
 */
const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision mediump float;
uniform vec2 r;uniform float t;uniform float light;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.02;a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/r;vec2 p=uv;p.x*=r.x/r.y;
  float tt=t*.04;
  float band=0.;
  for(int i=0;i<3;i++){
    float fi=float(i);
    float y=.62+.12*fi+.08*sin(p.x*1.3+tt*3.+fi*2.)+ .1*(fbm(vec2(p.x*1.2+tt*2.+fi,tt+fi))-.5);
    float d=abs(uv.y-y);
    band+=smoothstep(.16,0.,d)*(.55-fi*.12)*(.6+.4*fbm(vec2(p.x*3.-tt*4.,uv.y*6.+fi)));
  }
  vec3 cyan=vec3(0.,.88,1.);vec3 blue=vec3(.04,.42,.9);vec3 deep=vec3(.04,.23,.62);
  vec3 col=mix(deep,blue,uv.y)*band*.9+cyan*pow(band,2.)*.8;
  float a=clamp(band,0.,1.)*(light>.5?.35:.75);
  gl_FragColor=vec4(col*a,a);
}`;

interface Particle { x: number; y: number; vx: number; vy: number; r: number; life: number; max: number; tw: number; }

export function createScenic() {
  const layer = document.querySelector<HTMLElement>('[data-fx-layer]')!;
  const root = document.documentElement;
  let running = false;
  let raf = 0;
  let snowMode = false;

  // ---------- aurora ----------
  const glCanvas = document.createElement('canvas');
  glCanvas.className = 'fx-aurora';
  const gl = glCanvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true });
  let uR: WebGLUniformLocation | null = null;
  let uT: WebGLUniformLocation | null = null;
  let uL: WebGLUniformLocation | null = null;
  if (gl) {
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uR = gl.getUniformLocation(prog, 'r');
    uT = gl.getUniformLocation(prog, 't');
    uL = gl.getUniformLocation(prog, 'light');
  }

  // ---------- particles ----------
  const pCanvas = document.createElement('canvas');
  pCanvas.className = 'fx-particles';
  const ctx = pCanvas.getContext('2d')!;
  let particles: Particle[] = [];
  let W = 0;
  let H = 0;
  const dpr = Math.min(devicePixelRatio || 1, 2);

  const spawn = (x?: number, y?: number, burst = false): Particle => {
    const a = Math.random() * Math.PI * 2;
    const sp = burst ? 2 + Math.random() * 6 : 0;
    return {
      x: x ?? Math.random() * W,
      y: y ?? (snowMode ? -10 : Math.random() * H),
      vx: burst ? Math.cos(a) * sp : (Math.random() - 0.5) * 0.25,
      vy: burst ? Math.sin(a) * sp : snowMode ? 0.6 + Math.random() * 1.4 : -0.1 - Math.random() * 0.25,
      r: burst ? 1.5 + Math.random() * 2.5 : snowMode ? 1 + Math.random() * 2.6 : 0.6 + Math.random() * 1.6,
      life: 0,
      max: burst ? 60 + Math.random() * 40 : 600 + Math.random() * 600,
      tw: Math.random() * Math.PI * 2,
    };
  };

  const resize = () => {
    W = innerWidth;
    H = innerHeight;
    pCanvas.width = W * dpr;
    pCanvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    glCanvas.width = Math.round(W / 2);
    glCanvas.height = Math.round(H / 2);
    gl?.viewport(0, 0, glCanvas.width, glCanvas.height);
  };

  const target = () => (snowMode ? Math.min(260, W / 5) : Math.min(90, W / 14));

  // ---------- cursor ----------
  const cursor = document.createElement('div');
  cursor.className = 'fx-cursor';
  let mx = -100, my = -100, cx = -100, cy = -100;
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    mx = e.clientX;
    my = e.clientY;
    const hot = (e.target as HTMLElement).closest('a, button, input, textarea, select, [role="button"]');
    cursor.classList.toggle('hot', !!hot);
  };

  const t0 = performance.now();
  const frame = (now: number) => {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const t = (now - t0) / 1000;
    if (gl) {
      gl.uniform2f(uR, glCanvas.width, glCanvas.height);
      gl.uniform1f(uT, t);
      gl.uniform1f(uL, root.dataset.theme === 'light' ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    ctx.clearRect(0, 0, W, H);
    const light = root.dataset.theme === 'light';
    while (particles.length < target()) particles.push(spawn());
    particles = particles.filter((p) => p.life < p.max && p.y < H + 20 && p.y > -30);
    for (const p of particles) {
      p.life++;
      p.x += p.vx + (snowMode ? Math.sin((p.life + p.tw * 50) / 40) * 0.3 : 0);
      p.y += p.vy;
      if (p.max < 120) { p.vx *= 0.96; p.vy = p.vy * 0.96 + 0.05; }
      const fade = Math.min(1, p.life / 40, (p.max - p.life) / 40);
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + p.tw);
      ctx.globalAlpha = Math.max(0, fade * tw * (light ? 0.7 : 0.9));
      ctx.fillStyle = light ? '#0b6be6' : p.max < 120 ? '#00e1ff' : '#dff4ff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    cx += (mx - cx) * 0.18;
    cy += (my - cy) * 0.18;
    cursor.style.transform = `translate(${cx}px, ${cy}px)`;
  };

  return {
    start() {
      if (running) return;
      running = true;
      resize();
      if (gl) layer.append(glCanvas);
      layer.append(pCanvas);
      if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.body.append(cursor);
      addEventListener('resize', resize);
      addEventListener('pointermove', onMove, { passive: true });
      requestAnimationFrame(() => layer.classList.add('fx-on'));
      raf = requestAnimationFrame(frame);
    },
    stop() {
      if (!running && !snowMode) return;
      running = false;
      snowMode = false;
      cancelAnimationFrame(raf);
      layer.classList.remove('fx-on');
      removeEventListener('resize', resize);
      removeEventListener('pointermove', onMove);
      glCanvas.remove();
      pCanvas.remove();
      cursor.remove();
      particles = [];
    },
    burst() {
      const bear = document.querySelector('.hero-bear')?.getBoundingClientRect();
      const x = bear ? bear.left + bear.width / 2 : W / 2;
      const y = bear ? bear.top + bear.height / 2 : H / 2;
      for (let i = 0; i < 80; i++) particles.push(spawn(x, y, true));
    },
    snow(on: boolean) {
      snowMode = on;
      if (on) this.start();
      else if (root.dataset.motion !== 'scenic') this.stop();
      particles = [];
    },
  };
}
