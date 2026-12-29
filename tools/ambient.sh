#!/usr/bin/env bash
set -eu
mkdir -p public/sound
function make_amur_loop() {
  local name=$1
  local gain=$2
  python3 - "$name" <<'PY'
import sys,wave,numpy as np
name=sys.argv[1]
with wave.open('raw/sounds/'+name+'.wav') as r:
 rate=r.getframerate()
 arr=np.frombuffer(r.readframes(r.getnframes()),dtype='<i2').reshape(-1,2).astype(float)
 duration=int(1.5*rate)
 f=np.linspace(0,np.pi/2,duration)[:,None]
 arr[-duration:]=arr[-duration:]*np.cos(f)+arr[:duration]*np.sin(f)
with wave.open('raw/sounds/'+name+'-loop.wav','wb') as out:
 out.setnchannels(2);out.setframerate(rate);out.setsampwidth(2)
 out.writeframes(np.rint(arr[duration:]).astype('<i2').tobytes())
PY
  ffmpeg -y -v error -i "raw/sounds/$name-loop.wav" -af "highpass=f=70,volume=${gain}dB" -codec:a libmp3lame -b:a 128k "public/sound/$name.mp3"
  ffmpeg -v error -i "public/sound/$name.mp3" -f null -
  ffprobe -v error -show_entries format=duration,size -of csv=p=0 "public/sound/$name.mp3"
}
make_amur_loop road 23
make_amur_loop river 32
make_amur_loop park 42
