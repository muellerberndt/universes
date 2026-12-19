// Orthographic view of the received triangles and settled loads. Only the camera moves.
(() => {
  const views = new WeakMap();
  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const cross = (a, b) => [
    a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]
  ];
  const unit = v => v.map(t => t / Math.hypot(...v));
  const turn = 2 * Math.PI;

  window.drawGlobe = function (canvas, mesh, color = '#6fe7e3') {
    views.get(canvas)?.();
    const {xyz, faces, loads, source, home = 0, marker = true} = mesh;
    const ctx = canvas.getContext('2d');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const controls = new AbortController();
    const on = (event, fn) => canvas.addEventListener(event, fn, {signal: controls.signal});
    const tint = typeof color === 'string' ? color : '#6fe7e3';
    const points = xyz.map(() => [0, 0, 0]);
    const edges = new Map();
    const degree = new Uint8Array(xyz.length);
    const visible = new Uint8Array(faces.length);

    // Outward winding permits exact occlusion even on the coarse icosahedron.
    const triangles = faces.map(([a, b, c], index) => {
      if (dot(xyz[a], cross(xyz[b], xyz[c])) < 0) [b,c] = [c,b];
      for (const [i,j] of [[a,b],[b,c],[c,a]]) {
        const key = Math.min(i,j) * xyz.length + Math.max(i,j);
        if (edges.has(key)) edges.get(key).push(index);
        else { edges.set(key, [i,j,index]); degree[i]++; degree[j]++; }
      }
      return [a,b,c];
    });

    let basis, drag, frame, size, radius, active = true;
    function rotate(yaw, pitch) {
      const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch);
      const [u,v,w] = basis;
      const x = unit(u.map((q,i) => a*q + b*w[i]));
      const y = unit(v.map((q,i) => c*q + d*(a*w[i] - b*u[i])));
      basis = [x, y, cross(x,y)];
    }
    function reset() {
      const z = unit(xyz[source]);
      const x = unit(cross(Math.abs(z[1]) > .95 ? [1,0,0] : [0,1,0], z));
      basis = [x, cross(z,x), z];
      rotate(.36, -.31);
    }
    function glow(x,y,r,stops) {
      const g = ctx.createRadialGradient(x,y,0,x,y,r);
      stops.forEach(([t,hue]) => g.addColorStop(t,hue));
      ctx.fillStyle = g;
      ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    function circle(x,y,r,fill) {
      ctx.beginPath(); ctx.arc(x,y,r,0,turn);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      else ctx.stroke();
    }

    function render() {
      frame = 0;
      if (!active || !size) return;
      ctx.setTransform(canvas.width / size,0,0,canvas.height / size,canvas.width/2,canvas.height/2);
      ctx.clearRect(-size/2,-size/2,size,size);
      const r = radius;
      const scale = Math.max(.72, Math.min(1.5, size/480));
      xyz.forEach((v,i) => {
        points[i][0] = r*dot(v,basis[0]);
        points[i][1] = r*dot(v,basis[1]);
        points[i][2] = dot(v,basis[2]);
      });

      const body = new Path2D(), rim = new Path2D();
      const shades = Array.from({length: 12}, () => new Path2D());
      const wires = Array.from({length: 9}, () => new Path2D());
      let observer;
      function face(path,a,b,c) {
        path.moveTo(a[0],a[1]); path.lineTo(b[0],b[1]); path.lineTo(c[0],c[1]); path.closePath();
      }
      triangles.forEach(([i,j,k],n) => {
        const a = points[i], b = points[j], c = points[k];
        visible[n] = (b[0]-a[0])*(c[1]-a[1]) > (b[1]-a[1])*(c[0]-a[0]);
        if (!visible[n]) return;
        face(body,a,b,c);
        const light = (.36*(a[2]+b[2]+c[2]) - (.44*(a[0]+b[0]+c[0]) + .8*(a[1]+b[1]+c[1]))/r)/3;
        const bin = Math.max(0, Math.min(3, Math.floor(2.3*light+1.5)));
        face(shades[4*loads[n]+bin],a,b,c);
        if (n === home) { observer = new Path2D(); face(observer,a,b,c); }
      });
      for (const [i,j,a,b] of edges.values()) {
        const [x,y,z] = points[i], [u,v,w] = points[j];
        const light = .43 + .35*(z+w)/2 - (.18*(x+u)+.34*(y+v))/(2*r);
        const path = visible[a] !== visible[b] ? rim : visible[a] ?
          wires[Math.max(1,Math.min(8,Math.round(7*light)))] : wires[0];
        path.moveTo(x,y); path.lineTo(u,v);
      }

      ctx.save();
      ctx.shadowColor = '#2f9ead91'; ctx.shadowBlur = .084*canvas.width;
      ctx.fillStyle = '#081e35'; ctx.fill(body);
      ctx.restore();
      ctx.save(); ctx.clip(body);
      glow(-.47*r,-.67*r,1.74*r,[[0,'#218f95'],[.36,'#105269'],[.72,'#0b2e4b'],[1,'#07172c']]);
      glow(0,0,r,[[0,'#24669400'],[.79,'#24669400'],[.93,'#24729b36'],[1,'#8bfffb8f']]);
      shades.forEach((path,i) => {
        const load = Math.floor(i/4);
        ctx.fillStyle = ['#031229',tint,'#83fff0'][load];
        ctx.globalAlpha = [.44,.018,.26][load] + (i%4)*.033;
        ctx.fill(path);
      });
      ctx.lineJoin = ctx.lineCap = 'round';
      wires.forEach((path,i) => {
        ctx.strokeStyle = i ? tint : '#8fdfef';
        ctx.globalAlpha = i ? .17 + .052*i : .065;
        ctx.lineWidth = scale*(i ? .8 : .58);
        ctx.stroke(path);
      });
      ctx.globalAlpha = 1;
      points.forEach(([x,y,z],i) => {
        if (z <= .04) return;
        const hub = degree[i] === 5;
        circle(x,y,scale*(hub ? 1.74 : .52+.63*z),hub ? '#dbfffc' : '#baf5f5bb');
      });
      if (observer) {
        ctx.fillStyle = '#ffba584d'; ctx.fill(observer);
        ctx.strokeStyle = '#ffd48ba8'; ctx.lineWidth = scale; ctx.stroke(observer);
      }
      ctx.restore();
      ctx.strokeStyle = '#a4f8f2a8'; ctx.lineWidth = scale; ctx.stroke(rim);

      const [x,y,z] = points[source];
      if (marker && z > 0) {
        ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
        ctx.globalAlpha = Math.min(1,8*z);
        glow(0,0,36,[[0,'#ffdb8a'],[.21,'#ffa73899'],[1,'#ff963000']]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#ffcb7359'; circle(0,0,20);
        ctx.strokeStyle = '#ffcf81e6'; circle(0,0,11);
        circle(0,0,5.6,'#ffb344'); circle(0,0,3.3,'#fff7d7');
        ctx.restore();
      }
    }
    function redraw() {
      if (!frame) frame = requestAnimationFrame(render);
    }
    function resize() {
      size = canvas.clientWidth;
      radius = .446*size;
      const px = Math.round(size*Math.min(3,window.devicePixelRatio || 1));
      if (canvas.width !== px || canvas.height !== px) canvas.width = canvas.height = px;
      redraw();
    }
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
    canvas.tabIndex = 0;
    on('pointerdown', e => {
      if (drag || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing'; drag = e;
    });
    on('pointermove', e => {
      if (drag?.pointerId !== e.pointerId || !radius) return;
      rotate((e.clientX-drag.clientX)/radius,(e.clientY-drag.clientY)/radius);
      drag = e; redraw();
    });
    on('lostpointercapture', () => { drag = null; canvas.style.cursor = 'grab'; });
    on('dblclick', () => { reset(); redraw(); });
    on('keydown', e => {
      const step = motion.matches ? .07 : .16;
      const turnBy = {ArrowLeft:[-step,0], ArrowRight:[step,0], ArrowUp:[0,-step], ArrowDown:[0,step]};
      if (e.key === 'Home') reset();
      else if (Object.hasOwn(turnBy,e.key)) rotate(...turnBy[e.key]);
      else return;
      e.preventDefault(); redraw();
    });
    const watcher = new ResizeObserver(resize);
    reset(); resize(); watcher.observe(canvas);
    function dispose() {
      active = false; cancelAnimationFrame(frame); watcher.disconnect(); controls.abort();
      if (views.get(canvas) === dispose) views.delete(canvas);
    }
    views.set(canvas,dispose);
    return dispose;
  };
})();
