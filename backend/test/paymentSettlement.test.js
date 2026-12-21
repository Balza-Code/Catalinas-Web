import test from "node:test";
import assert from "node:assert/strict";
import { calculatePaymentSettlement } from "../utils/paymentSettlement.js";

test("USD payment keeps the order total as the received amount", () => {
  assert.deepEqual(calculatePaymentSettlement(12.345, "USD", ""), {
    amountUSD: 12.35,
    amountReceived: 12.35,
    exchangeRate: null,
  });
});

test("Bs payments preserve the rate and round the received amount", () => {
  assert.deepEqual(calculatePaymentSettlement(12.5, "Bs", "40.25"), {
    amountUSD: 12.5,
    amountReceived: 503.13,
    exchangeRate: 40.25,
  });
});

test("Bs payments reject missing or invalid exchange rates", () => {
  assert.throws(() => calculatePaymentSettlement(10, "Bs", ""), /tasa de cambio válida/);
  assert.throws(() => calculatePaymentSettlement(10, "Bs", "-1"), /tasa de cambio válida/);
});

test("payments reject unsupported currencies and non-finite USD totals", () => {
  assert.throws(() => calculatePaymentSettlement(10, "VES", 40), /moneda recibida/);
  assert.throws(() => calculatePaymentSettlement("abc", "USD", ""), /total del pedido/);
  assert.throws(() => calculatePaymentSettlement(0, "USD", ""), /total del pedido/);
  assert.throws(() => calculatePaymentSettlement(10, "Bs", "1e308"), /monto válido/);
});
