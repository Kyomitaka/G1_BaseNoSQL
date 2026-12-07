(function () {
    'use strict';

    var API_URL = '/api/personas';

    var tbody = document.getElementById('personasTbody') || document.querySelector('tbody');
    var searchInput = document.getElementById('searchInput');
    var perPageSelect = document.getElementById('perPageSelect');
    var info = document.getElementById('paginationInfo');
    var btns = document.getElementById('paginationBtns');
    var footer = document.getElementById('tableFooter') || document.querySelector('.table-footer');
    var btnNueva = document.getElementById('btnNuevaPersona');

    var personasCache = [];
    var rows = [];
    var currentPage = 1;
    var filtered = [];

    var svgVer = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    var svgEditar = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
    var svgEliminar = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';

    function norm(t) {
        return (t || '').toString().toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function escapar(valor) {
        return String(valor ?? '').replace(/[&<>"']/g, function (caracter) {
            return {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            }[caracter];
        });
    }

    function formatFecha(fechaIso) {
        if (!fechaIso) return '-';
        var d = new Date(fechaIso);
        if (isNaN(d.getTime())) return String(fechaIso);
        return d.toLocaleDateString('es-CR', { timeZone: 'UTC' });
    }

    function normalizarFechaInput(fechaRaw) {
        if (!fechaRaw) return '';
        var str = String(fechaRaw).trim();
        if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
            return str.slice(0, 10);
        }
        var d = new Date(str);
        if (!isNaN(d.getTime())) {
            return d.toISOString().slice(0, 10);
        }
        return '';
    }

    function nombreCompleto(per) {
        if (!per) return '-';
        return [per.NOMBRE, per.PRIMER_APELLIDO, per.SEGUNDO_APELLIDO]
            .filter(Boolean)
            .join(' ') || '-';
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
        var elTotal = document.getElementById('statTotal');
        var elCedula = document.getElementById('statCedula');
        var elMenor = document.getElementById('statMenor');

        if (elTotal) elTotal.textContent = lista.length;
        if (elCedula) {
            elCedula.textContent = lista.filter(function (p) {
                return norm(p.TIPO_IDENTIFICACION) === 'cedula';
            }).length;
        }
        if (elMenor) {
            elMenor.textContent = lista.filter(function (p) {
                return norm(p.TIPO_IDENTIFICACION) === 'menor de edad';
            }).length;
        }
    }

    function buildRow(per) {
        var tr = document.createElement('tr');
        var id = per._id || '';
        var identificacion = per.IDENTIFICACION || '-';
        var tipoId = per.TIPO_IDENTIFICACION || '-';
        var nombre = nombreCompleto(per);
        var correo = per.CORREO || '-';
        var sexo = per.SEXO || '-';
        var sangre = per.TIPO_SANGRE || '-';
        var nacionalidad = per.NACIONALIDAD || '-';
        var nacimiento = formatFecha(per.FECHA_NACIMIENTO);

        tr.setAttribute('data-row', 'true');
        tr.dataset.busqueda = [identificacion, tipoId, nombre, correo, nacionalidad].join(' ');

        tr.innerHTML =
            '<td>' + escapar(identificacion) + '</td>' +
            '<td>' + escapar(tipoId) + '</td>' +
            '<td>' + escapar(nombre) + '</td>' +
            '<td>' + escapar(correo) + '</td>' +
            '<td>' + escapar(sexo) + '</td>' +
            '<td>' + escapar(sangre) + '</td>' +
            '<td>' + escapar(nacionalidad) + '</td>' +
            '<td>' + escapar(nacimiento) + '</td>' +
            '<td>' +
                '<div class="actions-cell">' +
                    '<button type="button" class="btn-action btn-view" title="Ver" aria-label="Ver persona" onclick="verPersona(\'' + escapar(id) + '\')">' +
                        svgVer +
                    '</button>' +
                    '<button type="button" class="btn-action btn-edit" title="Editar" aria-label="Editar persona" onclick="editarPersona(\'' + escapar(id) + '\')">' +
                        svgEditar +
                    '</button>' +
                    '<button type="button" class="btn-action btn-cancelar" title="Eliminar" aria-label="Eliminar persona" onclick="eliminarPersona(\'' + escapar(id) + '\')">' +
                        svgEliminar +
                    '</button>' +
                '</div>' +
            '</td>';

        return tr;
    }

    function applyFilters() {
        var q = norm(searchInput ? searchInput.value : '').trim();
        filtered = rows.filter(function (r) {
            return !q || norm(r.dataset.busqueda || '').indexOf(q) !== -1;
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
                : 'Mostrando ' + (start + 1) + '–' + end + ' de ' + total + ' personas';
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

    async function cargarPersonas() {
        if (!tbody) return;
        try {
            var res = await fetch(API_URL);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var data = await res.json();
            personasCache = Array.isArray(data) ? data : [];

            actualizarStats(personasCache);
            tbody.innerHTML = '';

            if (!personasCache.length) {
                tbody.innerHTML = '<tr><td colspan="9"><div class="empty-state"><p>No hay personas registradas.</p></div></td></tr>';
                rows = [];
                filtered = [];
                if (footer) footer.style.display = 'none';
                return;
            }

            rows = personasCache.map(function (per) {
                var tr = buildRow(per);
                tbody.appendChild(tr);
                return tr;
            });

            applyFilters();
        } catch (err) {
            console.error('Error al cargar personas:', err);
            tbody.innerHTML = '<tr><td colspan="9"><div class="empty-state"><p>Error al cargar personas.</p></div></td></tr>';
        }
    }

    if (searchInput) searchInput.addEventListener('input', applyFilters);
    if (perPageSelect) perPageSelect.addEventListener('change', function () { currentPage = 1; render(); });

    // Modal Ver Persona
    var modalVer = document.getElementById('modalVerPersona');
    var btnCerrarModalPer = document.getElementById('btnCerrarModalPer');
    var btnCerrarModalPerFooter = document.getElementById('btnCerrarModalPerFooter');

    function setModalTexto(id, valor) {
        var el = document.getElementById(id);
        if (el) el.textContent = valor || '-';
    }

    function abrirModalVer(per) {
        if (!modalVer || !per) return;
        var apellidos = [per.PRIMER_APELLIDO, per.SEGUNDO_APELLIDO].filter(Boolean).join(' ') || '-';

        setModalTexto('modalPerNombre', nombreCompleto(per));
        setModalTexto('modalChipIdentificacion', per.IDENTIFICACION || '-');
        setModalTexto('modalChipTipo', per.TIPO_IDENTIFICACION || '-');
        setModalTexto('modalChipSangre', per.TIPO_SANGRE || '-');

        setModalTexto('modalPerIdentificacion', per.IDENTIFICACION);
        setModalTexto('modalPerTipo', per.TIPO_IDENTIFICACION);
        setModalTexto('modalPerPrimerNombre', per.NOMBRE);
        setModalTexto('modalPerApellidos', apellidos);
        setModalTexto('modalPerNacimiento', formatFecha(per.FECHA_NACIMIENTO));
        setModalTexto('modalPerCorreo', per.CORREO);
        setModalTexto('modalPerSexo', per.SEXO);
        setModalTexto('modalPerSangre', per.TIPO_SANGRE);
        setModalTexto('modalPerNacionalidad', per.NACIONALIDAD);

        modalVer.style.display = 'flex';
        modalVer.setAttribute('aria-hidden', 'false');
    }

    function cerrarModalVer() {
        if (!modalVer) return;
        modalVer.style.display = 'none';
        modalVer.setAttribute('aria-hidden', 'true');
    }

    window.verPersona = async function (id) {
        if (!id) return;
        var encontrada = personasCache.find(function (item) {
            return String(item._id) === String(id);
        });
        if (encontrada) {
            abrirModalVer(encontrada);
            return;
        }
        try {
            var res = await fetch(API_URL + '/' + encodeURIComponent(id));
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var per = await res.json();
            abrirModalVer(per);
        } catch (err) {
            console.error('Error al consultar persona:', err);
            mostrarAlerta('error', 'No se pudo cargar el detalle de la persona.');
        }
    };

    if (btnCerrarModalPer) btnCerrarModalPer.addEventListener('click', cerrarModalVer);
    if (btnCerrarModalPerFooter) btnCerrarModalPerFooter.addEventListener('click', cerrarModalVer);
    if (modalVer) {
        modalVer.addEventListener('click', function (event) {
            if (event.target === modalVer) cerrarModalVer();
        });
    }

    // Modal Crear / Editar Persona
    var modalForm = document.getElementById('modalFormPersona');
    var formPersona = document.getElementById('formPersona');
    var btnCerrarModalFormPer = document.getElementById('btnCerrarModalFormPer');
    var btnCancelarModalFormPer = document.getElementById('btnCancelarModalFormPer');

    function setInputValor(id, valor) {
        var el = document.getElementById(id);
        if (el) el.value = valor || '';
    }

    function abrirModalForm(per) {
        if (!modalForm || !formPersona) return;
        formPersona.reset();

        var titulo = document.getElementById('modalFormPerTitulo');
        if (titulo) titulo.textContent = per ? 'Editar Persona' : 'Nueva Persona';

        setInputValor('personaId', per ? per._id : '');
        setInputValor('inputIdentificacion', per ? per.IDENTIFICACION : '');
        setInputValor('inputTipoIdentificacion', per ? per.TIPO_IDENTIFICACION : '');
        setInputValor('inputNombre', per ? per.NOMBRE : '');
        setInputValor('inputPrimerApellido', per ? per.PRIMER_APELLIDO : '');
        setInputValor('inputSegundoApellido', per ? per.SEGUNDO_APELLIDO : '');
        setInputValor('inputFechaNacimiento', per ? normalizarFechaInput(per.FECHA_NACIMIENTO) : '');
        setInputValor('inputCorreo', per ? per.CORREO : '');
        setInputValor('inputSexo', per ? per.SEXO : '');
        setInputValor('inputTipoSangre', per ? per.TIPO_SANGRE : '');
        setInputValor('inputNacionalidad', per ? per.NACIONALIDAD : '');

        modalForm.style.display = 'flex';
        modalForm.setAttribute('aria-hidden', 'false');
    }

    function cerrarModalForm() {
        if (!modalForm) return;
        modalForm.style.display = 'none';
        modalForm.setAttribute('aria-hidden', 'true');
        if (formPersona) formPersona.reset();
    }

    if (btnNueva) {
        btnNueva.addEventListener('click', function () {
            abrirModalForm(null);
        });
    }

    window.editarPersona = async function (id) {
        if (!id) return;
        var encontrada = personasCache.find(function (item) {
            return String(item._id) === String(id);
        });
        if (encontrada) {
            abrirModalForm(encontrada);
            return;
        }
        try {
            var res = await fetch(API_URL + '/' + encodeURIComponent(id));
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var per = await res.json();
            abrirModalForm(per);
        } catch (err) {
            console.error('Error al cargar persona para editar:', err);
            mostrarAlerta('error', 'No se pudo cargar la persona para editar.');
        }
    };

    if (formPersona) {
        formPersona.addEventListener('submit', async function (event) {
            event.preventDefault();

            var id = document.getElementById('personaId').value.trim();
            var payload = {
                IDENTIFICACION: document.getElementById('inputIdentificacion').value.trim(),
                TIPO_IDENTIFICACION: document.getElementById('inputTipoIdentificacion').value.trim(),
                NOMBRE: document.getElementById('inputNombre').value.trim(),
                PRIMER_APELLIDO: document.getElementById('inputPrimerApellido').value.trim(),
                SEGUNDO_APELLIDO: document.getElementById('inputSegundoApellido').value.trim(),
                FECHA_NACIMIENTO: document.getElementById('inputFechaNacimiento').value || null,
                CORREO: document.getElementById('inputCorreo').value.trim(),
                SEXO: document.getElementById('inputSexo').value.trim(),
                TIPO_SANGRE: document.getElementById('inputTipoSangre').value.trim(),
                NACIONALIDAD: document.getElementById('inputNacionalidad').value.trim()
            };

            if (!payload.IDENTIFICACION || !payload.TIPO_IDENTIFICACION || !payload.NOMBRE || !payload.PRIMER_APELLIDO) {
                mostrarAlerta('error', 'Completa los campos obligatorios antes de guardar.');
                return;
            }

            var submitBtn = formPersona.querySelector('button[type="submit"]');
            if (submitBtn) submitBtn.disabled = true;

            try {
                var url = id ? API_URL + '/' + encodeURIComponent(id) : API_URL;
                var metodo = id ? 'PUT' : 'POST';

                var res = await fetch(url, {
                    method: metodo,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (!res.ok) {
                    var errorDetalle = '';
                    try {
                        var errData = await res.json();
                        errorDetalle = errData.error || errData.message || '';
                    } catch (_) {}
                    throw new Error('HTTP ' + res.status + (errorDetalle ? ': ' + errorDetalle : ''));
                }

                cerrarModalForm();
                mostrarAlerta('success', id ? 'Persona actualizada correctamente.' : 'Persona registrada correctamente.');
                await cargarPersonas();
            } catch (err) {
                console.error('Error al guardar persona:', err);
                mostrarAlerta('error', 'No se pudo guardar la persona. (' + err.message + ')');
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    if (btnCerrarModalFormPer) btnCerrarModalFormPer.addEventListener('click', cerrarModalForm);
    if (btnCancelarModalFormPer) btnCancelarModalFormPer.addEventListener('click', cerrarModalForm);
    if (modalForm) {
        modalForm.addEventListener('click', function (event) {
            if (event.target === modalForm) cerrarModalForm();
        });
    }

    // Modal Eliminar Persona
    var modalEliminar = document.getElementById('modalEliminarPersona');
    var btnCerrarModalDeletePer = document.getElementById('btnCerrarModalDeletePer');
    var btnCancelarModalDeletePer = document.getElementById('btnCancelarModalDeletePer');
    var btnConfirmarEliminarPer = document.getElementById('btnConfirmarEliminarPer');

    function abrirModalEliminar(id, per) {
        if (!modalEliminar) return;
        var idInput = document.getElementById('deletePersonaId');
        var nombreEl = document.getElementById('deletePersonaNombre');
        if (idInput) idInput.value = id;
        if (nombreEl) nombreEl.textContent = per ? nombreCompleto(per) : 'esta persona';

        modalEliminar.style.display = 'flex';
        modalEliminar.setAttribute('aria-hidden', 'false');
    }

    function cerrarModalEliminar() {
        if (!modalEliminar) return;
        modalEliminar.style.display = 'none';
        modalEliminar.setAttribute('aria-hidden', 'true');
        var idInput = document.getElementById('deletePersonaId');
        if (idInput) idInput.value = '';
    }

    window.eliminarPersona = function (id) {
        if (!id) return;
        var encontrada = personasCache.find(function (item) {
            return String(item._id) === String(id);
        });
        abrirModalEliminar(id, encontrada);
    };

    if (btnConfirmarEliminarPer) {
        btnConfirmarEliminarPer.addEventListener('click', async function () {
            var idInput = document.getElementById('deletePersonaId');
            var id = idInput ? idInput.value.trim() : '';
            if (!id) return;

            btnConfirmarEliminarPer.disabled = true;
            try {
                var res = await fetch(API_URL + '/' + encodeURIComponent(id), {
                    method: 'DELETE'
                });
                if (!res.ok) throw new Error('HTTP ' + res.status);

                cerrarModalEliminar();
                mostrarAlerta('success', 'Persona eliminada correctamente.');
                await cargarPersonas();
            } catch (err) {
                console.error('Error al eliminar persona:', err);
                mostrarAlerta('error', 'No se pudo eliminar la persona.');
            } finally {
                btnConfirmarEliminarPer.disabled = false;
            }
        });
    }

    if (btnCerrarModalDeletePer) btnCerrarModalDeletePer.addEventListener('click', cerrarModalEliminar);
    if (btnCancelarModalDeletePer) btnCancelarModalDeletePer.addEventListener('click', cerrarModalEliminar);
    if (modalEliminar) {
        modalEliminar.addEventListener('click', function (event) {
            if (event.target === modalEliminar) cerrarModalEliminar();
        });
    }

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            cerrarModalVer();
            cerrarModalForm();
            cerrarModalEliminar();
        }
    });

    cargarPersonas();
})();