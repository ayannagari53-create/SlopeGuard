import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Layers, Eye, RefreshCw, AlertTriangle, Activity, Camera, Radio } from 'lucide-react';
import { SectorData } from '../types';

interface Terrain3DViewerProps {
  sector: SectorData;
  riskScore: number;
  threatLevel: string;
  isSimulatingFailure?: boolean;
}

export const Terrain3DViewer: React.FC<Terrain3DViewerProps> = ({
  sector,
  riskScore,
  threatLevel,
  isSimulatingFailure = false,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [activeView, setActiveView] = useState<'overview' | 'slip_plane' | 'sensors' | 'rockfall'>('overview');
  const [showSlipPlane, setShowSlipPlane] = useState(true);
  const [showWaterTable, setShowWaterTable] = useState(true);
  const [showSensors, setShowSensors] = useState(true);
  const [isWireframe, setIsWireframe] = useState(false);
  const [rockfallActive, setRockfallActive] = useState(threatLevel === 'CRITICAL' || isSimulatingFailure);

  // References for Three.js objects
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const terrainMeshRef = useRef<THREE.Mesh | null>(null);
  const slipPlaneMeshRef = useRef<THREE.Mesh | null>(null);
  const waterTableMeshRef = useRef<THREE.Mesh | null>(null);
  const rockParticlesRef = useRef<THREE.InstancedMesh | null>(null);
  const sensorGroupRef = useRef<THREE.Group | null>(null);
  const roadMeshRef = useRef<THREE.Mesh | null>(null);
  const reqAnimRef = useRef<number | null>(null);

  // Mouse drag state for smooth orbit controls without extra dependencies
  const isDraggingRef = useRef(false);
  const prevMousePos = useRef({ x: 0, y: 0 });
  const cameraSphericalRef = useRef({ radius: 28, theta: 0.8, phi: 1.1 }); // spherical coordinates

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    // 1. Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x0a0f18);
    scene.fog = new THREE.FogExp2(0x0a0f18, 0.015);

    // 2. Camera setup
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 150);
    cameraRef.current = camera;
    updateCameraPosition();

    // 3. Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    rendererRef.current = renderer;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(renderer.domElement);

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(0x223344, 1.2);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffffff, 2.0);
    sunLight.position.set(15, 25, 10);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    scene.add(sunLight);

    // Add emergency hazard light if critical
    const emergencyLight = new THREE.PointLight(
      threatLevel === 'CRITICAL' ? 0xff2244 : threatLevel === 'HIGH' ? 0xff9900 : 0x10b981,
      2.5,
      35
    );
    emergencyLight.position.set(0, 10, 0);
    scene.add(emergencyLight);

    // 5. Build Dynamic 3D Mountain Slope Terrain Mesh
    const gridX = 48;
    const gridZ = 48;
    const planeWidth = 26;
    const planeDepth = 26;
    const terrainGeo = new THREE.PlaneGeometry(planeWidth, planeDepth, gridX, gridZ);
    terrainGeo.rotateX(-Math.PI / 2);

    const pos = terrainGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const slopeSteepness = (sector.slopeAngleDeg / 45) * 1.3;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      // Procedural Himalayan ridge & cut-slope
      const baseSlope = -z * slopeSteepness * 0.45;
      const ridgeNoise =
        Math.sin(x * 0.3) * Math.cos(z * 0.25) * 2.2 +
        Math.sin(x * 0.8 + z * 0.4) * 0.8;

      // Highway bench cut along middle (z ~ 0)
      let height = baseSlope + ridgeNoise + 6.0;
      if (Math.abs(z) < 1.4) {
        // Flat bench for national highway
        height = 5.0 + Math.sin(x * 0.2) * 0.4;
      }

      pos.setY(i, height);

      // Vertex color gradient based on slope risk and elevation
      const normY = (height + 4) / 14;
      const isRoad = Math.abs(z) < 1.5;

      if (isRoad) {
        // Dark tarmac color
        colors[i * 3] = 0.15;
        colors[i * 3 + 1] = 0.18;
        colors[i * 3 + 2] = 0.22;
      } else if (threatLevel === 'CRITICAL' && z > -2 && z < 5) {
        // High hazard shear zone
        colors[i * 3] = 0.85;
        colors[i * 3 + 1] = 0.18;
        colors[i * 3 + 2] = 0.25;
      } else if (threatLevel === 'HIGH' && z > -2 && z < 5) {
        colors[i * 3] = 0.85;
        colors[i * 3 + 1] = 0.55;
        colors[i * 3 + 2] = 0.15;
      } else {
        // Mountain forest / rock gradience
        colors[i * 3] = 0.12 + normY * 0.15;
        colors[i * 3 + 1] = 0.28 + normY * 0.25;
        colors[i * 3 + 2] = 0.18 + normY * 0.12;
      }
    }

    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.12,
      wireframe: isWireframe,
      flatShading: true,
    });

    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = true;
    scene.add(terrainMesh);
    terrainMeshRef.current = terrainMesh;

    // 6. Subsurface Failure Slip Plane (Mohr-Coulomb Failure Arc)
    const slipGeo = new THREE.CylinderGeometry(8, 9, 14, 24, 8, true, 0, Math.PI);
    slipGeo.rotateZ(Math.PI / 2);
    slipGeo.translate(0, 3.5, 1.2);
    const slipMat = new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      roughness: 0.3,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      wireframe: true,
    });
    const slipMesh = new THREE.Mesh(slipGeo, slipMat);
    scene.add(slipMesh);
    slipPlaneMeshRef.current = slipMesh;

    // 7. Translucent Groundwater / Pore Pressure Water Table
    const waterGeo = new THREE.PlaneGeometry(24, 24, 16, 16);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x00a8ff,
      transparent: true,
      opacity: 0.35,
      roughness: 0.1,
      metalness: 0.1,
      transmission: 0.6,
      side: THREE.DoubleSide,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = 4.2 + (sector.soilMoisturePercent / 100) * 2.2;
    scene.add(waterMesh);
    waterTableMeshRef.current = waterMesh;

    // 8. Highway Ribbon & Traffic Indicators
    const roadCurve = new THREE.LineCurve3(
      new THREE.Vector3(-12, 5.2, 0),
      new THREE.Vector3(12, 5.2, 0)
    );
    const roadGeo = new THREE.TubeGeometry(roadCurve, 20, 0.45, 8, false);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x22262d,
      roughness: 0.5,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    scene.add(roadMesh);
    roadMeshRef.current = roadMesh;

    // Add vehicles on highway
    const carGeo = new THREE.BoxGeometry(0.8, 0.4, 0.5);
    const carMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8 });
    const car1 = new THREE.Mesh(carGeo, carMat);
    car1.position.set(-4, 5.5, 0);
    scene.add(car1);

    const truckGeo = new THREE.BoxGeometry(1.4, 0.6, 0.6);
    const truckMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b });
    const truck1 = new THREE.Mesh(truckGeo, truckMat);
    truck1.position.set(3, 5.6, 0);
    scene.add(truck1);

    // 9. Sensor Beacons (Inclinometer, Piezometer, Rain Gauge)
    const sensorGroup = new THREE.Group();
    const sensorLocations = [
      { name: 'PZ-01', x: -3.5, y: 7.2, z: -2.5, type: 'Piezometer', color: 0x00f0ff },
      { name: 'IPI-04', x: 1.2, y: 6.8, z: 1.5, type: 'Inclinometer', color: 0xff0055 },
      { name: 'RG-01', x: -1.0, y: 8.8, z: -5.0, type: 'Rain Gauge', color: 0x10b981 },
      { name: 'TLT-03', x: 4.8, y: 6.0, z: -1.0, type: 'Tiltmeter', color: 0xffaa00 },
    ];

    sensorLocations.forEach((s) => {
      // Beacon mast
      const mastGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.6, 8);
      const mastMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.8 });
      const mast = new THREE.Mesh(mastGeo, mastMat);
      mast.position.set(s.x, s.y + 0.8, s.z);
      sensorGroup.add(mast);

      // Glowing indicator bulb
      const bulbGeo = new THREE.SphereGeometry(0.28, 16, 16);
      const bulbMat = new THREE.MeshBasicMaterial({ color: s.color });
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(s.x, s.y + 1.6, s.z);
      sensorGroup.add(bulb);

      // Pulsing wave ring around critical sensor
      const ringGeo = new THREE.RingGeometry(0.3, 0.6, 24);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: s.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(s.x, s.y + 0.05, s.z);
      sensorGroup.add(ring);
    });

    scene.add(sensorGroup);
    sensorGroupRef.current = sensorGroup;

    // 10. Rockfall Boulders (Instanced particles)
    const rockCount = 45;
    const rockGeo = new THREE.DodecahedronGeometry(0.35, 1);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x7c7c7c,
      roughness: 0.9,
      metalness: 0.1,
    });
    const rockInstanced = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const dummy = new THREE.Object3D();
    const rockVelocities: { x: number; y: number; z: number; rX: number; rY: number }[] = [];

    for (let i = 0; i < rockCount; i++) {
      const rx = (Math.random() - 0.5) * 16;
      const rz = -6 - Math.random() * 4;
      const ry = 8 + Math.random() * 4;
      dummy.position.set(rx, ry, rz);
      dummy.scale.setScalar(0.6 + Math.random() * 0.9);
      dummy.updateMatrix();
      rockInstanced.setMatrixAt(i, dummy.matrix);

      rockVelocities.push({
        x: (Math.random() - 0.5) * 0.03,
        y: -0.04 - Math.random() * 0.05,
        z: 0.06 + Math.random() * 0.06,
        rX: Math.random() * 0.05,
        rY: Math.random() * 0.05,
      });
    }
    rockInstanced.instanceMatrix.needsUpdate = true;
    scene.add(rockInstanced);
    rockParticlesRef.current = rockInstanced;

    // 11. Mouse drag orbit interaction handlers
    const handleMouseDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      prevMousePos.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const deltaX = e.clientX - prevMousePos.current.x;
      const deltaY = e.clientY - prevMousePos.current.y;
      prevMousePos.current = { x: e.clientX, y: e.clientY };

      const s = cameraSphericalRef.current;
      s.theta -= deltaX * 0.008;
      s.phi = Math.max(0.15, Math.min(Math.PI / 2 - 0.05, s.phi - deltaY * 0.008));
      updateCameraPosition();
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const s = cameraSphericalRef.current;
      s.radius = Math.max(12, Math.min(48, s.radius + e.deltaY * 0.03));
      updateCameraPosition();
    };

    container.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    container.addEventListener('wheel', handleWheel, { passive: false });

    // 12. Animation Loop
    let clock = new THREE.Clock();
    const animate = () => {
      reqAnimRef.current = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsedTime = clock.getElapsedTime();

      // Slow gentle auto-rotation when user is not actively dragging
      if (!isDraggingRef.current) {
        cameraSphericalRef.current.theta += 0.0015;
        updateCameraPosition();
      }

      // Animate pulsing water table
      if (waterTableMeshRef.current) {
        waterTableMeshRef.current.position.y =
          4.2 + (sector.soilMoisturePercent / 100) * 2.0 + Math.sin(elapsedTime * 2) * 0.08;
      }

      // Animate tumbling rockfall if active
      if (rockfallActive && rockParticlesRef.current) {
        const mesh = rockParticlesRef.current;
        for (let i = 0; i < rockCount; i++) {
          mesh.getMatrixAt(i, dummy.matrix);
          dummy.position.setFromMatrixPosition(dummy.matrix);

          const vel = rockVelocities[i];
          dummy.position.x += vel.x;
          dummy.position.y += vel.y;
          dummy.position.z += vel.z;
          dummy.rotation.x += vel.rX;
          dummy.rotation.y += vel.rY;

          // Reset when rocks reach bottom of ravine
          if (dummy.position.y < 1.0 || dummy.position.z > 10) {
            dummy.position.x = (Math.random() - 0.5) * 16;
            dummy.position.y = 8 + Math.random() * 4;
            dummy.position.z = -6 - Math.random() * 4;
          }

          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    // Resize observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width: newW, height: newH } = entry.contentRect;
        if (newW > 0 && newH > 0 && rendererRef.current && cameraRef.current) {
          cameraRef.current.aspect = newW / newH;
          cameraRef.current.updateProjectionMatrix();
          rendererRef.current.setSize(newW, newH);
        }
      }
    });
    resizeObserver.observe(container);

    return () => {
      if (reqAnimRef.current) cancelAnimationFrame(reqAnimRef.current);
      resizeObserver.disconnect();
      container.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      container.removeEventListener('wheel', handleWheel);
      renderer.dispose();
      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }
    };
  }, [sector.id, isWireframe, sector.slopeAngleDeg, sector.soilMoisturePercent]);

  // Update camera position helper
  const updateCameraPosition = () => {
    if (!cameraRef.current) return;
    const { radius, theta, phi } = cameraSphericalRef.current;
    const x = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);
    const z = radius * Math.sin(phi) * Math.cos(theta);
    cameraRef.current.position.set(x, y + 4, z);
    cameraRef.current.lookAt(0, 4.5, 0);
  };

  // View presets
  const handleSetView = (view: 'overview' | 'slip_plane' | 'sensors' | 'rockfall') => {
    setActiveView(view);
    if (view === 'overview') {
      cameraSphericalRef.current = { radius: 28, theta: 0.8, phi: 1.1 };
      setRockfallActive(threatLevel === 'CRITICAL');
    } else if (view === 'slip_plane') {
      cameraSphericalRef.current = { radius: 20, theta: Math.PI / 2, phi: 1.3 };
      setShowSlipPlane(true);
    } else if (view === 'sensors') {
      cameraSphericalRef.current = { radius: 16, theta: -0.4, phi: 0.9 };
      setShowSensors(true);
    } else if (view === 'rockfall') {
      cameraSphericalRef.current = { radius: 22, theta: 0.2, phi: 1.25 };
      setRockfallActive(true);
    }
    updateCameraPosition();
  };

  // Toggle visibility effects
  useEffect(() => {
    if (slipPlaneMeshRef.current) {
      slipPlaneMeshRef.current.visible = showSlipPlane;
    }
  }, [showSlipPlane]);

  useEffect(() => {
    if (waterTableMeshRef.current) {
      waterTableMeshRef.current.visible = showWaterTable;
    }
  }, [showWaterTable]);

  useEffect(() => {
    if (sensorGroupRef.current) {
      sensorGroupRef.current.visible = showSensors;
    }
  }, [showSensors]);

  return (
    <div className="relative w-full h-full min-h-[440px] flex flex-col bg-slate-950/80 rounded-xl border border-slate-800/80 overflow-hidden shadow-2xl backdrop-blur-md">
      {/* 3D Canvas Container */}
      <div
        ref={mountRef}
        className="w-full flex-1 cursor-grab active:cursor-grabbing select-none"
        title="Click and drag to rotate 3D mountain. Scroll to zoom."
      />

      {/* Top HUD Overlay */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-700/70 rounded-lg px-3 py-1.5 shadow-lg backdrop-blur-md pointer-events-auto">
          <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
          <span className="text-xs font-mono-tech uppercase tracking-wider text-slate-300">
            3D Geotechnical FEM Model
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono-tech">
            {sector.slopeAngleDeg}° Slope • FoS {sector.factorOfSafety}
          </span>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto bg-slate-900/80 p-1 rounded-lg border border-slate-800 backdrop-blur-md">
          <button
            onClick={() => handleSetView('overview')}
            className={`px-2.5 py-1 text-xs rounded transition-all font-medium flex items-center gap-1 ${
              activeView === 'overview'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Camera className="w-3 h-3" /> Overview
          </button>
          <button
            onClick={() => handleSetView('slip_plane')}
            className={`px-2.5 py-1 text-xs rounded transition-all font-medium flex items-center gap-1 ${
              activeView === 'slip_plane'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <AlertTriangle className="w-3 h-3 text-rose-400" /> Slip Plane
          </button>
          <button
            onClick={() => handleSetView('sensors')}
            className={`px-2.5 py-1 text-xs rounded transition-all font-medium flex items-center gap-1 ${
              activeView === 'sensors'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Radio className="w-3 h-3 text-cyan-400" /> Sensors
          </button>
          <button
            onClick={() => handleSetView('rockfall')}
            className={`px-2.5 py-1 text-xs rounded transition-all font-medium flex items-center gap-1 ${
              activeView === 'rockfall' || rockfallActive
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Layers className="w-3 h-3 text-amber-400" /> Rockfall Sim
          </button>
        </div>
      </div>

      {/* Bottom Layer Control Strip */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-700/60 rounded-lg px-2.5 py-1.5 shadow-md pointer-events-auto backdrop-blur-md">
          <span className="text-[11px] font-mono-tech text-slate-400 uppercase mr-1">Layers:</span>
          <button
            onClick={() => setShowSlipPlane(!showSlipPlane)}
            className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
              showSlipPlane
                ? 'bg-rose-950/70 border-rose-600 text-rose-300'
                : 'bg-slate-800 border-slate-700 text-slate-500'
            }`}
          >
            Shear Plane
          </button>
          <button
            onClick={() => setShowWaterTable(!showWaterTable)}
            className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
              showWaterTable
                ? 'bg-blue-950/70 border-blue-600 text-blue-300'
                : 'bg-slate-800 border-slate-700 text-slate-500'
            }`}
          >
            Water Table ({sector.soilMoisturePercent}%)
          </button>
          <button
            onClick={() => setShowSensors(!showSensors)}
            className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
              showSensors
                ? 'bg-cyan-950/70 border-cyan-600 text-cyan-300'
                : 'bg-slate-800 border-slate-700 text-slate-500'
            }`}
          >
            Telemetry Nodes
          </button>
          <button
            onClick={() => setIsWireframe(!isWireframe)}
            className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
              isWireframe
                ? 'bg-emerald-950/70 border-emerald-600 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-500'
            }`}
          >
            Mesh Grid
          </button>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1 text-[11px] font-mono-tech text-slate-400 pointer-events-auto backdrop-blur-md flex items-center gap-2">
          <span>🎮 Orbit: Left-drag</span>
          <span>•</span>
          <span>Zoom: Wheel</span>
        </div>
      </div>
    </div>
  );
};
