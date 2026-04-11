"use client";

import { useState, useMemo, useEffect } from "react";
import * as THREE from "three";
import { Search, Cpu, CircuitBoard, Plug } from "lucide-react";
import type { ComponentDef, ComponentCategory, GeometryPart } from "@/types/circuitLab";

interface SearchPanelProps {
  registry: ComponentDef[];
  onSelect: (defId: string) => void;
  activeGhost: string | null;
}

const CATEGORY_ICONS: Record<ComponentCategory, typeof Cpu> = {
  pmod: CircuitBoard,
  basic: Plug,
  connector: Cpu,
};

const CATEGORY_LABELS: Record<ComponentCategory, string> = {
  pmod: "Pmod Modules",
  basic: "Basic Components",
  connector: "Connectors",
};

// ── Batch Thumbnail Renderer ─────────────────────────────────────────
// Creates ONE WebGLRenderer, renders ALL components, disposes it.
// Called once on mount. Zero persistent WebGL contexts.

const THUMB_W = 112;
const THUMB_H = 88;

let batchResult: Map<string, string> | null = null;
let batchPromise: Promise<Map<string, string>> | null = null;

function renderAllThumbnails(defs: ComponentDef[]): Promise<Map<string, string>> {
  if (batchResult) return Promise.resolve(batchResult);
  if (batchPromise) return batchPromise;

  batchPromise = new Promise((resolve) => {
    // Defer to next frame so we don't block mount
    requestAnimationFrame(() => {
      const cache = new Map<string, string>();
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(THUMB_W, THUMB_H);
      renderer.setPixelRatio(1);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;

      const scene = new THREE.Scene();
      const ambient = new THREE.AmbientLight(0xffffff, 0.6);
      scene.add(ambient);
      const dir = new THREE.DirectionalLight(0xffffff, 0.8);
      dir.position.set(3, 5, 3);
      scene.add(dir);

      const camera = new THREE.PerspectiveCamera(35, THUMB_W / THUMB_H, 0.1, 100);

      for (const def of defs) {
        const { width, height, depth } = def.geometry;

        // Position camera
        const camDist = Math.max(width, depth) * 2.5 + 4;
        camera.position.set(camDist * 0.6, camDist * 0.8, camDist * 0.6);
        camera.lookAt(0, height * 0.3, 0);
        camera.updateProjectionMatrix();

        // Build component group
        const group = new THREE.Group();
        group.position.set(0, height / 2, 0);

        const hasDetailedParts = def.category === "basic" && def.geometry.parts.length > 0;
        if (!hasDetailedParts) {
          const bodyGeo = new THREE.BoxGeometry(width, height, depth);
          const bodyMat = new THREE.MeshStandardMaterial({
            color: def.geometry.bodyColor,
            roughness: 0.75,
            metalness: 0.08,
          });
          group.add(new THREE.Mesh(bodyGeo, bodyMat));
        }

        for (const part of def.geometry.parts) {
          const mesh = buildPartMesh(part);
          if (mesh) group.add(mesh);
        }

        scene.add(group);
        renderer.render(scene, camera);
        cache.set(def.id, renderer.domElement.toDataURL("image/png"));

        // Remove group and dispose its geometry/materials
        scene.remove(group);
        group.traverse((obj) => {
          if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
          const mat = (obj as THREE.Mesh).material;
          if (mat) {
            if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
            else (mat as THREE.Material).dispose();
          }
        });
      }

      // Dispose the single renderer
      renderer.dispose();
      renderer.forceContextLoss();
      const gl = renderer.getContext();
      const ext = gl.getExtension("WEBGL_lose_context");
      if (ext) ext.loseContext();

      batchResult = cache;
      batchPromise = null;
      resolve(cache);
    });
  });

  return batchPromise;
}

function buildPartMesh(part: GeometryPart): THREE.Object3D | null {
  const pos = part.position;
  let mesh: THREE.Mesh;

  if (part.type === "header-row") {
    const geo = new THREE.BoxGeometry(part.size[0], part.size[1] * 0.6, part.size[2]);
    const mat = new THREE.MeshStandardMaterial({ color: "#1a1a1a", roughness: 0.7 });
    mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1] + part.size[1] * 0.3, pos[2]);
    return mesh;
  }

  if (part.type === "ic-chip") {
    const geo = new THREE.BoxGeometry(...part.size);
    const mat = new THREE.MeshStandardMaterial({ color: "#111111", roughness: 0.35 });
    mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    return mesh;
  }

  if (part.type === "sphere") {
    const geo = new THREE.SphereGeometry(part.size[0], 12, 12);
    const mat = new THREE.MeshStandardMaterial({
      color: part.color,
      emissive: part.emissive ?? "#000000",
      emissiveIntensity: part.emissive ? 0.5 : 0,
    });
    mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    return mesh;
  }

  if (part.type === "cylinder") {
    const geo = new THREE.CylinderGeometry(part.size[0], part.size[0], part.size[1], 16);
    const mat = new THREE.MeshStandardMaterial({
      color: part.color,
      emissive: part.emissive ?? "#000000",
      emissiveIntensity: part.emissive ? 0.5 : 0,
    });
    mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    return mesh;
  }

  if (part.type === "capacitor") {
    const geo = new THREE.BoxGeometry(...part.size);
    const mat = new THREE.MeshStandardMaterial({
      color: part.color,
      roughness: 0.45,
      metalness: 0.08,
    });
    mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    return mesh;
  }

  // Default: box
  const geo = new THREE.BoxGeometry(...part.size);
  const mat = new THREE.MeshStandardMaterial({
    color: part.color,
    roughness: part.roughness ?? 0.6,
    metalness: part.metalness ?? 0.08,
    emissive: part.emissive ?? "#000000",
    emissiveIntensity: part.emissive ? 0.5 : 0,
  });
  mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(...pos);
  return mesh;
}

// ── Search Panel ─────────────────────────────────────────────────────

export default function SearchPanel({ registry, onSelect, activeGhost }: SearchPanelProps) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(true);
  const [thumbnails, setThumbnails] = useState<Map<string, string>>(batchResult ?? new Map());

  // Render all thumbnails once on mount using a single WebGL context
  useEffect(() => {
    if (batchResult) {
      setThumbnails(batchResult);
      return;
    }
    renderAllThumbnails(registry).then(setThumbnails);
  }, [registry]);

  const filtered = useMemo(() => {
    if (!query.trim()) return registry;
    const q = query.toLowerCase();
    return registry.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.tags.some((t) => t.includes(q)) ||
        c.id.includes(q),
    );
  }, [query, registry]);

  const grouped = useMemo(() => {
    const groups: Record<ComponentCategory, ComponentDef[]> = {
      pmod: [],
      basic: [],
      connector: [],
    };
    for (const comp of filtered) {
      groups[comp.category].push(comp);
    }
    return groups;
  }, [filtered]);

  return (
    <div
      className={`absolute top-16 left-3 z-20 transition-all ${
        expanded ? "w-72" : "w-10"
      }`}
    >
      {!expanded ? (
        <button
          onClick={() => setExpanded(true)}
          className="p-2.5 bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-lg text-gray-400 hover:text-white cursor-pointer"
        >
          <Search className="w-4 h-4" />
        </button>
      ) : (
        <div className="bg-gray-900/90 backdrop-blur-sm border border-gray-700 rounded-xl overflow-hidden max-h-[calc(100vh-100px)] flex flex-col">
          {/* Header */}
          <div className="p-3 border-b border-gray-700/50">
            <div className="flex items-center gap-2 mb-2">
              <CircuitBoard className="w-4 h-4 text-blue-400" />
              <span className="text-white text-[12px] font-bold flex-1">Components</span>
              <button
                onClick={() => setExpanded(false)}
                className="text-gray-500 hover:text-white text-[10px] cursor-pointer"
              >
                Hide
              </button>
            </div>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
              <input
                type="text"
                placeholder="Search components..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-gray-800 border border-gray-600 rounded-lg text-[11px] text-white placeholder-gray-500 outline-none focus:border-blue-500/50"
              />
            </div>
          </div>

          {/* Component list */}
          <div className="overflow-y-auto flex-1 p-2">
            {(Object.keys(grouped) as ComponentCategory[]).map((cat) => {
              const items = grouped[cat];
              if (items.length === 0) return null;
              const Icon = CATEGORY_ICONS[cat];

              return (
                <div key={cat} className="mb-3">
                  <div className="flex items-center gap-1.5 px-2 py-1 text-gray-500 text-[9px] uppercase tracking-wider">
                    <Icon className="w-3 h-3" />
                    {CATEGORY_LABELS[cat]} ({items.length})
                  </div>
                  {items.map((comp) => {
                    const thumbSrc = thumbnails.get(comp.id);
                    return (
                      <button
                        key={comp.id}
                        onClick={() => onSelect(comp.id)}
                        className={`w-full text-left px-2 py-1.5 rounded-lg mb-0.5 transition-all cursor-pointer ${
                          activeGhost === comp.id
                            ? "bg-blue-600/30 border border-blue-500/50"
                            : "hover:bg-gray-800 border border-transparent"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <div className="w-14 h-11 flex-shrink-0 rounded overflow-hidden bg-gray-800/50">
                            {thumbSrc && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={thumbSrc} alt={comp.name} className="w-full h-full object-cover" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[11px] text-white font-medium truncate">{comp.name}</div>
                            <div className="text-[9px] text-gray-500 mt-0.5 leading-tight line-clamp-2">
                              {comp.description}
                            </div>
                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                              {comp.maxCurrent_mA && (
                                <span className="text-[8px] px-1 py-0.5 bg-gray-800 rounded text-yellow-400">
                                  {comp.maxCurrent_mA}mA
                                </span>
                              )}
                              {comp.voltageRange && (
                                <span className="text-[8px] px-1 py-0.5 bg-gray-800 rounded text-blue-400">
                                  {comp.voltageRange.min}-{comp.voltageRange.max}V
                                </span>
                              )}
                              <span className="text-[8px] px-1 py-0.5 bg-gray-800 rounded text-gray-400">
                                {comp.pins.length}p
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="text-center py-8 text-gray-500 text-[11px]">
                No components match &quot;{query}&quot;
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
