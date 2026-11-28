/**
 * FouadEngine.js — محرك Fouad (وضع 2D/3D)
 * بيئة: WebView / Android assets/js/FouadEngine.js
 * الوضع يُحدد عبر options.mode: '2d' (افتراضي) أو '3d'
 */
(function (global) {
  'use strict';

  function FouadEngine(options) {
    options = options || {};
    this.mode = options.mode === '3d' ? '3d' : '2d';
    this.onUpdate = null;
    this.joystick = null;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this._boxes2D = [];
    this._rafId = null;
    if (this.mode === '2d') {
      this._init2D();
    }
  }

  /* ------------------------ وضع 2D ------------------------ */
  FouadEngine.prototype._init2D = function () {
    this.joystick = { x: 0, y: 0, active: false };
    this._attachJoystick();
    this._startLoop();
  };

  FouadEngine.prototype._attachJoystick = function () {
    if (typeof document === 'undefined') return;
    var self = this;
    var area = document.createElement('div');
    area.style.cssText = 'position:fixed;left:20px;bottom:20px;width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,0.15);touch-action:none;z-index:9999;';
    var stick = document.createElement('div');
    stick.style.cssText = 'position:absolute;left:35px;top:35px;width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,0.4);';
    area.appendChild(stick);
    document.body.appendChild(area);
    var cx = 60, cy = 60, radius = 40;
    function pos(e) {
      var t = e.touches ? e.touches[0] : e;
      var r = area.getBoundingClientRect();
      return { x: t.clientX - r.left, y: t.clientY - r.top };
    }
    area.addEventListener('touchstart', function (e) {
      self.joystick.active = true;
      var p = pos(e);
      self.joystick.x = (p.x - cx) / radius;
      self.joystick.y = (p.y - cy) / radius;
      stick.style.left = (p.x - 25) + 'px';
      stick.style.top = (p.y - 25) + 'px';
    }, { passive: true });
    area.addEventListener('touchmove', function (e) {
      if (!self.joystick.active) return;
      var p = pos(e);
      var dx = p.x - cx, dy = p.y - cy;
      var d = Math.hypot(dx, dy);
      if (d > radius) { dx = dx / d * radius; dy = dy / d * radius; }
      self.joystick.x = dx / radius;
      self.joystick.y = dy / radius;
      stick.style.left = (cx + dx - 25) + 'px';
      stick.style.top = (cy + dy - 25) + 'px';
    }, { passive: true });
    area.addEventListener('touchend', function () {
      self.joystick.active = false;
      self.joystick.x = 0;
      self.joystick.y = 0;
      stick.style.left = '35px';
      stick.style.top = '35px';
    });
  };

  FouadEngine.prototype._startLoop = function () {
    var self = this;
    function loop(t) {
      self._rafId = requestAnimationFrame(loop);
      if (typeof self.onUpdate === 'function') self.onUpdate(t, self.joystick);
    }
    this._rafId = requestAnimationFrame(loop);
  };

  FouadEngine.prototype.addBox2D = function (x, y, w, h, opts) {
    opts = opts || {};
    var box = { x: x, y: y, w: w, h: h, vx: 0, vy: 0, mass: opts.mass || 1, restitution: opts.restitution || 0.3 };
    this._boxes2D.push(box);
    return box;
  };

  /* ------------------------ وضع 3D ------------------------ */
  FouadEngine.prototype.setupStudio3D = function () {
    if (typeof THREE === 'undefined') {
      console.warn('THREE is not available');
      return;
    }
    var w = (typeof window !== 'undefined') ? window.innerWidth : 800;
    var h = (typeof window !== 'undefined') ? window.innerHeight : 600;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 1000);
    this.camera.position.set(0, 1.6, 3);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(w, h);
    if (typeof document !== 'undefined') document.body.appendChild(this.renderer.domElement);

    // إضاءة محيطية قوية + أمامية ناعمة
    var ambient = new THREE.AmbientLight(0xffffff, 1.8);
    this.scene.add(ambient);
    var front = new THREE.DirectionalLight(0xffffff, 0.6);
    front.position.set(0, 5, 5);
    this.scene.add(front);

    // أرضية استوديو مفتوحة
    var floorGeo = new THREE.PlaneGeometry(20, 20);
    var floorMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.8 });
    var floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    this._startRender3D();
    return this.scene;
  };

  FouadEngine.prototype._startRender3D = function () {
    var self = this;
    function loop() {
      requestAnimationFrame(loop);
      if (self.renderer && self.scene && self.camera) self.renderer.render(self.scene, self.camera);
    }
    requestAnimationFrame(loop);
  };

  FouadEngine.prototype.loadVRM = function (url) {
    var self = this;
    if (typeof THREE === 'undefined' || typeof VRM === 'undefined' && typeof THREE.GLTFLoader === 'undefined') {
      console.warn('GLTFLoader/VRM not available');
      return;
    }
    var loader = new THREE.GLTFLoader();
    loader.load(url, function (gltf) {
      var vrm = gltf.userData.vrm;
      if (!vrm) return;
      // إصلاح خامات MToon (SRGBColorSpace)
      vrm.scene.traverse(function (child) {
        if (child.isMesh && child.material) {
          var mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach(function (m) {
            if (m && m.color && THREE.SRGBColorSpace) {
              m.colorSpace = THREE.SRGBColorSpace;
            }
            if (m && m.map) m.map.colorSpace = THREE.SRGBColorSpace;
          });
        }
      });
      // Idle Pose: تنزيل الذراعين لأسفل لمنع T-Pose
      if (vrm.humanoid) {
        var leftArm = vrm.humanoid.getBoneNode('leftUpperArm');
        var rightArm = vrm.humanoid.getBoneNode('rightUpperArm');
        if (leftArm) leftArm.rotation.z = 1.3;
        if (rightArm) rightArm.rotation.z = -1.3;
      }
      self.scene.add(vrm.scene);
    }, undefined, function (err) { console.error('VRM load error', err); });
  };

  global.FouadEngine = FouadEngine;
})(typeof window !== 'undefined' ? window : globalThis);
