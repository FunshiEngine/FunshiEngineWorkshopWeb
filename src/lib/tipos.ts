/** Formas de lo que devuelve la API (ver el README de FunshiEngineWorkshopAPI). */
import type { Tipo } from './formato';

export interface Imagen {
  url: string;
  ancho: number;
  alto: number;
}

export interface Item {
  id: string;
  slug: string;
  tipo: Tipo;
  titulo: string;
  resumen: string;
  etiquetas: string[];
  creador: { id: string | null; usuario: string | null; nombre: string; avatar_url: string | null };
  precio_centavos: number;
  moneda: string;
  descargas: number;
  miniatura_url: string | null;
  miniatura: Imagen | null;
  publicada: string | null;
  actualizada: string;
  ultima: { id: string; version: string; rango_motor: string; plataformas: string[]; codigo_nativo: boolean; mod_id: string | null } | null;
}

export interface Catalogo {
  items: Item[];
  pagina: number;
  por_pagina: number;
  total: number;
}

export interface Publicacion extends Item {
  descripcion: string;
  capturas: Imagen[];
  versiones: {
    id: string;
    version: string;
    rango_motor: string;
    plataformas: string[];
    licencia: string;
    licencia_texto: string;
    notas: string;
    tamano: number;
    sha256: string;
    codigo_nativo: boolean;
    mod_id: string | null;
    dependencias: { id: string; versionMin: string; requerida: boolean }[];
    creada: string;
  }[];
}
