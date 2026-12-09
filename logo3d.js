// Sun-yellow 3D version of the كتب وله ball, kept light for phones:
// - the flat yellow logo shows at once; three.js loads only after the page is idle
// - one instanced mesh (a single draw call), fewer rows on small screens, pixel ratio capped
// - the loop stops when the canvas is off screen, the tab is hidden, or the reader leaves the home page
// - reduced-motion users keep the still image
window.Logo3D = (function () {
  var THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  var loading = null, inst = null;

  function loadThree() {
    if (window.THREE) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = THREE_URL; s.async = true; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
    return loading;
  }

  function idle(fn) { (window.requestIdleCallback || function (f) { return setTimeout(f, 250); })(fn, { timeout: 1500 }); }

  function mount(box) {
    stop();
    if (!box) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var tries = 0;
    var go = function () { idle(function () { loadThree().then(function () { if (box.isConnected && !build(box) && ++tries < 3) setTimeout(go, 1500); }).catch(function () { /* keep the turning still logo */ }); }); };
    go();
  }

  function build(box) {
    var T = window.THREE;
    var small = Math.min(innerWidth, innerHeight) < 700;
    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    box.appendChild(canvas);

    var renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !small, alpha: true, powerPreference: 'low-power' });
    } catch (e) { canvas.remove(); return false; }
    if (!renderer.getContext()) { canvas.remove(); return false; }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.setClearColor(0x000000, 0);

    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 0, 5.6);

    scene.add(new T.HemisphereLight(0xfff6dc, 0x9db8c6, 0.9));
    var key = new T.DirectionalLight(0xffffff, 1.1); key.position.set(-2.5, 4, 3); scene.add(key);
    var rim = new T.DirectionalLight(0xcfe5f2, 0.6); rim.position.set(3, -1, -3); scene.add(rim);

    var R = 1.25, ROWS = small ? 26 : 34;
    var logo = new T.Group(); logo.rotation.z = 0.18; scene.add(logo);

    // a sky-tinted, see-through core so the ball melts into the blue background
    logo.add(new T.Mesh(new T.SphereGeometry(R * 0.99, small ? 40 : 64, small ? 28 : 44),
      new T.MeshBasicMaterial({ color: 0xe8f2f8, transparent: true, opacity: 0.55 })));

    var tiles = [];
    for (var r = 0; r < ROWS; r++) {
      var lat0 = -Math.PI / 2 + (r / ROWS) * Math.PI, lat1 = -Math.PI / 2 + ((r + 1) / ROWS) * Math.PI;
      var lat = (lat0 + lat1) / 2, n = ROWS * 2, h = (lat1 - lat0) * R, w = (2 * Math.PI * Math.cos(lat) * R) / n;
      for (var j = 0; j < n; j++) { if ((j + r) % 2) continue; tiles.push({ lat: lat, phi: (j / n) * Math.PI * 2, w: w, h: h }); }
    }
    var B = 0.07, frame = new T.Shape(), hole = new T.Path();
    frame.moveTo(-.5, -.5); frame.lineTo(.5, -.5); frame.lineTo(.5, .5); frame.lineTo(-.5, .5); frame.lineTo(-.5, -.5);
    hole.moveTo(-.5 + B, -.5 + B); hole.lineTo(-.5 + B, .5 - B); hole.lineTo(.5 - B, .5 - B); hole.lineTo(.5 - B, -.5 + B); hole.lineTo(-.5 + B, -.5 + B);
    frame.holes.push(hole);
    var geo = new T.ExtrudeGeometry(frame, { depth: 1, bevelEnabled: false }); geo.translate(0, 0, -0.5);
    var mat = new T.MeshStandardMaterial({ color: 0xf2b40c, metalness: 0.35, roughness: 0.4, emissive: 0x6b4a00, emissiveIntensity: 0.25 });
    var mesh = new T.InstancedMesh(geo, mat, tiles.length);
    var m = new T.Matrix4(), s = new T.Matrix4(), nrm = new T.Vector3(), east = new T.Vector3(), north = new T.Vector3(), col = new T.Color();
    tiles.forEach(function (t, i) {
      var cl = Math.cos(t.lat);
      nrm.set(cl * Math.cos(t.phi), Math.sin(t.lat), cl * Math.sin(t.phi));
      east.set(-Math.sin(t.phi), 0, Math.cos(t.phi));
      north.crossVectors(nrm, east);
      m.makeBasis(east, north, nrm); m.setPosition(nrm.clone().multiplyScalar(R + 0.006));
      s.makeScale(t.w * 1.01, t.h * 1.01, 0.03); m.multiply(s);
      mesh.setMatrixAt(i, m);
      var k = 0.92 + Math.random() * 0.16; col.setRGB(k, k, k); mesh.setColorAt(i, col);
    });
    logo.add(mesh);

    function size() {
      var w = box.clientWidth || 1, h = box.clientHeight || 1;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    size();

    // drag to spin
    var dragging = false, lastX = 0, lastY = 0, spin = 0;
    canvas.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      spin = (e.clientX - lastX) * 0.01; logo.rotation.y += spin;
      logo.rotation.x = Math.max(-0.6, Math.min(0.6, logo.rotation.x + (e.clientY - lastY) * 0.006));
      lastX = e.clientX; lastY = e.clientY;
    });
    canvas.addEventListener('pointerup', function () { dragging = false; });

    var visible = true, running = false, raf = 0, last = 0, speed = (Math.PI * 2) / 18, first = true;
    function frameFn(now) {
      raf = requestAnimationFrame(frameFn);
      var dt = Math.min((now - (last || now)) / 1000, 0.05); last = now;
      if (!dragging) { logo.rotation.y += speed * dt + spin; spin *= 0.92; logo.rotation.x *= 0.96; }
      renderer.render(scene, camera);
      if (first) { first = false; box.classList.add('live'); }
    }
    function update() {
      var want = visible && !document.hidden;
      if (want && !running) { running = true; last = 0; raf = requestAnimationFrame(frameFn); }
      if (!want && running) { running = false; cancelAnimationFrame(raf); }
    }
    var io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; update(); });
    io.observe(box);
    document.addEventListener('visibilitychange', update);
    addEventListener('resize', size);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); box.classList.remove('live'); setTimeout(function () { if (box.isConnected) mount(box); }, 1200); });
    update();

    inst = {
      destroy: function () {
        running = false; cancelAnimationFrame(raf); io.disconnect();
        document.removeEventListener('visibilitychange', update); removeEventListener('resize', size);
        geo.dispose(); mat.dispose(); renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { /* already gone */ } canvas.remove();
      }
    };
    return true;
  }

  function stop() { if (inst) { inst.destroy(); inst = null; } }

  return { mount: mount, stop: stop };
})();
