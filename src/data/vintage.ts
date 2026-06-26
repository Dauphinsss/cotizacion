export const PROYECTO = {
	nombre: 'Vintage Apartaments',
	ubicacion: 'Av. Uyuni esq. Potosí',
	ciudad: 'Cochabamba, Bolivia',
	pisos: 23,
	airbnb: true,
};

export const WHATSAPP = ['59172776768', '59160350420'];

export type Estado = 'disponible' | 'reservado' | 'vendido';

export type Depto = {
	id: string;
	tipo: string;
	plano: string;
	m2: number;
	dormitorios: number;
	banos: number;
	pisosTexto: string;
	orientacion: string;
	precio: number;
	estado: Estado;
	destacado?: boolean;
	features: string[];
};

const BASE_M2 = 8200;

const featuresBase = [
	'Acabados premium estilo industrial-vintage',
	'Ladrillo visto y pisos de madera',
	'Cocina equipada con muebles de melamina',
	'Listo para sistema Airbnb',
];

const mk = (
	id: string,
	tipo: string,
	plano: string,
	m2: number,
	dormitorios: number,
	banos: number,
	pisosTexto: string,
	orientacion: string,
	estado: Estado,
	extra: Partial<Depto> = {}
): Depto => ({
	id,
	tipo,
	plano: `/vintage/opt/planos/${plano}`,
	m2,
	dormitorios,
	banos,
	pisosTexto,
	orientacion,
	estado,
	precio: Math.round((m2 * BASE_M2) / 100) * 100,
	features: featuresBase,
	...extra,
});

export const DEPTOS: Depto[] = [
	mk('R', 'Monoambiente R', 'R.webp', 22.35, 1, 1, '15 a 23', 'Nor-Este', 'disponible'),
	mk('A', 'Tipo A · Monoambiente', 'A.webp', 25.75, 1, 1, '2 · 3 · 4 · 9', 'Nor-Este', 'vendido'),
	mk('S', 'Garzonier S', 'S.webp', 28.63, 1, 1, '15 a 23', 'Norte', 'disponible'),
	mk('B-1', 'Garzonier B', 'B-1.webp', 34.03, 1, 1, '2 a 6', 'Norte', 'reservado'),
	mk('B-2', 'Garzonier B', 'B-2.webp', 34.03, 1, 1, '2 a 11', 'Norte', 'disponible'),
	mk('H-1', 'Garzonier H', 'H-1.webp', 40.12, 1, 1, '15 a 23', 'Este', 'disponible'),
	mk('H-2', 'Garzonier H', 'H-2.webp', 40.12, 1, 1, '2 a 11', 'Este', 'disponible'),
	mk('G-1', 'Garzonier G', 'G-1.webp', 40.66, 1, 1, '15 a 23', 'Sud-Este', 'reservado'),
	mk('G-2', 'Garzonier G', 'G-2.webp', 40.66, 1, 1, '2 a 11', 'Sud-Este', 'disponible'),
	mk('I-1', 'Garzonier I', 'I-1.webp', 41.11, 1, 1, '15 a 23', 'Este', 'disponible'),
	mk('I-2', 'Garzonier I', 'I-2.webp', 41.11, 1, 1, '2 a 11', 'Este', 'vendido'),
	mk('D-1', 'Garzonier D', 'D-1.webp', 52.57, 1, 1, '15 a 23', 'Potosí Oeste', 'disponible'),
	mk('D-2', 'Garzonier D', 'D-2.webp', 52.57, 1, 1, '2 a 11', 'Oeste', 'reservado'),
	mk('E-1', 'Garzonier E', 'E-1.webp', 54.93, 1, 1, '15 a 23', 'Potosí Oeste', 'disponible'),
	mk('E-2', 'Garzonier E', 'E-2.webp', 54.93, 1, 1, '2 a 11', 'Oeste', 'disponible'),
	mk('T', 'Tipo T', 'T.webp', 62.88, 2, 1, '15 a 23', 'Potosí Nor-Oeste', 'reservado'),
	mk('C', 'Tipo C', 'C.webp', 71.83, 2, 1, '2 a 11', 'Nor-Oeste', 'disponible'),
	mk('F-1', 'Tipo F · Esquina', 'F-1.webp', 98.07, 2, 1, '15 a 23', 'Plena esquina', 'disponible', {
		destacado: true,
		features: [
			'Departamento de esquina con doble fachada',
			'Dos balcones y vestidor independiente',
			'Acabados premium estilo industrial-vintage',
			'Listo para sistema Airbnb',
		],
	}),
	mk('F-2', 'Tipo F · Esquina', 'F-2.webp', 98.07, 2, 1, '2 a 9 · 11', 'Sud-Oeste', 'disponible', {
		destacado: true,
		features: [
			'Departamento de esquina con doble fachada',
			'Dos balcones y vestidor independiente',
			'Acabados premium estilo industrial-vintage',
			'Listo para sistema Airbnb',
		],
	}),
];

export const AMENIDADES = [
	{
		img: '/vintage/opt/amenidades/lounge.webp',
		icon: 'lucide:waves',
		t: 'Lounge & terraza panorámica',
		d: 'Piscina interior climatizada con vista a la ciudad y zona de descanso en altura.',
	},
	{
		img: '/vintage/opt/amenidades/cowork.webp',
		icon: 'lucide:laptop',
		t: 'Espacio Co-Work',
		d: 'Área de trabajo compartida con cafetería, ideal para quienes trabajan desde casa.',
	},
	{
		img: '/vintage/opt/amenidades/gym.webp',
		icon: 'lucide:dumbbell',
		t: 'Gimnasio equipado',
		d: 'Equipos de cardio y fuerza con vista panorámica, sin salir del edificio.',
	},
	{
		img: '/vintage/opt/amenidades/lobby.webp',
		icon: 'lucide:building-2',
		t: 'Lobby de recepción',
		d: 'Recepción con atención y seguridad, la primera impresión de un edificio premium.',
	},
	{
		img: '/vintage/opt/amenidades/parking.webp',
		icon: 'lucide:car',
		t: 'Estacionamiento privado',
		d: 'Parqueo subterráneo con acceso por ascensor directo a cada piso.',
	},
];

export const INTERIORES = [
	{ img: '/vintage/opt/interiores/sala.webp', t: 'Sala de estar' },
	{ img: '/vintage/opt/interiores/cocina.webp', t: 'Cocina con vista' },
	{ img: '/vintage/opt/interiores/dormitorio.webp', t: 'Dormitorio principal' },
	{ img: '/vintage/opt/interiores/bano.webp', t: 'Baño vintage' },
	{ img: '/vintage/opt/interiores/terraza.webp', t: 'Terraza panorámica' },
];

export const EXTERIOR = ['/vintage/opt/exterior-1.webp', '/vintage/opt/exterior-2.webp'];
