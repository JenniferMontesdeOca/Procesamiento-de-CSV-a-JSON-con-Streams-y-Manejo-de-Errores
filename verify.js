const fs = require('fs');
const path = require('path');

const out = path.join(__dirname, 'usuarios_filtrados.json');

try {
  if (!fs.existsSync(out)) {
    console.error('No existe usuarios_filtrados.json. Ejecuta primero: npm start');
    process.exit(1);
  }
  const raw = fs.readFileSync(out, 'utf-8');
  const data = JSON.parse(raw);

  if (!Array.isArray(data)) {
    console.error('El archivo no contiene un arreglo.');
    process.exit(1);
  }

  const sampleSize = Math.min(5, data.length);
  let ok = true;

  for (let i = 0; i < sampleSize; i++) {
    const row = data[i] || {};
    const nombre = row.nombre;
    if (typeof nombre === 'string' && nombre !== nombre.toUpperCase()) {
      ok = false;
      console.error(`Registro ${i} tiene nombre no MAYÚSCULA:`, nombre);
    }
  }

  if (ok) {
    console.log('Verificación OK. Muestras en MAYÚSCULAS y estructura válida.');
  } else {
    process.exit(1);
  }
} catch (e) {
  console.error('Error de verificación:', e.message);
  process.exit(1);
}
