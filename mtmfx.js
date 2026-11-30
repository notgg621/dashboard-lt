/* Efeitos da Made to Mars trazidos do site (js/script.js): Liquid Ether (fluido WebGL que segue o mouse),
   cursor com anel + brilho, barra de progresso de rolagem, entrada com blur e contagem dos números. */
(function loadThree(){
  if (window.THREE || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const m = document.createElement('div'); m.id = 'liquid-ether-mount'; m.setAttribute('aria-hidden', 'true'); document.body.prepend(m);
  const s = document.createElement('script'); s.src = 'https://unpkg.com/three@0.128.0/build/three.min.js'; s.defer = true; document.head.appendChild(s);
})();
/* ============================================================
   LIQUID ETHER — simulação de fluido WebGL (hero background)
============================================================ */
(function () {
  'use strict';

  /* ── Shaders ─────────────────────────────────────────────────────────── */
  const face_vert = `
    attribute vec3 position;
    uniform vec2 px;
    uniform vec2 boundarySpace;
    varying vec2 uv;
    precision highp float;
    void main(){
      vec3 pos = position;
      vec2 scale = 1.0 - boundarySpace * 2.0;
      pos.xy = pos.xy * scale;
      uv = vec2(0.5)+(pos.xy)*0.5;
      gl_Position = vec4(pos, 1.0);
    }`;

  const line_vert = `
    attribute vec3 position;
    uniform vec2 px;
    precision highp float;
    varying vec2 uv;
    void main(){
      vec3 pos = position;
      uv = 0.5 + pos.xy * 0.5;
      vec2 n = sign(pos.xy);
      pos.xy = abs(pos.xy) - px * 1.0;
      pos.xy *= n;
      gl_Position = vec4(pos, 1.0);
    }`;

  const mouse_vert = `
    precision highp float;
    attribute vec3 position;
    attribute vec2 uv;
    uniform vec2 center;
    uniform vec2 scale;
    uniform vec2 px;
    varying vec2 vUv;
    void main(){
      vec2 pos = position.xy * scale * 2.0 * px + center;
      vUv = uv;
      gl_Position = vec4(pos, 0.0, 1.0);
    }`;

  const advection_frag = `
    precision highp float;
    uniform sampler2D velocity;
    uniform float dt;
    uniform bool isBFECC;
    uniform vec2 fboSize;
    uniform vec2 px;
    varying vec2 uv;
    void main(){
      vec2 ratio = max(fboSize.x, fboSize.y) / fboSize;
      if(isBFECC == false){
        vec2 vel = texture2D(velocity, uv).xy;
        vec2 uv2 = uv - vel * dt * ratio;
        vec2 newVel = texture2D(velocity, uv2).xy;
        gl_FragColor = vec4(newVel, 0.0, 0.0);
      } else {
        vec2 spot_new = uv;
        vec2 vel_old = texture2D(velocity, uv).xy;
        vec2 spot_old = spot_new - vel_old * dt * ratio;
        vec2 vel_new1 = texture2D(velocity, spot_old).xy;
        vec2 spot_new2 = spot_old + vel_new1 * dt * ratio;
        vec2 error = spot_new2 - spot_new;
        vec2 spot_new3 = spot_new - error / 2.0;
        vec2 vel_2 = texture2D(velocity, spot_new3).xy;
        vec2 spot_old2 = spot_new3 - vel_2 * dt * ratio;
        vec2 newVel2 = texture2D(velocity, spot_old2).xy;
        gl_FragColor = vec4(newVel2, 0.0, 0.0);
      }
    }`;

  const color_frag = `
    precision highp float;
    uniform sampler2D velocity;
    uniform sampler2D palette;
    uniform vec4 bgColor;
    varying vec2 uv;
    void main(){
      vec2 vel = texture2D(velocity, uv).xy;
      float lenv = clamp(length(vel), 0.0, 1.0);
      vec3 c = texture2D(palette, vec2(lenv, 0.5)).rgb;
      vec3 outRGB = mix(bgColor.rgb, c, lenv);
      float outA = mix(bgColor.a, 1.0, lenv);
      gl_FragColor = vec4(outRGB, outA);
    }`;

  const divergence_frag = `
    precision highp float;
    uniform sampler2D velocity;
    uniform float dt;
    uniform vec2 px;
    varying vec2 uv;
    void main(){
      float x0 = texture2D(velocity, uv-vec2(px.x, 0.0)).x;
      float x1 = texture2D(velocity, uv+vec2(px.x, 0.0)).x;
      float y0 = texture2D(velocity, uv-vec2(0.0, px.y)).y;
      float y1 = texture2D(velocity, uv+vec2(0.0, px.y)).y;
      float divergence = (x1 - x0 + y1 - y0) / 2.0;
      gl_FragColor = vec4(divergence / dt);
    }`;

  const externalForce_frag = `
    precision highp float;
    uniform vec2 force;
    uniform vec2 center;
    uniform vec2 scale;
    uniform vec2 px;
    varying vec2 vUv;
    void main(){
      vec2 circle = (vUv - 0.5) * 2.0;
      float d = 1.0 - min(length(circle), 1.0);
      d *= d;
      gl_FragColor = vec4(force * d, 0.0, 1.0);
    }`;

  const poisson_frag = `
    precision highp float;
    uniform sampler2D pressure;
    uniform sampler2D divergence;
    uniform vec2 px;
    varying vec2 uv;
    void main(){
      float p0 = texture2D(pressure, uv + vec2(px.x * 2.0, 0.0)).r;
      float p1 = texture2D(pressure, uv - vec2(px.x * 2.0, 0.0)).r;
      float p2 = texture2D(pressure, uv + vec2(0.0, px.y * 2.0)).r;
      float p3 = texture2D(pressure, uv - vec2(0.0, px.y * 2.0)).r;
      float div = texture2D(divergence, uv).r;
      float newP = (p0 + p1 + p2 + p3) / 4.0 - div;
      gl_FragColor = vec4(newP);
    }`;

  const pressure_frag = `
    precision highp float;
    uniform sampler2D pressure;
    uniform sampler2D velocity;
    uniform vec2 px;
    uniform float dt;
    varying vec2 uv;
    void main(){
      float p0 = texture2D(pressure, uv + vec2(px.x, 0.0)).r;
      float p1 = texture2D(pressure, uv - vec2(px.x, 0.0)).r;
      float p2 = texture2D(pressure, uv + vec2(0.0, px.y)).r;
      float p3 = texture2D(pressure, uv - vec2(0.0, px.y)).r;
      vec2 v = texture2D(velocity, uv).xy;
      vec2 gradP = vec2(p0 - p1, p2 - p3) * 0.5;
      v = v - gradP * dt;
      gl_FragColor = vec4(v, 0.0, 1.0);
    }`;

  const viscous_frag = `
    precision highp float;
    uniform sampler2D velocity;
    uniform sampler2D velocity_new;
    uniform float v;
    uniform vec2 px;
    uniform float dt;
    varying vec2 uv;
    void main(){
      vec2 old = texture2D(velocity, uv).xy;
      vec2 n0 = texture2D(velocity_new, uv + vec2(px.x * 2.0, 0.0)).xy;
      vec2 n1 = texture2D(velocity_new, uv - vec2(px.x * 2.0, 0.0)).xy;
      vec2 n2 = texture2D(velocity_new, uv + vec2(0.0, px.y * 2.0)).xy;
      vec2 n3 = texture2D(velocity_new, uv - vec2(0.0, px.y * 2.0)).xy;
      vec2 newv = 4.0 * old + v * dt * (n0 + n1 + n2 + n3);
      newv /= 4.0 * (1.0 + v * dt);
      gl_FragColor = vec4(newv, 0.0, 0.0);
    }`;

  /* ── Helpers ─────────────────────────────────────────────────────────── */
  function makePaletteTexture(stops) {
    var arr = (stops && stops.length > 0)
      ? (stops.length === 1 ? [stops[0], stops[0]] : stops)
      : ['#ffffff', '#ffffff'];
    var w = arr.length;
    var data = new Uint8Array(w * 4);
    for (var i = 0; i < w; i++) {
      var c = new THREE.Color(arr[i]);
      data[i * 4 + 0] = Math.round(c.r * 255);
      data[i * 4 + 1] = Math.round(c.g * 255);
      data[i * 4 + 2] = Math.round(c.b * 255);
      data[i * 4 + 3] = 255;
    }
    var tex = new THREE.DataTexture(data, w, 1, THREE.RGBAFormat);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  /* ── Main factory ────────────────────────────────────────────────────── */
  function initLiquidEther(container) {
    var paletteTex = makePaletteTexture(['#FFFFFF', '#FFFFFF', '#FFFFFF']);
    var bgVec4 = new THREE.Vector4(0, 0, 0, 0);

    var Common = {
      width: 1, height: 1, aspect: 1, pixelRatio: 1,
      time: 0, delta: 0, container: null, renderer: null, clock: null,
      init: function (c) {
        this.container = c;
        this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        this.resize();
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.autoClear = false;
        this.renderer.setClearColor(new THREE.Color(0x000000), 0);
        this.renderer.setPixelRatio(this.pixelRatio);
        this.renderer.setSize(this.width, this.height);
        var s = this.renderer.domElement.style;
        s.position = 'absolute';
        s.top = s.left = '0';
        s.width = s.height = '100%';
        s.display = 'block';
        s.pointerEvents = 'none';
        this.clock = new THREE.Clock();
        this.clock.start();
      },
      resize: function () {
        if (!this.container) return;
        var r = this.container.getBoundingClientRect();
        this.width  = Math.max(1, Math.floor(r.width));
        this.height = Math.max(1, Math.floor(r.height));
        this.aspect = this.width / this.height;
        if (this.renderer) this.renderer.setSize(this.width, this.height, false);
      },
      update: function () {
        this.delta = this.clock.getDelta();
        this.time += this.delta;
      }
    };

    var Mouse = {
      mouseMoved: false,
      coords: new THREE.Vector2(),
      coords_old: new THREE.Vector2(),
      diff: new THREE.Vector2(),
      timer: null,
      container: null,
      isHoverInside: false,
      hasUserControl: false,
      isAutoActive: false,
      autoIntensity: 2.0,
      takeoverActive: false,
      takeoverStartTime: 0,
      takeoverDuration: 0.25,
      takeoverFrom: new THREE.Vector2(),
      takeoverTo: new THREE.Vector2(),
      onInteract: null,
      init: function (c) {
        this.container = c;
        var self = this;
        this._onMouseMove = function (e) {
          if (!self.isPointInside(e.clientX, e.clientY)) return;
          if (self.onInteract) self.onInteract();
          if (self.isAutoActive && !self.hasUserControl && !self.takeoverActive) {
            var rect = self.container.getBoundingClientRect();
            var nx = (e.clientX - rect.left) / rect.width;
            var ny = (e.clientY - rect.top) / rect.height;
            self.takeoverFrom.copy(self.coords);
            self.takeoverTo.set(nx * 2 - 1, -(ny * 2 - 1));
            self.takeoverStartTime = performance.now();
            self.takeoverActive = true;
            self.hasUserControl = true;
            self.isAutoActive = false;
            return;
          }
          self.setCoords(e.clientX, e.clientY);
          self.hasUserControl = true;
        };
        this._onTouchMove = function (e) {
          if (e.touches.length !== 1) return;
          var t = e.touches[0];
          if (!self.isPointInside(t.clientX, t.clientY)) return;
          if (self.onInteract) self.onInteract();
          self.setCoords(t.clientX, t.clientY);
          self.hasUserControl = true;
        };
        window.addEventListener('mousemove', this._onMouseMove);
        window.addEventListener('touchmove', this._onTouchMove, { passive: true });
      },
      dispose: function () {
        window.removeEventListener('mousemove', this._onMouseMove);
        window.removeEventListener('touchmove', this._onTouchMove);
      },
      isPointInside: function (cx, cy) {
        if (!this.container) return false;
        var r = this.container.getBoundingClientRect();
        return cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
      },
      setCoords: function (x, y) {
        if (!this.container) return;
        var self = this;
        if (this.timer) clearTimeout(this.timer);
        var r = this.container.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        var nx = (x - r.left) / r.width;
        var ny = (y - r.top) / r.height;
        this.coords.set(nx * 2 - 1, -(ny * 2 - 1));
        this.mouseMoved = true;
        this.timer = setTimeout(function () { self.mouseMoved = false; }, 100);
      },
      setNormalized: function (nx, ny) {
        this.coords.set(nx, ny);
        this.mouseMoved = true;
      },
      update: function () {
        if (this.takeoverActive) {
          var t = (performance.now() - this.takeoverStartTime) / (this.takeoverDuration * 1000);
          if (t >= 1) {
            this.takeoverActive = false;
            this.coords.copy(this.takeoverTo);
            this.coords_old.copy(this.coords);
            this.diff.set(0, 0);
          } else {
            var k = t * t * (3 - 2 * t);
            this.coords.copy(this.takeoverFrom).lerp(this.takeoverTo, k);
          }
        }
        this.diff.subVectors(this.coords, this.coords_old);
        this.coords_old.copy(this.coords);
        if (this.coords_old.x === 0 && this.coords_old.y === 0) this.diff.set(0, 0);
        if (this.isAutoActive && !this.takeoverActive) this.diff.multiplyScalar(this.autoIntensity);
      }
    };

    function AutoDriver(mouse, manager, opts) {
      this.mouse = mouse;
      this.manager = manager;
      this.enabled = opts.enabled;
      this.speed = opts.speed;
      this.resumeDelay = opts.resumeDelay || 3000;
      this.rampDurationMs = (opts.rampDuration || 0) * 1000;
      this.active = false;
      this.current = new THREE.Vector2(0, 0);
      this.target = new THREE.Vector2();
      this.lastTime = performance.now();
      this.activationTime = 0;
      this.margin = 0.2;
      this._tmpDir = new THREE.Vector2();
      this.pickNewTarget();
    }
    AutoDriver.prototype.pickNewTarget = function () {
      var r = Math.random;
      this.target.set((r() * 2 - 1) * (1 - this.margin), (r() * 2 - 1) * (1 - this.margin));
    };
    AutoDriver.prototype.forceStop = function () {
      this.active = false;
      this.mouse.isAutoActive = false;
    };
    AutoDriver.prototype.update = function () {
      if (!this.enabled) return;
      var now = performance.now();
      var idle = now - this.manager.lastUserInteraction;
      if (idle < this.resumeDelay) { if (this.active) this.forceStop(); return; }
      if (this.mouse.isHoverInside) { if (this.active) this.forceStop(); return; }
      if (!this.active) {
        this.active = true;
        this.current.copy(this.mouse.coords);
        this.lastTime = now;
        this.activationTime = now;
      }
      this.mouse.isAutoActive = true;
      var dtSec = Math.min((now - this.lastTime) / 1000, 0.2);
      this.lastTime = now;
      var dir = this._tmpDir.subVectors(this.target, this.current);
      var dist = dir.length();
      if (dist < 0.01) { this.pickNewTarget(); return; }
      dir.normalize();
      var ramp = 1;
      if (this.rampDurationMs > 0) {
        var tp = Math.min(1, (now - this.activationTime) / this.rampDurationMs);
        ramp = tp * tp * (3 - 2 * tp);
      }
      var move = Math.min(this.speed * dtSec * ramp, dist);
      this.current.addScaledVector(dir, move);
      this.mouse.setNormalized(this.current.x, this.current.y);
    };

    function ShaderPass(props) {
      this.props = props || {};
      this.uniforms = this.props.material && this.props.material.uniforms;
      this.scene = null; this.camera = null; this.material = null;
      this.geometry = null; this.plane = null;
    }
    ShaderPass.prototype.init = function () {
      this.scene = new THREE.Scene();
      this.camera = new THREE.Camera();
      if (this.uniforms) {
        this.material = new THREE.RawShaderMaterial(this.props.material);
        this.geometry = new THREE.PlaneGeometry(2.0, 2.0);
        this.plane = new THREE.Mesh(this.geometry, this.material);
        this.scene.add(this.plane);
      }
    };
    ShaderPass.prototype.update = function () {
      Common.renderer.setRenderTarget(this.props.output || null);
      Common.renderer.render(this.scene, this.camera);
      Common.renderer.setRenderTarget(null);
    };

    function Advection(simProps) {
      ShaderPass.call(this, {
        material: {
          vertexShader: face_vert, fragmentShader: advection_frag,
          uniforms: {
            boundarySpace: { value: simProps.cellScale },
            px: { value: simProps.cellScale },
            fboSize: { value: simProps.fboSize },
            velocity: { value: simProps.src.texture },
            dt: { value: simProps.dt },
            isBFECC: { value: true }
          }
        },
        output: simProps.dst
      });
      this.uniforms = this.props.material.uniforms;
      this.init();
      var bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
        -1,-1,0, -1,1,0, -1,1,0, 1,1,0, 1,1,0, 1,-1,0, 1,-1,0, -1,-1,0
      ]), 3));
      this.line = new THREE.LineSegments(bg, new THREE.RawShaderMaterial({
        vertexShader: line_vert, fragmentShader: advection_frag, uniforms: this.uniforms
      }));
      this.scene.add(this.line);
    }
    Advection.prototype = Object.create(ShaderPass.prototype);
    Advection.prototype.update = function (p) {
      this.uniforms.dt.value = p.dt;
      this.line.visible = p.isBounce;
      this.uniforms.isBFECC.value = p.BFECC;
      ShaderPass.prototype.update.call(this);
    };

    function ExternalForce(simProps) {
      ShaderPass.call(this, { output: simProps.dst });
      ShaderPass.prototype.init.call(this);
      var mouseG = new THREE.PlaneGeometry(1, 1);
      var mouseM = new THREE.RawShaderMaterial({
        vertexShader: mouse_vert, fragmentShader: externalForce_frag,
        blending: THREE.AdditiveBlending, depthWrite: false,
        uniforms: {
          px:     { value: simProps.cellScale },
          force:  { value: new THREE.Vector2(0, 0) },
          center: { value: new THREE.Vector2(0, 0) },
          scale:  { value: new THREE.Vector2(simProps.cursor_size, simProps.cursor_size) }
        }
      });
      this.mouse = new THREE.Mesh(mouseG, mouseM);
      this.scene.add(this.mouse);
    }
    ExternalForce.prototype = Object.create(ShaderPass.prototype);
    ExternalForce.prototype.update = function (p) {
      var fx = (Mouse.diff.x / 2) * p.mouse_force;
      var fy = (Mouse.diff.y / 2) * p.mouse_force;
      var csx = p.cursor_size * p.cellScale.x;
      var csy = p.cursor_size * p.cellScale.y;
      var cx = Math.min(Math.max(Mouse.coords.x, -1 + csx + p.cellScale.x * 2), 1 - csx - p.cellScale.x * 2);
      var cy = Math.min(Math.max(Mouse.coords.y, -1 + csy + p.cellScale.y * 2), 1 - csy - p.cellScale.y * 2);
      var u = this.mouse.material.uniforms;
      u.force.value.set(fx, fy);
      u.center.value.set(cx, cy);
      u.scale.value.set(p.cursor_size, p.cursor_size);
      ShaderPass.prototype.update.call(this);
    };

    function Viscous(simProps) {
      ShaderPass.call(this, {
        material: {
          vertexShader: face_vert, fragmentShader: viscous_frag,
          uniforms: {
            boundarySpace:  { value: simProps.boundarySpace },
            velocity:       { value: simProps.src.texture },
            velocity_new:   { value: simProps.dst_.texture },
            v:  { value: simProps.viscous },
            px: { value: simProps.cellScale },
            dt: { value: simProps.dt }
          }
        },
        output: simProps.dst, output0: simProps.dst_, output1: simProps.dst
      });
      this.init();
    }
    Viscous.prototype = Object.create(ShaderPass.prototype);
    Viscous.prototype.update = function (p) {
      var fbo_in, fbo_out;
      this.uniforms.v.value = p.viscous;
      for (var i = 0; i < p.iterations; i++) {
        if (i % 2 === 0) { fbo_in = this.props.output0; fbo_out = this.props.output1; }
        else              { fbo_in = this.props.output1; fbo_out = this.props.output0; }
        this.uniforms.velocity_new.value = fbo_in.texture;
        this.props.output = fbo_out;
        this.uniforms.dt.value = p.dt;
        ShaderPass.prototype.update.call(this);
      }
      return fbo_out;
    };

    function Divergence(simProps) {
      ShaderPass.call(this, {
        material: {
          vertexShader: face_vert, fragmentShader: divergence_frag,
          uniforms: {
            boundarySpace: { value: simProps.boundarySpace },
            velocity: { value: simProps.src.texture },
            px: { value: simProps.cellScale },
            dt: { value: simProps.dt }
          }
        },
        output: simProps.dst
      });
      this.init();
    }
    Divergence.prototype = Object.create(ShaderPass.prototype);
    Divergence.prototype.update = function (p) {
      this.uniforms.velocity.value = p.vel.texture;
      ShaderPass.prototype.update.call(this);
    };

    function Poisson(simProps) {
      ShaderPass.call(this, {
        material: {
          vertexShader: face_vert, fragmentShader: poisson_frag,
          uniforms: {
            boundarySpace: { value: simProps.boundarySpace },
            pressure:      { value: simProps.dst_.texture },
            divergence:    { value: simProps.src.texture },
            px: { value: simProps.cellScale }
          }
        },
        output: simProps.dst, output0: simProps.dst_, output1: simProps.dst
      });
      this.init();
    }
    Poisson.prototype = Object.create(ShaderPass.prototype);
    Poisson.prototype.update = function (p) {
      var p_in, p_out;
      for (var i = 0; i < p.iterations; i++) {
        if (i % 2 === 0) { p_in = this.props.output0; p_out = this.props.output1; }
        else              { p_in = this.props.output1; p_out = this.props.output0; }
        this.uniforms.pressure.value = p_in.texture;
        this.props.output = p_out;
        ShaderPass.prototype.update.call(this);
      }
      return p_out;
    };

    function Pressure(simProps) {
      ShaderPass.call(this, {
        material: {
          vertexShader: face_vert, fragmentShader: pressure_frag,
          uniforms: {
            boundarySpace: { value: simProps.boundarySpace },
            pressure:  { value: simProps.src_p.texture },
            velocity:  { value: simProps.src_v.texture },
            px: { value: simProps.cellScale },
            dt: { value: simProps.dt }
          }
        },
        output: simProps.dst
      });
      this.init();
    }
    Pressure.prototype = Object.create(ShaderPass.prototype);
    Pressure.prototype.update = function (p) {
      this.uniforms.velocity.value = p.vel.texture;
      this.uniforms.pressure.value = p.pressure.texture;
      ShaderPass.prototype.update.call(this);
    };

    function Simulation(options) {
      this.options = Object.assign({
        iterations_poisson: 32, iterations_viscous: 32,
        mouse_force: 20, resolution: 0.5, cursor_size: 100,
        viscous: 30, isBounce: false, dt: 0.014, isViscous: false, BFECC: true
      }, options);
      this.fbos = { vel_0:null,vel_1:null,vel_viscous0:null,vel_viscous1:null,div:null,pressure_0:null,pressure_1:null };
      this.fboSize = new THREE.Vector2();
      this.cellScale = new THREE.Vector2();
      this.boundarySpace = new THREE.Vector2();
      this.calcSize();
      this.createAllFBO();
      this.createShaderPass();
    }
    Simulation.prototype.getFloatType = function () {
      return /iPad|iPhone|iPod/i.test(navigator.userAgent) ? THREE.HalfFloatType : THREE.FloatType;
    };
    Simulation.prototype.createAllFBO = function () {
      var type = this.getFloatType();
      var opts = { type: type, depthBuffer: false, stencilBuffer: false,
        minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping };
      for (var k in this.fbos) {
        this.fbos[k] = new THREE.WebGLRenderTarget(this.fboSize.x, this.fboSize.y, opts);
      }
    };
    Simulation.prototype.createShaderPass = function () {
      this.advection = new Advection({ cellScale: this.cellScale, fboSize: this.fboSize, dt: this.options.dt, src: this.fbos.vel_0, dst: this.fbos.vel_1 });
      this.externalForce = new ExternalForce({ cellScale: this.cellScale, cursor_size: this.options.cursor_size, dst: this.fbos.vel_1 });
      this.viscous = new Viscous({ cellScale: this.cellScale, boundarySpace: this.boundarySpace, viscous: this.options.viscous, src: this.fbos.vel_1, dst: this.fbos.vel_viscous1, dst_: this.fbos.vel_viscous0, dt: this.options.dt });
      this.divergence = new Divergence({ cellScale: this.cellScale, boundarySpace: this.boundarySpace, src: this.fbos.vel_viscous0, dst: this.fbos.div, dt: this.options.dt });
      this.poisson = new Poisson({ cellScale: this.cellScale, boundarySpace: this.boundarySpace, src: this.fbos.div, dst: this.fbos.pressure_1, dst_: this.fbos.pressure_0 });
      this.pressure = new Pressure({ cellScale: this.cellScale, boundarySpace: this.boundarySpace, src_p: this.fbos.pressure_0, src_v: this.fbos.vel_viscous0, dst: this.fbos.vel_0, dt: this.options.dt });
    };
    Simulation.prototype.calcSize = function () {
      var w = Math.max(1, Math.round(this.options.resolution * Common.width));
      var h = Math.max(1, Math.round(this.options.resolution * Common.height));
      this.cellScale.set(1 / w, 1 / h);
      this.fboSize.set(w, h);
    };
    Simulation.prototype.resize = function () {
      this.calcSize();
      for (var k in this.fbos) this.fbos[k].setSize(this.fboSize.x, this.fboSize.y);
    };
    Simulation.prototype.update = function () {
      if (this.options.isBounce) this.boundarySpace.set(0, 0);
      else this.boundarySpace.copy(this.cellScale);
      this.advection.update({ dt: this.options.dt, isBounce: this.options.isBounce, BFECC: this.options.BFECC });
      this.externalForce.update({ cursor_size: this.options.cursor_size, mouse_force: this.options.mouse_force, cellScale: this.cellScale });
      var vel = this.fbos.vel_1;
      if (this.options.isViscous) {
        vel = this.viscous.update({ viscous: this.options.viscous, iterations: this.options.iterations_viscous, dt: this.options.dt });
      }
      this.divergence.update({ vel: vel });
      var pressure = this.poisson.update({ iterations: this.options.iterations_poisson });
      this.pressure.update({ vel: vel, pressure: pressure });
    };

    function Output() {
      this.simulation = new Simulation();
      this.scene = new THREE.Scene();
      this.camera = new THREE.Camera();
      this.output = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.RawShaderMaterial({
          vertexShader: face_vert, fragmentShader: color_frag,
          transparent: true, depthWrite: false,
          uniforms: {
            velocity:      { value: this.simulation.fbos.vel_0.texture },
            boundarySpace: { value: new THREE.Vector2() },
            palette:       { value: paletteTex },
            bgColor:       { value: bgVec4 }
          }
        })
      );
      this.scene.add(this.output);
    }
    Output.prototype.resize = function () { this.simulation.resize(); };
    Output.prototype.update = function () {
      this.simulation.update();
      Common.renderer.setRenderTarget(null);
      Common.renderer.render(this.scene, this.camera);
    };

    function WebGLManager(props) {
      this.props = props;
      this.running = false;
      this.lastUserInteraction = performance.now();
      var self = this;
      Common.init(props.$wrapper);
      Mouse.init(props.$wrapper);
      Mouse.autoIntensity = props.autoIntensity || 2.2;
      Mouse.takeoverDuration = props.takeoverDuration || 0.25;
      Mouse.onInteract = function () {
        self.lastUserInteraction = performance.now();
        if (self.autoDriver) self.autoDriver.forceStop();
      };
      this.autoDriver = new AutoDriver(Mouse, this, {
        enabled: props.autoDemo !== false,
        speed: props.autoSpeed || 0.5,
        resumeDelay: props.autoResumeDelay || 1000,
        rampDuration: props.autoRampDuration || 0.6
      });
      props.$wrapper.prepend(Common.renderer.domElement);
      this.output = new Output();
      this._loop = this.loop.bind(this);
      this._raf = null;
      var self = this;
      this._onResize = function () { Common.resize(); self.output.resize(); };
      window.addEventListener('resize', this._onResize);
      this._onVisibility = function () {
        if (document.hidden) self.pause(); else self.start();
      };
      document.addEventListener('visibilitychange', this._onVisibility);
    }
    WebGLManager.prototype.loop = function () {
      if (!this.running) return;
      if (this.autoDriver) this.autoDriver.update();
      Mouse.update();
      Common.update();
      this.output.update();
      this._raf = requestAnimationFrame(this._loop);
    };
    WebGLManager.prototype.start = function () {
      if (this.running) return;
      this.running = true;
      this._loop();
    };
    WebGLManager.prototype.pause = function () {
      this.running = false;
      if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
    };
    WebGLManager.prototype.dispose = function () {
      this.pause();
      window.removeEventListener('resize', this._onResize);
      document.removeEventListener('visibilitychange', this._onVisibility);
      Mouse.dispose();
      if (Common.renderer) {
        var c = Common.renderer.domElement;
        if (c && c.parentNode) c.parentNode.removeChild(c);
        Common.renderer.dispose();
      }
    };

    var webgl = new WebGLManager({
      $wrapper: container,
      autoDemo: true, autoSpeed: 0.5, autoIntensity: 2.2,
      takeoverDuration: 0.25, autoResumeDelay: 1000, autoRampDuration: 0.6
    });

    Object.assign(webgl.output.simulation.options, {
      mouse_force: 20, cursor_size: 100, isViscous: false, viscous: 30,
      iterations_viscous: 32, iterations_poisson: 32,
      dt: 0.014, BFECC: true, resolution: 0.5, isBounce: false
    });

    webgl.start();

    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) webgl.start(); else webgl.pause();
    }, { threshold: [0, 0.01] });
    io.observe(container);

    var ro = new ResizeObserver(function () {
      requestAnimationFrame(function () { Common.resize(); webgl.output.resize(); });
    });
    ro.observe(container);
  }

  /* ── Entry point ─────────────────────────────────────────────────────── */
  function tryInit() {
    if (typeof THREE === 'undefined') { setTimeout(tryInit, 50); return; }
    var mount = document.getElementById('liquid-ether-mount');
    if (!mount) return;
    initLiquidEther(mount);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', tryInit);
  } else {
    tryInit();
  }
})();


/* cursor Made to Mars: anel que segue com atraso + brilho grande (lerp, igual ao site) */
(function cursorFx(){
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  const bg = document.createElement('div'); bg.id = 'cursor-background';
  const dot = document.createElement('div'); dot.id = 'cursor-dot';
  const pt = document.createElement('div'); pt.id = 'cursor-pt';
  document.body.append(bg, dot, pt);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cx = 0, cy = 0, dx = 0, dy = 0, tx = 0, ty = 0, raf = 0, on = false;
  const z = () => parseFloat(document.documentElement.style.zoom) || 1;
  const tick = () => { cx += (tx - cx) * .025; cy += (ty - cy) * .025; dx += (tx - dx) * (RM ? 1 : .45); dy += (ty - dy) * (RM ? 1 : .45);
    bg.style.transform = `translate(${cx - 200}px,${cy - 200}px)`; dot.style.transform = `translate(${dx}px,${dy}px)`; raf = requestAnimationFrame(tick); };
  document.addEventListener('mousemove', e => { const k = z(); tx = e.clientX / k; ty = e.clientY / k; pt.style.transform = `translate(${tx}px,${ty}px)`;
    if (!on){ on = true; cx = dx = tx; cy = dy = ty; bg.style.display = dot.style.display = pt.style.display = 'block'; if (!raf) raf = requestAnimationFrame(tick); }
    dot.classList.toggle('hov', !!e.target.closest?.('button,a,[data-fp],[data-rsgo],input,select,.chip,.dk-i')); }, {passive:true});
  document.addEventListener('mouseleave', () => { on = false; bg.style.display = dot.style.display = pt.style.display = 'none'; cancelAnimationFrame(raf); raf = 0; });
  document.addEventListener('mousedown', () => dot.classList.add('down')); document.addEventListener('mouseup', () => dot.classList.remove('down'));
})();

/* barra de progresso de rolagem (gradiente Mars) */
(function scrollBar(){
  const b = document.createElement('div'); b.className = 'scroll-progress'; document.body.appendChild(b);
  const up = () => { const h = document.documentElement.scrollHeight - innerHeight; b.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%'; };
  addEventListener('scroll', up, {passive:true}); addEventListener('resize', up); up();
})();

/* entrada com blur ao aparecer na tela (scroll reveal do site) */
(function reveal(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const SEL = '#rzKpi .kp, .rz-x1, .pn, #sec-criativos .ut, #sec-lanc .card, #sec-conf .card';
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('is-visible'); io.unobserve(e.target); } }), {threshold:.08, rootMargin:'0px 0px -6% 0px'});
  const scan = () => document.querySelectorAll(SEL).forEach((el, i) => { if (el.dataset.reveal != null) return; el.dataset.reveal = el.classList.contains('pn') ? 'card' : ''; el.style.setProperty('--rd', (i % 4) * 90 + 'ms'); io.observe(el); });
  scan(); new MutationObserver(() => scan()).observe(document.body, {childList:true, subtree:true});
  /* ao trocar de tela, reanima o que está visível */
  new MutationObserver(() => document.querySelectorAll('.sec-b.on [data-reveal]').forEach(el => { el.classList.remove('is-visible'); void el.offsetWidth; const r = el.getBoundingClientRect(); if (r.top < innerHeight) requestAnimationFrame(() => el.classList.add('is-visible')); else io.observe(el); }))
    .observe(document.body, {attributes:true, attributeFilter:['data-screen']});
})();

/* números sobem até o valor (easeOutExpo, como o contador do site) */
window.mtmCount = (root) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('[data-cnt]').forEach(el => {
    const to = +el.dataset.cnt, from = +(el.dataset.from || 0), dec = +(el.dataset.dec || 0); if (!isFinite(to) || from === to) return;
    const t0 = performance.now(), D = 1100, fmt = v => v.toLocaleString('pt-BR', {minimumFractionDigits:dec, maximumFractionDigits:dec});
    const st = now => { const p = Math.min(1, (now - t0) / D), e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p); el.textContent = fmt(from + (to - from) * e); if (p < 1) requestAnimationFrame(st); };
    requestAnimationFrame(st);
  });
};
