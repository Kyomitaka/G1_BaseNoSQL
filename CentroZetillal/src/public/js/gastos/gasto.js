/* Paginación y búsqueda para Gestión de Gastos.
   Carga los registros desde GET /api/gastos y opera sobre filas
   <tr data-row="true"> en el navegador. */
(function () {
    'use strict';

    var API_URL = '/api/gastos';

    var tbody = document.getElementById('gastosTbody') || document.querySelector('tbody');
    var searchInput = document.getElementById('searchInput');
    var perPageSelect = document.getElementById('perPageSelect');
    var info = document.getElementById('paginationInfo');
    var btns = document.getElementById('paginationBtns');
    var footer = document.getElementById('tableFooter') || document.querySelector('.table-footer');
    var btnNuevo = document.getElementById('btnNuevoGasto');

    var gastosCache = [];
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

    function formatMonto(monto) {
        var num = Number(monto);
        if (isNaN(num)) return '₡0';
        return '₡' + num.toLocaleString('es-CR', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        });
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
        var montoTotal = lista.reduce(function (acc, gasto) {
            var val = Number(gasto.MONTO);
            return acc + (isNaN(val) ? 0 : val);
        }, 0);

        var elTotal = document.getElementById('statTotal');
        var elMontoTotal = document.getElementById('statMontoTotal');

        if (elTotal) elTotal.textContent = total;
        if (elMontoTotal) elMontoTotal.textContent = formatMonto(montoTotal);
    }

    function buildRow(gasto) {
        var tr = document.createElement('tr');
        var id = gasto._id || '';
        var descripcion = gasto.DESCRIPCION || '';
        var montoNum = Number(gasto.MONTO) || 0;
        var montoTexto = formatMonto(montoNum);
        var fecha = formatFecha(gasto.FECHA);

        tr.setAttribute('data-row', 'true');
        tr.dataset.descripcion = descripcion;
        tr.dataset.monto = String(montoNum);
        tr.dataset.fecha = fecha;

        tr.innerHTML =
            '<td>' + descripcion + '</td>' +
            '<td><strong>' + montoTexto + '</strong></td>' +
            '<td>' + fecha + '</td>' +
            '<td>' +
                '<div class="actions-cell">' +
                    '<button type="button" class="btn-action btn-view" title="Ver" onclick="verGasto(\'' + id + '\')">' +
                        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
                            '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>' +
                            '<circle cx="12" cy="12" r="3"/>' +
                        '</svg>' +
                    '</button>' +
                    '<button type="button" class="btn-action btn-edit" title="Editar" onclick="editarGasto(\'' + id + '\')">' +
                        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
                            '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>' +
                            '<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>' +
                        '</svg>' +
                    '</button>' +
                    '<button type="button" class="btn-action btn-cancelar" title="Eliminar" onclick="eliminarGasto(\'' + id + '\')">' +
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
            var texto = norm((r.dataset.descripcion || '') + ' ' + (r.dataset.monto || '') + ' ' + (r.dataset.fecha || ''));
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
                : 'Mostrando ' + (start + 1) + '–' + end + ' de ' + total + ' gastos';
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

    if (btnNuevo) {
        btnNuevo.addEventListener('click', function () {
            window.location.href = btnNuevo.getAttribute('href') || '/gastos/nuevo_gasto';
        });
    }

    async function cargarGastos() {
        if (!tbody) return;
        try {
            var res = await fetch(API_URL);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var data = await res.json();
            gastosCache = Array.isArray(data) ? data : [];

            actualizarStats(gastosCache);
            tbody.innerHTML = '';

            if (!gastosCache.length) {
                tbody.innerHTML = '<tr><td colspan="4"><div class="empty-state"><p>No hay gastos registrados.</p></div></td></tr>';
                rows = [];
                filtered = [];
                if (footer) footer.style.display = 'none';
                return;
            }

            rows = gastosCache.map(function (gasto) {
                var tr = buildRow(gasto);
                tbody.appendChild(tr);
                return tr;
            });

            applyFilters();
        } catch (err) {
            console.error('Error al cargar gastos:', err);
            tbody.innerHTML = '<tr><td colspan="4"><div class="empty-state"><p>Error al cargar gastos.</p></div></td></tr>';
        }
    }

    if (searchInput) searchInput.addEventListener('input', applyFilters);
    if (perPageSelect) perPageSelect.addEventListener('change', function () { currentPage = 1; render(); });

    cargarGastos();

    // Modal de detalle
    var modalVer = document.getElementById('modalVerGasto');
    var btnCerrarModalVer = document.getElementById('btnCerrarModalVer');
    var btnCerrarModalVerFooter = document.getElementById('btnCerrarModalVerFooter');

    function setModalTexto(id, valor) {
        var el = document.getElementById(id);
        if (el) el.textContent = valor || '-';
    }

    function abrirModalConDatos(gasto) {
        if (!modalVer || !gasto) return;

        setModalTexto('modalGastoDescripcion', gasto.DESCRIPCION || 'Sin descripción');
        setModalTexto('modalGastoMonto', formatMonto(gasto.MONTO));
        setModalTexto('modalGastoFecha', formatFecha(gasto.FECHA) || '-');

        modalVer.style.display = 'flex';
        modalVer.setAttribute('aria-hidden', 'false');
    }

    function cerrarModalGasto() {
        if (!modalVer) return;
        modalVer.style.display = 'none';
        modalVer.setAttribute('aria-hidden', 'true');
    }

    window.verGasto = async function (id) {
        if (!id) return;

        var encontrado = gastosCache.find(function (item) {
            return String(item._id) === String(id);
        });

        if (encontrado) {
            abrirModalConDatos(encontrado);
            return;
        }

        try {
            var res = await fetch(API_URL + '/' + encodeURIComponent(id));
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var gasto = await res.json();
            abrirModalConDatos(gasto);
        } catch (err) {
            console.error('Error al consultar gasto:', err);
            mostrarAlerta('error', 'No se pudo cargar el detalle del gasto.');
        }
    };

    if (btnCerrarModalVer) {
        btnCerrarModalVer.addEventListener('click', cerrarModalGasto);
    }

    if (btnCerrarModalVerFooter) {
        btnCerrarModalVerFooter.addEventListener('click', cerrarModalGasto);
    }

    if (modalVer) {
        modalVer.addEventListener('click', function (event) {
            if (event.target === modalVer) {
                cerrarModalGasto();
            }
        });
    }

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && modalVer && modalVer.style.display === 'flex') {
            cerrarModalGasto();
        }
    });

    // Modal de edición
    var modalEditar = document.getElementById('modalEditarGasto');
    var formEditar = document.getElementById('formEditarGasto');
    var btnCerrarModalEdit = document.getElementById('btnCerrarModalEdit');
    var btnCancelarModalEdit = document.getElementById('btnCancelarModalEdit');

    function setInputValor(id, valor) {
        var el = document.getElementById(id);
        if (el) el.value = valor !== undefined && valor !== null ? valor : '';
    }

    function normalizarFechaInput(fechaRaw) {
        if (!fechaRaw) return '';
        var str = String(fechaRaw).trim();
        if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
            return str.slice(0, 10);
        }
        var partes = str.split('/');
        if (partes.length === 3) {
            var dia = partes[0].padStart(2, '0');
            var mes = partes[1].padStart(2, '0');
            var anio = partes[2];
            return anio + '-' + mes + '-' + dia;
        }
        return '';
    }

    function abrirModalEdicionConDatos(gasto) {
        if (!modalEditar || !gasto) return;

        setInputValor('editGastoId', gasto._id);
        setInputValor('editDescripcion', gasto.DESCRIPCION);
        setInputValor('editMonto', gasto.MONTO);
        setInputValor('editFecha', normalizarFechaInput(gasto.FECHA));

        modalEditar.style.display = 'flex';
        modalEditar.setAttribute('aria-hidden', 'false');
    }

    function cerrarModalEdicion() {
        if (!modalEditar) return;
        modalEditar.style.display = 'none';
        modalEditar.setAttribute('aria-hidden', 'true');
        if (formEditar) formEditar.reset();
    }

    window.editarGasto = async function (id) {
        if (!id) return;

        var encontrado = gastosCache.find(function (item) {
            return String(item._id) === String(id);
        });

        if (encontrado) {
            abrirModalEdicionConDatos(encontrado);
            return;
        }

        try {
            var res = await fetch(API_URL + '/' + encodeURIComponent(id));
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var gasto = await res.json();
            abrirModalEdicionConDatos(gasto);
        } catch (err) {
            console.error('Error al cargar gasto para editar:', err);
            mostrarAlerta('error', 'No se pudo cargar el gasto para editar.');
        }
    };

    if (formEditar) {
        formEditar.addEventListener('submit', async function (event) {
            event.preventDefault();

            var id = document.getElementById('editGastoId').value.trim();
            if (!id) return;

            var payload = {
                DESCRIPCION: document.getElementById('editDescripcion').value.trim(),
                MONTO: Number(document.getElementById('editMonto').value),
                FECHA: document.getElementById('editFecha').value.trim()
            };

            if (!payload.DESCRIPCION || isNaN(payload.MONTO) || payload.MONTO < 0 || !payload.FECHA) {
                mostrarAlerta('error', 'Completa todos los campos obligatorios antes de guardar.');
                return;
            }

            var submitBtn = formEditar.querySelector('button[type="submit"]');
            if (submitBtn) submitBtn.disabled = true;

            try {
                var res = await fetch(API_URL + '/' + encodeURIComponent(id), {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (!res.ok) {
                    var errorDetalle = '';
                    try {
                        var errData = await res.json();
                        errorDetalle = errData.message || errData.error || '';
                    } catch (_) {
                        errorDetalle = await res.text().catch(function () { return ''; });
                    }
                    throw new Error('HTTP ' + res.status + (errorDetalle ? ': ' + errorDetalle : ''));
                }

                cerrarModalEdicion();
                mostrarAlerta('success', 'Gasto actualizado correctamente.');
                if (typeof cargarGastos === 'function') {
                    await cargarGastos();
                } else {
                    window.location.reload();
                }
            } catch (err) {
                console.error('Error al actualizar gasto:', err);
                mostrarAlerta('error', 'No se pudieron guardar los cambios. (' + err.message + ')');
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    if (btnCerrarModalEdit) {
        btnCerrarModalEdit.addEventListener('click', cerrarModalEdicion);
    }

    if (btnCancelarModalEdit) {
        btnCancelarModalEdit.addEventListener('click', cerrarModalEdicion);
    }

    if (modalEditar) {
        modalEditar.addEventListener('click', function (event) {
            if (event.target === modalEditar) {
                cerrarModalEdicion();
            }
        });
    }

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && modalEditar && modalEditar.style.display === 'flex') {
            cerrarModalEdicion();
        }
    });

    // Modal de eliminación
    var modalEliminar = document.getElementById('modalEliminarGasto');
    var btnCerrarModalDelete = document.getElementById('btnCerrarModalDelete');
    var btnCancelarModalDelete = document.getElementById('btnCancelarModalDelete');
    var btnConfirmarEliminar = document.getElementById('btnConfirmarEliminarGasto');

    function abrirModalEliminarConDatos(id, gasto) {
        if (!modalEliminar) return;

        var idInput = document.getElementById('deleteGastoId');
        var descEl = document.getElementById('deleteGastoDescripcion');
        var metaEl = document.getElementById('deleteGastoMeta');

        if (idInput) idInput.value = id;
        if (descEl) descEl.textContent = (gasto && gasto.DESCRIPCION) ? gasto.DESCRIPCION : 'este gasto';
        if (metaEl) {
            var montoStr = (gasto && gasto.MONTO !== undefined) ? formatMonto(gasto.MONTO) : '';
            var fechaStr = (gasto && gasto.FECHA) ? formatFecha(gasto.FECHA) : '';
            var resumen = [montoStr, fechaStr].filter(Boolean).join(' · ');
            metaEl.textContent = resumen || 'Sin monto ni fecha registrada';
        }

        modalEliminar.style.display = 'flex';
        modalEliminar.setAttribute('aria-hidden', 'false');
    }

    function cerrarModalEliminar() {
        if (!modalEliminar) return;
        modalEliminar.style.display = 'none';
        modalEliminar.setAttribute('aria-hidden', 'true');
        var idInput = document.getElementById('deleteGastoId');
        if (idInput) idInput.value = '';
    }

    window.eliminarGasto = function (id) {
        if (!id) return;

        var encontrado = gastosCache.find(function (item) {
            return String(item._id) === String(id);
        });

        abrirModalEliminarConDatos(id, encontrado);
    };

    if (btnConfirmarEliminar) {
        btnConfirmarEliminar.addEventListener('click', async function () {
            var idInput = document.getElementById('deleteGastoId');
            var id = idInput ? idInput.value.trim() : '';
            if (!id) return;

            btnConfirmarEliminar.disabled = true;

            try {
                var res = await fetch(API_URL + '/' + encodeURIComponent(id), {
                    method: 'DELETE'
                });

                if (!res.ok) {
                    var errorDetalle = '';
                    try {
                        var errData = await res.json();
                        errorDetalle = errData.message || errData.error || '';
                    } catch (_) {
                        errorDetalle = await res.text().catch(function () { return ''; });
                    }
                    throw new Error('HTTP ' + res.status + (errorDetalle ? ': ' + errorDetalle : ''));
                }

                cerrarModalEliminar();
                mostrarAlerta('success', 'Gasto eliminado correctamente.');
                if (typeof cargarGastos === 'function') {
                    await cargarGastos();
                } else {
                    window.location.reload();
                }
            } catch (err) {
                console.error('Error al eliminar gasto:', err);
                mostrarAlerta('error', 'No se pudo eliminar el gasto. (' + err.message + ')');
            } finally {
                btnConfirmarEliminar.disabled = false;
            }
        });
    }

    if (btnCerrarModalDelete) {
        btnCerrarModalDelete.addEventListener('click', cerrarModalEliminar);
    }

    if (btnCancelarModalDelete) {
        btnCancelarModalDelete.addEventListener('click', cerrarModalEliminar);
    }

    if (modalEliminar) {
        modalEliminar.addEventListener('click', function (event) {
            if (event.target === modalEliminar) {
                cerrarModalEliminar();
            }
        });
    }

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && modalEliminar && modalEliminar.style.display === 'flex') {
            cerrarModalEliminar();
        }
    });

})();