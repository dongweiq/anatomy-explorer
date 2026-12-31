import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { BY_ID, useAnatomy } from "./data";
import type { ViewerState } from "./data";
export interface CanvasAPI {
  view: (v: string) => void;
  zoom: (direction: number) => void;
  focus: () => void;
  reset: () => void;
  rotate: () => boolean;
  screenshot: () => string;
}
export interface LabelPoint {
  id: string;
  x: number;
  y: number;
  visible: boolean;
}
interface Props {
  state: ViewerState;
  selected: string | null;
  onSelect: (id: string) => void;
  onProgress: (progress: number) => void;
  onReady: (count: number) => void;
  onError: (error: string) => void;
  onLabels: (labels: LabelPoint[]) => void;
  onHover: (name: string | null) => void;
}
type AnatomicalMesh = THREE.Mesh<
  THREE.BufferGeometry,
  THREE.MeshStandardMaterial
>;
class AnatomyScene {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  host: HTMLDivElement;
  meshes: AnatomicalMesh[] = [];
  roots = new Map<string, THREE.Group>();
  loading = new Map<string, Promise<void>>();
  disposed = false;
  frame = 0;
  observer: ResizeObserver;
  current = "";
  selected: string | null = null;
  state!: ViewerState;
  props: Props;
  desiredCamera: THREE.Vector3 | null = null;
  desiredTarget: THREE.Vector3 | null = null;
  framed = false;
  mobile = false;
  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.9);
  lastPointer = [0, 0];
  lastLabels = "";
  lastHover: string | null = null;
  lastTime = 0;
  constructor(host: HTMLDivElement, props: Props) {
    this.host = host;
    this.props = props;
    this.scene = new THREE.Scene();
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.localClippingEnabled = true;
    this.renderer.domElement.setAttribute(
      "aria-label",
      "交互式三维人体模型，拖动旋转，滚轮缩放，点击选择结构",
    );
    this.renderer.domElement.setAttribute("role", "img");
    host.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
    this.camera.position.set(0.12, 0.94, 3.2);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.9, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.minDistance = 0.25;
    this.controls.maxDistance = 6;
    this.controls.maxPolarAngle = Math.PI * 0.94;
    this.controls.autoRotateSpeed = 0.7;
    this.controls.update();
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x9c9693, 2.3));
    const light = new THREE.DirectionalLight(0xfff6ec, 3);
    light.position.set(-3, 4, 6);
    this.scene.add(light);
    const fill = new THREE.DirectionalLight(0xe7efff, 1.4);
    fill.position.set(4, 2, -3);
    this.scene.add(fill);
    const textureCanvas = document.createElement("canvas");
    textureCanvas.width = 128;
    textureCanvas.height = 128;
    const ctx = textureCanvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(64, 64, 3, 64, 64, 64);
    gradient.addColorStop(0, "rgba(50,46,41,.23)");
    gradient.addColorStop(0.5, "rgba(50,46,41,.09)");
    gradient.addColorStop(1, "rgba(50,46,41,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(textureCanvas);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 0.55),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.009;
    this.scene.add(shadow);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();
    this.renderer.domElement.addEventListener("pointerdown", this.pointerDown);
    this.renderer.domElement.addEventListener("pointerup", this.pointerUp);
    this.renderer.domElement.addEventListener("pointermove", this.pointerMove);
    this.renderer.domElement.addEventListener(
      "pointerleave",
      this.pointerLeave,
    );
    this.controls.addEventListener("start", this.cancelTransition);
    this.animate();
    this.update(props);
  }
  framePosition() {
    const h = this.host.clientHeight;
    const mobile = window.innerWidth <= 700;
    const available = Math.max(220, h - (mobile ? 240 : 88));
    const distance = (2.85 * h) / available;
    const target = mobile
      ? new THREE.Vector3(0, 0.9 - (95 * 1.8) / available, 0)
      : new THREE.Vector3(-0.065, 0.8, 0);
    return {
      target,
      camera: target.clone().add(new THREE.Vector3(0.05, 0.04, distance)),
    };
  }
  resize() {
    const { width, height } = this.host.getBoundingClientRect();
    if (!width || !height) return;
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    const mobile = window.innerWidth <= 700;
    if (!this.framed || mobile !== this.mobile) {
      this.cancelTransition();
      const frame = this.framePosition();
      this.camera.position.copy(frame.camera);
      this.controls.target.copy(frame.target);
      this.controls.update();
      this.framed = true;
      this.mobile = mobile;
    }
  }
  cancelTransition = () => {
    this.desiredCamera = null;
    this.desiredTarget = null;
  };
  pointerDown = (event: PointerEvent) => {
    this.lastPointer = [event.clientX, event.clientY];
  };
  hit(event: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      (-(event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(
      this.meshes.filter((m) => m.visible && m.parent && this.rootVisible(m)),
      false,
    );
    return hits.find(
      (h) =>
        (!this.state.clipping || h.point.y <= this.state.clipHeight) &&
        (h.object as AnatomicalMesh).material.opacity > 0.1,
    )?.object as AnatomicalMesh | undefined;
  }
  rootVisible(mesh: THREE.Object3D) {
    let p: THREE.Object3D | null = mesh;
    while (p) {
      if (!p.visible) return false;
      p = p.parent;
    }
    return true;
  }
  pointerUp = (event: PointerEvent) => {
    if (
      Math.hypot(
        event.clientX - this.lastPointer[0],
        event.clientY - this.lastPointer[1],
      ) > 5 ||
      event.button !== 0
    )
      return;
    const mesh = this.hit(event);
    if (mesh) this.props.onSelect(mesh.userData.structureId);
  };
  pointerMove = (event: PointerEvent) => {
    if (event.buttons) return;
    const hit = this.hit(event);
    const id = hit?.userData.structureId || null;
    if (id !== this.lastHover) {
      this.lastHover = id;
      this.renderer.domElement.style.cursor = id ? "pointer" : "grab";
      this.props.onHover(id);
    }
  };
  pointerLeave = () => {
    this.lastHover = null;
    this.props.onHover(null);
  };
  async load(key: string) {
    if (this.roots.has(key)) {
      let count = 0;
      this.roots.get(key)!.traverse((o) => {
        if (o instanceof THREE.Mesh && o.userData.structureId) count++;
      });
      this.props.onProgress(100);
      this.props.onReady(count);
      return;
    }
    if (this.loading.has(key)) return this.loading.get(key);
    const promise = (async () => {
      this.props.onProgress(1);
      const url =
        key === "ecorche"
          ? `${import.meta.env.BASE_URL}models/ecorche.glb`
          : `${import.meta.env.BASE_URL}models/anatomy-${key}.glb`;
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      try {
        const gltf = await loader.loadAsync(url, (event) => {
          if (!this.disposed && this.current === key)
            this.props.onProgress(
              event.total
                ? Math.min(95, Math.round((event.loaded / event.total) * 95))
                : 30,
            );
        });
        if (this.disposed) {
          gltf.scene.traverse((o) => {
            if (o instanceof THREE.Mesh) {
              o.geometry.dispose();
              const mats = Array.isArray(o.material)
                ? o.material
                : [o.material];
              mats.forEach((m) => m.dispose());
            }
          });
          return;
        }
        const root = gltf.scene;
        root.updateMatrixWorld(true);
        root.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          let ancestor: THREE.Object3D | null = o;
          let id = "";
          while (ancestor && ancestor !== root) {
            const test =
              key === "ecorche"
                ? `e:${ancestor.userData.name || ancestor.name.replaceAll("_", " ")}`
                : `a:${ancestor.name}`;
            if (BY_ID[test]) {
              id = test;
              break;
            }
            ancestor = ancestor.parent;
          }
          if (!id) return;
          const mesh = o as AnatomicalMesh;
          mesh.userData.structureId = id;
          mesh.material = (
            Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
          ).clone();
          mesh.material.roughness = 0.72;
          mesh.material.metalness = 0;
          mesh.material.side = THREE.DoubleSide;
          if (key !== "ecorche" && BY_ID[id]?.color) {
            mesh.material.color.set(BY_ID[id].color!);
            mesh.material.vertexColors = false;
          }
          mesh.userData.originalColor = mesh.material.color.clone();
          mesh.userData.originalVertexColors = mesh.material.vertexColors;
          this.meshes.push(mesh);
        });
        this.roots.set(key, root);
        this.scene.add(root);
        this.applyState();
        if (this.current === key) {
          this.props.onProgress(100);
          this.props.onReady(
            this.meshes.filter((m) =>
              m.userData.structureId.startsWith(
                key === "ecorche" ? "e:" : "a:",
              ),
            ).length,
          );
        }
      } catch (error) {
        if (!this.disposed)
          this.props.onError(
            error instanceof Error ? error.message : "模型加载失败",
          );
      }
    })();
    this.loading.set(key, promise);
    return promise;
  }
  update(props: Props) {
    this.props = props;
    this.state = props.state;
    this.selected = props.selected;
    const key = useAnatomy(this.state) ? this.state.sex : "ecorche";
    if (key !== this.current) {
      this.current = key;
      void this.load(key);
    }
    this.applyState();
  }
  applyState() {
    if (!this.state) return;
    this.roots.forEach((root, key) => (root.visible = key === this.current));
    this.plane.constant = this.state.clipHeight;
    const hidden = new Set(this.state.hidden);
    const transparent = new Set(this.state.transparent);
    this.meshes.forEach((mesh) => {
      const id = mesh.userData.structureId;
      const s = BY_ID[id];
      if (!s) return;
      let visible =
        this.state.systems[s.system] &&
        !hidden.has(id) &&
        (!this.state.isolated || id === this.state.isolated);
      if (s.layer === "superficial muscles" && this.state.depth < 2)
        visible = false;
      if (
        (s.layer === "deep muscles" || s.system === "muscles") &&
        this.state.depth === 0
      )
        visible = false;
      mesh.visible = visible;
      const material = mesh.material;
      const selected = id === this.selected;
      material.color.copy(
        selected ? new THREE.Color("#42c9b5") : mesh.userData.originalColor,
      );
      material.vertexColors = selected
        ? false
        : mesh.userData.originalVertexColors;
      material.emissive.set(selected ? "#074f47" : "#000000");
      material.emissiveIntensity = selected ? 0.15 : 0;
      const opacity = transparent.has(id)
        ? 0.15
        : s.system === "muscles" || s.system === "skin"
          ? this.state.opacity
          : 1;
      if (material.transparent !== opacity < 1) {
        material.transparent = opacity < 1;
        material.needsUpdate = true;
      }
      material.opacity = opacity;
      material.depthWrite = opacity > 0.4;
      material.clippingPlanes = this.state.clipping ? [this.plane] : [];
      material.needsUpdate = true;
    });
    this.lastLabels = "";
  }
  getBounds(id: string) {
    const box = new THREE.Box3();
    this.meshes
      .filter((m) => m.userData.structureId === id && this.rootVisible(m))
      .forEach((m) => box.union(new THREE.Box3().setFromObject(m)));
    return box;
  }
  transition(target: THREE.Vector3, camera: THREE.Vector3) {
    this.controls.autoRotate = false;
    this.desiredTarget = target;
    this.desiredCamera = camera;
  }
  reset = () => {
    const frame = this.framePosition();
    this.transition(frame.target, frame.camera);
  };
  focus = () => {
    if (!this.selected) return;
    const box = this.getBounds(this.selected);
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const distance = Math.max(0.52, Math.max(size.x, size.y, size.z) * 2.8);
    const direction = this.camera.position
      .clone()
      .sub(this.controls.target)
      .normalize();
    this.transition(
      center,
      center.clone().add(direction.multiplyScalar(distance)),
    );
  };
  region(region: string) {
    if (region === "all") {
      this.reset();
      return;
    }
    const map: Record<string, number[]> = {
      head: [0, 1.57, 0, 0, 1.57, 0.95],
      torso: [0, 1.14, 0, 0, 1.14, 1.65],
      arms: [0, 1.25, 0, 0, 1.25, 2.2],
      legs: [0, 0.48, 0, 0, 0.48, 2],
    };
    const p = map[region];
    if (p)
      this.transition(
        new THREE.Vector3(...(p.slice(0, 3) as [number, number, number])),
        new THREE.Vector3(...(p.slice(3) as [number, number, number])),
      );
  }
  view = (view: string) => {
    const distance = this.camera.position.distanceTo(this.controls.target);
    const direction = (
      {
        front: [0, 0, 1],
        back: [0, 0, -1],
        left: [1, 0, 0],
        right: [-1, 0, 0],
      } as Record<string, number[]>
    )[view] || [0, 0, 1];
    const pos = this.controls.target
      .clone()
      .add(
        new THREE.Vector3(
          ...(direction as [number, number, number]),
        ).multiplyScalar(distance),
      );
    pos.y += 0.015;
    this.transition(this.controls.target.clone(), pos);
  };
  zoom = (direction: number) => {
    const offset = this.camera.position
      .clone()
      .sub(this.controls.target)
      .multiplyScalar(direction > 0 ? 0.8 : 1.25);
    offset.clampLength(0.25, 6);
    this.transition(
      this.controls.target.clone(),
      this.controls.target.clone().add(offset),
    );
  };
  rotate = () => {
    this.cancelTransition();
    this.controls.autoRotate = !this.controls.autoRotate;
    return this.controls.autoRotate;
  };
  screenshot = () => {
    this.renderer.render(this.scene, this.camera);
    const canvas = document.createElement("canvas");
    canvas.width = this.renderer.domElement.width;
    canvas.height = this.renderer.domElement.height;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#f2f3f5";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(this.renderer.domElement, 0, 0);
    context.font = `${Math.max(15, canvas.width / 45)}px sans-serif`;
    context.fillStyle = "#555b63";
    context.fillText("人体结构探索 · Anatomy Explorer", 24, 36);
    context.font = `${Math.max(7, canvas.width / 110)}px sans-serif`;
    context.fillText(
      this.current === "ecorche"
        ? "Écorché / Charleeh · github.com/Charleeh/ecorche · CC BY-SA 4.0"
        : "Open Anatomy 3D / MervinR07 · github.com/MervinR07/open-anatomy-3d · CC BY 4.0",
      18,
      canvas.height - 27,
    );
    context.fillText(
      this.current === "ecorche"
        ? "Based on BodyParts3D © DBCLS (CC BY 4.0) & Z-Anatomy / Gauthier Kervyn (CC BY-SA 4.0)"
        : "Based on BodyParts3D © DBCLS, Human Reference Atlas / HuBMAP (CC BY 4.0) & MakeHuman (CC0)",
      18,
      canvas.height - 13,
    );
    return canvas.toDataURL("image/png");
  };
  animate = () => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.animate);
    if (this.desiredCamera && this.desiredTarget) {
      this.camera.position.lerp(this.desiredCamera, 0.13);
      this.controls.target.lerp(this.desiredTarget, 0.13);
      if (this.camera.position.distanceTo(this.desiredCamera) < 0.001) {
        this.camera.position.copy(this.desiredCamera);
        this.controls.target.copy(this.desiredTarget);
        this.desiredCamera = null;
        this.desiredTarget = null;
      }
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    if (performance.now() - this.lastTime > 70) {
      this.lastTime = performance.now();
      const ids = this.state?.labels
        ? [
            this.selected,
            ...(this.current === "ecorche"
              ? ["e:Acromial part of right deltoid", "e:Left rectus femoris"]
              : []),
          ].filter((id): id is string => !!id)
        : [];
      const labels = ids.map((id) => {
        const box = this.getBounds(id);
        if (box.isEmpty()) return { id, x: 0, y: 0, visible: false };
        const worldCenter = box.getCenter(new THREE.Vector3());
        if (this.state.clipping && worldCenter.y > this.state.clipHeight)
          return { id, x: 0, y: 0, visible: false };
        const center = worldCenter.project(this.camera);
        return {
          id,
          x: (center.x * 0.5 + 0.5) * this.host.clientWidth,
          y: (-center.y * 0.5 + 0.5) * this.host.clientHeight,
          visible:
            center.z < 1 &&
            center.x > -1 &&
            center.x < 1 &&
            center.y > -1 &&
            center.y < 1,
        };
      });
      const key = JSON.stringify(
        labels.map((p) => [p.id, Math.round(p.x), Math.round(p.y), p.visible]),
      );
      if (key !== this.lastLabels) {
        this.lastLabels = key;
        this.props.onLabels(labels);
      }
    }
  };
  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.controls.dispose();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        const materials = Array.isArray(o.material) ? o.material : [o.material];
        materials.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
const AnatomyCanvas = forwardRef<CanvasAPI, Props>(
  function AnatomyCanvas(props, ref) {
    const host = useRef<HTMLDivElement>(null);
    const instance = useRef<AnatomyScene | null>(null);
    const latest = useRef(props);
    latest.current = props;
    useEffect(() => {
      if (!host.current) return;
      try {
        const scene = new AnatomyScene(host.current, latest.current);
        instance.current = scene;
        return () => {
          scene.dispose();
          instance.current = null;
        };
      } catch (e) {
        latest.current.onError(
          e instanceof Error ? e.message : "当前浏览器无法启动 WebGL",
        );
      }
    }, []);
    useEffect(() => {
      if (instance.current) instance.current.props = props;
    });
    useEffect(() => {
      instance.current?.update(props);
    }, [props.state, props.selected]);
    useEffect(() => {
      instance.current?.region(props.state.region);
    }, [props.state.region]);
    useImperativeHandle(
      ref,
      () => ({
        view: (v) => instance.current?.view(v),
        zoom: (d) => instance.current?.zoom(d),
        focus: () => instance.current?.focus(),
        reset: () => instance.current?.reset(),
        rotate: () => instance.current?.rotate() || false,
        screenshot: () => instance.current?.screenshot() || "",
      }),
      [],
    );
    return <div className="three-canvas" ref={host} />;
  },
);
export default AnatomyCanvas;
