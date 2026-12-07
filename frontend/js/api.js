// Cliente del API Gateway de La Nonna.
// El navegador SOLO habla con el API Gateway (nunca con los servicios internos).
// Todas estas llamadas se pueden ver en Inspeccionar -> Red (Network).
const NONNA_API = window.NONNA_API_URL || "http://localhost:8000/api/v1";

const Sesion = {
  get token() { return sessionStorage.getItem("nonna_access_token"); },
  get refresh() { return sessionStorage.getItem("nonna_refresh_token"); },
  get usuario() { const u = sessionStorage.getItem("nonna_usuario"); return u ? JSON.parse(u) : null; },
  get esCliente() { return this.usuario?.role === "CLIENTE"; },
  get esPersonal() { return ["TRABAJADOR", "ADMIN"].includes(this.usuario?.role); },
  guardar(data) {
    sessionStorage.setItem("nonna_access_token", data.access_token);
    sessionStorage.setItem("nonna_refresh_token", data.refresh_token);
    sessionStorage.setItem("nonna_usuario", JSON.stringify(data.user));
  },
  limpiar() { ["nonna_access_token", "nonna_refresh_token", "nonna_usuario"].forEach(k => sessionStorage.removeItem(k)); },
};

async function api(metodo, ruta, cuerpo, extraHeaders) {
  const headers = { ...(extraHeaders || {}) };
  if (cuerpo !== undefined) headers["Content-Type"] = "application/json";
  if (Sesion.token) headers["Authorization"] = "Bearer " + Sesion.token;
  let resp;
  try {
    resp = await fetch(NONNA_API + ruta, { method: metodo, headers, body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined });
  } catch (e) {
    throw { status: 0, message: "No se pudo conectar con el API Gateway (" + NONNA_API + ")" };
  }
  // Identificador de correlación: permite buscar ESTA solicitud en los logs de todos los contenedores.
  NonnaAPI.ultimoCid = (resp.headers.get("X-Correlation-Id") || "").slice(0, 8);
  const data = resp.status === 204 ? null : await resp.json().catch(() => null);
  if (!resp.ok) {
    const err = (data && data.error) || {};
    if (resp.status === 401 && Sesion.token && !ruta.startsWith("/auth/")) {
      Sesion.limpiar();  // sesión vencida o revocada: se vuelve a pedir login
    }
    throw { status: resp.status, code: err.code, message: err.message || "Error " + resp.status, correlation: err.correlation_id };
  }
  return data;
}

async function graphql(query, variables) {
  const r = await api("POST", "/graphql", { query, variables: variables || {} });
  if (r.errors && !r.data) throw { status: 200, code: r.errors[0]?.extensions?.code, message: r.errors[0]?.message };
  return r;
}

const NonnaAPI = {
  ultimoCid: "",
  // sesión
  login: (email, password) => api("POST", "/auth/login", { email, password }),
  registrar: datos => api("POST", "/auth/register", datos),
  logout: () => api("POST", "/auth/logout", { refresh_token: Sesion.refresh || "x".repeat(20) }),
  // carta
  productos: () => api("GET", "/products"),
  // cliente
  direcciones: () => api("GET", "/me/addresses"),
  agregarDireccion: d => api("POST", "/me/addresses", d),
  crearPedido: (items, tipoEntrega, direccionId) =>
    api("POST", "/orders", { items, delivery_type: tipoEntrega, ...(tipoEntrega === "DESPACHO" ? { address_id: direccionId } : {}) }),
  pagar: (codigo, metodo) => api("POST", "/payments", { order_code: codigo, method: metodo },
    { "Idempotency-Key": "web-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10) }),
  anularPedido: codigo => api("POST", `/orders/${encodeURIComponent(codigo)}/cancel`),
  // reseñas
  resenas: () => api("GET", "/reviews"),
  miResena: () => api("GET", "/me/review"),
  guardarResena: (rating, comment) => api("PUT", "/me/review", { rating, comment }),
  // personal
  confirmarPago: idPago => api("POST", `/payments/${idPago}/confirm-manual`),
  cambiarEstado: (codigo, estado) => api("PATCH", `/orders/${encodeURIComponent(codigo)}/status`, { status: estado }),
  graphql,
};

// ---- utilidades de presentación
// El servidor guarda las fechas en UTC sin zona horaria: se marcan como UTC para mostrarlas en hora local.
const fechaLocal = s => new Date(/Z$|[+-]\d\d:\d\d$/.test(s) ? s : s + "Z");
const formatoCLP = n => "$" + Number(n).toLocaleString("es-CL");
// Escapa texto antes de insertarlo como HTML (evita XSS con datos que vienen del servidor).
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ESTADOS = {
  PENDIENTE_PAGO: ["Por aceptar", "warning text-dark"], PAGADO: ["Pagado", "info text-dark"],
  PREPARANDO: ["En preparación", "primary"], LISTO: ["Listo", "success"],
  ENTREGADO: ["Entregado", "secondary"], ANULADO: ["Cancelado", "danger"],
};
const badgeEstado = e => { const [t, c] = ESTADOS[e] || [e, "secondary"]; return `<span class="badge bg-${c}">${esc(t)}</span>`; };
const textoError = e => `${esc(e.message)}${e.status ? ` <small class="opacity-75">(HTTP ${e.status}${e.code ? " · " + esc(e.code) : ""})</small>` : ""}`;
const cidTexto = () => NonnaAPI.ultimoCid ? ` <span class="font-monospace small opacity-75">cid ${esc(NonnaAPI.ultimoCid)}</span>` : "";
