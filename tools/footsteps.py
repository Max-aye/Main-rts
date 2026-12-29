"""Pack twelve dry sound effects into one file. Requires the working WAV in raw/sounds."""
from pathlib import Path
import subprocess
import wave
import numpy as np

source=Path('raw/sounds/walk.wav')
with wave.open(str(source)) as src:
    hz=src.getframerate()
    raw=np.frombuffer(src.readframes(src.getnframes()),dtype='<i2').reshape(-1,src.getnchannels()).mean(1)/32768
# The first six takes are on pavement and the rest are on grass.
# Keep the same 560 ms slot length as Ambience in src/motion.js.
hits=[.10,1.14,2.16,3.17,4.14,5.17,6.97,7.93,8.95,9.97,10.97,11.96]
clips=[]
for i,t in enumerate(hits):
    j=round((t-.05)*hz)
    item=raw[j:j+round(hz*.56)].copy()
    item-=item.mean()
    item[:round(.015*hz)]*=np.linspace(0,1,round(.015*hz))
    tail=round(.18*hz)
    item[-tail:]*=np.linspace(1,0,tail)**2
    goal=.026 if i<6 else .023
    item*=min(.52/np.abs(item).max(),goal/np.sqrt(np.mean(item**2)))
    clips.append(item)
bank=source.with_name('steps.wav')
with wave.open(str(bank),'wb') as out:
    out.setnchannels(1)
    out.setsampwidth(2)
    out.setframerate(hz)
    out.writeframes(np.rint(np.concatenate(clips)*32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg','-y','-v','error','-i',str(bank),'-af','highpass=f=58,lowpass=f=11700','-ar','32000','-b:a','96k','public/sound/steps.mp3'],check=True)
