(function () {
    'use strict';
    var API_URL = '/api/expediente-personal';
    var $ = function (id) { return document.getElementById(id); };

    function mostrarAlerta(tipo, texto) {
        $('alertSuccess').style.display = 'none';
        $('alertError').style.display = 'none';
        var sufijo = tipo === 'success' ? 'Success' : 'Error';
        $('msg' + sufijo).textContent = texto;
        $('alert' + sufijo).style.display = 'flex';
    }
    async function solicitar(url, metodo, datos) {
        var opciones = {method: metodo};
        if (datos) { opciones.headers = {'Content-Type': 'application/json'}; opciones.body = JSON.stringify(datos); }
        var res = await fetch(url, opciones);
        var json = await res.json().catch(function () { return {}; });
        if (!res.ok) throw new Error(json.error || 'HTTP ' + res.status);
        return json;
    }

    var registros = [], personas = [], pagina = 1, seleccionado = null;
    var search = $('searchInput');
    var perPage = $('perPageSelect');

    function modal(id, abrir) {
        var el = $(id);
        el.style.display = abrir ? 'flex' : 'none';
        el.setAttribute('aria-hidden', String(!abrir));
        if (!abrir && id === 'modalEdit') $('identificacion').disabled = false;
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
    function fechaLocal(fecha) {
        if (!fecha) return '—';
        var valor = new Date(fecha);
        return Number.isNaN(valor.getTime()) ? '—' : valor.toLocaleDateString('es-CR');
    }
    function fechaInput(fecha) { return fecha ? String(fecha).substring(0, 10) : ''; }
    function nombrePersona(persona) {
        if (!persona) return 'Persona no encontrada';
        return [persona.NOMBRE, persona.PRIMER_APELLIDO, persona.SEGUNDO_APELLIDO].filter(Boolean).join(' ') || persona.IDENTIFICACION;
    }
    function textoJSON(id, valor) { $(id).value = valor && valor.length ? JSON.stringify(valor, null, 2) : ''; }
    function leerArregloJSON(id, etiqueta) {
        var valor = $(id).value.trim();
        if (!valor) return [];
        var resultado;
        try { resultado = JSON.parse(valor); } catch (e) { throw new Error(etiqueta + ': el JSON no tiene un formato válido.'); }
        if (!Array.isArray(resultado)) throw new Error(etiqueta + ': debe ingresar una lista entre corchetes [].');
        return resultado;
    }

    // Tabla
    function render() {
        var q = search.value.trim().toLowerCase();
        var lista = registros.filter(function (r) { return [r.IDENTIFICACION, nombrePersona(r.PERSONA)].join(' ').toLowerCase().includes(q); });
        var size = Number(perPage.value), pages = Math.max(1, Math.ceil(lista.length / size));
        pagina = Math.min(pagina, pages);
        var inicio = (pagina - 1) * size;
        var tbody = $('tbody'); tbody.innerHTML = '';
        lista.slice(inicio, inicio + size).forEach(function (r) {
            var tr = document.createElement('tr');
            [nombrePersona(r.PERSONA), r.IDENTIFICACION || '-', fechaLocal(r.FECHA_REGISTRO)].forEach(function (v) { var td = document.createElement('td'); td.textContent = v; tr.appendChild(td); });
            var td = document.createElement('td'); td.className = 'actions-cell';
            td.appendChild(botonIcono('Editar', 'btn-edit', svgEditar, function () { abrirFormulario(r); }));
            td.appendChild(botonIcono('Eliminar', 'btn-cancelar', svgEliminar, function () { seleccionado = r; $('deleteName').textContent = nombrePersona(r.PERSONA) + ' — ' + r.IDENTIFICACION; modal('modalDelete', true); }));
            tr.appendChild(td); tbody.appendChild(tr);
        });
        if (!lista.length) { var tr = tbody.insertRow(); var td = tr.insertCell(); td.colSpan = 4; td.textContent = q ? 'No se encontraron expedientes.' : 'No hay expedientes registrados.'; }
        $('paginationInfo').textContent = lista.length ? 'Mostrando ' + (inicio+1) + '–' + Math.min(inicio+size, lista.length) + ' de ' + lista.length : '0 registros';
        var btns = $('paginationBtns'); btns.innerHTML = '';
        var prev = boton('‹', 'page-btn', function () { pagina--; render(); }); prev.disabled = pagina === 1; btns.appendChild(prev);
        btns.appendChild(boton(String(pagina), 'page-btn active', function () {}));
        var next = boton('›', 'page-btn', function () { pagina++; render(); }); next.disabled = pagina === pages; btns.appendChild(next);
    }
    function actualizarEstadisticas() {
        var ahora = new Date();
        $('statTotal').textContent = registros.length;
        $('statMes').textContent = registros.filter(function (r) { var f = new Date(r.FECHA_REGISTRO); return f.getMonth() === ahora.getMonth() && f.getFullYear() === ahora.getFullYear(); }).length;
        $('statUltimo').textContent = registros.length ? fechaLocal(registros[0].FECHA_REGISTRO) : '—';
    }

    // Carga
    async function cargarPersonas() {
        personas = await solicitar(API_URL + '/personas', 'GET');
        var select = $('identificacion');
        select.innerHTML = '<option value="">Seleccione un funcionario</option>';
        personas.forEach(function (p) {
            var op = document.createElement('option');
            op.value = p.IDENTIFICACION;
            op.textContent = nombrePersona(p) + ' — ' + p.IDENTIFICACION + (p.TIENE_EXPEDIENTE ? ' (ya tiene expediente)' : '');
            select.appendChild(op);
        });
    }
    async function cargar() {
        try {
            var resultado = await Promise.all([solicitar(API_URL, 'GET'), cargarPersonas()]);
            registros = resultado[0];
            if (!Array.isArray(registros)) throw new Error('Respuesta inválida');
            actualizarEstadisticas();
            render();
        } catch (err) { mostrarAlerta('error', 'No se pudieron cargar los expedientes.'); }
    }

    // Formulario
    function abrirFormulario(registro) {
        seleccionado = registro || null;
        $('formEdit').reset();
        $('registroId').value = registro ? registro._id : '';
        $('modalTitulo').textContent = registro ? 'Editar expediente' : 'Nuevo expediente';
        $('modalSubtitulo').textContent = registro ? 'Modifica los datos del expediente seleccionado' : 'Completa los datos del expediente';
        $('identificacion').value = registro ? registro.IDENTIFICACION : '';
        $('identificacion').disabled = Boolean(registro);
        $('fechaRegistro').value = registro && registro.FECHA_REGISTRO ? fechaInput(registro.FECHA_REGISTRO) : new Date().toISOString().substring(0, 10);

        var academica = (registro && registro.FORMACION_ACADEMICA) || {};
        var laboral = (registro && registro.INFORMACION_LABORAL) || {};
        $('nivelAcademico').value = academica.NIVEL_ACADEMICO || '';
        $('titulo').value = academica.TITULO || '';
        $('institucion').value = academica.INSTITUCION || '';
        $('especialidad').value = academica.ESPECIALIDAD || '';
        $('puesto').value = laboral.PUESTO || '';
        $('area').value = laboral.AREA || '';
        $('fechaIngreso').value = fechaInput(laboral.FECHA_INGRESO);
        $('experiencia').value = laboral.EXPERIENCIA || '';
        textoJSON('certificaciones', registro && registro.CERTIFICACIONES_MEDICAS);
        textoJSON('antecedentes', registro && registro.ANTECEDENTES);
        textoJSON('vacunacion', registro && registro.REGISTROS_VACUNACION);
        $('errorFormulario').textContent = '';
        modal('modalEdit', true);
    }

    $('formEdit').addEventListener('submit', async function (event) {
        event.preventDefault();
        var id = $('registroId').value;
        var b = $('btnGuardar'); b.disabled = true;
        $('errorFormulario').textContent = '';
        try {
            var datos = {
                IDENTIFICACION: $('identificacion').value,
                FECHA_REGISTRO: $('fechaRegistro').value,
                FORMACION_ACADEMICA: {
                    NIVEL_ACADEMICO: $('nivelAcademico').value.trim(),
                    TITULO: $('titulo').value.trim(),
                    INSTITUCION: $('institucion').value.trim(),
                    ESPECIALIDAD: $('especialidad').value.trim()
                },
                INFORMACION_LABORAL: {
                    PUESTO: $('puesto').value.trim(),
                    AREA: $('area').value.trim(),
                    FECHA_INGRESO: $('fechaIngreso').value || null,
                    EXPERIENCIA: $('experiencia').value.trim()
                },
                CERTIFICACIONES_MEDICAS: leerArregloJSON('certificaciones', 'Certificaciones médicas'),
                ANTECEDENTES: leerArregloJSON('antecedentes', 'Antecedentes'),
                REGISTROS_VACUNACION: leerArregloJSON('vacunacion', 'Registros de vacunación')
            };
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
    $('btnNuevo').addEventListener('click', function () { abrirFormulario(null); });
    document.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { modal(b.dataset.close, false); }); });
    document.querySelectorAll('.modal-backdrop').forEach(function (m) { m.addEventListener('click', function (e) { if (e.target === m) modal(m.id, false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.querySelectorAll('.modal-backdrop').forEach(function (m) { modal(m.id, false); }); });
    search.addEventListener('input', function () { pagina = 1; render(); });
    perPage.addEventListener('change', function () { pagina = 1; render(); });
    $('refresh').addEventListener('click', cargar);
    cargar();
})();