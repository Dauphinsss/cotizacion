import * as THREE from 'three';

export function mountBuilding(container: HTMLElement): () => void {
	const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	const BRASS = 0xc9a24b;
	const BRASS_BRIGHT = 0xe3c074;
	const SLAB = 0x141a25;

	const scene = new THREE.Scene();
	scene.fog = new THREE.Fog(0x0a0e17, 22, 46);

	const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
	camera.lookAt(0, 0, 0);

	const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.setClearColor(0x000000, 0);
	container.appendChild(renderer.domElement);

	scene.add(new THREE.AmbientLight(0xffffff, 0.55));
	const key = new THREE.DirectionalLight(BRASS_BRIGHT, 1.1);
	key.position.set(8, 14, 10);
	scene.add(key);
	const rim = new THREE.DirectionalLight(0x5577aa, 0.5);
	rim.position.set(-10, 6, -8);
	scene.add(rim);

	const building = new THREE.Group();

	const FLOORS = 9;
	const FH = 1.15;
	const W = 5.2;
	const D = 4.0;
	const totalH = FLOORS * FH;

	const slabMat = new THREE.MeshStandardMaterial({
		color: SLAB,
		metalness: 0.4,
		roughness: 0.6,
		transparent: true,
		opacity: 0.92,
	});
	const edgeMat = new THREE.LineBasicMaterial({ color: BRASS, transparent: true, opacity: 0.9 });
	const edgeMatBright = new THREE.LineBasicMaterial({ color: BRASS_BRIGHT });
	const colMat = new THREE.MeshStandardMaterial({
		color: BRASS,
		metalness: 0.85,
		roughness: 0.35,
		emissive: BRASS,
		emissiveIntensity: 0.06,
	});

	// Losas de piso
	const slabGeo = new THREE.BoxGeometry(W, 0.08, D);
	const slabEdges = new THREE.EdgesGeometry(slabGeo);
	for (let i = 0; i <= FLOORS; i++) {
		const y = i * FH;
		const slab = new THREE.Mesh(slabGeo, slabMat);
		slab.position.y = y;
		building.add(slab);
		const line = new THREE.LineSegments(slabEdges, i === 0 || i === FLOORS ? edgeMatBright : edgeMat);
		line.position.y = y;
		building.add(line);
	}

	// Departamentos: cada piso es un volumen completo que se ilumina entero
	type Room = {
		fill: THREE.MeshStandardMaterial;
		glow: THREE.MeshBasicMaterial;
		light: THREE.PointLight;
	};
	const rooms: Room[] = [];
	const aptGeo = new THREE.BoxGeometry(W - 0.18, FH - 0.16, D - 0.18);
	for (let i = 0; i < FLOORS; i++) {
		const yc = i * FH + FH / 2;

		const fill = new THREE.MeshStandardMaterial({
			color: 0x0d121b,
			emissive: BRASS_BRIGHT,
			emissiveIntensity: 0,
			metalness: 0.2,
			roughness: 0.5,
			transparent: true,
			opacity: 0.04,
			side: THREE.DoubleSide,
			depthWrite: false,
		});
		const vol = new THREE.Mesh(aptGeo, fill);
		vol.position.set(0, yc, 0);
		building.add(vol);

		const glow = new THREE.MeshBasicMaterial({
			color: BRASS_BRIGHT,
			transparent: true,
			opacity: 0,
			side: THREE.BackSide,
			depthWrite: false,
		});
		const glowMesh = new THREE.Mesh(aptGeo, glow);
		glowMesh.scale.set(1.04, 1.02, 1.04);
		glowMesh.position.set(0, yc, 0);
		building.add(glowMesh);

		const light = new THREE.PointLight(BRASS_BRIGHT, 0, 5.5, 2);
		light.position.set(0, yc, 0);
		building.add(light);

		rooms.push({ fill, glow, light });
	}

	if (reduce) {
		for (const idx of [1, 4, 7]) {
			if (!rooms[idx]) continue;
			rooms[idx].fill.emissiveIntensity = 1.4;
			rooms[idx].fill.opacity = 0.5;
			rooms[idx].glow.opacity = 0.12;
			rooms[idx].light.intensity = 1.8;
		}
	}

	// Columnas
	const colGeo = new THREE.CylinderGeometry(0.07, 0.07, totalH, 10);
	const cols: [number, number][] = [
		[-W / 2, -D / 2],
		[W / 2, -D / 2],
		[-W / 2, D / 2],
		[W / 2, D / 2],
		[0, -D / 2],
		[0, D / 2],
	];
	for (const [x, z] of cols) {
		const col = new THREE.Mesh(colGeo, colMat);
		col.position.set(x, totalH / 2, z);
		building.add(col);
	}

	// Núcleo central
	const coreGeo = new THREE.BoxGeometry(1.3, totalH, 1.1);
	const core = new THREE.Mesh(
		coreGeo,
		new THREE.MeshStandardMaterial({
			color: 0x0e131d,
			metalness: 0.5,
			roughness: 0.5,
			transparent: true,
			opacity: 0.5,
		})
	);
	core.position.y = totalH / 2;
	building.add(core);
	const coreLine = new THREE.LineSegments(
		new THREE.EdgesGeometry(coreGeo),
		new THREE.LineBasicMaterial({ color: BRASS, transparent: true, opacity: 0.4 })
	);
	coreLine.position.y = totalH / 2;
	building.add(coreLine);

	// Montantes de fachada
	const mullionMat = new THREE.LineBasicMaterial({ color: BRASS, transparent: true, opacity: 0.28 });
	for (let i = 0; i < FLOORS; i++) {
		const y0 = i * FH + 0.06;
		const y1 = (i + 1) * FH - 0.06;
		const pts: THREE.Vector3[] = [];
		for (let k = 1; k < 5; k++) {
			const x = -W / 2 + (W * k) / 5;
			pts.push(new THREE.Vector3(x, y0, D / 2), new THREE.Vector3(x, y1, D / 2));
			pts.push(new THREE.Vector3(x, y0, -D / 2), new THREE.Vector3(x, y1, -D / 2));
		}
		for (let k = 1; k < 4; k++) {
			const z = -D / 2 + (D * k) / 4;
			pts.push(new THREE.Vector3(W / 2, y0, z), new THREE.Vector3(W / 2, y1, z));
			pts.push(new THREE.Vector3(-W / 2, y0, z), new THREE.Vector3(-W / 2, y1, z));
		}
		building.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mullionMat));
	}

	const antenna = new THREE.Mesh(
		new THREE.CylinderGeometry(0.02, 0.02, 1.6, 6),
		new THREE.MeshStandardMaterial({ color: BRASS_BRIGHT, emissive: BRASS_BRIGHT, emissiveIntensity: 0.4 })
	);
	antenna.position.y = totalH + 0.8;
	building.add(antenna);

	const ring = new THREE.Mesh(
		new THREE.RingGeometry(W * 0.8, W * 0.82, 64),
		new THREE.MeshBasicMaterial({ color: BRASS, transparent: true, opacity: 0.2, side: THREE.DoubleSide })
	);
	ring.rotation.x = -Math.PI / 2;
	ring.position.y = -0.04;
	building.add(ring);

	building.position.y = -totalH / 2;
	scene.add(building);

	// Arrastre + auto-rotación
	let targetRotY = -0.35;
	let curRotY = -0.35;
	let velY = 0;
	let dragging = false;
	let lastX = 0;
	let autoRotate = !reduce;

	const onDown = (e: PointerEvent) => {
		dragging = true;
		autoRotate = false;
		lastX = e.clientX;
		container.setPointerCapture(e.pointerId);
	};
	const onMove = (e: PointerEvent) => {
		if (!dragging) return;
		velY = (e.clientX - lastX) * 0.01;
		lastX = e.clientX;
		targetRotY += velY;
	};
	const onUp = (e: PointerEvent) => {
		dragging = false;
		try {
			container.releasePointerCapture(e.pointerId);
		} catch {}
	};
	container.addEventListener('pointerdown', onDown);
	container.addEventListener('pointermove', onMove);
	container.addEventListener('pointerup', onUp);
	container.addEventListener('pointercancel', onUp);

	// Reencuadre: el edificio COMPLETO siempre cabe y se ve centrado
	const frame = () => {
		const r = container.getBoundingClientRect();
		if (!r.width || !r.height) return;
		renderer.setSize(r.width, r.height, true);
		const aspect = r.width / r.height;
		camera.aspect = aspect;
		const vFov = (camera.fov * Math.PI) / 180;
		const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);

		// Radio esférico que envuelve TODO el edificio (incluye antena y base)
		const radius = Math.hypot(totalH / 2 + 1, Math.hypot(W, D) / 2) * 1.15;

		// Distancia para que ese radio entre por el eje vertical y el horizontal
		const distV = radius / Math.tan(vFov / 2);
		const distH = radius / Math.tan(hFov / 2);
		let dist = Math.max(distV, distH);

		// Vista frontal en móvil (estrecho), isométrica en desktop
		const frontal = aspect < 0.9;
		const dir = frontal
			? new THREE.Vector3(0.18, 0.12, 1).normalize()
			: new THREE.Vector3(0.55, 0.22, 1).normalize();
		camera.position.copy(dir.multiplyScalar(dist));
		camera.lookAt(0, 0, 0);
		camera.updateProjectionMatrix();
	};
	const ro = new ResizeObserver(frame);
	ro.observe(container);
	frame();

	let visible = true;
	const vis = new IntersectionObserver((es) => (visible = es[0].isIntersecting), { threshold: 0.05 });
	vis.observe(container);

	// Reflector: recorre los departamentos iluminando cada volumen entero
	const STEP = 1100;
	let activeRoom = 0;
	let stepStart = performance.now();
	const MAX_EMISSIVE = 1.7;
	const MAX_LIGHT = 2.4;

	const updateRooms = (now: number) => {
		if (now - stepStart >= STEP) {
			activeRoom = (activeRoom + 1) % FLOORS;
			stepStart = now;
		}
		const p = Math.min((now - stepStart) / STEP, 1);
		const env = Math.min(1, Math.sin((Math.min(p, 0.85) / 0.85) * Math.PI) * 1.6);
		for (let i = 0; i < rooms.length; i++) {
			const target = i === activeRoom ? env : 0;
			const r = rooms[i];
			r.fill.emissiveIntensity += (target * MAX_EMISSIVE - r.fill.emissiveIntensity) * 0.22;
			r.fill.opacity = 0.04 + (r.fill.emissiveIntensity / MAX_EMISSIVE) * 0.55;
			r.glow.opacity = (r.fill.emissiveIntensity / MAX_EMISSIVE) * 0.16;
			r.light.intensity += (target * MAX_LIGHT - r.light.intensity) * 0.22;
		}
	};

	let raf = 0;
	const tick = () => {
		raf = requestAnimationFrame(tick);
		if (!visible) return;
		const now = performance.now();
		if (autoRotate) targetRotY += 0.0024;
		if (!dragging) {
			targetRotY += velY;
			velY *= 0.94;
		}
		curRotY += (targetRotY - curRotY) * 0.08;
		building.rotation.y = curRotY;
		building.position.y = -totalH / 2 + Math.sin(now * 0.0006) * 0.12;
		if (!reduce) updateRooms(now);
		renderer.render(scene, camera);
	};
	tick();

	return () => {
		cancelAnimationFrame(raf);
		ro.disconnect();
		vis.disconnect();
		container.removeEventListener('pointerdown', onDown);
		container.removeEventListener('pointermove', onMove);
		container.removeEventListener('pointerup', onUp);
		container.removeEventListener('pointercancel', onUp);
		renderer.dispose();
		scene.traverse((o) => {
			const m = o as THREE.Mesh;
			if (m.geometry) m.geometry.dispose();
			const mat = m.material as THREE.Material | THREE.Material[] | undefined;
			if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
			else mat?.dispose();
		});
		renderer.domElement.remove();
	};
}
