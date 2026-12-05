"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Pause, Play, RotateCcw } from "lucide-react";
import type { Object3D } from "three";
import { METAL_TONE_EVENT } from "@/components/shop/events";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

const TONE_HEX: Record<string, number> = {
  YELLOW: 0xe3b953,
  ROSE: 0xdfa28c,
  WHITE: 0xe5e8ee,
};

function applyMetalTint(root: Object3D | null, tone: string) {
  if (!root || tone === "TWO_TONE") return;
  const hex = TONE_HEX[tone];
  if (!hex) return;
  root.traverse((obj) => {
    const mesh = obj as { isMesh?: boolean; material?: unknown };
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats as {
      metalness?: number;
      transmission?: number;
      transparent?: boolean;
      opacity?: number;
      color?: { setHex: (c: number) => void };
      needsUpdate?: boolean;
    }[]) {
      const isGemstone = (mat.transmission ?? 0) > 0.1 || (mat.transparent && (mat.opacity ?? 1) < 0.95);
      if (!isGemstone && (mat.metalness ?? 0) >= 0.55 && mat.color) {
        mat.color.setHex(hex);
        mat.needsUpdate = true;
      }
    }
  });
}

/**
 * Interactive WebGL `.glb` jewellery studio viewer backed by Three.js + RoomEnvironment + OrbitControls.
 * Dynamically imports Three.js only when a `.glb` model URL is active and syncs with PDP metal colour swatches.
 */
export function Model3dViewer({
  url,
  name,
  initialMetalColour = "YELLOW",
  compact = false,
}: {
  url: string;
  name: string;
  initialMetalColour?: string;
  compact?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const modelRootRef = useRef<Object3D | null>(null);
  const resetRef = useRef<(() => void) | null>(null);
  const [tone, setTone] = useState(initialMetalColour);
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(autoRotate);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const onTone = (e: Event) => {
      const nextTone = (e as CustomEvent<{ tone?: string }>).detail?.tone;
      if (nextTone) setTone(nextTone);
    };
    window.addEventListener(METAL_TONE_EVENT, onTone);
    return () => window.removeEventListener(METAL_TONE_EVENT, onTone);
  }, []);

  useEffect(() => {
    applyMetalTint(modelRootRef.current, tone);
  }, [tone]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let rafId = 0;
    let cleanup: (() => void) | undefined;

    (async () => {
      try {
        const [THREE, { GLTFLoader }, { OrbitControls }, { RoomEnvironment }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/loaders/GLTFLoader.js"),
          import("three/examples/jsm/controls/OrbitControls.js"),
          import("three/examples/jsm/environments/RoomEnvironment.js"),
        ]);

        if (cancelled || !hostRef.current) return;

        const width = host.clientWidth || 360;
        const height = host.clientHeight || 450;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        host.innerHTML = "";
        host.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environment = envTex;

        const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.4);
        keyLight.position.set(3, 5, 4);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xf3e5ab, 0.8);
        rimLight.position.set(-4, 2, -3);
        scene.add(rimLight);

        const camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 100);
        camera.position.set(0, 0.9, 3.2);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.07;
        controls.enablePan = false;
        controls.minDistance = 1.4;
        controls.maxDistance = 6.5;

        const loader = new GLTFLoader();
        loader.load(
          url,
          (gltf) => {
            if (cancelled) return;
            const root = gltf.scene;
            const box = new THREE.Box3().setFromObject(root);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const scale = 1.75 / maxDim;
            root.scale.setScalar(scale);
            root.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
            scene.add(root);

            modelRootRef.current = root;
            applyMetalTint(root, tone);
            setStatus("ready");
          },
          undefined,
          () => {
            if (!cancelled) setStatus("error");
          },
        );

        resetRef.current = () => {
          camera.position.set(0, 0.9, 3.2);
          controls.target.set(0, 0, 0);
          controls.update();
        };

        const ro = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (!entry) return;
          const w = Math.max(1, entry.contentRect.width);
          const h = Math.max(1, entry.contentRect.height);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        });
        ro.observe(host);

        const renderLoop = () => {
          if (cancelled) return;
          controls.autoRotate = autoRotateRef.current;
          controls.autoRotateSpeed = 1.8;
          controls.update();
          renderer.render(scene, camera);
          rafId = window.requestAnimationFrame(renderLoop);
        };
        renderLoop();

        cleanup = () => {
          ro.disconnect();
          window.cancelAnimationFrame(rafId);
          controls.dispose();
          envTex.dispose();
          pmrem.dispose();
          renderer.dispose();
          modelRootRef.current = null;
          resetRef.current = null;
        };
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
    // Initial load runs per model url; live metal tint is handled reactively in the tone effect above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  return (
    <div
      className="relative size-full overflow-hidden bg-[radial-gradient(circle_at_center,#fcf8f0_0%,#efe3ce_100%)] select-none"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div ref={hostRef} aria-label={`${name} interactive 3D view`} className="size-full cursor-grab active:cursor-grabbing" />

      {status === "loading" && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center bg-ivory/65">
          <div className="flex flex-col items-center gap-2 text-maroon">
            <Loader2 className="size-6 animate-spin text-gold-text" aria-hidden />
            <span className="font-heading text-[10px] tracking-[0.16em] uppercase">Loading 3D Studio</span>
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 grid place-items-center p-4 text-center">
          <p className="font-heading text-xs tracking-wider text-kumkum uppercase">Could not render 3D model</p>
        </div>
      )}

      <div className="pointer-events-auto absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setAutoRotate((s) => !s)}
          aria-pressed={autoRotate}
          aria-label={autoRotate ? "Pause 3D orbit" : "Rotate 3D model"}
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-full border border-gold/60 bg-ivory/92 px-2.5 font-heading text-[9px] font-semibold tracking-[0.12em] text-maroon uppercase shadow-sm backdrop-blur-xs transition hover:bg-sandal",
            FOCUS_RING,
          )}
        >
          {autoRotate ? <Pause className="size-3" aria-hidden /> : <Play className="size-3" aria-hidden />}
          <span>{autoRotate ? "Pause" : "Spin"}</span>
        </button>
        {!compact && (
          <button
            type="button"
            onClick={() => resetRef.current?.()}
            aria-label="Reset 3D camera"
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-full border border-gold/60 bg-ivory/92 text-maroon shadow-sm backdrop-blur-xs transition hover:bg-sandal",
              FOCUS_RING,
            )}
          >
            <RotateCcw className="size-3" aria-hidden />
          </button>
        )}
      </div>

      <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-gold/55 bg-ivory/92 px-3 py-1 font-heading text-[9px] font-semibold tracking-[0.12em] text-maroon uppercase shadow-xs backdrop-blur-xs">
        Drag to Orbit 3D · Scroll to Zoom
      </span>
    </div>
  );
}
