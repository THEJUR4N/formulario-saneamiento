const aB64 = (buf) => {
  const b = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};

async function cifrar(objeto) {
  const der = Uint8Array.from(atob(CLAVE_PUBLICA.replace(/-----[^-]+-----|\s/g, "")), c => c.charCodeAt(0));
  // SHA-1 en OAEP: es lo que admite PHP 8.2
  const rsa = await crypto.subtle.importKey("spki", der, { name: "RSA-OAEP", hash: "SHA-1" }, false, ["encrypt"]);
  const aes = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const datos = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, new TextEncoder().encode(JSON.stringify(objeto)));
  const clave = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, rsa, await crypto.subtle.exportKey("raw", aes));
  return { v: 1, clave: aB64(clave), iv: aB64(iv), datos: aB64(datos) };
}

document.getElementById("f").addEventListener("submit", async (e) => {
  const form = e.target;
  const salida = document.getElementById("mensaje");
  const archivos = [...document.getElementById("archivos").files];
  if (archivos.length > 5 || archivos.some(a => a.size > 5 * 1024 * 1024)) return;
  try {
    salida.textContent = "Cifrando...";
    const registro = Object.fromEntries(new FormData(form));
    registro.fecha = new Date().toISOString();
    registro.autorizacion = true;
    registro.solicitantes = [...document.querySelectorAll("#lista .persona")].map(p =>
      Object.fromEntries([...p.querySelectorAll("[data-campo]")].map(c => [c.dataset.campo, c.value.trim()])));
    registro.archivos = await Promise.all(archivos.map(async a =>
      ({ nombre: a.name, tipo: a.type, contenido: aB64(await a.arrayBuffer()) })));

    if (archivos.reduce((t, a) => t + a.size, 0) > 10 * 1024 * 1024) throw new Error("Los archivos suman más de 10 MB");
    const respuesta = await fetch("https://script.google.com/macros/s/AKfycbxNETjS55TqqkqkvEgVj5hFQjZVwPcahM7Knub2xOKfNuIhCij0hkYhNnPbAkVHFQpg/exec", { method: "POST", body: JSON.stringify({ ...(await cifrar(registro)), invitacion: new URLSearchParams(location.search).get("i") || "" }) });
    const resultado = await respuesta.json();
    if (!respuesta.ok || !resultado.ok) throw new Error(resultado.error || "No se pudo enviar");
    form.querySelector("[type=submit]").disabled = true;
    salida.textContent = "Recibido correctamente. Código: " + resultado.id;
  } catch (error) {
    salida.textContent = "No se envió: " + error.message;
  }
});