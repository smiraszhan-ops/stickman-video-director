# Six Notes — El Silbón (Short 9:16)

2D-мультфильм кодом под готовую английскую озвучку: 1080×1920, 30 fps, 167 с.

- `src/timeline.js` — тайминг слов, паузы под свист, субтитры (`node timeline.js` пишет `assets/timeline.json`)
- `src/silbon.js`, `people.js`, `world.js`, `room.js`, `legend.js` — персонажи и декорации
- `src/shots1.js`, `src/shots2.js` — все сцены по порядку
- `src/render.js` — рендер в 4 потока в `out/video.mp4`
- `audio/synth.py`, `audio/mix.py` — свист, лай, музыка, эффекты и сведение

```bash
npm install
cd src && node timeline.js && node render.js          # картинка
python3 ../audio/mix.py voice.wav ../out/mix.wav      # звук (нужны numpy, scipy, ffmpeg)
ffmpeg -i ../out/video.mp4 -i ../out/mix.wav -c:v libx264 -crf 20 -c:a aac -b:a 256k ../out/final.mp4
node one.js frame.jpg 12.5 98.8                       # отдельные кадры по времени
```

Файл озвучки в репозиторий не входит.
