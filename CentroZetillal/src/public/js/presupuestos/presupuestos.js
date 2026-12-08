(function () {
    'use strict';

    const API = '/api/presupuestos';
    const API_ENTIDADES = '/api/presupuestos/entidades-estatales';

    const $ = id => document.getElementById(id);

    let registros = [];
    let entidades = [];
    let errorEntidades = '';
    let pagina = 1;
    let idPorEliminar = null;

    const svgEditar = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
    const svgEliminar = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';

    const esc = valor => String(valor ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[caracter]));

    function formatoMonto(monto) {
        return '₡' + Number(monto || 0).toLocaleString('es-CR');
    }

    function idEntidadDe(presupuesto) {
        const ref = presupuesto.ID_ENTIDAD_ESTATAL;

        if (!ref) return '';

        return String(typeof ref === 'object' ? (ref._id ?? '') : ref);
    }

    function nombreEntidad(presupuesto) {
        if (presupuesto.ENTIDAD_ESTATAL) return presupuesto.ENTIDAD_ESTATAL;

        const ref = presupuesto.ID_ENTIDAD_ESTATAL;

        if (!ref) return 'No asociada';

        if (typeof ref === 'object' && ref.NOMBRE) return ref.NOMBRE;

        const entidad = entidades.find(e => String(e._id) === idEntidadDe(presupuesto));

        return entidad ? entidad.NOMBRE : 'No asociada';
    }

    function mostrarMensaje(texto, error = false) {
        $('alertSuccess').style.display = 'none';
        $('alertError').style.display = 'none';

        const sufijo = error ? 'Error' : 'Success';

        $('msg' + sufijo).textContent = texto;
        $('alert' + sufijo).style.display = 'flex';
    }

    function modal(id, abrir) {
        const el = $(id);

        el.style.display = abrir ? 'flex' : 'none';
        el.setAttribute('aria-hidden', String(!abrir));
    }

    function boton(texto, clase, fn) {
        const b = document.createElement('button');

        b.type = 'button';
        b.className = clase;
        b.textContent = texto;
        b.addEventListener('click', fn);

        return b;
    }

    function actualizarEstadisticas() {
        const total = registros.length;

        const montoTotal = registros.reduce(
            (suma, p) => suma + Number(p.MONTO || 0),
            0
        );

        const estatales = registros.filter(
            p => p.TIPO_FONDO === 'Estatal'
        ).length;

        $('statTotal').textContent = total;
        $('statAsignado').textContent = formatoMonto(montoTotal);
        $('statEstatal').textContent = estatales;
    }

    /* ─── Render de tabla con paginación ─── */

    function pintar() {
        const busqueda = $('buscar').value.toLowerCase().trim();

        const filtrados = registros.filter(presupuesto => {
            const entidad = nombreEntidad(presupuesto);

            return [
                entidad,
                presupuesto.TIPO_FONDO,
                presupuesto.DESCRIPCION,
                presupuesto.MONTO,
                presupuesto.FECHA
            ].some(valor =>
                String(valor ?? '').toLowerCase().includes(busqueda)
            );
        });

        const size = Number($('perPageSelect').value);
        const paginas = Math.max(1, Math.ceil(filtrados.length / size));

        pagina = Math.min(pagina, paginas);

        const inicio = (pagina - 1) * size;
        const visibles = filtrados.slice(inicio, inicio + size);

        $('tablaBody').innerHTML = visibles.length
            ? visibles.map(p => `
                <tr>
                    <td>${esc(nombreEntidad(p))}</td>
                    <td>
                        <span class="tipo-fondo">
                            ${esc(p.TIPO_FONDO)}
                        </span>
                    </td>
                    <td class="celda-descripcion">${esc(p.DESCRIPCION)}</td>
                    <td>${p.FECHA && !isNaN(new Date(p.FECHA).getTime())
                        ? new Date(p.FECHA).toLocaleDateString('es-CR')
                        : '-'}</td>
                    <td><strong>${formatoMonto(p.MONTO)}</strong></td>
                    <td class="actions-cell">
                        <button class="btn-action btn-edit" type="button" title="Editar"
                            aria-label="Editar" data-edit="${esc(p._id)}">
                            ${svgEditar}
                        </button>
                        <button class="btn-action btn-cancelar" type="button" title="Eliminar"
                            aria-label="Eliminar" data-delete="${esc(p._id)}">
                            ${svgEliminar}
                        </button>
                    </td>
                </tr>
            `).join('')
            : `
                <tr>
                    <td colspan="6">
                        <div class="empty-state">
                            <p>No se encontraron registros.</p>
                        </div>
                    </td>
                </tr>
            `;

        $('paginationInfo').textContent = filtrados.length
            ? `Mostrando ${inicio + 1}–${Math.min(inicio + size, filtrados.length)} de ${filtrados.length}`
            : '0 registros';

        const btns = $('paginationBtns');
        btns.innerHTML = '';

        const prev = boton('‹', 'page-btn', () => { pagina--; pintar(); });
        prev.disabled = pagina === 1;
        btns.appendChild(prev);

        btns.appendChild(boton(String(pagina), 'page-btn active', () => {}));

        const next = boton('›', 'page-btn', () => { pagina++; pintar(); });
        next.disabled = pagina === paginas;
        btns.appendChild(next);

        actualizarEstadisticas();
    }

    async function cargarEntidades() {
        const respuesta = await fetch(API_ENTIDADES);

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar las entidades estatales.');
        }

        const datos = await respuesta.json();
        entidades = Array.isArray(datos) ? datos : (Array.isArray(datos?.data) ? datos.data : []);

        $('entidadEstatal').innerHTML =
            '<option value="">Sin entidad asociada</option>' +
            entidades.map(entidad => `
                <option value="${esc(entidad._id)}">
                    ${esc(entidad.NOMBRE)}
                </option>
            `).join('');
    }

    async function cargar() {
        try {
            const respuesta = await fetch(API);

            if (!respuesta.ok) {
                throw new Error(`Error HTTP ${respuesta.status}`);
            }

            registros = await respuesta.json();

            if (!Array.isArray(registros)) {
                registros = [];
            }

            try {
                await cargarEntidades();
                errorEntidades = '';
            } catch (error) {
                errorEntidades = error.message;
                console.warn(error.message);
            }

            pintar();

        } catch (error) {
            mostrarMensaje(
                'No se pudieron cargar los presupuestos: ' + error.message,
                true
            );
        }
    }

    async function abrir(presupuesto = null) {
        $('formRegistro').reset();

        $('registroId').value = presupuesto ? presupuesto._id : '';

        $('modalTitulo').textContent = presupuesto
            ? 'Editar presupuesto'
            : 'Nuevo presupuesto';

        $('errorFormulario').textContent = '';

        if (!entidades.length) {
            try {
                await cargarEntidades();
                errorEntidades = '';
            } catch (error) {
                errorEntidades = error.message;
            }
        }

        if (errorEntidades) {
            $('errorFormulario').textContent = errorEntidades;
        }

        if (presupuesto) {
            const idEntidad = idEntidadDe(presupuesto);

            if (idEntidad &&
                ![...$('entidadEstatal').options].some(o => o.value === idEntidad)) {
                $('entidadEstatal').add(new Option(nombreEntidad(presupuesto), idEntidad));
            }

            $('monto').value = presupuesto.MONTO ?? '';
            $('tipoFondo').value = presupuesto.TIPO_FONDO || '';
            $('descripcion').value = presupuesto.DESCRIPCION || '';
            $('entidadEstatal').value = idEntidad;

            $('fecha').value = presupuesto.FECHA
                ? String(presupuesto.FECHA).substring(0, 10)
                : '';
        }

        modal('modal', true);
    }

    function cerrar() {
        modal('modal', false);
    }

    $('btnNuevo').addEventListener('click', () => abrir());

    $('btnRecargar').addEventListener('click', cargar);

    $('buscar').addEventListener('input', () => {
        pagina = 1;
        pintar();
    });

    $('perPageSelect').addEventListener('change', () => {
        pagina = 1;
        pintar();
    });

    $('cerrarModal').addEventListener('click', cerrar);

    $('cancelar').addEventListener('click', cerrar);

    /* Cierre de modales: botones, clic fuera y Escape */

    document.querySelectorAll('[data-close]').forEach(b => {
        b.addEventListener('click', () => modal(b.dataset.close, false));
    });

    document.querySelectorAll('.modal-backdrop').forEach(m => {
        m.addEventListener('click', evento => {
            if (evento.target === m) modal(m.id, false);
        });
    });

    document.addEventListener('keydown', evento => {
        if (evento.key === 'Escape') {
            document.querySelectorAll('.modal-backdrop').forEach(m => modal(m.id, false));
        }
    });

    /* Acciones de la tabla */

    $('tablaBody').addEventListener('click', evento => {
        const botonEditar = evento.target.closest('[data-edit]');
        const botonEliminar = evento.target.closest('[data-delete]');

        if (botonEditar) {
            const presupuesto = registros.find(
                p => String(p._id) === botonEditar.dataset.edit
            );

            if (presupuesto) abrir(presupuesto);
        }

        if (botonEliminar) {
            const id = botonEliminar.dataset.delete;

            const presupuesto = registros.find(
                p => String(p._id) === id
            );

            $('deleteName').textContent = presupuesto
                ? `${presupuesto.DESCRIPCION} — ${formatoMonto(presupuesto.MONTO)}`
                : '';

            idPorEliminar = id;
            modal('modalDelete', true);
        }
    });

    /* Eliminar (modal de confirmación en lugar de confirm()) */

    $('formDelete').addEventListener('submit', async evento => {
        evento.preventDefault();

        const id = idPorEliminar;

        modal('modalDelete', false);

        try {
            const respuesta = await fetch(`${API}/${encodeURIComponent(id)}`, {
                method: 'DELETE'
            });

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(datos.error || 'No se pudo eliminar el presupuesto.');
            }

            mostrarMensaje('Presupuesto eliminado correctamente.');
            await cargar();

        } catch (error) {
            mostrarMensaje(error.message, true);
        }
    });

    /* Guardar (crear / editar) */

    $('formRegistro').addEventListener('submit', async evento => {
        evento.preventDefault();

        const id = $('registroId').value;

        const data = {
            MONTO: Number($('monto').value),
            TIPO_FONDO: $('tipoFondo').value,
            DESCRIPCION: $('descripcion').value.trim(),
            FECHA: $('fecha').value,
            ID_ENTIDAD_ESTATAL: $('entidadEstatal').value || null
        };

        const tiposPermitidos = [
            'Estatal',
            'Donación',
            'Fondos propios'
        ];

        if (
            !Number.isFinite(data.MONTO) ||
            data.MONTO <= 0 ||
            !tiposPermitidos.includes(data.TIPO_FONDO) ||
            !data.DESCRIPCION ||
            !data.FECHA
        ) {
            $('errorFormulario').textContent =
                'Completa todos los campos correctamente.';
            return;
        }

        try {
            const respuesta = await fetch(
                id ? `${API}/${encodeURIComponent(id)}` : API,
                {
                    method: id ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                }
            );

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.error || datos.message || 'No se pudo guardar el presupuesto.'
                );
            }

            cerrar();

            mostrarMensaje(
                id
                    ? 'Presupuesto actualizado correctamente.'
                    : 'Presupuesto registrado correctamente.'
            );

            await cargar();

        } catch (error) {
            $('errorFormulario').textContent = error.message;
        }
    });

    cargar();

})();