import cloudinary from "cloudinary";
import streamifier from "streamifier";
import bcrypt from "bcryptjs";
import Order from "../models/order.js";
import User from "../models/user.js";
import { emitNewOrder, emitReceiptUploaded, emitOrderStatusChanged, emitOrderDeleted } from "../services/socketService.js";
import { calculatePaymentSettlement } from "../utils/paymentSettlement.js";

const { v2: cloudinaryV2 } = cloudinary;

export async function getAllOrders(req, res) {
  try {
    let pedidos;

    // El middleware 'protect' nos dió req.user
    if (req.user.role === "admin") {
      if (req.query.user) {
        pedidos = await Order.find({ user: req.query.user }).sort({ createdAt: -1 });
      } else {
        pedidos = await Order.find().sort({ createdAt: -1 });
      }
    } else {
      pedidos = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    }

    res.json(pedidos);
  } catch (error) {
    res.status(500).json({ mensaje: "Error al obtener los pedidos", error });
  }
}

function normalizeText(text = "") {
  return text.trim().toLowerCase();
}

function normalizeEmailName(text = "") {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
}

export async function createOrder(req, res) {
  try {
    const { tipoVenta, clienteNombre } = req.body;
    const rawTotalUSD = Number(req.body.total);
    const totalUSD = Math.round((rawTotalUSD + Number.EPSILON) * 100) / 100;
    const initialStatus = req.body.estado || req.body.estadoPedido || "Pendiente";
    if (!Number.isFinite(rawTotalUSD) || rawTotalUSD < 0) {
      return res.status(400).json({ mensaje: "El total del pedido debe estar expresado en USD." });
    }

    if (initialStatus === "Pago Completado") {
      return res.status(400).json({ mensaje: "Registra el pago por la ruta de confirmación de pago." });
    }

    let orderUserId = req.user.id;

    if (tipoVenta === "detal") {
      const nombreCliente = (clienteNombre || "").trim();

      if (!nombreCliente) {
        return res.status(400).json({ mensaje: "clienteNombre es requerido para ventas al detal" });
      }

      const normalizedNombre = normalizeText(nombreCliente);
      const existingUser = await User.findOne({
        nombre: { $regex: new RegExp(`^${normalizedNombre.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}$`, "i") },
      });

      if (existingUser) {
        orderUserId = existingUser._id;
      } else {
        const newUser = new User({
          nombre: nombreCliente,
          role: "cliente",
          createdByAdmin: true,
        });

        await newUser.save();
        orderUserId = newUser._id;
      }
    }

    const items = Array.isArray(req.body.items) ? req.body.items : [];
    const costoTotalProduccion = items.reduce((acc, item) => {
      const cantidad = Number(item.cantidad) || 0;
      const costo = Number(item.costoProduccion) || 0;
      return acc + costo * cantidad;
    }, 0);

    const orderData = {
      ...req.body,
      total: totalUSD,
      estado: initialStatus,
      pagado: 0,
      monedaPago: req.body.monedaPago || "N/A",
      montoRecibido: 0,
      tasaCambioPago: null,
      user: orderUserId,
      items,
      costoTotalProduccion,
    };

    if (req.user.role === "admin" && req.body.user) {
      orderData.user = req.body.user;
    }

    const nuevoPedido = new Order(orderData);
    await nuevoPedido.save();
    emitNewOrder(nuevoPedido);
    res.status(201).json(nuevoPedido);
  } catch (error) {
    res.status(400).json({ mensaje: "Error al crear el pedido", error });
  }
}

export async function updateOrder(req, res) {
  try {
    const { id } = req.params;
    const { estado, notas, urgente } = req.body; // Aceptamos 'estado', 'notas' o 'urgente'

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ mensaje: "Pedido no encontrado" });
    }

    const isAdmin = req.user.role === "admin";
    const isOwner = order.user.toString() === req.user.id;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ mensaje: "Acceso denegado. No eres el propietario de este pedido." });
    }

    if (estado === "Pago Completado") {
      return res.status(400).json({ mensaje: "Registra el pago por la ruta de confirmación de pago." });
    }

    if (!isAdmin && typeof estado !== "undefined") {
      if (estado !== "Cancelado") {
        return res.status(403).json({ mensaje: "Solo el administrador puede cambiar el estado a este valor." });
      }
      if (order.estado !== "Pendiente") {
        return res.status(403).json({ mensaje: "Solo se puede cancelar un pedido que aún esté pendiente." });
      }
    }

    const fieldsToUpdate = {};

    // Construimos el objeto de actualización dinámicamente
    // Si nos envían un 'estado', lo añadimos.
    if (estado) {
      fieldsToUpdate.estado = estado;
    }
    // Si nos envían 'notas', las añadimos.
    // (permitimos 'notas === ""' para poder borrar las notas)
    if (notas || notas === "") {
      fieldsToUpdate.notas = notas;
    }

    // Si nos envían 'urgente', lo añadimos (permitir tanto true como false)
    if (typeof urgente !== 'undefined') {
      fieldsToUpdate.urgente = Boolean(urgente);
    }

    // Si no nos enviaron nada para actualizar, devolvemos un error
    if (Object.keys(fieldsToUpdate).length === 0) {
      return res.status(400).json({ mensaje: "No hay campos para actualizar" });
    }

    const pedidoActualizado = await Order.findByIdAndUpdate(
      id,
      { $set: fieldsToUpdate }, // Usamos $set para actualizar solo estos campos
      { new: true }
    );

    if (!pedidoActualizado) {
      return res.status(404).json({ mensaje: "Pedido no encontrado" });
    }
    emitOrderStatusChanged(pedidoActualizado);
    res.json(pedidoActualizado);
  } catch (error) {
    res.status(500).json({ mensaje: "Error al actualizar el pedido", error });
  }
}

function uploadToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinaryV2.uploader.upload_stream(
      { folder: "comprobantes" },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
}

export async function registerPayment(req, res) {
  try {
    // 1. Busca el pedido primero
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ mensaje: "Pedido no encontrado" });
    }

    // 2. Nueva lógica de permisos
    const esAdmin = req.user.role === "admin";
    const esPropietario = order.user.toString() === req.user.id;

    // Si el usuario NO es admin Y NO es el propietario, se rechaza.
    if (!esAdmin && !esPropietario) {
      return res.status(403).json({
        mensaje: "Acceso denegado. No eres el propietario de este pedido.",
      });
    }

    if (order.estado === "Pago Completado" || order.estado === "Cancelado") {
      return res.status(409).json({
        mensaje: order.estado === "Cancelado"
          ? "No se puede registrar un pago para un pedido cancelado."
          : "Este pedido ya figura como pagado.",
      });
    }

    const methodValue = req.body.metodoPago;
    const isCash = methodValue === "Efectivo";
    const isDigital = [
      "Transferencia/Pago Móvil",
      "Transferencia / Pago Móvil",
      "Transferencia",
    ].includes(methodValue);

    if (!isCash && !isDigital) {
      return res.status(400).json({ mensaje: "Selecciona un método de pago válido." });
    }

    const currency = req.body.monedaPago;
    let settlement;
    try {
      settlement = calculatePaymentSettlement(order.total, currency, req.body.tasaCambioPago);
    } catch (error) {
      return res.status(400).json({ mensaje: error.message });
    }

    if (isDigital && !req.file) {
      return res.status(400).json({ mensaje: "Adjunta el comprobante del pago digital." });
    }

    const paymentFields = {
      metodoPago: isCash ? "Efectivo" : "Transferencia/Pago Móvil",
      monedaPago: currency,
      montoRecibido: settlement.amountReceived,
      tasaCambioPago: settlement.exchangeRate,
      pagado: settlement.amountUSD,
      estado: "Pago Completado",
    };

    if (isDigital) {
      const result = await uploadToCloudinary(req.file.buffer);
      paymentFields.comprobanteUrl = result.secure_url;
    }

    const pedido = await Order.findOneAndUpdate(
      { _id: req.params.id, estado: { $nin: ["Pago Completado", "Cancelado"] } },
      { $set: paymentFields },
      { new: true, runValidators: true }
    );

    if (!pedido) {
      const currentOrder = await Order.findById(req.params.id).select("estado");
      if (!currentOrder) return res.status(404).json({ mensaje: "Pedido no encontrado" });
      return res.status(409).json({
        mensaje: currentOrder.estado === "Cancelado"
          ? "No se puede registrar un pago para un pedido cancelado."
          : "Este pedido ya figura como pagado.",
      });
    }

    emitReceiptUploaded(pedido);
    res.json(pedido);
  } catch (error) {
    console.error("Error en registerPayment:", error);
    res.status(500).json({
      mensaje: "Error al registrar el pago",
      error: error.message || "Error desconocido",
    });
  }
}

export const uploadReceipt = registerPayment;

export async function deleteOrder(req, res) {
  try {
    const { id } = req.params;

    // Solo admin puede eliminar pedidos
    if (req.user.role !== "admin") {
      return res.status(403).json({ mensaje: "Acceso denegado. Solo administradores pueden eliminar pedidos." });
    }

    const pedidoEliminado = await Order.findByIdAndDelete(id);

    if (!pedidoEliminado) {
      return res.status(404).json({ mensaje: "Pedido no encontrado" });

    }
    emitOrderDeleted(pedidoEliminado);

    res.json({ mensaje: "Pedido eliminado exitosamente" });
  } catch (error) {
    res.status(500).json({ mensaje: "Error al eliminar el pedido", error });
  }
}

export async function migrarCostosViejos(req, res) {
  try {
    const pedidos = await Order.find();
    let actualizados = 0;

    for (let pedido of pedidos) {
      let seModifico = false;
      let costoTotalCalculado = 0;

      if (pedido.items && pedido.items.length > 0) {
        pedido.items.forEach(item => {
          // 1. Si al item le falta el costo, se lo ponemos para pasar la validación
          if (item.costoProduccion === undefined || item.costoProduccion === null) {
            item.costoProduccion = 0.91; // Valor por defecto de la Catalina Blanca
            seModifico = true;
          }
          
          // Sumamos a la calculadora total
          const costo = Number(item.costoProduccion) || 0.91;
          const cantidad = Number(item.cantidad) || 1;
          costoTotalCalculado += (costo * cantidad);
        });
      }

      // 2. Si arreglamos algún item, o si faltaba el total general, lo guardamos
      if (!pedido.costoTotalProduccion || pedido.costoTotalProduccion === 0 || seModifico) {
        pedido.costoTotalProduccion = costoTotalCalculado;
        
        // Mongoose requiere que le avisemos si modificamos arrays directamente a veces
        pedido.markModified('items'); 
        
        await pedido.save(); // ¡Ahora Mongoose nos dejará pasar!
        actualizados++;
      }
    }

    res.json({ 
      exito: true,
      mensaje: "¡Migración completada con éxito! 🚀 Mongoose está feliz.", 
      pedidosRevisados: pedidos.length,
      pedidosArreglados: actualizados 
    });

  } catch (error) {
    console.error("Error en migración:", error);
    res.status(500).json({ error: error.message });
  }
}
