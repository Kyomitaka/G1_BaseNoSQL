

(function () {
    'use strict';

    var API_URL = '/api/actividades';
    var form = document.getElementById('formNuevaActividad');

    function mostrarAlerta(tipo, texto) {
        var successBox = document.getElementById('alertSuccess');
        var errorBox = document.getElementById('alertError');

        if (successBox) successBox.style.display = 'none';
        if (errorBox) errorBox.style.display = 'none';

        if (tipo === 'success' && successBox) {
            var msgSuccess = document.getElementById('msgSuccess');
            if (msgSuccess) msgSuccess.textContent = texto;
            successBox.style.display = 'flex';
        } else if (tipo === 'error' && errorBox) {
            var msgError = document.getElementById('msgError');
            if (msgError) msgError.textContent = texto;
            errorBox.style.display = 'flex';
        }
    }

    function obtenerValor(id) {
        var el = document.getElementById(id);
        return el ? el.value.trim() : '';
    }

    if (!form) return;

    form.addEventListener('submit', async function (event) {
        event.preventDefault();

        var payload = {
            NOMBRE: obtenerValor('nombre'),
            TEMA: obtenerValor('tema'),
            FECHA: obtenerValor('fecha'),
            HORA: obtenerValor('hora'),
            LUGAR: obtenerValor('lugar'),
            MATERIALES: obtenerValor('materiales'),
            OBJETIVOS: obtenerValor('objetivos'),
            DESCRIPCION: obtenerValor('descripcion')
        };

        if (!payload.NOMBRE || !payload.TEMA || !payload.FECHA || !payload.HORA || !payload.LUGAR) {
            mostrarAlerta('error', 'Por favor completa los campos obligatorios.');
            return;
        }

        var submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;

        try {
            var res = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                throw new Error('HTTP ' + res.status);
            }

            mostrarAlerta('success', 'Actividad registrada correctamente. Redirigiendo...');
            setTimeout(function () {
                window.location.href = '/actividades';
            }, 600);
        } catch (err) {
            console.error('Error al crear actividad:', err);
            mostrarAlerta('error', 'No se pudo guardar la actividad. Revisa los datos e inténtalo de nuevo.');
            if (submitBtn) submitBtn.disabled = false;
        }
    });
})();