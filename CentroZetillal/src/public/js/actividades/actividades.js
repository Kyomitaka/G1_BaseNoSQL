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

    window.eliminarActividad = async function (id) {
        if (!id) return;
        window.location.href = '/actividades/' + encodeURIComponent(id) + '/eliminar';
    };

    if (btnNueva) {
        btnNueva.addEventListener('click', function () {
            window.location.href = '/actividades/nueva';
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

    // Modal de detalle
    var modalVer = document.getElementById('modalVerActividad');
    var btnCerrarModalAct = document.getElementById('btnCerrarModalAct');
    var btnCerrarModalActFooter = document.getElementById('btnCerrarModalActFooter');

    function setModalTexto(id, valor) {
        var el = document.getElementById(id);
        if (el) el.textContent = valor || '-';
    }

    function abrirModalConDatos(act) {
        if (!modalVer || !act) return;

        var nombre = act.NOMBRE || 'Sin nombre';
        var descripcion = act.DESCRIPCION || 'Sin descripción';
        var fecha = formatFecha(act.FECHA) || '-';
        var hora = act.HORA || '-';
        var tema = act.TEMA || '-';
        var lugar = act.LUGAR || '-';
        var objetivos = act.OBJETIVOS || '-';
        var materiales = act.MATERIALES || '-';

        setModalTexto('modalActNombre', nombre);
        setModalTexto('modalChipFecha', fecha);
        setModalTexto('modalChipHora', hora);
        setModalTexto('modalChipTema', tema);

        setModalTexto('modalActDescripcion', descripcion);
        setModalTexto('modalActLugar', lugar);
        setModalTexto('modalActTema', tema);
        setModalTexto('modalActFecha', fecha);
        setModalTexto('modalActHora', hora);
        setModalTexto('modalActObjetivos', objetivos);
        setModalTexto('modalActMateriales', materiales);

        modalVer.style.display = 'flex';
        modalVer.setAttribute('aria-hidden', 'false');
    }

    function cerrarModalActividad() {
        if (!modalVer) return;
        modalVer.style.display = 'none';
        modalVer.setAttribute('aria-hidden', 'true');
    }

    window.verActividad = async function (id) {
        if (!id) return;

        var encontrada = actividadesCache.find(function (item) {
            return String(item._id) === String(id);
        });

        if (encontrada) {
            abrirModalConDatos(encontrada);
            return;
        }

        try {
            var res = await fetch(API_URL + '/' + encodeURIComponent(id));
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var act = await res.json();
            abrirModalConDatos(act);
        } catch (err) {
            console.error('Error al consultar actividad:', err);
            mostrarAlerta('error', 'No se pudo cargar el detalle de la actividad.');
        }
    };

    if (btnCerrarModalAct) {
        btnCerrarModalAct.addEventListener('click', cerrarModalActividad);
    }

    if (btnCerrarModalActFooter) {
        btnCerrarModalActFooter.addEventListener('click', cerrarModalActividad);
    }

    if (modalVer) {
        modalVer.addEventListener('click', function (event) {
            if (event.target === modalVer) {
                cerrarModalActividad();
            }
        });
    }

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && modalVer && modalVer.style.display === 'flex') {
            cerrarModalActividad();
        }
    });

    // Modal de edición
    var modalEditar = document.getElementById('modalEditarActividad');
    var formEditar = document.getElementById('formEditarActividad');
    var btnCerrarModalEdit = document.getElementById('btnCerrarModalEdit');
    var btnCancelarModalEdit = document.getElementById('btnCancelarModalEdit');

    function setInputValor(id, valor) {
        var el = document.getElementById(id);
        if (el) el.value = valor || '';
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

    function abrirModalEdicionConDatos(act) {
        if (!modalEditar || !act) return;

        setInputValor('editActividadId', act._id);
        setInputValor('editNombre', act.NOMBRE);
        setInputValor('editTema', act.TEMA);
        setInputValor('editFecha', normalizarFechaInput(act.FECHA));
        setInputValor('editHora', act.HORA);
        setInputValor('editLugar', act.LUGAR);
        setInputValor('editMateriales', act.MATERIALES);
        setInputValor('editObjetivos', act.OBJETIVOS);
        setInputValor('editDescripcion', act.DESCRIPCION);

        modalEditar.style.display = 'flex';
        modalEditar.setAttribute('aria-hidden', 'false');
    }

    function cerrarModalEdicion() {
        if (!modalEditar) return;
        modalEditar.style.display = 'none';
        modalEditar.setAttribute('aria-hidden', 'true');
        if (formEditar) formEditar.reset();
    }

    window.editarActividad = async function (id) {
        if (!id) return;

        var encontrada = actividadesCache.find(function (item) {
            return String(item._id) === String(id);
        });

        if (encontrada) {
            abrirModalEdicionConDatos(encontrada);
            return;
        }

        try {
            var res = await fetch(API_URL + '/' + encodeURIComponent(id));
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var act = await res.json();
            abrirModalEdicionConDatos(act);
        } catch (err) {
            console.error('Error al cargar actividad para editar:', err);
            mostrarAlerta('error', 'No se pudo cargar la actividad para editar.');
        }
    };

    if (formEditar) {
        formEditar.addEventListener('submit', async function (event) {
            event.preventDefault();

            var id = document.getElementById('editActividadId').value.trim();
            if (!id) return;

            var payload = {
                NOMBRE: document.getElementById('editNombre').value.trim(),
                TEMA: document.getElementById('editTema').value.trim(),
                FECHA: document.getElementById('editFecha').value.trim(),
                HORA: document.getElementById('editHora').value.trim(),
                LUGAR: document.getElementById('editLugar').value.trim(),
                MATERIALES: document.getElementById('editMateriales').value.trim(),
                OBJETIVOS: document.getElementById('editObjetivos').value.trim(),
                DESCRIPCION: document.getElementById('editDescripcion').value.trim()
            };

            if (!payload.NOMBRE || !payload.TEMA || !payload.FECHA || !payload.HORA || !payload.LUGAR) {
                mostrarAlerta('error', 'Completa todos los campos obligatorios antes de guardar.');
                return;
            }

            var submitBtn = formEditar.querySelector('button[type="submit"]');
            if (submitBtn) submitBtn.disabled = true;

            try {
                var res = await fetch(API_URL + '/' + encodeURIComponent(id), {
                    method: 'PUT', // cámbialo a 'PUT' si tu ruta en Express es .put()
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
                mostrarAlerta('success', 'Actividad actualizada correctamente.');
                if (typeof cargarActividades === 'function') {
                    await cargarActividades();
                } else {
                    window.location.reload();
                }
            } catch (err) {
                console.error('Error al actualizar actividad:', err);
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
    var modalEliminar = document.getElementById('modalEliminarActividad');
    var btnCerrarModalDelete = document.getElementById('btnCerrarModalDelete');
    var btnCancelarModalDelete = document.getElementById('btnCancelarModalDelete');
    var btnConfirmarEliminar = document.getElementById('btnConfirmarEliminar');

    function abrirModalEliminarConDatos(id, act) {
        if (!modalEliminar) return;

        var idInput = document.getElementById('deleteActividadId');
        var nombreEl = document.getElementById('deleteActividadNombre');
        var metaEl = document.getElementById('deleteActividadMeta');

        if (idInput) idInput.value = id;
        if (nombreEl) nombreEl.textContent = (act && act.NOMBRE) ? act.NOMBRE : 'esta actividad';
        if (metaEl) {
            var fechaStr = (act && act.FECHA) ? formatFecha(act.FECHA) : '';
            var horaStr = (act && act.HORA) ? act.HORA : '';
            var resumen = [fechaStr, horaStr].filter(Boolean).join(' · ');
            metaEl.textContent = resumen || 'Sin fecha u hora registrada';
        }

        modalEliminar.style.display = 'flex';
        modalEliminar.setAttribute('aria-hidden', 'false');
    }

    function cerrarModalEliminar() {
        if (!modalEliminar) return;
        modalEliminar.style.display = 'none';
        modalEliminar.setAttribute('aria-hidden', 'true');
        var idInput = document.getElementById('deleteActividadId');
        if (idInput) idInput.value = '';
    }

    window.eliminarActividad = function (id) {
        if (!id) return;

        var encontrada = actividadesCache.find(function (item) {
            return String(item._id) === String(id);
        });

        abrirModalEliminarConDatos(id, encontrada);
    };

    if (btnConfirmarEliminar) {
        btnConfirmarEliminar.addEventListener('click', async function () {
            var idInput = document.getElementById('deleteActividadId');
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
                mostrarAlerta('success', 'Actividad eliminada correctamente.');
                if (typeof cargarActividades === 'function') {
                    await cargarActividades();
                } else {
                    window.location.reload();
                }
            } catch (err) {
                console.error('Error al eliminar actividad:', err);
                mostrarAlerta('error', 'No se pudo eliminar la actividad. (' + err.message + ')');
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