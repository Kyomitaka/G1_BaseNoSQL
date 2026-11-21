/* Búsqueda, paginación y CRUD básico para Gestión de Asistencia. */
(function () {
    'use strict';

    var API_URL = '/api/asistencia';

    var tbody = document.getElementById('asistenciaTbody') || document.querySelector('tbody');
    var searchInput = document.getElementById('searchInput');
    var perPageSelect = document.getElementById('perPageSelect');
    var info = document.getElementById('paginationInfo');
    var btns = document.getElementById('paginationBtns');
    var footer = document.getElementById('tableFooter') || document.querySelector('.table-footer');
    var btnNueva = document.getElementById('btnNuevaAsistencia');

    var registrosCache = [];
    var rows = [];
    var currentPage = 1;
    var filtered = [];

    function norm(t) {
        return (t || '').toString().toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function formatFecha(fechaIso) {
        if (!fechaIso) return '';
        var d = new Date(fechaIso);
        if (isNaN(d.getTime())) return fechaIso;
        return d.toLocaleDateString('es-CR', { timeZone: 'UTC' });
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

    function actualizarStats(lista) {
        var total = lista.length;
        var temprano = 0;
        var tarde = 0;

        lista.forEach(function (item) {
            var hora = (item.HORA_ENTRADA || '').trim();
            if (!hora) return;
            if (hora <= '08:00') temprano++;
            else tarde++;
        });

        var elTotal = document.getElementById('statTotal');
        var elTemprano = document.getElementById('statTemprano');
        var elTarde = document.getElementById('statTarde');

        if (elTotal) elTotal.textContent = total;
        if (elTemprano) elTemprano.textContent = temprano;
        if (elTarde) elTarde.textContent = tarde;
    }

    function buildRow(item) {
        var tr = document.createElement('tr');
        var id = item._id || '';
        var identificacion = item.IDENTIFICACION || '';
        var fecha = formatFecha(item.FECHA);
        var horaEntrada = item.HORA_ENTRADA || '';

        tr.setAttribute('data-row', 'true');
        tr.dataset.identificacion = identificacion;
        tr.dataset.fecha = fecha;

        tr.innerHTML =
            '<td>' +
                '<div class="actividad-info">' +
                    '<span class="actividad-dot"></span>' +
                    '<span>' + identificacion + '</span>' +
                '</div>' +
            '</td>' +
            '<td>' + fecha + '</td>' +
            '<td>' + horaEntrada + '</td>' +
            '<td>' +
                '<div class="actions-cell">' +
                    '<button type="button" class="btn-action btn-edit" title="Editar" onclick="editarAsistencia(\'' + id + '\')">' +
                        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
                            '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>' +
                            '<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>' +
                        '</svg>' +
                    '</button>' +
                    '<button type="button" class="btn-action btn-cancelar" title="Eliminar" onclick="eliminarAsistencia(\'' + id + '\')">' +
                        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
                            '<polyline points="3 6 5 6 21 6"/>' +
                            '<path d="M19 6l-1 14H6L5 6"/>' +
                            '<path d="M10 11v6"/>' +
                            '<path d="M14 11v6"/>' +
                        '</svg>' +
                    '</button>' +
                '</div>' +
            '</td>';

        return tr;
    }

    function applyFilters() {
        var q = norm(searchInput ? searchInput.value : '').trim();
        filtered = rows.filter(function (r) {
            var texto = norm((r.dataset.identificacion || '') + ' ' + (r.dataset.fecha || ''));
            return !q || texto.indexOf(q) !== -1;
        });
        currentPage = 1;
        render();
    }

    function perPage() {
        return perPageSelect ? parseInt(perPageSelect.value, 10) || 10 : 10;
    }

    function render() {
        var size = perPage();
        var total = filtered.length;
        var pages = Math.max(1, Math.ceil(total / size));
        if (currentPage > pages) currentPage = pages;
        var start = (currentPage - 1) * size;
        var end = Math.min(start + size, total);

        rows.forEach(function (r) { r.style.display = 'none'; });
        filtered.slice(start, end).forEach(function (r) { r.style.display = ''; });

        if (footer) {
            footer.style.display = rows.length > 0 ? 'flex' : 'none';
        }

        if (info) {
            info.textContent = total === 0
                ? 'Sin resultados'
                : 'Mostrando ' + (start + 1) + '–' + end + ' de ' + total + ' registros';
        }
        renderButtons(pages);
    }

    function makeBtn(label, page, disabled, active) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'page-btn' + (active ? ' active' : '');
        b.textContent = label;
        b.disabled = !!disabled;
        if (!disabled) {
            b.addEventListener('click', function () { currentPage = page; render(); });
        }
        return b;
    }

    function renderButtons(pages) {
        if (!btns) return;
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

    window.editarAsistencia = async function (id) {
        try {
            var res = await fetch(API_URL + '/' + id);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var actual = await res.json();

            var nuevaIdent = prompt('Identificación:', actual.IDENTIFICACION || '');
            if (nuevaIdent === null) return;
            var nuevaHora = prompt('Hora de entrada (HH:MM):', actual.HORA_ENTRADA || '');
            if (nuevaHora === null) return;

            var upd = await fetch(API_URL + '/' + id, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    IDENTIFICACION: nuevaIdent,
                    HORA_ENTRADA: nuevaHora
                })
            });

            if (!upd.ok) throw new Error('HTTP ' + upd.status);
            mostrarAlerta('success', 'Asistencia actualizada correctamente.');
            await cargarAsistencia();
        } catch (err) {
            mostrarAlerta('error', 'No se pudo actualizar la asistencia.');
        }
    };

    window.eliminarAsistencia = async function (id) {
        if (!confirm('¿Deseas eliminar este registro de asistencia?')) return;
        try {
            var del = await fetch(API_URL + '/' + id, { method: 'DELETE' });
            if (!del.ok) throw new Error('HTTP ' + del.status);
            mostrarAlerta('success', 'Registro eliminado correctamente.');
            await cargarAsistencia();
        } catch (err) {
            mostrarAlerta('error', 'No se pudo eliminar el registro.');
        }
    };

    if (btnNueva) {
        btnNueva.addEventListener('click', async function () {
            var IDENTIFICACION = prompt('Identificación:');
            if (!IDENTIFICACION) return;
            var FECHA = prompt('Fecha (YYYY-MM-DD):', '2026-11-20') || '2026-11-20';
            var HORA_ENTRADA = prompt('Hora de entrada (HH:MM):', '07:30') || '07:30';

            try {
                var res = await fetch(API_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        IDENTIFICACION: IDENTIFICACION,
                        FECHA: FECHA,
                        HORA_ENTRADA: HORA_ENTRADA
                    })
                });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                mostrarAlerta('success', 'Asistencia registrada correctamente.');
                await cargarAsistencia();
            } catch (err) {
                mostrarAlerta('error', 'No se pudo registrar la asistencia.');
            }
        });
    }

    async function cargarAsistencia() {
        if (!tbody) return;
        try {
            var res = await fetch(API_URL);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var data = await res.json();
            registrosCache = Array.isArray(data) ? data : [];

            actualizarStats(registrosCache);
            tbody.innerHTML = '';

            if (!registrosCache.length) {
                tbody.innerHTML = '<tr><td colspan="4"><div class="empty-state"><p>No hay registros de asistencia.</p></div></td></tr>';
                rows = [];
                filtered = [];
                if (footer) footer.style.display = 'none';
                return;
            }

            rows = registrosCache.map(function (item) {
                var tr = buildRow(item);
                tbody.appendChild(tr);
                return tr;
            });

            applyFilters();
        } catch (err) {
            console.error('Error al cargar asistencia:', err);
            tbody.innerHTML = '<tr><td colspan="4"><div class="empty-state"><p>Error al cargar asistencia.</p></div></td></tr>';
        }
    }

    if (searchInput) searchInput.addEventListener('input', applyFilters);
    if (perPageSelect) perPageSelect.addEventListener('change', function () { currentPage = 1; render(); });

    cargarAsistencia();
})();