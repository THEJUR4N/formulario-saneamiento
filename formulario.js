const lista = document.getElementById("lista");
const plantilla = document.getElementById("plantilla");
const mensaje = document.getElementById("mensaje");

function renumerar() {
  const personas = lista.querySelectorAll(".persona");
  personas.forEach((p, i) => {
    p.querySelector("h3").textContent = "Solicitante " + (i + 1) + (i === 0 ? " (quien llena el formulario)" : "");
    p.querySelector(".quitar").hidden = i === 0; p.querySelector("[data-campo=direccion]").required = i === 0;
  });
}

function agregar() {
  const nodo = plantilla.content.firstElementChild.cloneNode(true);
  nodo.querySelector(".quitar").addEventListener("click", () => {
    nodo.remove();
    renumerar();
  });
  lista.appendChild(nodo);
  renumerar();
}

document.getElementById("agregar").addEventListener("click", agregar);

document.getElementById("f").addEventListener("submit", (e) => {
  e.preventDefault();
  const archivos = [...document.getElementById("archivos").files];
  if (archivos.length > 5 || archivos.some(a => a.size > 5 * 1024 * 1024)) {
    mensaje.textContent = "Revise los archivos: máximo 5, de 5 MB cada uno.";
    return;
  }
  mensaje.textContent = "Formulario válido. PRUEBA: todavía no se envía ni se guarda nada.";
});

agregar();
// Modo oscuro
const botonTema = document.getElementById("tema");

function aplicarTema(oscuro) {
  document.body.classList.toggle("oscuro", oscuro);
  botonTema.textContent = oscuro ? "☀️" : "🌙";
}

let guardado = null;
try { guardado = localStorage.getItem("tema"); } catch (e) {}

aplicarTema(guardado ? guardado === "oscuro" : matchMedia("(prefers-color-scheme: dark)").matches);

botonTema.addEventListener("click", () => {
  const oscuro = !document.body.classList.contains("oscuro");
  aplicarTema(oscuro);
  try { localStorage.setItem("tema", oscuro ? "oscuro" : "claro"); } catch (e) {}
});
// Activar Enviar solo con los campos obligatorios completos
const formulario = document.getElementById("f");
const botonEnviar = formulario.querySelector("[type=submit]");

function revisar() {
  const vacios = [...formulario.querySelectorAll("[required]:not([type=checkbox])")]
    .some(c => !c.value.trim());
  botonEnviar.disabled = !formulario.querySelector(".check input").checked;
}

["input", "change", "click"].forEach(ev => formulario.addEventListener(ev, revisar));
revisar();
// Agregar solo si nombre e identificación son válidos
const botonAgregar = document.getElementById("agregar");
const reglas = {
  nombre: ["\\s*\\p{L}[\\p{L}' .\\-]{2,}", "Mínimo 3 caracteres, sin números"],
  identificacion: ["[A-Za-z0-9]{5,15}", "De 5 a 15 letras o números, sin puntos ni espacios"]
};

function ponerReglas(raiz) {
  for (const [campo, [patron, ayuda]] of Object.entries(reglas)) {
    raiz.querySelectorAll("[data-campo=" + campo + "]").forEach(c => {
      c.pattern = patron;
      c.title = ayuda;
      c.placeholder = ayuda;
    });
  }
}

function revisarAgregar() {
  const campos = [...lista.querySelectorAll("[data-campo=nombre], [data-campo=identificacion]")];
  botonAgregar.disabled = !campos.every(c => c.value.trim() && c.checkValidity());
}

ponerReglas(plantilla.content);
ponerReglas(lista);
["input", "change", "click"].forEach(ev => formulario.addEventListener(ev, revisarAgregar));
revisarAgregar();
revisar();
// Señalar el primer campo faltante o inválido
formulario.noValidate = true;

function limpiarError(campo) {
  campo.classList.remove("error");
  if (campo.nextElementSibling?.classList.contains("aviso")) campo.nextElementSibling.remove();
}

formulario.addEventListener("submit", (e) => {
  formulario.querySelectorAll(".error").forEach(limpiarError);
  const malo = [...formulario.querySelectorAll("input, select, textarea")].find(c =>
    !c.checkValidity() ||
    (c.required && c.type !== "checkbox" && c.type !== "file" && !c.value.trim()));
  if (!malo) return;

  e.preventDefault();
  e.stopImmediatePropagation();

  const falta = malo.validity.valueMissing || (malo.required && !malo.value.trim() && !malo.validity.badInput);
  const aviso = document.createElement("span");
  aviso.className = "aviso";
  aviso.textContent = falta ? "Falta este campo obligatorio" : "Dato no válido. " + (malo.title || "Revíselo");
  malo.classList.add("error");
  malo.after(aviso);
  document.getElementById("mensaje").textContent = "Revise el campo marcado en rojo.";
  malo.scrollIntoView({ behavior: "smooth", block: "center" });
  malo.focus({ preventScroll: true });
}, true);

formulario.addEventListener("input", (e) => limpiarError(e.target));
formulario.addEventListener("change", (e) => limpiarError(e.target));
// Asterisco en la dirección del solicitante 1
lista.querySelector("[data-campo=direccion]").parentElement.firstChild.textContent = "Dirección *";