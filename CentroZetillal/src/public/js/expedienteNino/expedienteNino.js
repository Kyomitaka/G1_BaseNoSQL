(function () {
    'use strict';
    var API_URL = '/api/expediente-nino';
    var $ = function (id) { return document.getElementById(id); };

    function mostrarAlerta(tipo, texto) {
        $('alertSuccess').style.display = 'none';
        $('alertError').style.display = 'none';
        var sufijo = tipo === 'success' ? 'Success' : 'Error';
        $('msg' + sufijo).textContent = texto;
        $('alert' + sufijo).style.display = 'flex';
    }
    // La API responde { success, data, message }
    async function solicitar(url, metodo, datos) {
        var opciones = {method: metodo};
        if (datos) { opciones.headers = {'Content-Type': 'application/json'}; opciones.body = JSON.stringify(datos); }
        var res = await fetch(url, opciones);
        var json = await res.json().catch(function () { return {}; });
        if (!res.ok || !json.success) throw new Error(json.message || 'HTTP ' + res.status);
        return json.data;
    }

    var registros = [], ninos = [], pagina = 1, seleccionado = null;
    var search = $('searchInput');
    var perPage = $('perPageSelect');
    var areaFilter = $('areaFilter');
    var AREAS = {1: 'Maternal', 2: 'Preescolar', 3: 'Estimulación temprana'};

    function modal(id, abrir) {
        var el = $(id);
        el.style.display = abrir ? 'flex' : 'none';
        el.setAttribute('aria-hidden', String(!abrir));
    }
    function boton(texto, clase, fn) {
        var b = document.createElement('button'); b.type = 'button'; b.className = clase; b.textContent = texto; b.addEventListener('click', fn); return b;
    }
    function botonIcono(titulo, clase, svgHtml, fn) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-action ' + clase;
        b.title = titulo;
        b.setAttribute('aria-label', titulo);
        b.innerHTML = svgHtml;
        b.addEventListener('click', fn);
        return b;
    }
    var svgEditar = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
    var svgEliminar = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';

    // Utilidades
    function valor(id) { var c = $(id); return c && c.value ? c.value.trim() : ''; }
    function asignar(id, dato) { var c = $(id); if (c) c.value = dato == null ? '' : dato; }
    function nombreCompleto(p) { p = p || {}; return [p.NOMBRE, p.PRIMER_APELLIDO, p.SEGUNDO_APELLIDO].filter(Boolean).join(' '); }
    function nombreArea(id) { return AREAS[id] || 'Sin asignar'; }
    function formatearFecha(fecha) { return fecha ? new Date(fecha).toLocaleDateString('es-CR') : 'N/A'; }
    function fechaInput(fecha) {
        if (!fecha) return '';
        var f = new Date(fecha);
        return f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0') + '-' + String(f.getDate()).padStart(2, '0');
    }

    // Tabla
    function render() {
        var q = search.value.trim().toLowerCase();
        var lista = registros.filter(function (r) {
            var coincide = [r.IDENTIFICACION, nombreCompleto(r.PERSONA)].join(' ').toLowerCase().includes(q);
            return coincide && (!areaFilter.value || String(r.ID_AREA) === areaFilter.value);
        });
        var size = Number(perPage.value), pages = Math.max(1, Math.ceil(lista.length / size));
        pagina = Math.min(pagina, pages);
        var inicio = (pagina - 1) * size;
        var tbody = $('tbody'); tbody.innerHTML = '';
        lista.slice(inicio, inicio + size).forEach(function (r) {
            var tr = document.createElement('tr');
            [nombreCompleto(r.PERSONA) || 'Sin información', r.IDENTIFICACION || '-', nombreArea(r.ID_AREA), formatearFecha(r.FECHA_REGISTRO)].forEach(function (v) { var td = document.createElement('td'); td.textContent = v; tr.appendChild(td); });
            var td = document.createElement('td'); td.className = 'actions-cell';
            td.appendChild(botonIcono('Editar', 'btn-edit', svgEditar, function () { editarExpediente(r._id); }));
            td.appendChild(botonIcono('Eliminar', 'btn-cancelar', svgEliminar, function () { seleccionado = r; $('deleteName').textContent = (nombreCompleto(r.PERSONA) || 'Sin información') + ' — ' + r.IDENTIFICACION; modal('modalDelete', true); }));
            tr.appendChild(td); tbody.appendChild(tr);
        });
        if (!lista.length) { var tr = tbody.insertRow(); var td = tr.insertCell(); td.colSpan = 5; td.textContent = 'No se encontraron registros.'; }
        $('paginationInfo').textContent = lista.length ? 'Mostrando ' + (inicio+1) + '–' + Math.min(inicio+size, lista.length) + ' de ' + lista.length : '0 registros';
        var btns = $('paginationBtns'); btns.innerHTML = '';
        var prev = boton('‹', 'page-btn', function () { pagina--; render(); }); prev.disabled = pagina === 1; btns.appendChild(prev);
        btns.appendChild(boton(String(pagina), 'page-btn active', function () {}));
        var next = boton('›', 'page-btn', function () { pagina++; render(); }); next.disabled = pagina === pages; btns.appendChild(next);
    }
    function actualizarEstadisticas() {
        var ahora = new Date();
        $('statTotal').textContent = registros.length;
        $('statMes').textContent = registros.filter(function (r) {
            if (!r.FECHA_REGISTRO) return false;
            var f = new Date(r.FECHA_REGISTRO);
            return f.getMonth() === ahora.getMonth() && f.getFullYear() === ahora.getFullYear();
        }).length;
        var ultimo = registros.filter(function (r) { return r.FECHA_REGISTRO; })
            .sort(function (a, b) { return new Date(b.FECHA_REGISTRO) - new Date(a.FECHA_REGISTRO); })[0];
        $('statUltimo').textContent = ultimo ? formatearFecha(ultimo.FECHA_REGISTRO) : 'N/A';
    }

    // Carga
    function llenarSelectNinos(identificacionActual) {
        var select = $('identificacion');
        select.innerHTML = '<option value="">Seleccione un niño</option>';
        ninos.filter(function (n) { return !n.TIENE_EXPEDIENTE || n.IDENTIFICACION === identificacionActual; })
            .forEach(function (n) {
                var op = document.createElement('option');
                op.value = n.IDENTIFICACION;
                op.textContent = nombreCompleto(n) + ' - ' + n.IDENTIFICACION;
                select.appendChild(op);
            });
    }
    async function cargarNinos() {
        try { ninos = await solicitar(API_URL + '/personas', 'GET') || []; llenarSelectNinos(''); }
        catch (err) { mostrarAlerta('error', 'No se pudieron cargar los niños.'); }
    }
    async function cargar() {
        try {
            registros = await solicitar(API_URL, 'GET') || [];
            if (!Array.isArray(registros)) throw new Error('Respuesta inválida');
            actualizarEstadisticas();
            render();
        } catch (err) { mostrarAlerta('error', 'No se pudieron cargar los expedientes.'); }
        await cargarNinos();
    }

    // Formulario
    function prepararFormulario(titulo, subtitulo) {
        $('formEdit').reset();
        $('modalTitulo').textContent = titulo;
        $('modalSubtitulo').textContent = subtitulo;
        $('errorFormulario').textContent = '';
    }
    function abrirNuevo() {
        prepararFormulario('Nuevo expediente', 'Completa los datos del expediente');
        asignar('registroId', '');
        llenarSelectNinos('');
        modal('modalEdit', true);
    }
    async function editarExpediente(id) {
        try {
            var e = await solicitar(API_URL + '/' + encodeURIComponent(id), 'GET');
            prepararFormulario('Editar expediente', 'Modifica los datos del expediente seleccionado');
            asignar('registroId', e._id);
            llenarSelectNinos(e.IDENTIFICACION);
            asignar('identificacion', e.IDENTIFICACION);
            asignar('area', e.ID_AREA);
            asignar('fechaRegistro', fechaInput(e.FECHA_REGISTRO));

            var acad = e.INFORMACION_ACADEMICA || {};
            asignar('nivel', acad.NIVEL); asignar('grupo', acad.GRUPO); asignar('observacionesAcademicas', acad.OBSERVACIONES);

            var cont = e.INFORMACION_CONTACTO || {};
            asignar('telefonoEmergencia', cont.TELEFONO_EMERGENCIA); asignar('direccion', cont.DIRECCION); asignar('observacionesContacto', cont.OBSERVACIONES);

            var enc = (e.ENCARGADOS_LEGALES || [])[0] || {};
            asignar('encargadoIdentificacion', enc.IDENTIFICACION); asignar('encargadoNombre', enc.NOMBRE_COMPLETO);
            asignar('encargadoParentesco', enc.PARENTESCO); asignar('encargadoTelefono', enc.TELEFONO); asignar('encargadoCorreo', enc.CORREO);
            $('encargadoPrincipal').checked = Boolean(enc.ES_ENCARGADO_PRINCIPAL);

            var aut = (e.PERSONAS_AUTORIZADAS || [])[0] || {};
            asignar('autorizadoIdentificacion', aut.IDENTIFICACION); asignar('autorizadoNombre', aut.NOMBRE_COMPLETO);
            asignar('autorizadoParentesco', aut.PARENTESCO); asignar('autorizadoTelefono', aut.TELEFONO);

            var hist = e.HISTORIAL_MEDICO || {};
            var alergia = (hist.ALERGIAS || [])[0] || {};
            var vacuna = (hist.VACUNAS || [])[0] || {};
            var medicamento = (hist.MEDICAMENTOS || [])[0] || {};
            asignar('tipoSangre', hist.TIPO_SANGRE);
            asignar('alergiaNombre', alergia.ALERGIA); asignar('alergiaGravedad', alergia.GRAVEDAD);
            asignar('alergiaDescripcion', alergia.DESCRIPCION); asignar('alergiaObservaciones', alergia.OBSERVACIONES);
            asignar('vacunaNombre', vacuna.NOMBRE); asignar('vacunaFecha', fechaInput(vacuna.FECHA_APLICACION));
            asignar('vacunaDosis', vacuna.DOSIS); asignar('vacunaObservaciones', vacuna.OBSERVACIONES);
            asignar('medicamentoNombre', medicamento.NOMBRE); asignar('medicamentoDosis', medicamento.DOSIS);
            asignar('medicamentoFrecuencia', medicamento.FRECUENCIA); asignar('medicamentoObservaciones', medicamento.OBSERVACIONES);
            asignar('observacionesMedicas', hist.OBSERVACIONES);

            modal('modalEdit', true);
        } catch (err) { mostrarAlerta('error', 'No se pudo consultar el expediente.'); }
    }

    $('formEdit').addEventListener('submit', async function (event) {
        event.preventDefault();
        var id = valor('registroId');
        var b = $('btnGuardar'); b.disabled = true;
        $('errorFormulario').textContent = '';
        try {
            var datos = {
                IDENTIFICACION: valor('identificacion'),
                ID_AREA: valor('area') ? Number(valor('area')) : null,
                FECHA_REGISTRO: valor('fechaRegistro') ? new Date(valor('fechaRegistro') + 'T12:00:00') : new Date(),
                INFORMACION_ACADEMICA: {
                    NIVEL: valor('nivel'),
                    GRUPO: valor('grupo'),
                    OBSERVACIONES: valor('observacionesAcademicas')
                },
                INFORMACION_CONTACTO: {
                    TELEFONO_EMERGENCIA: valor('telefonoEmergencia'),
                    DIRECCION: valor('direccion'),
                    OBSERVACIONES: valor('observacionesContacto')
                },
                ENCARGADOS_LEGALES: valor('encargadoNombre') ? [{
                    IDENTIFICACION: valor('encargadoIdentificacion'),
                    NOMBRE_COMPLETO: valor('encargadoNombre'),
                    PARENTESCO: valor('encargadoParentesco'),
                    TELEFONO: valor('encargadoTelefono'),
                    CORREO: valor('encargadoCorreo'),
                    ES_ENCARGADO_PRINCIPAL: $('encargadoPrincipal').checked
                }] : [],
                PERSONAS_AUTORIZADAS: valor('autorizadoNombre') ? [{
                    IDENTIFICACION: valor('autorizadoIdentificacion'),
                    NOMBRE_COMPLETO: valor('autorizadoNombre'),
                    PARENTESCO: valor('autorizadoParentesco'),
                    TELEFONO: valor('autorizadoTelefono')
                }] : [],
                HISTORIAL_MEDICO: {
                    TIPO_SANGRE: valor('tipoSangre'),
                    ALERGIAS: valor('alergiaNombre') ? [{
                        ALERGIA: valor('alergiaNombre'),
                        DESCRIPCION: valor('alergiaDescripcion'),
                        GRAVEDAD: valor('alergiaGravedad'),
                        OBSERVACIONES: valor('alergiaObservaciones')
                    }] : [],
                    VACUNAS: valor('vacunaNombre') ? [{
                        NOMBRE: valor('vacunaNombre'),
                        FECHA_APLICACION: valor('vacunaFecha') || null,
                        DOSIS: valor('vacunaDosis'),
                        OBSERVACIONES: valor('vacunaObservaciones')
                    }] : [],
                    MEDICAMENTOS: valor('medicamentoNombre') ? [{
                        NOMBRE: valor('medicamentoNombre'),
                        DOSIS: valor('medicamentoDosis'),
                        FRECUENCIA: valor('medicamentoFrecuencia'),
                        OBSERVACIONES: valor('medicamentoObservaciones')
                    }] : [],
                    OBSERVACIONES: valor('observacionesMedicas')
                }
            };
            if (!datos.IDENTIFICACION) throw new Error('Debe seleccionar un niño.');
            await solicitar(id ? API_URL + '/' + encodeURIComponent(id) : API_URL, id ? 'PUT' : 'POST', datos);
            modal('modalEdit', false);
            mostrarAlerta('success', id ? 'Expediente actualizado correctamente.' : 'Expediente registrado correctamente.');
            await cargar();
        } catch (err) {
            $('errorFormulario').textContent = err.message;
        } finally { b.disabled = false; }
    });

    $('formDelete').addEventListener('submit', async function (event) {
        event.preventDefault(); if (!seleccionado) return;
        var b = this.querySelector('button[type="submit"]'); b.disabled = true;
        try { await solicitar(API_URL + '/' + encodeURIComponent(seleccionado._id), 'DELETE'); modal('modalDelete', false); mostrarAlerta('success', 'Expediente eliminado correctamente.'); await cargar(); }
        catch (err) { modal('modalDelete', false); mostrarAlerta('error', 'No se pudo eliminar el expediente.'); } finally { b.disabled = false; }
    });

    // Eventos
    $('btnNuevo').addEventListener('click', abrirNuevo);
    document.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { modal(b.dataset.close, false); }); });
    document.querySelectorAll('.modal-backdrop').forEach(function (m) { m.addEventListener('click', function (e) { if (e.target === m) modal(m.id, false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.querySelectorAll('.modal-backdrop').forEach(function (m) { modal(m.id, false); }); });
    search.addEventListener('input', function () { pagina = 1; render(); });
    perPage.addEventListener('change', function () { pagina = 1; render(); });
    areaFilter.addEventListener('change', function () { pagina = 1; render(); });
    $('refresh').addEventListener('click', cargar);
    cargar();
})();