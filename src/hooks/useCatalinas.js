import { useEffect, useState } from "react";
import { getCatalinas } from "../services/catalinaService";

export const DEFAULT_HELADOS = [
  {
    _id: 'helado_artesanal_coco',
    nombre: 'Helado Artesanal de Coco',
    descripcion: 'Cremoso helado artesanal con coco rallado natural.',
    categoria: 'helados',
    precio: 2.50,
    disponible: true,
    tipoVenta: 'ambos',
    sabores: ['Coco', 'Mantecado', 'Chocolate', 'Fresa', 'Galleta Oreo', 'Ron con Pasas'],
    presentaciones: [
      { id: 'paleta', nombre: 'Paleta', precio: 1.50 },
      { id: 'vasito', nombre: 'Vasito', precio: 2.00 },
      { id: 'tina', nombre: 'Tina', precio: 2.50 },
      { id: 'litro', nombre: 'Litro', precio: 6.00 },
    ]
  },
  {
    _id: 'helado_artesanal_chocolate',
    nombre: 'Helado Artesanal de Chocolate',
    descripcion: 'Intenso helado de cacao artesanal premium.',
    categoria: 'helados',
    precio: 2.50,
    disponible: true,
    tipoVenta: 'ambos',
    sabores: ['Chocolate', 'Coco', 'Mantecado', 'Fresa', 'Galleta Oreo', 'Ron con Pasas'],
    presentaciones: [
      { id: 'paleta', nombre: 'Paleta', precio: 1.50 },
      { id: 'vasito', nombre: 'Vasito', precio: 2.00 },
      { id: 'tina', nombre: 'Tina', precio: 2.50 },
      { id: 'litro', nombre: 'Litro', precio: 6.00 },
    ]
  },
  {
    _id: 'helado_artesanal_mantecado',
    nombre: 'Helado Artesanal Mantecado',
    descripcion: 'Clásico helado cremoso de receta tradicional.',
    categoria: 'helados',
    precio: 2.50,
    disponible: true,
    tipoVenta: 'ambos',
    sabores: ['Mantecado', 'Chocolate', 'Fresa', 'Coco', 'Galleta Oreo', 'Ron con Pasas'],
    presentaciones: [
      { id: 'paleta', nombre: 'Paleta', precio: 1.50 },
      { id: 'vasito', nombre: 'Vasito', precio: 2.00 },
      { id: 'tina', nombre: 'Tina', precio: 2.50 },
      { id: 'litro', nombre: 'Litro', precio: 6.00 },
    ]
  }
];

export function useCatalinas() {
  const [catalinas, setCatalinas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCatalinas = async () => {
      try {
        const data = await getCatalinas();
        const normalizedData = Array.isArray(data) ? data.map(item => ({
          ...item,
          categoria: item.categoria || 'catalinas'
        })) : [];

        // Integración de helados si no existen en los resultados
        const hasHelados = normalizedData.some(item => item.categoria === 'helados');
        const finalProducts = hasHelados ? normalizedData : [...normalizedData, ...DEFAULT_HELADOS];

        setCatalinas(finalProducts);
      } catch (error) {
        console.error('Error cargando catalinas/productos:', error);
        setCatalinas(DEFAULT_HELADOS);
      } finally {
        setLoading(false);
      }
    };
    loadCatalinas();
  }, []);

  return { catalinas, setCatalinas, loading };
}
