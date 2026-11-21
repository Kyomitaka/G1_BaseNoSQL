/* Paginación y búsqueda para Gestión de Actividades.
   Carga los registros desde GET /api/actividades y opera sobre filas
   <tr data-row="true"> en el navegador. */
(function () {
    'use strict';

    var API_URL = '/api/actividades';

    var tbody = document.getElementById('actividadesTbody') || document.querySelector('tbody');
    var searchInput = document.getElementById('searchInput');
    var perPageSelect = document.getElementById('perPageSelect');
    var info = document.getElementById('paginationInfo');
    var btns = document.getElementById('paginationBtns');
    var footer = document.getElementById('tableFooter') || document.querySelector('.table-footer');
    var btnNueva = document.getElementById('btnNuevaActividad');

    var actividadesCache = [];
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
        var elTotal = document.getElementById('statTotal');
        var elActivas = document.getElementById('statActivas');
        var elInactivas = document.getElementById('statInactivas');
        var elDiarias = document.getElementById('statDiarias');
        var elSemanales = document.getElementById('statSemanales');
        var elCanceladas = document.getElementById('statCanceladas');

        if (elTotal) elTotal.textContent = total;
        if (elActivas) elActivas.textContent = total;
        if (elInactivas) elInactivas.textContent = 0;
        if (elDiarias) elDiarias.textContent = 0;
        if (elSemanales) elSemanales.textContent = total;
        if (elCanceladas) elCanceladas.textContent = 0;
    }

    function buildRow(act) {
        var tr = document.createElement('tr');
        var id = act._id || '';
        var nombre = act.NOMBRE || '';
        var descripcion = act.DESCRIPCION || '';
        var fecha = formatFecha(act.FECHA);
        var hora = act.HORA || '';
        var tema = act.TEMA || '';
        var lugar = act.LUGAR || '';
        var objetivos = act.OBJETIVOS || '';
        var materiales = act.MATERIALES || '';

        tr.setAttribute('data-row', 'true');
        tr.dataset.nombre = nombre;
        tr.dataset.tema = tema;
        tr.dataset.lugar = lugar;

        tr.innerHTML =
            '<td>' +
                '<div class="actividad-info">' +
                    '<span class="actividad-dot" style="background-color:' + (act.COLOR || '#0ea5e9') + ';"></span>' +
                    '<span>' + nombre + '</span>' +
                '</div>' +
            '</td>' +
            '<td>' + descripcion + '</td>' +
            '<td>' + fecha + '</td>' +
            '<td>' + hora + '</td>' +
            '<td>' + tema + '</td>' +
            '<td>' + lugar + '</td>' +
            '<td>' + objetivos + '</td>' +
            '<td>' + materiales + '</td>' +
            '<td>' +
                '<div class="actions-cell">' +
                    '<button type="button" class="btn-action btn-view" title="Ver" onclick="verActividad(\'' + id + '\')">' +
                        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
                            '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>' +
                            '<circle cx="12" cy="12" r="3"/>' +
                        '</svg>' +
                    '</button>' +
                    '<button type="button" class="btn-action btn-edit" title="Editar" onclick="editarActividad(\'' + id + '\')">' +
                        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
                            '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>' +
                            '<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>' +
                        '</svg>' +
                    '</button>' +
                    '<button type="button" class="btn-action btn-cancelar" title="Eliminar" onclick="eliminarActividad(\'' + id + '\')">' +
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
            var texto = norm((r.dataset.nombre || '') + ' ' + (r.dataset.tema || '') + ' ' + (r.dataset.lugar || ''));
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
                : 'Mostrando ' + (start + 1) + '–' + end + ' de ' + total + ' actividades';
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
    
    window.verActividad = function (id) {
      if (!id) return;
      window.location.href = '/actividades/' + encodeURIComponent(id) + '/detalle';
    };

    window.editarActividad = async function (id) {
        try {
            var res = await fetch(API_URL + '/' + id);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var actual = await res.json();

            var nuevoNombre = prompt('Nombre:', actual.NOMBRE || '');
            if (nuevoNombre === null) return;
            var nuevoLugar = prompt('Lugar:', actual.LUGAR || '');
            if (nuevoLugar === null) return;

            var upd = await fetch(API_URL + '/' + id, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    NOMBRE: nuevoNombre,
                    LUGAR: nuevoLugar
                })
            });

            if (!upd.ok) throw new Error('HTTP ' + upd.status);
            mostrarAlerta('success', 'Actividad actualizada correctamente.');
            await cargarActividades();
        } catch (err) {
            mostrarAlerta('error', 'No se pudo actualizar la actividad.');
        }
    };

    window.eliminarActividad = async function (id) {
        if (!confirm('¿Deseas eliminar esta actividad?')) return;
        try {
            var del = await fetch(API_URL + '/' + id, { method: 'DELETE' });
            if (!del.ok) throw new Error('HTTP ' + del.status);
            mostrarAlerta('success', 'Actividad eliminada correctamente.');
            await cargarActividades();
        } catch (err) {
            mostrarAlerta('error', 'No se pudo eliminar la actividad.');
        }
    };

    if (btnNueva) {
        btnNueva.addEventListener('click', async function () {
            var NOMBRE = prompt('Nombre de la actividad:');
            if (!NOMBRE) return;
            var DESCRIPCION = prompt('Descripción:') || '';
            var FECHA = prompt('Fecha (YYYY-MM-DD):', '2026-11-20') || '2026-11-20';
            var HORA = prompt('Hora:', '10:00') || '10:00';
            var TEMA = prompt('Tema:', 'General') || 'General';
            var LUGAR = prompt('Lugar:', 'Salón principal') || 'Salón principal';
            var OBJETIVOS = prompt('Objetivos:', '') || '';
            var MATERIALES = prompt('Materiales:', '') || '';

            try {
                var res = await fetch(API_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        NOMBRE: NOMBRE,
                        DESCRIPCION: DESCRIPCION,
                        FECHA: FECHA,
                        HORA: HORA,
                        TEMA: TEMA,
                        LUGAR: LUGAR,
                        OBJETIVOS: OBJETIVOS,
                        MATERIALES: MATERIALES
                    })
                });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                mostrarAlerta('success', 'Actividad creada correctamente.');
                await cargarActividades();
            } catch (err) {
                mostrarAlerta('error', 'No se pudo crear la actividad.');
            }
        });
    }

    async function cargarActividades() {
        if (!tbody) return;
        try {
            var res = await fetch(API_URL);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var data = await res.json();
            actividadesCache = Array.isArray(data) ? data : [];

            actualizarStats(actividadesCache);
            tbody.innerHTML = '';

            if (!actividadesCache.length) {
                tbody.innerHTML = '<tr><td colspan="9"><div class="empty-state"><p>No hay actividades registradas.</p></div></td></tr>';
                rows = [];
                filtered = [];
                if (footer) footer.style.display = 'none';
                return;
            }

            rows = actividadesCache.map(function (act) {
                var tr = buildRow(act);
                tbody.appendChild(tr);
                return tr;
            });

            applyFilters();
        } catch (err) {
            console.error('Error al cargar actividades:', err);
            tbody.innerHTML = '<tr><td colspan="9"><div class="empty-state"><p>Error al cargar actividades.</p></div></td></tr>';
        }
    }

    if (searchInput) searchInput.addEventListener('input', applyFilters);
    if (perPageSelect) perPageSelect.addEventListener('change', function () { currentPage = 1; render(); });

    cargarActividades();
})();