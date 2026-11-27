(function () {
    'use strict';

    var API_URL = '/api/gastos';
    var form = document.getElementById('formNuevoGasto');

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

        var montoRaw = obtenerValor('monto');
        var payload = {
            DESCRIPCION: obtenerValor('descripcion'),
            MONTO: Number(montoRaw),
            FECHA: obtenerValor('fecha')
        };

        if (!payload.DESCRIPCION || montoRaw === '' || isNaN(payload.MONTO) || payload.MONTO < 0 || !payload.FECHA) {
            mostrarAlerta('error', 'Por favor completa los campos obligatorios con datos válidos.');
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

            mostrarAlerta('success', 'Gasto registrado correctamente. Redirigiendo...');
            setTimeout(function () {
                window.location.href = '/gastos';
            }, 600);
        } catch (err) {
            console.error('Error al crear gasto:', err);
            mostrarAlerta('error', 'No se pudo guardar el gasto. Revisa los datos e inténtalo de nuevo.');
            if (submitBtn) submitBtn.disabled = false;
        }
    });
})();