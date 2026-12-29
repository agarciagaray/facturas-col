/* Lee facturas electrónicas de la DIAN (XML UBL 2.1, Anexo Técnico de Factura Electrónica
   de Venta, versión 1.9) y saca los datos para la tabla.
   Entiende: Invoice (factura), CreditNote (nota crédito), DebitNote (nota débito) y el
   AttachedDocument (contenedor que llega al correo, con la factura adentro como texto).
   Trae su propio lector de XML para funcionar igual en el navegador y en las pruebas. */
(function (raiz) {
  'use strict';

  /* ---------- Lector de XML mínimo (no expande entidades externas ni DOCTYPE) ---------- */

  var ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
  function entidades(s) {
    if (s.indexOf('&') < 0) return s;
    return s.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, function (m, e) {
      if (e[0] === '#') {
        var n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        try { return String.fromCodePoint(n); } catch (x) { return m; }
      }
      return Object.prototype.hasOwnProperty.call(ENT, e) ? ENT[e] : m;
    });
  }
  function local(q) { var i = q.indexOf(':'); return i < 0 ? q : q.slice(i + 1); }

  function leerXml(s) {
    if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1);
    var i = 0, n = s.length, pila = [], raizNodo = null;
    var reAttr = /([^\s=\/>]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
    function textoA(t) {
      if (pila.length) pila[pila.length - 1].t += t;
      else if (/\S/.test(t)) throw new Error('Texto fuera del elemento raíz.');
    }
    while (i < n) {
      var lt = s.indexOf('<', i);
      if (lt < 0) { textoA(entidades(s.slice(i))); break; }
      if (lt > i) textoA(entidades(s.slice(i, lt)));
      if (s.startsWith('<!--', lt)) { var c = s.indexOf('-->', lt + 4); if (c < 0) throw new Error('Comentario sin cerrar.'); i = c + 3; continue; }
      if (s.startsWith('<![CDATA[', lt)) { var d = s.indexOf(']]>', lt + 9); if (d < 0) throw new Error('CDATA sin cerrar.'); textoA(s.slice(lt + 9, d)); i = d + 3; continue; }
      if (s.startsWith('<?', lt)) { var q = s.indexOf('?>', lt + 2); if (q < 0) throw new Error('Declaración sin cerrar.'); i = q + 2; continue; }
      if (s.startsWith('<!', lt)) { var g = s.indexOf('>', lt + 2); if (g < 0) throw new Error('Declaración sin cerrar.'); i = g + 1; continue; }
      var gt = buscarCierre(s, lt + 1);
      if (gt < 0) throw new Error('Etiqueta sin cerrar.');
      var cuerpo = s.slice(lt + 1, gt);
      i = gt + 1;
      if (cuerpo[0] === '/') {
        var nomFin = cuerpo.slice(1).trim();
        var abierto = pila.pop();
        if (!abierto || abierto.q !== nomFin) throw new Error('Etiquetas mal cerradas cerca de </' + nomFin + '>.');
        continue;
      }
      var auto = cuerpo[cuerpo.length - 1] === '/';
      if (auto) cuerpo = cuerpo.slice(0, -1);
      var m = /^([^\s\/>]+)/.exec(cuerpo);
      if (!m) throw new Error('Etiqueta vacía.');
      var nodo = { q: m[1], n: local(m[1]), a: {}, c: [], t: '' };
      reAttr.lastIndex = m[1].length;
      var at;
      while ((at = reAttr.exec(cuerpo))) nodo.a[local(at[1])] = entidades(at[3] !== undefined ? at[3] : at[4]);
      if (pila.length) pila[pila.length - 1].c.push(nodo);
      else if (raizNodo) throw new Error('El XML tiene más de un elemento raíz.');
      else raizNodo = nodo;
      if (!auto) pila.push(nodo);
    }
    if (pila.length) throw new Error('El XML está incompleto: falta cerrar <' + pila[pila.length - 1].q + '>.');
    if (!raizNodo) throw new Error('El archivo no tiene contenido XML.');
    return raizNodo;
  }
  function buscarCierre(s, desde) {
    var comilla = null;
    for (var k = desde; k < s.length; k++) {
      var ch = s[k];
      if (comilla) { if (ch === comilla) comilla = null; }
      else if (ch === '"' || ch === "'") comilla = ch;
      else if (ch === '>') return k;
    }
    return -1;
  }

  function hijo(nodo, nombre) {
    if (!nodo) return null;
    for (var i = 0; i < nodo.c.length; i++) if (nodo.c[i].n === nombre) return nodo.c[i];
    return null;
  }
  function hijos(nodo, nombre) { return nodo ? nodo.c.filter(function (h) { return h.n === nombre; }) : []; }
  function ruta(nodo, camino) {
    var partes = camino.split('/');
    for (var i = 0; i < partes.length && nodo; i++) nodo = hijo(nodo, partes[i]);
    return nodo;
  }
  function texto(nodo) { return nodo ? nodo.t.trim() : ''; }
  function buscar(nodo, nombre) {
    if (!nodo) return null;
    if (nodo.n === nombre) return nodo;
    for (var i = 0; i < nodo.c.length; i++) { var r = buscar(nodo.c[i], nombre); if (r) return r; }
    return null;
  }

  /* ---------- Bytes → texto, respetando la codificación declarada ---------- */

  function decodificar(bytes) {
    if (bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder('utf-16le').decode(bytes);
    if (bytes[0] === 0xFE && bytes[1] === 0xFF) return new TextDecoder('utf-16be').decode(bytes);
    var cabeza = new TextDecoder('latin1').decode(bytes.subarray(0, 200));
    var m = /encoding\s*=\s*["']([A-Za-z0-9._-]+)["']/.exec(cabeza);
    var cod = m ? m[1].toLowerCase() : 'utf-8';
    try { return new TextDecoder(cod).decode(bytes); }
    catch (e) { return new TextDecoder('utf-8').decode(bytes); }
  }

  /* ---------- Factura electrónica → fila ---------- */

  // Tipo de documento de identificación (Anexo 1.9, tabla 13.2.1; @schemeName).
  var TIPOS_ID = { '11': 'Registro civil', '12': 'TI', '13': 'CC', '21': 'Tarjeta de extranjería', '22': 'CE', '31': 'NIT', '41': 'Pasaporte', '42': 'Doc. extranjero', '47': 'PEP', '48': 'PPT', '50': 'NIT de otro país', '91': 'NUIP' };
  var RAICES = { Invoice: 1, CreditNote: 1, DebitNote: 1 };

  function num(nodo) {
    var t = texto(nodo);
    if (!t) return null;
    var v = Number(t);
    return isFinite(v) ? v : null;
  }
  function r2(v) { return Math.round(v * 100) / 100; }
  function compararMonto(a, b) { return Math.abs(r2(a - b)) <= 0.02; }
  function fechaISOValida(fecha) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha || '');
    if (!m) return false;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
  }

  function calcularDvNIT(nit) {
    var digitos = String(nit || '').replace(/\D/g, '');
    if (!digitos || digitos.length > 15 || digitos.length !== String(nit || '').length) return null;
    var pesos = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];
    var suma = 0;
    for (var i = 0; i < digitos.length; i++) {
      suma += Number(digitos.charAt(digitos.length - 1 - i)) * pesos[i];
    }
    var residuo = suma % 11;
    return residuo < 2 ? residuo : 11 - residuo;
  }

  function validarDv(p, nombre) {
    if (p.tipoId !== '31') return { regla: nombre, estado: 'no_aplica', detalle: 'El documento no está identificado como NIT.' };
    if (!p.numero || !p.dv) return { regla: nombre, estado: 'error', detalle: 'El XML no informa el NIT y su dígito de verificación.' };
    var esperado = calcularDvNIT(p.numero);
    if (esperado === null) return { regla: nombre, estado: 'no_verificable', detalle: 'El número de NIT no tiene un formato numérico válido.' };
    return esperado === Number(p.dv)
      ? { regla: nombre, estado: 'correcto', detalle: 'El DV informado (' + p.dv + ') coincide con el calculado (' + esperado + ').' }
      : { regla: nombre, estado: 'error', detalle: 'El DV informado es ' + p.dv + '; para el NIT ' + p.numero + ' debería ser ' + esperado + '.' };
  }

  function resultado(regla, estado, detalle) { return { regla: regla, estado: estado, detalle: detalle }; }

  function validarDocumento(d) {
    var validaciones = [];
    var faltantes = [];
    if (!d.numero) faltantes.push('número');
    if (!d.fecha) faltantes.push('fecha de emisión');
    if (!d.emisor.nombre) faltantes.push('nombre del emisor');
    if (!d.emisor.numero) faltantes.push('identificación del emisor');
    if (!d.emisor.tipoId) faltantes.push('tipo de identificación del emisor');
    if (!d.adquiriente.nombre) faltantes.push('nombre del adquiriente');
    if (!d.adquiriente.numero) faltantes.push('identificación del adquiriente');
    if (!d.adquiriente.tipoId) faltantes.push('tipo de identificación del adquiriente');
    if (!d.monedaInformada) faltantes.push('moneda');
    if (!d.subtotalInformado) faltantes.push('subtotal');
    if (!d.totalInformado) faltantes.push('total a pagar');
    if (!d.cufe) faltantes.push('CUFE/CUDE');
    if (!d.lineas.length) faltantes.push('al menos una línea de artículo o servicio');
    validaciones.push(resultado(
      'Campos básicos requeridos',
      faltantes.length ? 'error' : 'correcto',
      faltantes.length ? 'Faltan: ' + faltantes.join(', ') + '.' : 'Están presentes los campos básicos revisados.'
    ));
    validaciones.push(resultado(
      'Fecha de emisión válida',
      !d.fecha ? 'no_verificable' : (fechaISOValida(d.fecha) ? 'correcto' : 'error'),
      !d.fecha ? 'El XML no informa la fecha de emisión.' :
        (fechaISOValida(d.fecha) ? 'La fecha de emisión existe y usa el formato AAAA-MM-DD.' : 'La fecha de emisión no es una fecha válida en formato AAAA-MM-DD.')
    ));

    validaciones.push(validarDv(d.emisor, 'DV del NIT del emisor'));
    validaciones.push(validarDv(d.adquiriente, 'DV del NIT del cliente'));

    if (!d.lineas.length) {
      validaciones.push(resultado('Cantidad × precio de cada línea', 'no_verificable', 'El XML no contiene líneas de detalle.'));
      validaciones.push(resultado('Suma de líneas = subtotal', 'no_verificable', 'El XML no contiene líneas para comparar.'));
    } else {
      var lineasNoVerificables = [];
      var lineasDiferentes = [];
      d.lineas.forEach(function (l) {
        if (l.cantidad === null || l.precio === null || l.subtotal === null) {
          lineasNoVerificables.push(l.numero || '?');
          return;
        }
        var base = l.cantidadBase === null ? 1 : l.cantidadBase;
        if (base <= 0) {
          lineasNoVerificables.push(l.numero || '?');
          return;
        }
        var esperado = r2(l.cantidad * l.precio / base + l.ajustes);
        if (!compararMonto(esperado, l.subtotal)) {
          lineasDiferentes.push((l.numero || '?') + ': esperado ' + esperado + ', XML ' + l.subtotal);
        }
      });
      validaciones.push(resultado(
        'Cantidad × precio de cada línea',
        lineasDiferentes.length ? 'error' : (lineasNoVerificables.length ? 'no_verificable' : 'correcto'),
        lineasDiferentes.length ? lineasDiferentes.join('; ') :
          (lineasNoVerificables.length ? 'No se pudo comprobar la(s) línea(s): ' + lineasNoVerificables.join(', ') + '.' :
            'Las líneas cuadran considerando la cantidad base y los descuentos o cargos de línea informados.')
      ));

      var subtotalLineas = 0;
      var subtotalCompleto = true;
      d.lineas.forEach(function (l) {
        if (l.subtotal === null) subtotalCompleto = false;
        else subtotalLineas += l.subtotal;
      });
      validaciones.push(resultado(
        'Suma de líneas = subtotal',
        !d.subtotalInformado || !subtotalCompleto ? 'no_verificable' :
          (compararMonto(subtotalLineas, d.importes.lineExtension) ? 'correcto' : 'error'),
        !d.subtotalInformado || !subtotalCompleto ? 'Falta el subtotal del documento o el importe de alguna línea.' :
          (compararMonto(subtotalLineas, d.importes.lineExtension)
            ? 'La suma de las líneas (' + r2(subtotalLineas) + ') coincide con el subtotal (' + d.importes.lineExtension + ').'
            : 'La suma de las líneas (' + r2(subtotalLineas) + ') no coincide con el subtotal (' + d.importes.lineExtension + ').')
      ));
    }

    var tarifasIVA = [];
    d.lineas.forEach(function (l) {
      l.tarifas.forEach(function (t) { if (t.codigo === '01') tarifasIVA.push(t); });
    });
    if (!tarifasIVA.length) {
      validaciones.push(resultado('Tarifa de IVA informada', 'no_verificable', 'No se encontró una tarifa de IVA en las líneas; no se puede determinar desde el XML si el IVA no aplica o falta información.'));
    } else {
      var noEstandar = tarifasIVA.filter(function (t) { return [0, 5, 19].indexOf(t.porcentaje) < 0; });
      var tarifaSinPorcentaje = tarifasIVA.some(function (t) { return t.porcentaje === null; });
      validaciones.push(resultado(
        'Tarifa de IVA informada',
        noEstandar.length ? 'revisar' : (tarifaSinPorcentaje ? 'no_verificable' : 'correcto'),
        noEstandar.length
          ? 'Se encontraron tarifas de ' + noEstandar.map(function (t) { return t.porcentaje; }).join('%, ') + '%. No están entre las tarifas generales revisadas (0%, 5% y 19%); confirme su tratamiento tributario.'
          : (tarifaSinPorcentaje
            ? 'Hay líneas con IVA que no informan el porcentaje.'
            : 'Las tarifas informadas (' + tarifasIVA.map(function (t) { return t.porcentaje; }).filter(function (t, i, a) { return a.indexOf(t) === i; }).join('%, ') + '%) coinciden con las tarifas generales revisadas. Esto no confirma que sean aplicables al bien o servicio.')
      ));
    }
    var calculosIVA = tarifasIVA.filter(function (t) { return t.porcentaje !== null && t.base !== null && t.monto !== null; });
    var ivaNoVerificable = tarifasIVA.filter(function (t) { return t.porcentaje === null || t.base === null || t.monto === null; });
    var ivaDiferente = calculosIVA.filter(function (t) { return !compararMonto(t.base * t.porcentaje / 100, t.monto); });
    validaciones.push(resultado(
      'Cálculo del IVA por línea',
      ivaDiferente.length ? 'error' : (!tarifasIVA.length || ivaNoVerificable.length ? 'no_verificable' : 'correcto'),
      !tarifasIVA.length ? 'No se encontró el desglose de IVA por línea.' :
        (ivaDiferente.length ? ivaDiferente.map(function (t) {
          return 'Base ' + t.base + ' al ' + t.porcentaje + '% da ' + r2(t.base * t.porcentaje / 100) + ', pero el XML indica ' + t.monto + '.';
        }).join(' ') :
          (ivaNoVerificable.length ? 'No todas las líneas informan tarifa, base gravable e importe para comprobar el cálculo.' :
            'El impuesto informado coincide con la base gravable y la tarifa de cada línea.'))
    ));

    var importes = d.importes, comprobacionesTotal = [], diferenciasTotal = [];
    if (importes.lineExtension !== null && importes.taxExclusive !== null) {
      var exclusivoEsperado = importes.lineExtension - (importes.allowance || 0) + (importes.charge || 0);
      comprobacionesTotal.push('subtotal y ajustes');
      if (!compararMonto(exclusivoEsperado, importes.taxExclusive)) diferenciasTotal.push('El total antes de impuestos esperado es ' + r2(exclusivoEsperado) + ' y el XML indica ' + importes.taxExclusive + '.');
    }
    if (importes.taxExclusive !== null && importes.taxInclusive !== null) {
      var inclusivoEsperado = importes.taxExclusive + importes.impuestos;
      comprobacionesTotal.push('impuestos');
      if (!compararMonto(inclusivoEsperado, importes.taxInclusive)) diferenciasTotal.push('El total con impuestos esperado es ' + r2(inclusivoEsperado) + ' y el XML indica ' + importes.taxInclusive + '.');
    }
    if (importes.taxInclusive !== null && importes.payable !== null) {
      var pagarEsperado = importes.taxInclusive - (importes.prepaid || 0) + (importes.rounding || 0);
      comprobacionesTotal.push('anticipos y redondeo');
      if (!compararMonto(pagarEsperado, importes.payable)) diferenciasTotal.push('El total a pagar esperado es ' + r2(pagarEsperado) + ' y el XML indica ' + importes.payable + '.');
    }
    validaciones.push(resultado(
      'El total cuadra',
      diferenciasTotal.length ? 'error' : (comprobacionesTotal.length ? 'correcto' : 'no_verificable'),
      diferenciasTotal.length ? diferenciasTotal.join(' ') :
        (comprobacionesTotal.length ? 'Cuadran las comprobaciones disponibles: ' + comprobacionesTotal.join(', ') + '.' :
          'El XML no trae suficientes importes intermedios para comprobar el total.')
    ));

    if (!d.fechaVencimiento) {
      validaciones.push(resultado('Vencimiento después de emisión', 'no_aplica', 'La factura no informa una fecha de vencimiento.'));
    } else if (!fechaISOValida(d.fecha) || !fechaISOValida(d.fechaVencimiento)) {
      validaciones.push(resultado('Vencimiento después de emisión', 'no_verificable', 'La fecha de emisión o vencimiento no tiene un formato válido.'));
    } else {
      validaciones.push(resultado(
        'Vencimiento después de emisión',
        d.fechaVencimiento > d.fecha ? 'correcto' : 'error',
        d.fechaVencimiento > d.fecha
          ? 'El vencimiento (' + d.fechaVencimiento + ') es posterior a la emisión (' + d.fecha + ').'
          : 'El vencimiento (' + d.fechaVencimiento + ') debe ser posterior a la emisión (' + d.fecha + ').'
      ));
    }

    validaciones.push(resultado(
      'Verificación en la DIAN',
      'no_verificable',
      'Esta herramienta no consulta registros ni eventos de la DIAN. El cálculo del DV solo comprueba su coherencia matemática; no confirma la existencia, titularidad o estado del NIT ni la aceptación de la factura.'
    ));
    return validaciones;
  }

  function parte(nodoParte) {
    var p = hijo(nodoParte, 'Party');
    var nombre = texto(ruta(p, 'PartyTaxScheme/RegistrationName')) || texto(ruta(p, 'PartyLegalEntity/RegistrationName')) ||
      texto(ruta(p, 'PartyName/Name'));
    if (!nombre) {
      var per = hijo(p, 'Person');
      if (per) nombre = [texto(hijo(per, 'FirstName')), texto(hijo(per, 'MiddleName')), texto(hijo(per, 'FamilyName'))].filter(Boolean).join(' ');
    }
    var idNodo = ruta(p, 'PartyTaxScheme/CompanyID') || ruta(p, 'PartyLegalEntity/CompanyID') || ruta(p, 'PartyIdentification/ID');
    var numero = texto(idNodo);
    var tipo = idNodo ? (idNodo.a.schemeName || '') : '';
    var dv = idNodo && tipo === '31' ? (idNodo.a.schemeID || '') : '';
    var etiqueta = TIPOS_ID[tipo] || (tipo ? 'Doc. ' + tipo : '');
    var mostrar = numero ? ((etiqueta ? etiqueta + ' ' : '') + numero + (dv ? '-' + dv : '')) : '';
    return { nombre: nombre, numero: numero, dv: dv, tipoId: tipo, tipoIdTexto: etiqueta, idTexto: mostrar };
  }

  function tipoDocumento(raizNodo) {
    if (raizNodo.n === 'CreditNote') return { tipo: 'Nota crédito', signo: -1 };
    if (raizNodo.n === 'DebitNote') return { tipo: 'Nota débito', signo: 1 };
    var cod = texto(hijo(raizNodo, 'InvoiceTypeCode'));
    if (cod === '02') return { tipo: 'Factura de exportación', signo: 1 };
    if (cod === '03' || cod === '04') return { tipo: 'Factura de contingencia', signo: 1 };
    return { tipo: 'Factura', signo: 1 };
  }

  function extraer(raizNodo) {
    var t = tipoDocumento(raizNodo);
    var avisos = [];
    var numero = texto(hijo(raizNodo, 'ID'));
    var prefNodo = buscar(hijo(raizNodo, 'UBLExtensions'), 'Prefix');
    var prefijo = texto(prefNodo), consecutivo = numero;
    if (prefijo && numero.indexOf(prefijo) === 0) consecutivo = numero.slice(prefijo.length).replace(/^-/, '');
    else {
      var m = /^([A-Za-z]+)-?(\d+)$/.exec(numero);
      if (m) { prefijo = m[1]; consecutivo = m[2]; } else prefijo = '';
    }
    var emisor = parte(hijo(raizNodo, 'AccountingSupplierParty'));
    var adq = parte(hijo(raizNodo, 'AccountingCustomerParty'));
    var tot = hijo(raizNodo, 'LegalMonetaryTotal') || hijo(raizNodo, 'RequestedMonetaryTotal');
    var subtotal = num(hijo(tot, 'LineExtensionAmount'));
    var total = num(hijo(tot, 'PayableAmount'));
    if (total === null) avisos.push('No trae el total a pagar (PayableAmount).');
    var iva = 0, otros = 0, nombresOtros = [];
    hijos(raizNodo, 'TaxTotal').forEach(function (tt) {
      var monto = num(hijo(tt, 'TaxAmount')) || 0;
      var esquema = ruta(tt, 'TaxSubtotal/TaxCategory/TaxScheme');
      var id = texto(hijo(esquema, 'ID'));
      if (id === '01') iva += monto;
      else {
        otros += monto;
        var nom = texto(hijo(esquema, 'Name')) || ('Tributo ' + id);
        if (nombresOtros.indexOf(nom) < 0) nombresOtros.push(nom);
      }
    });
    var retenciones = 0;
    hijos(raizNodo, 'WithholdingTaxTotal').forEach(function (tt) { retenciones += num(hijo(tt, 'TaxAmount')) || 0; });
    var lineas = [];
    var etiquetaLineas = raizNodo.n === 'Invoice' ? 'InvoiceLine' : (raizNodo.n === 'CreditNote' ? 'CreditNoteLine' : 'DebitNoteLine');
    var cantidadLinea = raizNodo.n === 'Invoice' ? 'InvoicedQuantity' : (raizNodo.n === 'CreditNote' ? 'CreditedQuantity' : 'DebitedQuantity');
    hijos(raizNodo, etiquetaLineas).forEach(function (linea) {
      var item = hijo(linea, 'Item');
      var cantidad = hijo(linea, cantidadLinea);
      var idItem = ruta(item, 'StandardItemIdentification/ID') || ruta(item, 'SellersItemIdentification/ID') || ruta(item, 'BuyersItemIdentification/ID');
      var nombresImpuestos = [];
      var impuestos = 0;
      var tarifas = [];
      hijos(linea, 'TaxTotal').forEach(function (tt) {
        impuestos += num(hijo(tt, 'TaxAmount')) || 0;
        hijos(tt, 'TaxSubtotal').forEach(function (st) {
          var esquema = ruta(st, 'TaxCategory/TaxScheme');
          var nom = texto(hijo(esquema, 'Name'));
          if (nom && nombresImpuestos.indexOf(nom) < 0) nombresImpuestos.push(nom);
          tarifas.push({
            codigo: texto(hijo(esquema, 'ID')),
            nombre: nom,
            porcentaje: num(hijo(ruta(st, 'TaxCategory'), 'Percent')),
            base: num(hijo(st, 'TaxableAmount')),
            monto: num(hijo(st, 'TaxAmount'))
          });
        });
      });
      var precio = ruta(linea, 'Price/PriceAmount');
      var basePrecio = ruta(linea, 'Price/BaseQuantity');
      var ajustes = 0;
      hijos(linea, 'AllowanceCharge').concat(hijos(hijo(linea, 'Price'), 'AllowanceCharge')).forEach(function (ac) {
        var monto = num(hijo(ac, 'Amount')) || 0;
        ajustes += texto(hijo(ac, 'ChargeIndicator')).toLowerCase() === 'true' ? monto : -monto;
      });
      lineas.push({
        numero: texto(hijo(linea, 'ID')),
        codigo: texto(idItem),
        descripcion: texto(hijo(item, 'Description')) || texto(hijo(item, 'Name')),
        cantidad: num(cantidad),
        unidad: cantidad ? (cantidad.a.unitCode || '') : '',
        precio: num(precio),
        cantidadBase: num(basePrecio),
        subtotal: num(hijo(linea, 'LineExtensionAmount')),
        ajustes: r2(ajustes),
        impuestos: r2(impuestos),
        nombresImpuestos: nombresImpuestos.join(', '),
        tarifas: tarifas
      });
    });
    var monedaNodo = hijo(raizNodo, 'DocumentCurrencyCode');
    var importes = {
      lineExtension: subtotal,
      taxExclusive: num(hijo(tot, 'TaxExclusiveAmount')),
      taxInclusive: num(hijo(tot, 'TaxInclusiveAmount')),
      allowance: num(hijo(tot, 'AllowanceTotalAmount')),
      charge: num(hijo(tot, 'ChargeTotalAmount')),
      prepaid: num(hijo(tot, 'PrepaidAmount')),
      rounding: num(hijo(tot, 'PayableRoundingAmount')),
      payable: total,
      impuestos: hijos(raizNodo, 'TaxTotal').reduce(function (suma, tt) { return suma + (num(hijo(tt, 'TaxAmount')) || 0); }, 0)
    };
    var uuid = hijo(raizNodo, 'UUID');
    var monedaInformada = Boolean(texto(monedaNodo));
    var moneda = texto(monedaNodo) || (hijo(tot, 'PayableAmount') ? (hijo(tot, 'PayableAmount').a.currencyID || '') : '') || 'COP';
    // Solo códigos ISO 4217 (tres letras). Lo demás no entra a la tabla ni a las fórmulas del Excel.
    if (!/^[A-Z]{3}$/.test(moneda)) { avisos.push('La moneda no es un código válido de tres letras; se dejó como «¿?».'); moneda = '¿?'; }
    if (texto(hijo(raizNodo, 'ProfileExecutionID')) === '2') avisos.push('Es un documento del ambiente de pruebas de la DIAN, no una factura real.');
    if (!uuid || !texto(uuid)) avisos.push('No trae CUFE ni CUDE.');
    var documento = {
      tipo: t.tipo, signo: t.signo, raiz: raizNodo.n,
      numero: numero, prefijo: prefijo, consecutivo: consecutivo,
      fecha: texto(hijo(raizNodo, 'IssueDate')),
      fechaVencimiento: texto(hijo(raizNodo, 'DueDate')),
      emisor: emisor, adquiriente: adq,
      lineas: lineas,
      subtotal: subtotal === null ? 0 : r2(subtotal), iva: r2(iva), otros: r2(otros), otrosNombres: nombresOtros.join(', '),
      retenciones: r2(retenciones), total: total === null ? 0 : r2(total), moneda: moneda,
      cufe: texto(uuid), esquemaCufe: uuid ? (uuid.a.schemeName || '') : '',
      importes: importes, subtotalInformado: subtotal !== null, totalInformado: total !== null, monedaInformada: monedaInformada,
      avisos: avisos
    };
    documento.validaciones = validarDocumento(documento);
    return documento;
  }

  /* Texto XML → { ok, doc } o { ok: false, motivo }. */
  function leerDocumento(xmlTexto) {
    var r;
    try { r = leerXml(xmlTexto); }
    catch (e) { return { ok: false, motivo: 'No es un XML válido: ' + e.message }; }
    if (RAICES[r.n]) return { ok: true, doc: extraer(r), contenedor: false };
    if (r.n === 'AttachedDocument') {
      var desc = ruta(r, 'Attachment/ExternalReference/Description');
      var candidatos = desc ? [desc] : [];
      // Respaldo: cualquier Description que traiga un documento adentro.
      (function todos(nodo) {
        nodo.c.forEach(function (h) { if (h.n === 'Description' && h !== desc) candidatos.push(h); todos(h); });
      })(r);
      for (var i = 0; i < candidatos.length; i++) {
        var adentro = texto(candidatos[i]);
        if (adentro.indexOf('<') < 0) continue;
        try {
          var x = leerXml(adentro);
          if (RAICES[x.n]) return { ok: true, doc: extraer(x), contenedor: true };
        } catch (e) { /* sigue con el siguiente */ }
      }
      return { ok: false, motivo: 'Es un contenedor (AttachedDocument), pero no trae adentro una factura ni una nota legible.' };
    }
    if (r.n === 'ApplicationResponse') return { ok: false, motivo: 'Es una respuesta o evento de la DIAN (ApplicationResponse), no una factura.' };
    return { ok: false, motivo: 'No es una factura electrónica de la DIAN (el documento es «' + r.n + '»).' };
  }

  /* ---------- Varios archivos: abrir zip, leer, quitar repetidas ---------- */

  function llave(doc) {
    if (doc.cufe) return 'c:' + doc.cufe.toLowerCase();
    return 'n:' + doc.raiz + '|' + doc.emisor.numero + '|' + doc.numero;
  }

  /* archivos: [{ nombre, bytes: Uint8Array }]. estado (opcional): resultado anterior, para sumar.
     Devuelve una promesa con { documentos, errores, repetidas }. */
  function procesar(archivos, estado, Zip) {
    Zip = Zip || raiz.Zip;
    var res = estado || { documentos: [], errores: [], repetidas: [] };
    var vistos = {};
    res.documentos.forEach(function (d) { vistos[llave(d)] = d.archivo; });

    function agregarXml(nombre, bytes) {
      var r = leerDocumento(decodificar(bytes));
      if (!r.ok) { res.errores.push({ archivo: nombre, motivo: r.motivo }); return; }
      var d = r.doc;
      d.archivo = nombre;
      var k = llave(d);
      if (vistos[k]) { res.repetidas.push({ archivo: nombre, igualA: vistos[k], numero: d.numero, cufe: d.cufe }); return; }
      vistos[k] = nombre;
      res.documentos.push(d);
    }

    function abrirZip(nombre, bytes, nivel) {
      var lista;
      try { lista = Zip.listar(bytes); }
      catch (e) { res.errores.push({ archivo: nombre, motivo: e.message }); return Promise.resolve(); }
      var utiles = lista.filter(function (e) { return /\.(xml|zip)$/i.test(e.nombre) && !/(^|\/)__MACOSX\//.test(e.nombre); });
      if (!utiles.length) {
        res.errores.push({ archivo: nombre, motivo: 'El .zip no trae ningún .xml (solo trae ' + (lista.length ? lista.map(function (e) { return e.nombre; }).join(', ') : 'nada') + ').' });
        return Promise.resolve();
      }
      return utiles.reduce(function (p, e) {
        return p.then(function () {
          var etiqueta = nombre + ' › ' + e.nombre;
          return e.leer().then(function (b) {
            if (/\.zip$/i.test(e.nombre)) {
              if (nivel >= 2) { res.errores.push({ archivo: etiqueta, motivo: 'Hay demasiados .zip uno dentro de otro.' }); return; }
              return abrirZip(etiqueta, b, nivel + 1);
            }
            agregarXml(etiqueta, b);
          }, function (err) { res.errores.push({ archivo: etiqueta, motivo: err.message }); });
        });
      }, Promise.resolve());
    }

    return archivos.reduce(function (p, a) {
      return p.then(function () {
        var b = a.bytes instanceof Uint8Array ? a.bytes : new Uint8Array(a.bytes);
        if (Zip.esZip(b)) return abrirZip(a.nombre, b, 0);
        var cab = new TextDecoder('latin1').decode(b.subarray(b[0] === 0xEF ? 3 : 0, 64));
        if (/\.xml$/i.test(a.nombre) || /^\s*</.test(cab)) return agregarXml(a.nombre, b);
        res.errores.push({ archivo: a.nombre, motivo: 'Solo se leen archivos .xml y .zip.' });
      });
    }, Promise.resolve()).then(function () {
      res.documentos.sort(function (x, y) { return x.fecha < y.fecha ? -1 : x.fecha > y.fecha ? 1 : (x.numero < y.numero ? -1 : x.numero > y.numero ? 1 : 0); });
      return res;
    });
  }

  /* Totales por moneda. Las notas crédito restan. */
  function totales(documentos) {
    var porMoneda = {};
    documentos.forEach(function (d) {
      var t = porMoneda[d.moneda] || (porMoneda[d.moneda] = { moneda: d.moneda, n: 0, subtotal: 0, iva: 0, otros: 0, retenciones: 0, total: 0 });
      t.n++;
      ['subtotal', 'iva', 'otros', 'retenciones', 'total'].forEach(function (k) { t[k] = r2(t[k] + d.signo * d[k]); });
    });
    return Object.keys(porMoneda).sort(function (a, b) { return a === 'COP' ? -1 : b === 'COP' ? 1 : a < b ? -1 : 1; }).map(function (k) { return porMoneda[k]; });
  }

  /* ---------- Formato para la gente: 1.234.567,89 y dd/mm/aaaa ---------- */

  function pesos(v) {
    var neg = v < 0, a = Math.abs(Math.round(v * 100)) / 100;
    var partes = a.toFixed(2).split('.');
    var ent = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '−' : '') + ent + ',' + partes[1];
  }
  function fecha(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    return m ? m[3] + '/' + m[2] + '/' + m[1] : (iso || '');
  }

  var Facturas = {
    leerXml: leerXml, decodificar: decodificar, leerDocumento: leerDocumento,
    procesar: procesar, totales: totales, pesos: pesos, fecha: fecha, TIPOS_ID: TIPOS_ID,
    calcularDvNIT: calcularDvNIT, validarDocumento: validarDocumento
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Facturas;
  else raiz.Facturas = Facturas;
})(this);
