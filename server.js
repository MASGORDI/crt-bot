const express = require('express');
const axios   = require('axios');
const app     = express();
app.use(express.json());

const SECRET        = process.env.WEBHOOK_SECRET;
const TRADOVATE_URL = "https://demo.tradovateapi.com/v1";

let tradovateToken  = null;
let accountId       = null;

async function loginTradovate() {
  const res = await axios.post(`${TRADOVATE_URL}/auth/accesstokenrequest`, {
    name:       process.env.TRADOVATE_USER,
    password:   process.env.TRADOVATE_PASS,
    appId:      process.env.TRADOVATE_APP_ID,
    appVersion: "1.0",
    cid:        process.env.TRADOVATE_CID,
    sec:        process.env.TRADOVATE_SEC
  });
  tradovateToken = res.data.accessToken;

  const acc = await axios.get(`${TRADOVATE_URL}/account/list`, {
    headers: { Authorization: `Bearer ${tradovateToken}` }
  });
  accountId = acc.data[0].id;
  console.log("✅ Tradovate conectado | Cuenta:", accountId);
}

async function placeOrder({ action, symbol, price, sl, tp }) {
  const side = action === "BUY" ? "Buy" : "Sell";
  const qty  = parseInt(process.env.CONTRACT_SIZE) || 1;

  const order = await axios.post(`${TRADOVATE_URL}/order/placeorder`, {
    accountSpec:  process.env.TRADOVATE_USER,
    accountId,
    action:       side,
    symbol,
    orderQty:     qty,
    orderType:    "Market",
    isAutomated:  true,
    bracket1: { stopPrice: sl,  qty },
    bracket2: { limitPrice: tp, qty }
  }, { headers: { Authorization: `Bearer ${tradovateToken}` } });

  return order.data;
}

app.post('/signal', async (req, res) => {
  const { secret, action, symbol, price, sl, tp } = req.body;

  if (secret !== SECRET) {
    console.warn("⚠️  Token inválido:", secret);
    return res.status(401).json({ error: "Unauthorized" });
  }

  console.log(`📡 Señal recibida: ${action} ${symbol} @ ${price}`);

  try {
    if (!tradovateToken) await loginTradovate();
    const result = await placeOrder({ action, symbol, price, sl, tp });
    console.log("✅ Orden ejecutada:", result.orderId);
    res.json({ ok: true, orderId: result.orderId });
  } catch (err) {
    console.error("❌ Error:", err.response?.data || err.message);
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, async () => {
  console.log("🚀 Servidor CRT Bot en puerto 3000");
  await loginTradovate();
});
