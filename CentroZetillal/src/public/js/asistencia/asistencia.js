(function () {
    'use strict';

    var API_URL = '/api/asistencia';
    var tbody = document.getElementById('asistenciasTbody');
    var searchInput = document.getElementById('searchInput');
    var perPageSelect = document.getElementById('perPageSelect');
    var info = document.getElementById('paginationInfo');
    var btns = document.getElementById('paginationBtns');
    var footer = document.getElementById('tableFooter');
    var btnNueva = document.getElementById('btnNuevaAsistencia');
    var mesConsulta = document.getElementById('mesConsulta');

    var asistenciasCache = [];
    var rows = [];
    var filtered = [];
    var currentPage = 1;
    var consultaMensual = false;
    var identificacionConsultada = '';
    var periodoConsultado = '';

    function formatFecha(fechaIso) {
        if (!fechaIso) return '';

        var d = new Date(fechaIso);

        if (isNaN(d.getTime())) return fechaIso;

        return d.toLocaleDateString('es-CR', {timeZone: 'UTC'});
    }

    function normalizarFechaInput(fechaRaw) {
        if (!fechaRaw) return '';

        return String(fechaRaw).slice(0, 10);
    }

    function mostrarAlerta(tipo, texto) {
        var successBox = document.getElementById('alertSuccess');
        var errorBox = document.getElementById('alertError');

        if (successBox) successBox.style.display = 'none';
        if (errorBox) errorBox.style.display = 'none';

        if (tipo === 'success' && successBox) {
            document.getElementById('msgSuccess').textContent = texto;
            successBox.style.display = 'flex';
        } else if (tipo === 'error' && errorBox) {
            document.getElementById('msgError').textContent = texto;
            errorBox.style.display = 'flex';
        }
    }

    function obtenerValor(id) {
        var el = document.getElementById(id);
        return el ? el.value.trim() : '';
    }

    async function obtenerDatos(url, permitirVacio) {
        var res = await fetch(url);

        if (res.status === 404 && permitirVacio) return [];

        if (!res.ok) {
            throw new Error('HTTP ' + res.status);
        }

        return await res.json();
    }

    // Estadísticas

    function actualizarStats(estadisticas) {
        var total = estadisticas.TOTAL_REGISTROS ?? estadisticas.TOTAL_DIAS ?? 0;
        var ninos = estadisticas.TOTAL_NINOS ?? (estadisticas.IDENTIFICACION ? 1 : 0);

        document.getElementById('statTotal').textContent = total;
        document.getElementById('statNinos').textContent = ninos;
        document.getElementById('statMensual').textContent = estadisticas.ASISTENCIAS || 0;
        document.getElementById('statInasistencias').textContent = estadisticas.INASISTENCIAS || 0;
        document.getElementById('statPorcentajeAsistencia').textContent = (estadisticas.PORCENTAJE_ASISTENCIA || 0) + '%';
        document.getElementById('statPorcentajeInasistencia').textContent = (estadisticas.PORCENTAJE_INASISTENCIA || 0) + '%';
    }

    // Construcción de la tabla

    function crearCelda(tr, valor) {
        var td = document.createElement('td');
        td.textContent = valor || '-';
        tr.appendChild(td);
    }

    function crearCeldaEstado(tr, estado) {
        var td = document.createElement('td');
        var badge = document.createElement('span');

        if (estado === 'Presente') {
            badge.className = 'badge badge-active';
        } else if (estado === 'Ausente') {
            badge.className = 'badge badge-inactive';
        } else {
            badge.className = 'badge';
        }

        badge.textContent = estado || 'Sin estado';

        td.appendChild(badge);
        tr.appendChild(td);
    }

    function crearBotonAccion(clase, titulo, svg, accion) {
        var boton = document.createElement('button');

        boton.type = 'button';
        boton.className = 'btn-action ' + clase;
        boton.title = titulo;
        boton.setAttribute('aria-label', titulo);
        boton.innerHTML = svg;
        boton.addEventListener('click', accion);

        return boton;
    }

    function buildRow(asistencia) {
        var tr = document.createElement('tr');
        var id = asistencia._id;

        tr.dataset.identificacion = asistencia.IDENTIFICACION || '';

        crearCelda(tr, asistencia.IDENTIFICACION);
        crearCelda(tr, formatFecha(asistencia.FECHA));
        crearCelda(tr, asistencia.HORA_ENTRADA);
        crearCeldaEstado(tr, asistencia.ESTADO);

        var td = document.createElement('td');
        var acciones = document.createElement('div');

        acciones.className = 'actions-cell';

        var iconoVer = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';

        var iconoEditar = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4z"/></svg>';

        var iconoEliminar = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M9 6V3h6v3"/><line x1="10" y1="10" x2="10" y2="17"/><line x1="14" y1="10" x2="14" y2="17"/></svg>';

        acciones.appendChild(crearBotonAccion('btn-view', 'Ver', iconoVer, function () {
            verAsistencia(id);
        }));

        acciones.appendChild(crearBotonAccion('btn-edit', 'Editar', iconoEditar, function () {
            editarAsistencia(id);
        }));

        acciones.appendChild(crearBotonAccion('btn-cancelar', 'Eliminar', iconoEliminar, function () {
            eliminarAsistencia(id);
        }));

        td.appendChild(acciones);
        tr.appendChild(td);

        return tr;
    }

    // Búsqueda y paginación

    function applyFilters() {
        var q = searchInput.value.trim().toLowerCase();

        filtered = rows.filter(function (r) {
            var identificacion = r.dataset.identificacion.toLowerCase();

            return !q || identificacion.indexOf(q) !== -1;
        });

        currentPage = 1;
        render();
    }

    function perPage() {
        return parseInt(perPageSelect.value, 10) || 10;
    }

    function render() {
        var size = perPage();
        var total = filtered.length;
        var pages = Math.max(1, Math.ceil(total / size));

        if (currentPage > pages) currentPage = pages;

        var start = (currentPage - 1) * size;
        var end = Math.min(start + size, total);

        tbody.innerHTML = '';

        if (total === 0) {
            tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><p>No se encontraron asistencias.</p></div></td></tr>';

            footer.style.display = 'none';
            return;
        }

        filtered.slice(start, end).forEach(function (r) {
            tbody.appendChild(r);
        });

        footer.style.display = 'flex';

        info.textContent = 'Mostrando ' + (start + 1) + '–' + end + ' de ' + total + ' registros';

        renderButtons(pages);
    }

    function makeBtn(label, page, disabled, active) {
        var boton = document.createElement('button');

        boton.type = 'button';
        boton.className = 'page-btn' + (active ? ' active' : '');
        boton.textContent = label;
        boton.disabled = disabled;

        boton.addEventListener('click', function () {
            currentPage = page;
            render();
        });

        return boton;
    }

    function renderButtons(pages) {
        btns.innerHTML = '';

        btns.appendChild(makeBtn('‹', currentPage - 1, currentPage === 1, false));

        var from = Math.max(1, currentPage - 2);
        var to = Math.min(pages, from + 4);

        from = Math.max(1, to - 4);

        for (var p = from; p <= to; p++) {
            btns.appendChild(makeBtn(String(p), p, false, p === currentPage));
        }

        btns.appendChild(makeBtn('›', currentPage + 1, currentPage === pages, false));
    }

    // Cargar asistencias y estadísticas

    async function cargarAsistencias() {
        try {
            if (!mesConsulta.value) establecerMesActual();

            var periodo = consultaMensual ? periodoConsultado : mesConsulta.value;
            var partes = periodo.split('-');
            var anio = partes[0];
            var mes = Number(partes[1]);

            var url = API_URL;
            var urlStats = API_URL + '/estadisticas/' + mes + '/' + anio;

            if (consultaMensual) {
                url = API_URL + '/mensual/' + mes + '/' + anio;

                if (identificacionConsultada) {
                    var identificacion = encodeURIComponent(identificacionConsultada);

                    url = API_URL + '/mensual/' + identificacion + '/' + mes + '/' + anio;
                    urlStats = API_URL + '/estadisticas/' + identificacion + '/' + mes + '/' + anio;
                }
            }

            var data = await obtenerDatos(url, consultaMensual);
            var estadisticas = await obtenerDatos(urlStats, true);

            asistenciasCache = Array.isArray(data) ? data : [];

            actualizarStats(estadisticas[0] || {});

            rows = asistenciasCache.map(function (asistencia) {
                return buildRow(asistencia);
            });

            applyFilters();

        } catch (err) {
            console.error('Error al cargar asistencias:', err);

            asistenciasCache = [];
            rows = [];
            filtered = [];

            tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><p>Error al cargar asistencias.</p></div></td></tr>';

            footer.style.display = 'none';

            actualizarStats({});
            mostrarAlerta('error', 'No se pudieron cargar las asistencias.');
        }
    }

    // Funciones generales de los modales

    function abrirModal(modal) {
        modal.style.display = 'flex';
        modal.setAttribute('aria-hidden', 'false');
    }

    function cerrarModal(modal) {
        modal.style.display = 'none';
        modal.setAttribute('aria-hidden', 'true');
    }

    function buscarAsistencia(id) {
        return asistenciasCache.find(function (item) {
            return String(item._id) === String(id);
        });
    }

    // Modal Ver Asistencia

    var modalVer = document.getElementById('modalVerAsistencia');

    function verAsistencia(id) {
        var asistencia = buscarAsistencia(id);

        if (!asistencia) return;

        document.getElementById('modalIdentificacion').textContent = asistencia.IDENTIFICACION || '-';
        document.getElementById('modalFecha').textContent = formatFecha(asistencia.FECHA);
        document.getElementById('modalHoraEntrada').textContent = asistencia.HORA_ENTRADA || 'No aplica';
        document.getElementById('modalEstado').textContent = asistencia.ESTADO || '-';

        abrirModal(modalVer);
    }

    document.getElementById('btnCerrarModalVer').addEventListener('click', function () {
        cerrarModal(modalVer);
    });

    document.getElementById('btnCerrarModalVerFooter').addEventListener('click', function () {
        cerrarModal(modalVer);
    });

    // Modal Editar Asistencia

    var modalEditar = document.getElementById('modalEditarAsistencia');
    var formEditar = document.getElementById('formEditarAsistencia');
    var editEstado = document.getElementById('editEstado');
    var editHoraEntrada = document.getElementById('editHoraEntrada');

    function actualizarEstadoEdicion() {
        if (editEstado.value === 'Ausente') {
            editHoraEntrada.value = '';
            editHoraEntrada.disabled = true;
            editHoraEntrada.required = false;
        } else {
            editHoraEntrada.disabled = false;
            editHoraEntrada.required = true;
        }
    }

    editEstado.addEventListener('change', actualizarEstadoEdicion);

    function editarAsistencia(id) {
        var asistencia = buscarAsistencia(id);

        if (!asistencia) return;

        document.getElementById('editAsistenciaId').value = asistencia._id;
        document.getElementById('editIdentificacion').value = asistencia.IDENTIFICACION || '';
        document.getElementById('editFecha').value = normalizarFechaInput(asistencia.FECHA);

        editEstado.value = asistencia.ESTADO || 'Presente';
        editHoraEntrada.value = asistencia.HORA_ENTRADA || '';

        actualizarEstadoEdicion();

        abrirModal(modalEditar);
    }

    formEditar.addEventListener('submit', async function (event) {
        event.preventDefault();

        var id = obtenerValor('editAsistenciaId');

        var payload = {
            IDENTIFICACION: obtenerValor('editIdentificacion'),
            FECHA: obtenerValor('editFecha'),
            HORA_ENTRADA: editEstado.value === 'Ausente' ? null : obtenerValor('editHoraEntrada'),
            ESTADO: obtenerValor('editEstado')
        };

        if (!payload.IDENTIFICACION || !payload.FECHA || !payload.ESTADO) {
            mostrarAlerta('error', 'Completa todos los campos obligatorios.');
            return;
        }

        if (payload.ESTADO === 'Presente' && !payload.HORA_ENTRADA) {
            mostrarAlerta('error', 'Debe ingresar la hora de entrada.');
            return;
        }

        var submitBtn = formEditar.querySelector('button[type="submit"]');

        submitBtn.disabled = true;

        try {
            var res = await fetch(API_URL + '/' + encodeURIComponent(id), {
                method: 'PUT',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                throw new Error('HTTP ' + res.status);
            }

            cerrarModal(modalEditar);

            mostrarAlerta('success', 'Asistencia actualizada correctamente.');

            await cargarAsistencias();

        } catch (err) {
            console.error('Error al actualizar asistencia:', err);

            cerrarModal(modalEditar);

            mostrarAlerta('error', 'No se pudieron guardar los cambios.');

        } finally {
            submitBtn.disabled = false;
        }
    });

    document.getElementById('btnCerrarModalEdit').addEventListener('click', function () {
        cerrarModal(modalEditar);
    });

    document.getElementById('btnCancelarModalEdit').addEventListener('click', function () {
        cerrarModal(modalEditar);
    });

    // Modal Eliminar Asistencia

    var modalEliminar = document.getElementById('modalEliminarAsistencia');
    var btnConfirmarEliminar = document.getElementById('btnConfirmarEliminar');

    function eliminarAsistencia(id) {
        var asistencia = buscarAsistencia(id);

        if (!asistencia) return;

        document.getElementById('deleteAsistenciaId').value = id;
        document.getElementById('deleteAsistenciaIdentificacion').textContent = asistencia.IDENTIFICACION;

        abrirModal(modalEliminar);
    }

    btnConfirmarEliminar.addEventListener('click', async function () {
        var id = obtenerValor('deleteAsistenciaId');

        if (!id) return;

        btnConfirmarEliminar.disabled = true;

        try {
            var res = await fetch(API_URL + '/' + encodeURIComponent(id), {
                method: 'DELETE'
            });

            if (!res.ok) {
                throw new Error('HTTP ' + res.status);
            }

            cerrarModal(modalEliminar);

            mostrarAlerta('success', 'Asistencia eliminada correctamente.');

            await cargarAsistencias();

        } catch (err) {
            console.error('Error al eliminar asistencia:', err);

            cerrarModal(modalEliminar);

            mostrarAlerta('error', 'No se pudo eliminar la asistencia.');

        } finally {
            btnConfirmarEliminar.disabled = false;
        }
    });

    document.getElementById('btnCerrarModalDelete').addEventListener('click', function () {
        cerrarModal(modalEliminar);
    });

    document.getElementById('btnCancelarModalDelete').addEventListener('click', function () {
        cerrarModal(modalEliminar);
    });

    // Cerrar modales

    [modalVer, modalEditar, modalEliminar].forEach(function (modal) {
        modal.addEventListener('click', function (event) {
            if (event.target === modal) {
                cerrarModal(modal);
            }
        });
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            cerrarModal(modalVer);
            cerrarModal(modalEditar);
            cerrarModal(modalEliminar);
        }
    });

    // Botones y filtros

    btnNueva.addEventListener('click', function () {
        window.location.href = '/asistencia/nueva';
    });

    searchInput.addEventListener('input', applyFilters);

    perPageSelect.addEventListener('change', function () {
        currentPage = 1;
        render();
    });

    document.getElementById('btnConsultar').addEventListener('click', function () {
        if (!mesConsulta.value) {
            mostrarAlerta('error', 'Selecciona el mes que deseas consultar.');
            return;
        }

        consultaMensual = true;
        periodoConsultado = mesConsulta.value;
        identificacionConsultada = searchInput.value.trim();

        cargarAsistencias();
    });

    document.getElementById('btnMostrarTodo').addEventListener('click', function () {
        consultaMensual = false;
        identificacionConsultada = '';
        periodoConsultado = '';

        searchInput.value = '';

        if (!mesConsulta.value) establecerMesActual();

        cargarAsistencias();
    });

    function establecerMesActual() {
        var fechaActual = new Date();
        var anioActual = fechaActual.getFullYear();
        var mesActual = String(fechaActual.getMonth() + 1).padStart(2, '0');

        mesConsulta.value = anioActual + '-' + mesActual;
    }

    establecerMesActual();
    cargarAsistencias();

})();