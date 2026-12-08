package com.iagoanper.appingles;

import android.content.Context;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.os.PowerManager;
import android.view.WindowManager;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Controla o áudio da ligação com a professora:
 * - viva-voz ligado: som no alto-falante e tela sempre acesa (para a animação);
 * - viva-voz desligado: som no fone/ouvido e tela que apaga ao encostar no rosto (sensor de proximidade).
 */
@CapacitorPlugin(name = "Chamada")
public class ChamadaPlugin extends Plugin {

    private PowerManager.WakeLock proximidade;

    private AudioManager audio() {
        return (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    /** Pede ao widget da tela inicial para reler o resumo salvo pelo app. */
    @PluginMethod
    public void atualizarWidget(PluginCall call) {
        try { LeroWidget.atualizarTodos(getContext()); call.resolve(); }
        catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod
    public void iniciar(PluginCall call) {
        try {
            audio().setMode(AudioManager.MODE_IN_COMMUNICATION);
            aplicar(Boolean.TRUE.equals(call.getBoolean("vivaVoz", false)));
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void alternar(PluginCall call) {
        try {
            aplicar(Boolean.TRUE.equals(call.getBoolean("vivaVoz", false)));
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void encerrar(PluginCall call) {
        try {
            soltarProximidade();
            telaSempreAcesa(false);
            AudioManager a = audio();
            if (Build.VERSION.SDK_INT >= 31) {
                a.clearCommunicationDevice();
            } else {
                a.setSpeakerphoneOn(false);
            }
            a.setMode(AudioManager.MODE_NORMAL);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @Override
    protected void handleOnDestroy() {
        soltarProximidade();
    }

    private void aplicar(boolean vivaVoz) {
        AudioManager a = audio();
        if (Build.VERSION.SDK_INT >= 31) {
            AudioDeviceInfo alvo = null;
            AudioDeviceInfo ouvido = null;
            for (AudioDeviceInfo d : a.getAvailableCommunicationDevices()) {
                int t = d.getType();
                if (vivaVoz && t == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) { alvo = d; break; }
                if (!vivaVoz) {
                    // com fone conectado, o som vai para o fone; senão, para o ouvido do celular
                    if (t == AudioDeviceInfo.TYPE_WIRED_HEADSET || t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES
                            || t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || t == AudioDeviceInfo.TYPE_USB_HEADSET
                            || t == 26 /* TYPE_BLE_HEADSET */) { alvo = d; break; }
                    if (t == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE) ouvido = d;
                }
            }
            if (alvo == null) alvo = ouvido;
            if (alvo != null) a.setCommunicationDevice(alvo);
        } else {
            a.setSpeakerphoneOn(vivaVoz);
        }
        if (vivaVoz) {
            soltarProximidade();
            telaSempreAcesa(true);
        } else {
            telaSempreAcesa(false);
            pegarProximidade();
        }
    }

    private void pegarProximidade() {
        PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        if (pm == null) return;
        if (proximidade == null && pm.isWakeLockLevelSupported(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK)) {
            proximidade = pm.newWakeLock(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK, "appingles:ligacao");
        }
        if (proximidade != null && !proximidade.isHeld()) proximidade.acquire(60 * 60 * 1000L);
    }

    private void soltarProximidade() {
        if (proximidade != null && proximidade.isHeld()) proximidade.release();
    }

    private void telaSempreAcesa(final boolean ligar) {
        if (getActivity() == null) return;
        getActivity().runOnUiThread(() -> {
            if (ligar) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
    }
}
