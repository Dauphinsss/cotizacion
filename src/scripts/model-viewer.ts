import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

type Hotspot = {
	pos: [number, number, number];
	label: string;
	model: string;
	area: string;
	detalle: string;
	features: string[];
};

const WHATSAPP = ['59172776768', '59160350420'];

const CASA_PRECIO = 'Bs. 685.000';
const CASA_DATOS = '3 dorm. · 2 baños · 145 m²';

const HOTSPOTS: Hotspot[] = [
	{
		pos: [0.0, 0.15, 0.25],
		label: 'Sala principal',
		model: '/living_room.glb',
		area: '32 m²',
		detalle: 'Ambiente social · luz natural',
		features: [
			'Piso flotante de alta resistencia',
			'Ventanal panorámico al frente',
			'Iluminación LED empotrada',
			'Acabados premium en muros',
		],
	},
	{
		pos: [-0.25, 0.1, -0.1],
		label: 'Dormitorio',
		model: '/room_blank.glb',
		area: '24 m²',
		detalle: 'Suite · clóset empotrado',
		features: [
			'Clóset empotrado de melamina',
			'Doble ventana con cortinado',
			'Toma de datos y red incluida',
			'Pintura lavable antihongos',
		],
	},
	{
		pos: [0.28, 0.1, -0.15],
		label: 'Cocina',
		model: '/cocina_melamina.glb',
		area: '18 m²',
		detalle: 'Muebles de melamina · mesón',
		features: [
			'Muebles de melamina alto y bajo',
			'Mesón de granito natural',
			'Instalación para gas y campana',
			'Grifería monocomando importada',
		],
	},
];

export function mountModelViewer(container: HTMLElement, modelUrl = '/234.glb'): () => void {
	const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 1000);

	const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.setClearColor(0x000000, 0);
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.15;
	// El canvas se atenúa/aclara y escala con CSS para que el cambio de modelo
	// sea suave (fade simple entre cuartos; zoom al entrar/salir de la casa).
	renderer.domElement.style.transition = reduce
		? 'none'
		: 'opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1), transform 0.55s cubic-bezier(0.4, 0, 0.2, 1)';
	renderer.domElement.style.opacity = '1';
	renderer.domElement.style.transformOrigin = 'center center';
	container.appendChild(renderer.domElement);

	const root = new THREE.Group();
	scene.add(root);

	// Estado de la transición entre modelos: 0 = recién aparecido, 1 = asentado.
	// Se anima en el tick para dar una entrada con leve elevación y escala.
	let intro = 1;
	const cnv = renderer.domElement.style;
	const setCanvas = (opacity: number, scale = 1) => {
		if (reduce) return;
		cnv.opacity = String(opacity);
		cnv.transform = `scale(${scale})`;
	};
	type Transition = 'fade' | 'zoom-in' | 'zoom-out';

	scene.add(new THREE.HemisphereLight(0xfff4dc, 0x172033, 1.5));

	const key = new THREE.DirectionalLight(0xffe2a3, 2.4);
	key.position.set(6, 8, 7);
	scene.add(key);

	const fill = new THREE.DirectionalLight(0x8fa8ff, 0.8);
	fill.position.set(-7, 4, -5);
	scene.add(fill);

	const loader = new GLTFLoader();
	const draco = new DRACOLoader();
	draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
	loader.setDRACOLoader(draco);

	let targetRotY = -0.25;
	let curRotY = -0.25;
	// Inclinación vertical del edificio (exterior). Se permite mirar desde el
	// costado hacia arriba (ver el techo), pero NO por debajo del edificio.
	let targetRotX = 0;
	let curRotX = 0;
	const ROT_X_MIN = -0.05; // casi nada hacia abajo: evita ver por debajo
	const ROT_X_MAX = 1.05; // hasta ~60° para mirar desde arriba
	let dragging = false;
	let lastX = 0;
	let lastY = 0;
	let visible = true;

	let current: THREE.Object3D | null = null;
	let radius = 1;

	let targetYaw = 0;
	let targetPitch = 0;
	let curYaw = 0;
	let curPitch = 0;
	const fpPos = new THREE.Vector3();

	type Mode = 'exterior' | 'interior';
	let mode: Mode = 'exterior';

	const loadingEl = container.querySelector<HTMLElement>('.model-loading');

	const centerModel = (obj: THREE.Object3D) => {
		root.rotation.set(0, 0, 0);
		root.scale.setScalar(1);
		root.position.set(0, 0, 0);
		obj.position.set(0, 0, 0);
		root.updateMatrixWorld(true);

		const box = new THREE.Box3().setFromObject(obj);
		if (box.isEmpty()) return;

		const center = box.getCenter(new THREE.Vector3());
		radius = box.getBoundingSphere(new THREE.Sphere()).radius || 1;
		obj.position.copy(center).negate();
		root.updateMatrixWorld(true);
	};

	const frameCamera = () => {
		const ZOOM = mode === 'exterior' ? 1.15 : 0.5;
		const ANGLE = new THREE.Vector3(0.5, 0.38, 1);

		const fovV = (camera.fov * Math.PI) / 180;
		const fovH = 2 * Math.atan(Math.tan(fovV / 2) * camera.aspect);
		const fitFov = Math.min(fovV, fovH);
		const distance = (radius / Math.sin(fitFov / 2)) * ZOOM;

		const dir = ANGLE.clone().normalize();
		camera.position.copy(dir).multiplyScalar(distance);
		camera.lookAt(0, 0, 0);
		camera.near = Math.max(0.01, distance - radius * 2);
		camera.far = distance + radius * 4;
		camera.updateProjectionMatrix();
	};

	const setupInterior = () => {
		if (!current) return;
		const box = new THREE.Box3().setFromObject(current);
		const size = box.getSize(new THREE.Vector3());

		const eye = box.min.y + size.y * 0.5;
		fpPos.set(0, eye, 0);

		targetYaw = 0;
		targetPitch = 0;
		curYaw = 0;
		curPitch = 0;

		// El fov es vertical: en pantallas verticales (celular) un fov bajo solo
		// muestra una franja con mucho techo/piso. Lo ampliamos según el aspecto
		// para que en portrait se vea la habitación, no solo el techo.
		const aspect = camera.aspect || 1;
		camera.fov = aspect < 1 ? Math.min(95, 70 / aspect) : 70;
		camera.near = 0.01;
		camera.far = Math.max(size.x, size.y, size.z) * 4;
		camera.updateProjectionMatrix();
	};

	const loadModel = (url: string, onReady?: () => void, transition: Transition = 'fade') => {
		const isFirst = !current;
		container.classList.remove('is-loaded');
		// Solo en la primerísima carga mostramos un aviso discreto; en los cambios
		// posteriores la transición cubre el vacío y un "Cargando 100%" se ve feo.
		if (loadingEl) loadingEl.textContent = isFirst ? 'Cargando…' : '';

		// Escala de salida del modelo actual y escala de entrada del nuevo, según
		// el tipo de transición. zoom-in = entrar a la casa; zoom-out = salir.
		const OUT_SCALE = transition === 'zoom-in' ? 2.2 : transition === 'zoom-out' ? 0.62 : 1;
		const IN_SCALE = transition === 'zoom-in' ? 1.35 : transition === 'zoom-out' ? 1.3 : 1;

		// Transición de ENTRADA del nuevo modelo (siempre suave).
		const TRANS_CSS =
			'opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1), transform 0.55s cubic-bezier(0.4, 0, 0.2, 1)';
		// Transición de SALIDA. En zoom-in, el modelo debe ACERCARSE visible y
		// recién desvanecerse al final: por eso el opacity lleva un retardo y el
		// transform dura más. Así se percibe "entrar a la casa", no un fundido.
		const OUT_TRANS =
			transition === 'zoom-in'
				? 'opacity 0.32s ease-in 0.26s, transform 0.6s cubic-bezier(0.5, 0, 0.75, 0)'
				: transition === 'zoom-out'
					? 'opacity 0.34s ease-in 0.18s, transform 0.5s cubic-bezier(0.5, 0, 0.75, 0)'
					: TRANS_CSS;
		const hadModel = !!current;
		if (hadModel && !reduce) {
			// Aseguramos la transición de salida activa para que el zoom se vea.
			cnv.transition = OUT_TRANS;
			setCanvas(0, OUT_SCALE);
		}
		const fadeStart = performance.now();
		// La salida debe verse: esperamos al menos la duración de la transición
		// aunque el modelo cargue antes.
		// El swap espera a que la salida se vea (el zoom-in dura algo más por el
		// retardo del opacity).
		const FADE_MS = reduce ? 0 : transition === 'fade' ? 320 : transition === 'zoom-in' ? 560 : 480;

		const swapIn = (gltf: { scene: THREE.Object3D }) => {
			if (current) {
				root.remove(current);
				disposeObject(current);
			}
			current = gltf.scene;
			root.add(current);
			current.traverse((o) => {
				if (!(o instanceof THREE.Mesh)) return;
				o.castShadow = false;
				o.receiveShadow = false;
				const mats = Array.isArray(o.material) ? o.material : [o.material];
				for (const m of mats) {
					if (m && 'envMapIntensity' in m) (m as THREE.MeshStandardMaterial).envMapIntensity = 1.3;
					if (m) m.needsUpdate = true;
				}
			});
			centerModel(current);
			targetRotY = -0.25;
			curRotY = -0.25;
			targetRotX = 0;
			curRotX = 0;
			root.rotation.set(0, 0, 0);

			if (mode === 'interior') {
				setupInterior();
			} else {
				camera.fov = 35;
				frameCamera();
			}
			container.classList.add('is-loaded');
			// Lanza la entrada animada (elevación + escala 3D) desde el estado inicial.
			intro = reduce ? 1 : 0;
			if (reduce) {
				setCanvas(1, 1);
				onReady?.();
				return;
			}
			// Coloca el canvas en su pose de entrada (transparente y escalado) SIN
			// transición, pinta el primer frame, y en el frame siguiente dispara la
			// transición hacia opacity 1 / scale 1. Así arranca limpia y no "salta".
			cnv.transition = 'none';
			setCanvas(0, IN_SCALE);
			renderer.render(scene, camera);
			// Forzar un reflow para que el navegador "fije" la pose inicial
			// (opacity 0 / IN_SCALE) ANTES de reactivar la transición. Sin esto el
			// cambio al estado final se colapsa en un solo paso y no se anima.
			void renderer.domElement.offsetHeight;
			cnv.transition = TRANS_CSS;
			requestAnimationFrame(() => setCanvas(1, 1));
			onReady?.();
		};

		loader.load(
			url,
			(gltf) => {
				// Espera a que el fade-out termine (si había modelo) para que el
				// cambio no se vea "en seco" cuando la carga es instantánea.
				const elapsed = performance.now() - fadeStart;
				const wait = hadModel ? Math.max(0, FADE_MS - elapsed) : 0;
				if (wait > 0) setTimeout(() => swapIn(gltf), wait);
				else swapIn(gltf);
			},
			undefined,
			(err) => {
				if (loadingEl) loadingEl.textContent = 'No se pudo cargar el modelo 3D.';
				console.error(err);
			}
		);
	};

	const hotspotLayer = document.createElement('div');
	hotspotLayer.className = 'model-hotspots';
	container.appendChild(hotspotLayer);

	type HotspotEl = { el: HTMLButtonElement; world: THREE.Vector3 };
	const hotspotEls: HotspotEl[] = [];

	const buildHotspots = () => {
		hotspotLayer.innerHTML = '';
		hotspotEls.length = 0;
		if (!current || mode !== 'exterior') return;

		const box = new THREE.Box3().setFromObject(current);
		const size = box.getSize(new THREE.Vector3());

		for (const hs of HOTSPOTS) {
			const world = new THREE.Vector3(hs.pos[0] * size.x, hs.pos[1] * size.y, hs.pos[2] * size.z);
			const btn = document.createElement('button');
			btn.className = 'hotspot';
			btn.type = 'button';
			btn.innerHTML = `<span class="hotspot-dot">+</span><span class="hotspot-label">${hs.label}</span>`;
			btn.addEventListener('pointerdown', (e) => {
				e.stopPropagation();
				e.preventDefault();
				openInterior(hs);
			});
			hotspotLayer.appendChild(btn);
			hotspotEls.push({ el: btn, world });
		}
	};

	const projected = new THREE.Vector3();
	const updateHotspots = () => {
		if (mode !== 'exterior' || !hotspotEls.length) return;
		const rect = container.getBoundingClientRect();
		const camDir = new THREE.Vector3();
		camera.getWorldDirection(camDir);

		for (const { el, world } of hotspotEls) {
			projected.copy(world).applyMatrix4(root.matrixWorld);
			const toPoint = projected.clone().sub(camera.position);
			const facing = toPoint.dot(camDir) > 0;

			projected.project(camera);
			const x = (projected.x * 0.5 + 0.5) * rect.width;
			const y = (-projected.y * 0.5 + 0.5) * rect.height;
			el.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
			el.style.display = facing ? 'flex' : 'none';
		}
	};

	const backBtn = container.querySelector<HTMLElement>('.model-exit');

	const infoPanel = document.createElement('div');
	infoPanel.className = 'room-info';
	container.appendChild(infoPanel);

	const fillInfo = (hs: Hotspot) => {
		const wa = WHATSAPP[Math.floor(Math.random() * WHATSAPP.length)];
		const msg = encodeURIComponent(`Hola, me interesa esta casa (${CASA_PRECIO}). Estoy viendo el ambiente "${hs.label}". ¿Me das más información?`);
		const tabs = HOTSPOTS.map((h) => {
			const active = h.label === hs.label ? ' is-active' : '';
			return `<button type="button" class="room-tab${active}" data-room="${h.label}">${h.label}</button>`;
		}).join('');
		const waIcon = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 018.413 3.488 11.82 11.82 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.978-1.215zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.247-.694.247-1.289.173-1.413z"/></svg>`;
		infoPanel.innerHTML = `
			<button class="room-grab" type="button" aria-label="Mostrar u ocultar detalles del ambiente"></button>
			<div class="room-body">
				<div class="room-tabs">${tabs}</div>
				<h3 class="room-name">${hs.label}</h3>
				<div class="room-meta">
					<span class="room-area">${hs.detalle} · ${hs.area}</span>
				</div>
				<span class="room-eyebrow">Precio de la casa</span>
				<div class="room-meta room-meta-precio">
					<span class="room-price">${CASA_PRECIO}</span>
					<span class="room-area">${CASA_DATOS}</span>
				</div>
				<ul class="room-features">
					${hs.features.map((f) => `<li>${f}</li>`).join('')}
				</ul>
				<a class="room-cta" href="https://wa.me/${wa}?text=${msg}" target="_blank" rel="noopener">
					${waIcon}
					<span class="room-cta-text">Háblame por WhatsApp</span>
				</a>
			</div>
		`;
	};

	let currentRoom = '';

	infoPanel.addEventListener('pointerdown', (e) => {
		const target = e.target as HTMLElement;

		const cta = target.closest<HTMLAnchorElement>('.room-cta');
		if (cta) {
			e.stopPropagation();
			window.open(cta.href, '_blank', 'noopener');
			return;
		}

		// Asa: expande/colapsa la hoja inferior en móvil.
		const grab = target.closest<HTMLElement>('.room-grab');
		if (grab) {
			e.stopPropagation();
			e.preventDefault();
			infoPanel.classList.toggle('is-expanded');
			return;
		}

		const tab = target.closest<HTMLElement>('.room-tab');
		if (!tab) return;
		e.stopPropagation();
		e.preventDefault();
		const next = HOTSPOTS.find((h) => h.label === tab.dataset.room);
		if (next && next.label !== currentRoom) openInterior(next);
	});

	const openInterior = (hs: Hotspot) => {
		// Entrar desde el exterior = zoom-in (como si entraras a la casa).
		// Cambiar entre cuartos ya estando dentro = simple fundido.
		const transition: Transition = mode === 'exterior' ? 'zoom-in' : 'fade';
		mode = 'interior';
		currentRoom = hs.label;
		container.classList.add('is-interior');
		hotspotLayer.style.display = 'none';
		fillInfo(hs);
		loadModel(hs.model, undefined, transition);
	};

	const backToExterior = () => {
		if (mode !== 'interior') return;
		mode = 'exterior';
		container.classList.remove('is-interior');
		hotspotLayer.style.display = '';
		// Salir de la casa = zoom-out (te alejas y vuelves a ver el edificio).
		loadModel(modelUrl, buildHotspots, 'zoom-out');
	};

	backBtn?.addEventListener('pointerdown', (e) => {
		e.stopPropagation();
		e.preventDefault();
		backToExterior();
	});

	loadModel(modelUrl, buildHotspots);

	const onDown = (e: PointerEvent) => {
		dragging = true;
		lastX = e.clientX;
		lastY = e.clientY;
		container.setPointerCapture(e.pointerId);
	};
	const onMove = (e: PointerEvent) => {
		if (!dragging) return;
		const dx = e.clientX - lastX;
		const dy = e.clientY - lastY;
		lastX = e.clientX;
		lastY = e.clientY;

		if (mode === 'interior') {
			targetYaw -= dx * 0.005;
			targetPitch -= dy * 0.005;
			const lim = Math.PI / 2 - 0.05;
			targetPitch = Math.max(-lim, Math.min(lim, targetPitch));
		} else {
			targetRotY += dx * 0.01;
			// Arrastre vertical: inclina el edificio para verlo desde arriba,
			// con tope para no pasar por debajo.
			targetRotX += dy * 0.008;
			targetRotX = Math.max(ROT_X_MIN, Math.min(ROT_X_MAX, targetRotX));
		}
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

	const onKey = (e: KeyboardEvent) => {
		if (e.key === 'Escape') backToExterior();
	};
	window.addEventListener('keydown', onKey);

	const resize = () => {
		const rect = container.getBoundingClientRect();
		if (!rect.width || !rect.height) return;
		renderer.setSize(rect.width, rect.height, true);
		camera.aspect = rect.width / rect.height;
		camera.updateProjectionMatrix();
		if (current && mode === 'exterior') frameCamera();
		// En interior, reajustar el fov vertical al nuevo aspecto (clave en celular).
		if (current && mode === 'interior') {
			const aspect = camera.aspect || 1;
			camera.fov = aspect < 1 ? Math.min(95, 70 / aspect) : 70;
			camera.updateProjectionMatrix();
		}
	};
	const ro = new ResizeObserver(resize);
	ro.observe(container);
	resize();

	const io = new IntersectionObserver((entries) => (visible = entries[0].isIntersecting), {
		threshold: 0.05,
	});
	io.observe(container);

	const fpDir = new THREE.Vector3();
	const fpLook = new THREE.Vector3();

	let raf = 0;
	const tick = () => {
		raf = requestAnimationFrame(tick);
		if (!visible) return;

		if (mode === 'interior') {
			root.rotation.y = 0;
			if (!reduce && !dragging) targetYaw += 0.0008;
			curYaw += (targetYaw - curYaw) * 0.1;
			curPitch += (targetPitch - curPitch) * 0.1;
			camera.position.copy(fpPos);
			fpDir.set(
				Math.sin(curYaw) * Math.cos(curPitch),
				Math.sin(curPitch),
				Math.cos(curYaw) * Math.cos(curPitch)
			);
			fpLook.copy(fpPos).add(fpDir);
			camera.lookAt(fpLook);
		} else {
			if (!reduce && !dragging) targetRotY += 0.002;
			curRotY += (targetRotY - curRotY) * 0.08;
			curRotX += (targetRotX - curRotX) * 0.08;
			root.rotation.x = curRotX;
			root.rotation.y = curRotY;
			updateHotspots();
		}

		// Entrada suave del modelo recién cargado: una leve elevación + escala
		// que se asienta (intro 0 → 1). En interior no se escala para no mover
		// la cámara en primera persona.
		if (intro < 1) {
			intro = Math.min(1, intro + 0.035);
			const e = 1 - Math.pow(1 - intro, 3); // easeOutCubic
			if (mode === 'exterior') {
				const s = 0.92 + 0.08 * e;
				root.scale.setScalar(s);
				root.position.y = (1 - e) * radius * 0.1;
			} else {
				root.position.y = 0;
			}
		} else if (mode === 'exterior') {
			root.position.y = 0;
		}

		renderer.render(scene, camera);
	};
	tick();

	function disposeObject(obj: THREE.Object3D) {
		obj.traverse((o) => {
			if (!(o instanceof THREE.Mesh)) return;
			o.geometry?.dispose();
			const mats = Array.isArray(o.material) ? o.material : [o.material];
			mats.forEach((m) => m?.dispose());
		});
	}

	return () => {
		cancelAnimationFrame(raf);
		ro.disconnect();
		io.disconnect();
		container.removeEventListener('pointerdown', onDown);
		container.removeEventListener('pointermove', onMove);
		container.removeEventListener('pointerup', onUp);
		container.removeEventListener('pointercancel', onUp);
		window.removeEventListener('keydown', onKey);
		hotspotLayer.remove();
		infoPanel.remove();
		renderer.dispose();
		scene.traverse((obj) => {
			if (!(obj instanceof THREE.Mesh)) return;
			obj.geometry?.dispose();
			const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
			materials.forEach((material) => material.dispose());
		});
		renderer.domElement.remove();
		draco.dispose();
	};
}
