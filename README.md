# Faryad Haral - Portfolio (Node.js + Express + Neon)

Contact form ke messages Neon database mein save hote hain aur `/admin` par password se dikhte hain.

## 1. Neon (database)
1. neon.tech par account banayein, **New Project**.
2. **Connect** button dabayein aur connection string copy karein (`postgresql://...`).
Table khud ban jati hai, SQL chalane ki zaroorat nahi.

## 2. GitHub
1. github.com par **New repository** banayein.
2. **Add file > Upload files** se is folder ke andar ki saari files aur `public` folder upload karein.
`server.js` aur `package.json` repo ke pehle page par nazar aane chahiye. `.env` upload na karein.

## 3. Render (live)
1. render.com par **New > Web Service**, apni repo chunein.
2. Runtime: Node | Build: `npm install` | Start: `npm start` | Instance: Free
3. Environment Variables:
   - `DATABASE_URL` = Neon wali string
   - `ADMIN_PASSWORD` = apna mazboot password
   - `JWT_SECRET` = kam az kam 24 characters ka random text
4. **Deploy**. Logs mein `Neon connected` aana chahiye.

Site: `https://APP-NAME.onrender.com`  |  Messages: `/admin`
(Free plan par site kuch der istemal na ho to so jati hai; pehli baar khulne mein takreeban 1 minute lag sakta hai.)

## Computer par chalana
`npm install`, phir `.env.example` ki copy `.env` bana kar values likhein, phir `npm start`.

## Aam masle
- `lazmi hain`: Render mein koi variable reh gaya hai.
- `password authentication failed`: Neon se string dobara copy karein.
- `Cannot find package.json`: files repo ke andar ek aur folder mein hain; Render ki **Root Directory** mein us folder ka naam likhein.
