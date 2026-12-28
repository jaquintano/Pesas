"""Graba en la carpeta "voz" los mensajes de la app con Piper (voz Sharvard, hombre).

Uso, desde la carpeta de la app:
  pip install piper-tts
  python herramientas/grabar_voz.py RUTA/es_ES-sharvard-medium.onnx
La voz se descarga de huggingface.co/rhasspy/piper-voices (es/es_ES/sharvard/medium, licencia CC BY 3.0).
Solo graba lo que falta: para repetir un mensaje, borra antes su audio.
"""
import json, re, subprocess, sys, wave
from pathlib import Path
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

LEER = """const fs=require('fs'),r=f=>fs.readFileSync(f,'utf8');
console.log(JSON.stringify(new Function(r('ejercicios.js')+r('frases.js')+r('voz.js')+';return {n:NUMEROS,t:textosVoz().map(t=>[audioDe(t),t])}')()))"""
# Palabras inglesas escritas como suenan en español.
SUENA = {'Dead bug': 'Ded bag', 'Press': 'Pres', 'Curl': 'Querl', 'Pullover': 'Pulóver'}

raiz = Path(__file__).resolve().parent.parent
datos = json.loads(subprocess.run(['node', '-e', LEER], cwd=raiz, capture_output=True, check=True).stdout.decode('utf8'))
voz = PiperVoice.load(sys.argv[1])
hz = voz.config.sample_rate
for archivo, texto in datos['t']:
    destino = raiz / archivo
    if destino.exists():
        continue
    dicho = texto
    for a, b in SUENA.items():
        dicho = re.sub(rf'\b{a}\b', b, dicho)
    numero = texto in datos['n']
    cfg = SynthesisConfig(speaker_id=0, length_scale=0.95 if numero else 1.05)
    trozos = [c.audio_float_array for c in voz.synthesize(dicho + ('.' if numero else ''), cfg)]
    pausa = np.zeros(int(hz * 0.18), dtype=np.float32)
    audio = np.concatenate([x for t in trozos for x in (t, pausa)])
    hay = np.flatnonzero(np.abs(audio) > 0.015)
    audio = audio[max(0, hay[0] - int(hz * 0.02)): hay[-1] + int(hz * (0.04 if numero else 0.12))]
    activo = np.sqrt(np.mean(audio[np.abs(audio) > 0.02] ** 2))
    audio = np.tanh(audio * 0.2 / activo)
    destino.parent.mkdir(exist_ok=True)
    with wave.open(str(destino), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(hz)
        w.writeframes((audio * 32000).astype('<i2').tobytes())
    print(f'{len(audio) / hz:5.2f} s  {texto}')
