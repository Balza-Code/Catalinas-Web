const roundToCents = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100;

export function calculatePaymentSettlement(totalUSD, currency, exchangeRateValue) {
  const amountUSD = Number(totalUSD);
  if (!Number.isFinite(amountUSD) || amountUSD <= 0) {
    throw new Error("El total del pedido debe ser mayor que cero y estar expresado en USD.");
  }

  if (currency === "USD") {
    return {
      amountUSD: roundToCents(amountUSD),
      amountReceived: roundToCents(amountUSD),
      exchangeRate: null,
    };
  }

  if (currency !== "Bs") {
    throw new Error("La moneda recibida debe ser USD o Bs.");
  }

  const exchangeRate = Number(exchangeRateValue);
  if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
    throw new Error("Ingresa una tasa de cambio válida para pagos en Bs.");
  }

  const amountReceived = roundToCents(amountUSD * exchangeRate);
  if (!Number.isFinite(amountReceived) || amountReceived <= 0) {
    throw new Error("La conversión a Bs no produce un monto válido.");
  }

  return {
    amountUSD: roundToCents(amountUSD),
    amountReceived,
    exchangeRate,
  };
}
