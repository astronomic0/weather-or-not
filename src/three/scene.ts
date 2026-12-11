import * as THREE from 'three';

/**
 * A small transparent 3D view that only draws while something is moving,
 * so an idle clock does not keep the graphics chip busy.
 */
export function createScene(canvas: HTMLCanvasElement, update: () => boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, canvas.clientWidth / canvas.clientHeight, 0.1, 50);
  camera.position.set(0, 6.2, 4.2);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x303038, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-2.5, 5, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  sun.shadow.radius = 6;
  scene.add(sun);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  let frame = 0;
  const draw = () => {
    frame = 0;
    const moving = update();
    renderer.render(scene, camera);
    if (moving) invalidate();
  };
  const invalidate = () => {
    frame ||= requestAnimationFrame(draw);
  };
  invalidate();

  return {
    scene,
    invalidate,
    dispose() {
      cancelAnimationFrame(frame);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      renderer.dispose();
    },
  };
}

/** A solid of revolution with a rounded top edge: the body of a knob or button. */
export function puck(radius: number, height: number, bevel: number, material: THREE.Material) {
  const points = [new THREE.Vector2(0, 0), new THREE.Vector2(radius, 0), new THREE.Vector2(radius, height - bevel)];
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    points.push(new THREE.Vector2(radius - bevel + Math.cos(a) * bevel, height - bevel + Math.sin(a) * bevel));
  }
  points.push(new THREE.Vector2(0, height));
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(points, 72), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
