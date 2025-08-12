const fs = require('fs');
const path = require('path');
const readline = require('readline');

const inputPath = path.join(__dirname, 'usuarios.csv');
const outputPath = path.join(__dirname, 'usuarios_filtrados.json');

const usuarios = [];

(async () => {
  try {
    // 1) Validación inicial
    if (!fs.existsSync(inputPath)) {
      console.error('No se encontró usuarios.csv en la carpeta del proyecto.');
      process.exit(1);
    }

    // 2) Streams de entrada/salida
    const readStream = fs.createReadStream(inputPath);
    const writeStream = fs.createWriteStream(outputPath);

    // Manejo de errores de E/S
    readStream.on('error', (err) => {
      console.error('Error al leer el archivo CSV:', err.message);
      process.exit(1);
    });
    writeStream.on('error', (err) => {
      console.error('Error al escribir el archivo JSON:', err.message);
      process.exit(1);
    });

    // 3) Interfaz para procesar línea por línea
    const rl = readline.createInterface({
      input: readStream,
      crlfDelay: Infinity
    });

    let headers = [];
    let hasNombre = false;
    let firstNameKey = null;
    let lastNameKey = null;
    let lineNumber = 0;
    let dataLines = 0;

    rl.on('line', (line) => {
      try {
        lineNumber++;
        if (!line || !line.trim()) return; // ignorar líneas vacías

        // Encabezados
        if (headers.length === 0) {
          headers = line.split(',').map(h => h.trim());
          hasNombre = headers.map(h => h.toLowerCase()).includes('nombre');

          // Detectar equivalentes (CSV con encabezados en inglés)
          headers.forEach(h => {
            const lower = h.toLowerCase();
            if (lower === 'first name' || lower === 'firstname' || lower === 'nombre') firstNameKey = h;
            if (lower === 'last name'  || lower === 'lastname'  || lower === 'apellido') lastNameKey = h;
          });

          console.log(`Encabezados: ${headers.join(' | ')}`);
          console.log(`Campo 'nombre' presente: ${hasNombre}. Equivalentes -> firstNameKey=${firstNameKey || 'N/A'} lastNameKey=${lastNameKey || 'N/A'}`);
          return;
        }

        // Datos
        const values = line.split(',').map(v => v.trim());

        // Validación de columnas
        if (values.length !== headers.length) {
          console.warn(`Línea ${lineNumber} ignorada por columnas inconsistentes.`);
          return;
        }

        // Construir objeto por fila
        const obj = {};
        headers.forEach((key, i) => {
          let value = values[i];

          // Regla: convertir a MAYÚSCULAS el nombre
          if (key.toLowerCase() === 'nombre') {
            if (typeof value === 'string') value = value.toUpperCase();
            obj[key] = value;
          } else if (!hasNombre && firstNameKey && key === firstNameKey) {
            // Si no existe 'nombre', al menos uppercase a First Name
            if (typeof value === 'string') value = value.toUpperCase();
            obj[key] = value;
          } else {
            obj[key] = value;
          }
        });

        // Alias 'nombre' combinado si no existe en el CSV
        if (!hasNombre && firstNameKey) {
          const fname = obj[firstNameKey] || '';
          const lname = lastNameKey ? (obj[lastNameKey] || '') : '';
          const combined = (String(fname).trim() + (lname ? ' ' + String(lname).trim() : '')).trim();
          obj['nombre'] = combined; // fname ya está en MAYÚSCULAS
        }

        usuarios.push(obj);
        dataLines++;
        if (dataLines === 1) console.log('🧪 Primera fila procesada:', obj);
      } catch (e) {
        console.warn(`Error al procesar la línea ${lineNumber}: ${e.message}`);
      }
    });

    // 4) Al terminar, escribir el JSON
    rl.on('close', () => {
      try {
        writeStream.write(JSON.stringify(usuarios, null, 2), 'utf-8');
        writeStream.end();
        console.log('Archivo usuarios_filtrados.json generado correctamente.');
        console.log(`Registros procesados: ${usuarios.length}`);
      } catch (writeErr) {
        console.error('Error al escribir el archivo JSON:', writeErr.message);
        process.exit(1);
      }
    });
  } catch (err) {
    console.error('Error inesperado:', err.message);
    process.exit(1);
  }
})();
