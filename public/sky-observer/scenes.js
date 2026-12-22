/* global ResizeObserver, devicePixelRatio */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';

const earthImage =
  'https://upload.wikimedia.org/wikipedia/commons/c/c3/Solarsystemscope_texture_2k_earth_daymap.jpg';
const radians = (degrees) => THREE.MathUtils.degToRad(degrees);

function mount(container, label, scene, camera) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  const canvas = renderer.domElement;
  canvas.style.cssText =
    'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
  canvas.setAttribute('aria-label', label);
  container.append(canvas);

  function render() {
    renderer.render(scene, camera);
  }
  const resize = new ResizeObserver(() => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  });
  resize.observe(container);

  return {
    canvas,
    render,
    dispose() {
      resize.disconnect();
      disposeObjects(scene);
      renderer.dispose();
      canvas.remove();
    },
  };
}

function disposeObjects(group) {
  group.traverse((object) => {
    object.geometry?.dispose();
    if (object.material) {
      object.material.map?.dispose();
      object.material.dispose();
    }
  });
}

function drag(canvas, onMove, onTap, onPinch) {
  const pointers = new Map();

  function spread() {
    const [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function down(event) {
    if (event.button !== 0 || pointers.size === 2) return;
    if (pointers.size) {
      const [first] = pointers.values();
      if (!onPinch || event.pointerType !== 'touch' || first.type !== 'touch')
        return;
      first.moved = true;
    }
    pointers.set(event.pointerId, {
      type: event.pointerType,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      moved: pointers.size > 0,
    });
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  }

  function move(event) {
    const grip = pointers.get(event.pointerId);
    if (!grip) return;
    const { clientX, clientY } = event;

    if (pointers.size === 2) {
      const before = spread();
      grip.x = clientX;
      grip.y = clientY;
      const after = spread();
      if (before > 4 && after > 4) onPinch(before / after);
      return;
    }

    if (
      !grip.moved &&
      Math.hypot(clientX - grip.startX, clientY - grip.startY) < 5
    )
      return;
    grip.moved = true;
    onMove(clientX - grip.x, clientY - grip.y);
    grip.x = clientX;
    grip.y = clientY;
  }

  function finish(event) {
    const grip = pointers.get(event.pointerId);
    if (!grip) return;
    pointers.delete(event.pointerId);
    if (!pointers.size) canvas.style.cursor = 'grab';

    if (
      event.type === 'pointerup' &&
      !grip.moved &&
      Math.hypot(event.clientX - grip.startX, event.clientY - grip.startY) < 5
    ) {
      onTap?.(event);
    }
  }

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(event, finish);
  }

  return () => {
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointermove', move);
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.removeEventListener(event, finish);
    }
  };
}

function pointerRay(event, canvas, camera) {
  const box = canvas.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(2 * x - 1, 1 - 2 * y), camera);
  return ray;
}

function earthPosition(latitude, longitude, radius) {
  const lat = radians(latitude);
  const lng = radians(longitude);
  return new THREE.Vector3(
    radius * Math.cos(lat) * Math.cos(lng),
    radius * Math.sin(lat),
    -radius * Math.cos(lat) * Math.sin(lng)
  );
}

function backdropStars() {
  const positions = [];
  for (let index = 0; index < 360; index++) {
    const height = 1 - (2 * (index + 0.5)) / 360;
    const radius = Math.sqrt(1 - height * height);
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    positions.push(
      48 * radius * Math.cos(angle),
      48 * height,
      48 * radius * Math.sin(angle)
    );
  }
  return new THREE.Points(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    ),
    new THREE.PointsMaterial({
      color: '#8da4c6',
      size: 1.25,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.6,
    })
  );
}

export function createGlobe(container, onSelect, onTextureError) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 120);
  const sphere = new THREE.SphereGeometry(1, 72, 48);
  const material = new THREE.MeshBasicMaterial({ color: '#365e89' });
  const earth = new THREE.Mesh(sphere, material);
  const pin = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#fbbf24' })
  );
  pin.visible = false;
  scene.add(backdropStars(), earth, pin);
  const surface = mount(
    container,
    '돌려서 관측 장소를 선택하는 지구본',
    scene,
    camera
  );

  let active = true;
  let latitude = 36;
  let longitude = 117;
  let distance = 3.35;
  function aim() {
    camera.position.copy(earthPosition(latitude, longitude, distance));
    camera.lookAt(0, 0, 0);
    surface.render();
  }

  new THREE.TextureLoader().load(
    earthImage,
    (texture) => {
      if (!active) {
        texture.dispose();
        return;
      }
      texture.colorSpace = THREE.SRGBColorSpace;
      material.map = texture;
      material.color.set('#ffffff');
      material.needsUpdate = true;
      surface.render();
    },
    undefined,
    () => {
      if (active) onTextureError();
    }
  );
  aim();

  const stopDrag = drag(
    surface.canvas,
    (dx, dy) => {
      longitude += dx * 0.45;
      latitude = THREE.MathUtils.clamp(latitude + dy * 0.45, -89, 89);
      aim();
    },
    (event) => {
      const hit = pointerRay(event, surface.canvas, camera).intersectObject(
        earth
      )[0];
      if (!hit) return;
      const point = hit.point.normalize();
      const selected = {
        latitude: THREE.MathUtils.radToDeg(Math.asin(point.y)),
        longitude: THREE.MathUtils.radToDeg(Math.atan2(-point.z, point.x)),
      };
      pin.position.copy(point.multiplyScalar(1.017));
      pin.visible = true;
      surface.render();
      onSelect(selected);
    },
    changeZoom
  );

  function changeZoom(ratio) {
    distance = THREE.MathUtils.clamp(distance * ratio, 1.45, 7);
    aim();
  }

  function zoom(event) {
    event.preventDefault();
    const factor =
      event.deltaMode === 1
        ? 16
        : event.deltaMode === 2
          ? surface.canvas.clientHeight
          : 1;
    changeZoom(Math.exp(event.deltaY * factor * 0.0018));
  }
  surface.canvas.addEventListener('wheel', zoom, { passive: false });

  return {
    dispose() {
      active = false;
      stopDrag();
      surface.canvas.removeEventListener('wheel', zoom);
      surface.dispose();
    },
  };
}

function skyVector(azimuth, altitude, radius) {
  const angle = radians(azimuth);
  const elevation = radians(altitude);
  return new THREE.Vector3(
    radius * Math.sin(angle) * Math.cos(elevation),
    radius * Math.sin(elevation),
    -radius * Math.cos(angle) * Math.cos(elevation)
  );
}

function textSprite(text, color, position, scale = 1) {
  const canvas = document.createElement('canvas');
  const font = '600 28px system-ui, sans-serif';
  const context = canvas.getContext('2d');
  context.font = font;
  canvas.width = Math.ceil(context.measureText(text).width) + 22;
  canvas.height = 44;
  context.font = font;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.strokeStyle = 'rgba(3, 8, 22, 0.9)';
  context.lineWidth = 5;
  context.strokeText(text, canvas.width / 2, 22);
  context.fillStyle = color;
  context.fillText(text, canvas.width / 2, 22);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      depthTest: false,
      depthWrite: false,
    })
  );
  sprite.position.copy(position);
  sprite.scale.set(
    (canvas.width / 18) * scale,
    (canvas.height / 18) * scale,
    1
  );
  return sprite;
}

export function createSky(container, onSelect) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(68, 1, 0.1, 130);
  const content = new THREE.Group();
  scene.add(content);
  const horizon = Array.from({ length: 129 }, (_, index) =>
    skyVector((index / 128) * 360, 0, 55)
  );
  scene.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(horizon),
      new THREE.LineBasicMaterial({
        color: '#577ba2',
        transparent: true,
        opacity: 0.75,
      })
    )
  );
  for (const [index, label] of ['북', '동', '남', '서'].entries()) {
    scene.add(textSprite(label, '#98c6f4', skyVector(index * 90, 3, 49), 1.2));
  }

  const surface = mount(
    container,
    '드래그해서 둘러보는 관측 밤하늘',
    scene,
    camera
  );
  let bearing = 0;
  let elevation = 25;
  let markers = [];

  function lookAt(azimuth, altitude) {
    bearing = azimuth;
    elevation = THREE.MathUtils.clamp(altitude, -8, 89);
    camera.lookAt(skyVector(bearing, elevation, 1));
    surface.render();
  }
  lookAt(0, 25);

  const stopDrag = drag(
    surface.canvas,
    (dx, dy) => {
      lookAt(bearing - dx * 0.22, elevation + dy * 0.22);
    },
    (event) => {
      const hit = pointerRay(event, surface.canvas, camera).intersectObjects(
        markers
      )[0];
      if (hit) onSelect(hit.object.name);
    }
  );

  function update(sky) {
    disposeObjects(content);
    content.clear();
    markers = [];
    const radius = 54;
    const toVector = (point) =>
      new THREE.Vector3(...point).multiplyScalar(radius);
    const bins = [[], [], []];
    for (const { position, magnitude } of sky.stars) {
      const point = toVector(position);
      const bin = magnitude < 2 ? 0 : magnitude < 4 ? 1 : 2;
      bins[bin].push(point.x, point.y, point.z);
    }
    bins.forEach((positions, index) => {
      content.add(
        new THREE.Points(
          new THREE.BufferGeometry().setAttribute(
            'position',
            new THREE.Float32BufferAttribute(positions, 3)
          ),
          new THREE.PointsMaterial({
            color: '#e5efff',
            size: [3.4, 2, 1.2][index],
            opacity: [1, 0.8, 0.45][index],
            transparent: true,
            sizeAttenuation: false,
          })
        )
      );
    });

    content.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(sky.lines.map(toVector)),
        new THREE.LineBasicMaterial({
          color: '#6ba6cd',
          transparent: true,
          opacity: 0.65,
        })
      )
    );

    for (const label of sky.labels) {
      content.add(
        textSprite(label.name, '#aed2f1', toVector(label.position), 0.9)
      );
    }
    for (const body of sky.bodies) {
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(body.name === '달' ? 0.85 : 0.58, 16, 12),
        new THREE.MeshBasicMaterial({ color: body.color })
      );
      marker.name = body.name;
      marker.position.copy(toVector(body.position));
      const labelPosition = marker.position
        .clone()
        .add(new THREE.Vector3(0, 1.8, 0));
      content.add(
        marker,
        textSprite(body.name, body.color, labelPosition, 1.25)
      );
      markers.push(marker);
    }
    surface.render();
  }

  return {
    update,
    lookAt,
    dispose() {
      stopDrag();
      surface.dispose();
    },
  };
}
