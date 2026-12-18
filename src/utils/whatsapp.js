export function generateWhatsAppLink(cart = [], phone = '', notas = '') {
  const base = `https://wa.me/${phone}`.replace(/\D/g, '');
  if (!phone || cart.length === 0) return null;

  const lines = [];
  lines.push('Pedido desde Catalinas de Ildefonso');
  lines.push('');
  cart.forEach((item) => {
    const name = item.nombre || item.rawNombre || item.producto || 'Producto';
    const qty = item.cantidad || 1;
    const price = item.precio ? `$${Number(item.precio).toFixed(2)}` : '';
    lines.push(`${qty} x ${name} ${price}`.trim());
  });

  const total = cart.reduce((s, it) => s + (Number(it.precio || 0) * (it.cantidad || 1)), 0);
  lines.push('');
  lines.push(`Total: $${total.toFixed(2)}`);
  if (notas) {
    lines.push('');
    lines.push(`Notas: ${notas}`);
  }

  const text = encodeURIComponent(lines.join('\n'));
  return `${base}?text=${text}`;
}
